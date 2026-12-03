const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
app.use(cors());
app.use(express.json());

const HOST_PIN = process.env.HOST_PIN || '1218';

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
  perMessageDeflate: false,
  pingTimeout: 30000,
  pingInterval: 10000,
});

const CARD_COLORS = [
  'bg-amber-50 border-amber-200',
  'bg-sky-50 border-sky-200',
  'bg-emerald-50 border-emerald-200',
  'bg-rose-50 border-rose-200',
  'bg-violet-50 border-violet-200',
];

function createInitialState() {
  return {
    roomCode: '1812',
    stage: 'brainstorming', // Starts directly at Agenda #2: Brainstorming!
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
  };
}

let state = createInitialState();
let timerInterval = null;
let broadcastTimer = null;

// Throttled broadcast (150ms) so 200+ concurrent users don't flood the network
function broadcastState() {
  if (broadcastTimer) return;
  broadcastTimer = setTimeout(() => {
    broadcastTimer = null;
    io.emit('state_update', state);
  }, 150);
}

function stopTimer() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
  state.timer.running = false;
}

function startTimer(seconds) {
  stopTimer();
  state.timer = {
    running: true,
    secondsLeft: seconds,
    totalSeconds: seconds,
  };
  broadcastState();

  timerInterval = setInterval(() => {
    if (state.timer.secondsLeft > 0) {
      state.timer.secondsLeft -= 1;
      io.emit('timer_tick', state.timer);
    } else {
      stopTimer();
      broadcastState();
    }
  }, 1000);
}

