const MQTT_BROKERS = [
  'wss://broker.emqx.io:8084/mqtt',
  'wss://broker.hivemq.com:8884/mqtt',
];

const TOPIC_STATE = 'kif_conf_v1/room/1812/state';
const TOPIC_ACTION = 'kif_conf_v1/room/1812/action';
const LOCAL_STORAGE_KEY = 'kif_conf_v1_state';
const CHANNEL_NAME = 'kif_conf_v1_local';

const CARD_COLORS = [
  'bg-amber-50 border-amber-200',
  'bg-sky-50 border-sky-200',
  'bg-emerald-50 border-emerald-200',
  'bg-rose-50 border-rose-200',
  'bg-violet-50 border-violet-200',
];

export function createInitialState() {
  return {
    roomCode: '1812',
    stage: 'brainstorming',
    participants: [],
    brainstormCards: [],
    votingOptions: [
      { id: 'v1', label: 'Plastic Waste in Our Community', category: 'environment', votes: 0, voters: [] },
      { id: 'v2', label: 'Air Pollution & Clean Energy', category: 'environment', votes: 0, voters: [] },
      { id: 'v3', label: 'Clean Water for Every School', category: 'health', votes: 0, voters: [] },
      { id: 'v4', label: 'Kindness & Anti-Bullying', category: 'community', votes: 0, voters: [] },
    ],
    votingConfig: {
      hideResults: false,
      winnerId: null,
      maxVotesPerStudent: 2,
    },
    actionPlans: [],
    reflections: [],
    spotlightId: null,
    timer: {
      running: false,
      secondsLeft: 0,
      totalSeconds: 180,
    },
    updatedAt: Date.now(),
  };
}

function loadSavedState() {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.roomCode === '1812') return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return createInitialState();
}

class HybridSyncClient {
  constructor() {
    this.listeners = new Map();
    this.clients = [];
    this.seenMsgIds = new Set();
    this.isHost = false;
    this.hostState = loadSavedState();
    this.broadcastTimer = null;
    this.timerInterval = null;
    this.connectedCount = 0;
    this.clientId = 'c_' + Math.random().toString(36).slice(2, 10);

    try {
      this.bc = new BroadcastChannel(CHANNEL_NAME);
      this.bc.onmessage = (e) => this.handleIncomingMessage(e.data);
    } catch {
      this.bc = null;
    }

    this.connectBrokers();
  }

  on(event, fn) {
    if (!this.listeners.has(event)) this.listeners.set(event, new Set());
    this.listeners.get(event).add(fn);
    if (event === 'state_update' && this.hostState) {
      fn(this.hostState);
    }
    if (event === 'connect' && this.connectedCount > 0) {
      fn();
    }
  }

  off(event, fn) {
    const set = this.listeners.get(event);
    if (set) set.delete(fn);
  }

  triggerLocal(event, payload) {
    const set = this.listeners.get(event);
    if (set) {
      set.forEach((fn) => fn(payload));
    }
  }

  enableHost() {
    if (this.isHost) return;
    this.isHost = true;
    this.hostState = loadSavedState();
    this.publishStateImmediate();
  }

  connectBrokers() {
    const mqttLib = typeof window !== 'undefined' ? window.mqtt : null;
    if (!mqttLib) return;

    MQTT_BROKERS.forEach((url) => {
      try {
        const client = mqttLib.connect(url, {
          clean: true,
          reconnectPeriod: 3000,
          connectTimeout: 8000,
        });

        client.on('connect', () => {
          this.connectedCount += 1;
          this.triggerLocal('connect');
          client.subscribe(TOPIC_STATE);
          client.subscribe(TOPIC_ACTION);
          if (this.isHost) {
            this.publishStateImmediate();
          }
        });

        client.on('close', () => {
          this.connectedCount = Math.max(0, this.connectedCount - 1);
          if (this.connectedCount === 0) {
            this.triggerLocal('disconnect');
          }
        });

        client.on('error', () => {
          // ignore individual broker error; fallback broker handles it
        });

        client.on('message', (topic, messageBuffer) => {
          try {
            const data = JSON.parse(messageBuffer.toString());
            this.handleIncomingMessage({ topic, ...data });
          } catch {
            // ignore malformed JSON
          }
        });

        this.clients.push(client);
      } catch {
        // ignore connection init errors
      }
    });
  }