io.on('connection', (socket) => {
  socket.emit('state_update', state);

  socket.on('join_room', ({ name, country, role }) => {
    if (role === 'student' && name) {
      const existing = state.participants.find((p) => p.id === socket.id);
      if (!existing) {
        state.participants.push({
          id: socket.id,
          name: name.trim().slice(0, 24),
          country: country === 'IN' ? 'IN' : 'KR',
          joinedAt: Date.now(),
        });
      } else {
        existing.name = name.trim().slice(0, 24);
        existing.country = country === 'IN' ? 'IN' : 'KR';
      }
      broadcastState();
    }
  });

  // Presenter controls
  socket.on('presenter:set_stage', (stage) => {
    if (['brainstorming', 'voting', 'action_plan', 'closing'].includes(stage)) {
      state.stage = stage;
      state.spotlightId = null;
      broadcastState();
    }
  });

  socket.on('presenter:toggle_hide_results', () => {
    state.votingConfig.hideResults = !state.votingConfig.hideResults;
    broadcastState();
  });

  socket.on('presenter:set_spotlight', (cardId) => {
    state.spotlightId = state.spotlightId === cardId ? null : cardId;
    broadcastState();
  });

  socket.on('presenter:timer_start', (seconds) => {
    startTimer(Number(seconds) || 180);
  });

  socket.on('presenter:timer_stop', () => {
    stopTimer();
    broadcastState();
  });

  socket.on('presenter:hide_card', (cardId) => {
    const card = state.brainstormCards.find((c) => c.id === cardId);
    if (card) {
      card.hidden = !card.hidden;
      broadcastState();
    }
  });

  socket.on('presenter:promote_card_to_vote', (cardId) => {
    const card = state.brainstormCards.find((c) => c.id === cardId);
    if (!card) return;
    const exists = state.votingOptions.some(
      (v) => v.label.toLowerCase() === card.text.toLowerCase()
    );
    if (!exists) {
      state.votingOptions.push({
        id: 'v_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        label: card.text,
        category: card.category || 'community',
        votes: 0,
        voters: [],
      });
      broadcastState();
    }
  });

  socket.on('presenter:add_voting_option', ({ label, category }) => {
    if (!label || !label.trim()) return;
    state.votingOptions.push({
      id: 'v_' + Date.now(),
      label: label.trim().slice(0, 80),
      category: category || 'community',
      votes: 0,
      voters: [],
    });
    broadcastState();
  });

  socket.on('presenter:remove_voting_option', (optionId) => {
    state.votingOptions = state.votingOptions.filter((v) => v.id !== optionId);
    if (state.votingConfig.winnerId === optionId) {
      state.votingConfig.winnerId = null;
    }
    broadcastState();
  });

  socket.on('presenter:announce_winner', (optionId) => {
    if (optionId) {
      state.votingConfig.winnerId = optionId;
    } else if (state.votingOptions.length > 0) {
      const sorted = [...state.votingOptions].sort((a, b) => b.votes - a.votes);
      state.votingConfig.winnerId = sorted[0].id;
    }
    state.votingConfig.hideResults = false;
    broadcastState();
  });

  socket.on('presenter:load_sample_data', () => {
    state.participants = [
      { id: 'demo1', name: 'Minjun', country: 'KR', joinedAt: Date.now() },
      { id: 'demo2', name: 'Aarav', country: 'IN', joinedAt: Date.now() },
      { id: 'demo3', name: 'Seo-yeon', country: 'KR', joinedAt: Date.now() },
      { id: 'demo4', name: 'Diya', country: 'IN', joinedAt: Date.now() },
      { id: 'demo5', name: 'Ji-ho', country: 'KR', joinedAt: Date.now() },
      { id: 'demo6', name: 'Ananya', country: 'IN', joinedAt: Date.now() },
    ];
    state.brainstormCards = [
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
      {
        id: 'c5',
        text: 'Saving electricity in classrooms after school',
        category: 'environment',
        authorName: 'Ananya',
        authorCountry: 'IN',
        color: CARD_COLORS[4],
        likes: 2,
        hidden: false,
        createdAt: Date.now() - 5000,
      },
    ];
    state.votingOptions = [
      { id: 'v1', label: 'Plastic Waste in Our Community', category: 'environment', votes: 5, voters: ['demo1', 'demo3', 'demo5'] },
      { id: 'v2', label: 'Air Pollution & Clean Energy', category: 'environment', votes: 3, voters: ['demo2'] },
      { id: 'v3', label: 'Clean Water for Every School', category: 'health', votes: 4, voters: ['demo4', 'demo6'] },
      { id: 'v4', label: 'Kindness & Anti-Bullying', category: 'community', votes: 2, voters: [] },
    ];
    state.actionPlans = [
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
    state.reflections = [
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
    broadcastState();
  });

  socket.on('presenter:reset_session', () => {
    stopTimer();
    state = createInitialState();
    broadcastState();
  });

  // Student actions
  socket.on('student:add_brainstorm', ({ text, category, authorName, authorCountry }) => {
    if (!text || !text.trim()) return;
    const card = {
      id: 'c_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      text: text.trim().slice(0, 140),
      category: category || 'environment',
      authorName: authorName || 'Friend',
      authorCountry: authorCountry === 'IN' ? 'IN' : 'KR',
      color: CARD_COLORS[state.brainstormCards.length % CARD_COLORS.length],
      likes: 0,
      hidden: false,
      createdAt: Date.now(),
    };
    state.brainstormCards.unshift(card);
    broadcastState();
  });

  socket.on('student:like_card', (cardId) => {
    const card = state.brainstormCards.find((c) => c.id === cardId);
    if (card) {
      card.likes += 1;
      broadcastState();
    }
  });

  socket.on('student:cast_vote', ({ optionId, voterId }) => {
    const id = voterId || socket.id;
    const option = state.votingOptions.find((v) => v.id === optionId);
    if (!option) return;

    const alreadyVotedThis = option.voters.includes(id);
    if (alreadyVotedThis) {
      option.voters = option.voters.filter((v) => v !== id);
      option.votes = Math.max(0, option.votes - 1);
    } else {
      const totalVotesByUser = state.votingOptions.reduce(
        (acc, opt) => acc + (opt.voters.includes(id) ? 1 : 0),
        0
      );
      if (totalVotesByUser >= state.votingConfig.maxVotesPerStudent) {
        socket.emit('vote_limit_reached', state.votingConfig.maxVotesPerStudent);
        return;
      }
      option.voters.push(id);
      option.votes += 1;
    }
    broadcastState();
  });

  socket.on('student:add_action_plan', ({ who, action, authorName, authorCountry }) => {
    if (!action || !action.trim()) return;
    const winner =
      state.votingOptions.find((v) => v.id === state.votingConfig.winnerId) ||
      [...state.votingOptions].sort((a, b) => b.votes - a.votes)[0];

    state.actionPlans.unshift({
      id: 'a_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      who: (who || 'We').trim().slice(0, 40),
      action: action.trim().slice(0, 160),
      targetIssue: winner ? winner.label : 'A Better Future',
      authorName: authorName || 'Friend',
      authorCountry: authorCountry === 'IN' ? 'IN' : 'KR',
      createdAt: Date.now(),
    });
    broadcastState();
  });

  socket.on('student:add_reflection', ({ message, mood, authorName, authorCountry }) => {
    if (!message || !message.trim()) return;
    state.reflections.unshift({
      id: 'r_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      message: message.trim().slice(0, 160),
      mood: mood || '🌟',
      authorName: authorName || 'Friend',
      authorCountry: authorCountry === 'IN' ? 'IN' : 'KR',
      createdAt: Date.now(),
    });
    broadcastState();
  });

  socket.on('disconnect', () => {
    const before = state.participants.length;
    state.participants = state.participants.filter((p) => p.id !== socket.id);
    if (state.participants.length !== before) {
      broadcastState();
    }
  });
});

app.post('/api/verify-pin', (req, res) => {
  const { pin } = req.body || {};
  if (String(pin || '').trim() === HOST_PIN) {
    return res.json({ ok: true });
  }
  return res.status(401).json({ ok: false });
});

// Serve built frontend if dist/ exists
const distPath = path.join(__dirname, 'dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get('/{*splat}', (req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

const PORT = process.env.PORT || 3001;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`Korea-India Conference server listening on http://localhost:${PORT}`);
});