  markSeen(msgId) {
    if (!msgId) return false;
    if (this.seenMsgIds.has(msgId)) return true;
    this.seenMsgIds.add(msgId);
    if (this.seenMsgIds.size > 1500) {
      const first = this.seenMsgIds.values().next().value;
      this.seenMsgIds.delete(first);
    }
    return false;
  }

  handleIncomingMessage(msg) {
    if (!msg || this.markSeen(msg.msgId)) return;

    if (msg.type === 'state_update' && msg.state) {
      if (!this.isHost) {
        this.hostState = msg.state;
        this.triggerLocal('state_update', msg.state);
      }
      return;
    }

    if (msg.type === 'timer_tick' && msg.timer) {
      if (!this.isHost) {
        this.triggerLocal('timer_tick', msg.timer);
      }
      return;
    }

    if (msg.type === 'reaction' && msg.payload) {
      this.triggerLocal('reaction', msg.payload);
      return;
    }

    if (msg.type === 'action' && this.isHost) {
      this.applyActionOnHost(msg.event, msg.payload, msg.senderId);
    }
  }

  publishToTransport(topic, envelope, retain = false) {
    const json = JSON.stringify(envelope);
    if (this.bc) {
      try {
        this.bc.postMessage({ topic, ...envelope });
      } catch {
        // ignore
      }
    }
    this.clients.forEach((client) => {
      if (client.connected) {
        client.publish(topic, json, { qos: 0, retain });
      }
    });
  }

  scheduleStateBroadcast() {
    if (this.broadcastTimer) return;
    this.broadcastTimer = setTimeout(() => {
      this.broadcastTimer = null;
      this.publishStateImmediate();
    }, 150);
  }

  publishStateImmediate() {
    this.hostState.updatedAt = Date.now();
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(this.hostState));
    } catch {
      // ignore
    }
    this.triggerLocal('state_update', { ...this.hostState });
    const envelope = {
      msgId: 'st_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
      type: 'state_update',
      state: this.hostState,
    };
    this.publishToTransport(TOPIC_STATE, envelope, true);
  }

  stopTimer() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
    this.hostState.timer.running = false;
  }

  startTimer(seconds) {
    this.stopTimer();
    this.hostState.timer = {
      running: true,
      secondsLeft: seconds,
      totalSeconds: seconds,
    };
    this.publishStateImmediate();

    this.timerInterval = setInterval(() => {
      if (this.hostState.timer.secondsLeft > 0) {
        this.hostState.timer.secondsLeft -= 1;
        this.triggerLocal('timer_tick', { ...this.hostState.timer });
        this.publishToTransport(
          TOPIC_STATE,
          {
            msgId: 'tm_' + Date.now(),
            type: 'timer_tick',
            timer: this.hostState.timer,
          },
          false
        );
      } else {
        this.stopTimer();
        this.publishStateImmediate();
      }
    }, 1000);
  }

  emit(event, payload) {
    if (event === 'student:reaction') {
      const envelope = {
        msgId: 'rx_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
        type: 'reaction',
        payload,
      };
      this.triggerLocal('reaction', payload);
      this.publishToTransport(TOPIC_ACTION, envelope, false);
      return;
    }

    if (event.startsWith('presenter:') || this.isHost) {
      this.applyActionOnHost(event, payload, this.clientId);
      return;
    }

    const envelope = {
      msgId: 'act_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
      type: 'action',
      event,
      payload,
      senderId: this.clientId,
    };
    this.publishToTransport(TOPIC_ACTION, envelope, false);
  }

  applyActionOnHost(event, payload, senderId) {
    const s = this.hostState;

    switch (event) {
      case 'join_room': {
        const { name, country, role } = payload || {};
        if (role === 'student' && name) {
          const existing = s.participants.find((p) => p.id === senderId);
          if (!existing) {
            s.participants.push({
              id: senderId,
              name: name.trim().slice(0, 24),
              country: country === 'IN' ? 'IN' : 'KR',
              joinedAt: Date.now(),
            });
          } else {
            existing.name = name.trim().slice(0, 24);
            existing.country = country === 'IN' ? 'IN' : 'KR';
          }
          this.scheduleStateBroadcast();
        }
        break;
      }

      case 'presenter:set_stage':
        if (['brainstorming', 'voting', 'action_plan', 'closing'].includes(payload)) {
          s.stage = payload;
          s.spotlightId = null;
          this.publishStateImmediate();
        }
        break;

      case 'presenter:toggle_hide_results':
        s.votingConfig.hideResults = !s.votingConfig.hideResults;
        this.publishStateImmediate();
        break;

      case 'presenter:set_spotlight':
        s.spotlightId = s.spotlightId === payload ? null : payload;
        this.publishStateImmediate();
        break;

      case 'presenter:timer_start':
        this.startTimer(Number(payload) || 180);
        break;

      case 'presenter:timer_stop':
        this.stopTimer();
        this.publishStateImmediate();
        break;

      case 'presenter:hide_card': {
        const card = s.brainstormCards.find((c) => c.id === payload);
        if (card) {
          card.hidden = !card.hidden;
          this.publishStateImmediate();
        }
        break;
      }

      case 'presenter:promote_card_to_vote': {
        const card = s.brainstormCards.find((c) => c.id === payload);
        if (!card) break;
        const exists = s.votingOptions.some(
          (v) => v.label.toLowerCase() === card.text.toLowerCase()
        );
        if (!exists) {
          s.votingOptions.push({
            id: 'v_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
            label: card.text,
            category: card.category || 'community',
            votes: 0,
            voters: [],
          });
          this.publishStateImmediate();
        }
        break;
      }

      case 'presenter:add_voting_option': {
        const { label, category } = payload || {};
        if (!label || !label.trim()) break;
        s.votingOptions.push({
          id: 'v_' + Date.now(),
          label: label.trim().slice(0, 80),
          category: category || 'community',
          votes: 0,
          voters: [],
        });
        this.publishStateImmediate();
        break;
      }

      case 'presenter:remove_voting_option':
        s.votingOptions = s.votingOptions.filter((v) => v.id !== payload);
        if (s.votingConfig.winnerId === payload) s.votingConfig.winnerId = null;
        this.publishStateImmediate();
        break;

      case 'presenter:announce_winner':
        if (payload) {
          s.votingConfig.winnerId = payload;
        } else if (s.votingOptions.length > 0) {
          const sorted = [...s.votingOptions].sort((a, b) => b.votes - a.votes);
          s.votingConfig.winnerId = sorted[0].id;
        }
        s.votingConfig.hideResults = false;
        this.publishStateImmediate();
        break;

      case 'presenter:load_sample_data':
        s.participants = [
          { id: 'demo1', name: 'Minjun', country: 'KR', joinedAt: Date.now() },
          { id: 'demo2', name: 'Aarav', country: 'IN', joinedAt: Date.now() },
          { id: 'demo3', name: 'Seo-yeon', country: 'KR', joinedAt: Date.now() },
          { id: 'demo4', name: 'Diya', country: 'IN', joinedAt: Date.now() },
          { id: 'demo5', name: 'Ji-ho', country: 'KR', joinedAt: Date.now() },
          { id: 'demo6', name: 'Ananya', country: 'IN', joinedAt: Date.now() },
        ];
        s.brainstormCards = [
          {
            id: 'c1',
            text: 'Too much single-use plastic in school cafeterias',
            category: 'environment',
            authorName: 'Minjun',
            authorCountry: 'KR',
            color: CARD_COLORS[0],
            likes: 4,
            hidden: false,
            createdAt: Date.now() - 40000,
          },
          {
            id: 'c2',
            text: 'Air pollution makes outdoor play difficult',
            category: 'environment',
            authorName: 'Aarav',
            authorCountry: 'IN',
            color: CARD_COLORS[1],
            likes: 5,
            hidden: false,
            createdAt: Date.now() - 30000,
          },
          {
            id: 'c3',
            text: 'Need more clean drinking water stations',
            category: 'health',
            authorName: 'Diya',
            authorCountry: 'IN',
            color: CARD_COLORS[2],
            likes: 3,
            hidden: false,
            createdAt: Date.now() - 20000,
          },
          {
            id: 'c4',
            text: 'Helping new or shy friends feel welcome',
            category: 'community',
            authorName: 'Seo-yeon',
            authorCountry: 'KR',
            color: CARD_COLORS[3],
            likes: 4,
            hidden: false,
            createdAt: Date.now() - 10000,
          },
        ];
        s.votingOptions = [
          { id: 'v1', label: 'Plastic Waste in Our Community', category: 'environment', votes: 5, voters: ['demo1', 'demo3', 'demo5'] },
          { id: 'v2', label: 'Air Pollution & Clean Energy', category: 'environment', votes: 3, voters: ['demo2'] },
          { id: 'v3', label: 'Clean Water for Every School', category: 'health', votes: 4, voters: ['demo4', 'demo6'] },
          { id: 'v4', label: 'Kindness & Anti-Bullying', category: 'community', votes: 2, voters: [] },
        ];
        s.actionPlans = [
          {
            id: 'a1',
            who: 'Korea & India Students',
            action: 'Bring reusable tumblers to school every day for 1 month!',
            targetIssue: 'Plastic Waste in Our Community',
            authorName: 'Minjun',
            authorCountry: 'KR',
            createdAt: Date.now() - 15000,
          },
          {
            id: 'a2',
            who: 'Our Classrooms',
            action: 'Create colorful recycling posters in Korean, Hindi, and English.',
            targetIssue: 'Plastic Waste in Our Community',
            authorName: 'Diya',
            authorCountry: 'IN',
            createdAt: Date.now() - 8000,
          },
        ];
        s.reflections = [
          {
            id: 'r1',
            message: 'I loved meeting my Indian friends and sharing ideas!',
            mood: '🤝',
            authorName: 'Seo-yeon',
            authorCountry: 'KR',
            createdAt: Date.now() - 5000,
          },
          {
            id: 'r2',
            message: 'Together we can make our schools greener!',
            mood: '🌱',
            authorName: 'Aarav',
            authorCountry: 'IN',
            createdAt: Date.now() - 2000,
          },
        ];
        this.publishStateImmediate();
        break;

      case 'presenter:reset_session':
        this.stopTimer();
        this.hostState = createInitialState();
        this.publishStateImmediate();
        break;

      case 'student:add_brainstorm': {
        const { text, category, authorName, authorCountry } = payload || {};
        if (!text || !text.trim()) break;
        s.brainstormCards.unshift({
          id: 'c_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
          text: text.trim().slice(0, 140),
          category: category || 'environment',
          authorName: authorName || 'Friend',
          authorCountry: authorCountry === 'IN' ? 'IN' : 'KR',
          color: CARD_COLORS[s.brainstormCards.length % CARD_COLORS.length],
          likes: 0,
          hidden: false,
          createdAt: Date.now(),
        });
        if (s.brainstormCards.length > 300) s.brainstormCards.length = 300;
        this.scheduleStateBroadcast();
        break;
      }

      case 'student:like_card': {
        const card = s.brainstormCards.find((c) => c.id === payload);
        if (card) {
          card.likes += 1;
          this.scheduleStateBroadcast();
        }
        break;
      }

      case 'student:cast_vote': {
        const { optionId, voterId } = payload || {};
        const id = voterId || senderId;
        const option = s.votingOptions.find((v) => v.id === optionId);
        if (!option) break;
        const already = option.voters.includes(id);
        if (already) {
          option.voters = option.voters.filter((v) => v !== id);
          option.votes = Math.max(0, option.votes - 1);
        } else {
          const total = s.votingOptions.reduce((acc, o) => acc + (o.voters.includes(id) ? 1 : 0), 0);
          if (total >= s.votingConfig.maxVotesPerStudent) break;
          option.voters.push(id);
          option.votes += 1;
        }
        this.scheduleStateBroadcast();
        break;
      }

      case 'student:add_action_plan': {
        const { who, action, authorName, authorCountry } = payload || {};
        if (!action || !action.trim()) break;
        const winner =
          s.votingOptions.find((v) => v.id === s.votingConfig.winnerId) ||
          [...s.votingOptions].sort((a, b) => b.votes - a.votes)[0];
        s.actionPlans.unshift({
          id: 'a_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
          who: (who || 'We').trim().slice(0, 40),
          action: action.trim().slice(0, 160),
          targetIssue: winner ? winner.label : 'A Better Future',
          authorName: authorName || 'Friend',
          authorCountry: authorCountry === 'IN' ? 'IN' : 'KR',
          createdAt: Date.now(),
        });
        if (s.actionPlans.length > 300) s.actionPlans.length = 300;
        this.scheduleStateBroadcast();
        break;
      }

      case 'student:add_reflection': {
        const { message, mood, authorName, authorCountry } = payload || {};
        if (!message || !message.trim()) break;
        s.reflections.unshift({
          id: 'r_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
          message: message.trim().slice(0, 160),
          mood: mood || '🌟',
          authorName: authorName || 'Friend',
          authorCountry: authorCountry === 'IN' ? 'IN' : 'KR',
          createdAt: Date.now(),
        });
        if (s.reflections.length > 300) s.reflections.length = 300;
        this.scheduleStateBroadcast();
        break;
      }

      default:
        break;
    }
  }
}

export const syncClient = new HybridSyncClient();
