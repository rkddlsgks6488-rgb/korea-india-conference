import React, { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import { QRCodeSVG } from 'qrcode.react';
import {
  Users,
  Clock,
  QrCode,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Trophy,
  Sparkles,
  Maximize2,
  ArrowRightCircle,
  Trash2,
  Plus,
  RotateCcw,
  Heart,
  X,
  Play,
  Square,
  Globe,
  Lock,
  FileDown,
  Home,
} from 'lucide-react';
import { STAGES, CATEGORIES } from '../constants';
import { TRANSLATIONS } from '../i18n';
import CertificateCard from './CertificateCard';
import TranslateButton from './TranslateButton';
import { exportConferenceReport } from '../utils/exportReport';
import bgImage from '../assets/bg-conference.jpg';

const BAR_COLORS = [
  'bg-indigo-500',
  'bg-emerald-500',
  'bg-amber-500',
  'bg-rose-500',
  'bg-sky-500',
  'bg-violet-500',
];

export default function PresenterView({ state, socket, compact = false, lang = 'en', setLang, onGoHome }) {
  const [showQR, setShowQR] = useState(false);
  const [newOption, setNewOption] = useState('');
  const [selectedCertUser, setSelectedCertUser] = useState(null);
  const [unlocked, setUnlocked] = useState(() => compact || sessionStorage.getItem('host_unlocked') === '1');
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);
  const [floatingReactions, setFloatingReactions] = useState([]);

  useEffect(() => {
    const onReaction = (payload) => {
      if (!payload?.emoji) return;
      const id = Date.now() + '_' + Math.random().toString(36).slice(2, 6);
      const rightOffset = 16 + Math.floor(Math.random() * 90);
      setFloatingReactions((prev) => [...prev.slice(-20), { id, emoji: payload.emoji, rightOffset }]);
      setTimeout(() => {
        setFloatingReactions((prev) => prev.filter((r) => r.id !== id));
      }, 2600);
    };
    socket.on('reaction', onReaction);
    return () => socket.off('reaction', onReaction);
  }, [socket]);

  const t = TRANSLATIONS[lang] || TRANSLATIONS.en;

  const handleUnlock = (e) => {
    e.preventDefault();
    setPinError(false);
    const expectedPin = import.meta.env.VITE_HOST_PIN || '1218';
    if (pinInput.trim() === expectedPin) {
      sessionStorage.setItem('host_unlocked', '1');
      setUnlocked(true);
    } else {
      setPinError(true);
    }
  };

  if (!unlocked) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 flex items-center justify-center p-4">
        <form
          onSubmit={handleUnlock}
          className="bg-white rounded-3xl shadow-2xl p-8 w-full max-w-sm text-center space-y-5"
        >
          <div className="w-12 h-12 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-slate-900">{t.presenter.pinTitle}</h2>
            <p className="text-xs text-slate-500 mt-1">{t.presenter.pinDesc}</p>
          </div>
          <input
            type="password"
            inputMode="numeric"
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value)}
            placeholder={t.presenter.pinPlaceholder}
            className="w-full px-4 py-3 rounded-xl border border-slate-200 text-center text-lg font-extrabold tracking-widest focus:outline-none focus:ring-2 focus:ring-indigo-500"
            autoFocus
            required
          />
          {pinError && <p className="text-xs font-bold text-rose-600">{t.presenter.pinError}</p>}
          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-sm shadow-md cursor-pointer transition"
          >
            {t.presenter.pinUnlockBtn}
          </button>
        </form>
      </div>
    );
  }
  const currentStageIndex = STAGES.findIndex((s) => s.id === state.stage);
  const currentStageMeta = STAGES[currentStageIndex] || STAGES[0];
  const stageText = t.stages[currentStageMeta.id] || t.stages.brainstorming;

  const krCount = state.participants.filter((p) => p.country === 'KR').length;
  const inCount = state.participants.filter((p) => p.country === 'IN').length;

  const studentJoinUrl = `${window.location.origin}${window.location.pathname}?mode=student&lang=${lang}`;

  const formatTimer = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const handleAnnounceWinner = () => {
    socket.emit('presenter:announce_winner', null);
    confetti({
      particleCount: 110,
      spread: 75,
      origin: { y: 0.6 },
    });
  };

  const handleAddOption = (e) => {
    e.preventDefault();
    if (!newOption.trim()) return;
    socket.emit('presenter:add_voting_option', { label: newOption, category: 'community' });
    setNewOption('');
  };

  const visibleCards = state.brainstormCards.filter((c) => !c.hidden);
  const spotlightCard = visibleCards.find((c) => c.id === state.spotlightId);

  const totalVotes = state.votingOptions.reduce((sum, o) => sum + o.votes, 0);
  const maxVotes = Math.max(1, ...state.votingOptions.map((o) => o.votes));
  const winnerOption =
    state.votingOptions.find((v) => v.id === state.votingConfig.winnerId) ||
    [...state.votingOptions].sort((a, b) => b.votes - a.votes)[0];

  return (
    <div
      className="min-h-screen flex flex-col bg-cover bg-center bg-fixed text-slate-900 relative"
      style={{ backgroundImage: `url(${bgImage})` }}
    >
      <div className="fixed inset-0 bg-white/82 backdrop-blur-[1px] pointer-events-none z-0" />
      <div className="relative z-10 flex flex-col min-h-screen">
      {/* Mentimeter-style Top Join Bar */}
      <header className="bg-white/90 backdrop-blur border-b border-slate-200 px-4 sm:px-8 py-3 flex flex-wrap items-center justify-between gap-3 sticky top-0 z-20">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-900 text-white text-xs font-bold tracking-wide">
            <span>🇰🇷</span>
            <span>🇮🇳</span>
            <span>{t.common.sessionBadge}</span>
          </div>
          <div className="hidden md:flex items-center gap-2 text-sm text-slate-600 font-medium">
            <span>{t.common.joinCode}</span>
            <span className="px-2.5 py-0.5 rounded-lg bg-indigo-100 text-indigo-800 font-extrabold tracking-widest text-base">
              {state.roomCode}
            </span>
          </div>
          <button
            onClick={() => setShowQR(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer transition"
          >
            <QrCode className="w-4 h-4 text-indigo-600" />
            <span>{t.presenter.qrLink}</span>
          </button>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          {state.timer.running && (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-rose-100 text-rose-700 font-extrabold text-sm animate-pulse">
              <Clock className="w-4 h-4" />
              {formatTimer(state.timer.secondsLeft)}
            </div>
          )}

          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-100 text-xs font-bold text-slate-700">
            <Users className="w-4 h-4 text-indigo-600" />
            <span>{state.participants.length} {t.presenter.joined}</span>
            <span className="text-slate-400">|</span>
            <span>🇰🇷 {krCount}</span>
            <span>🇮🇳 {inCount}</span>
          </div>

          {setLang && (
            <button
              onClick={() => setLang(lang === 'ko' ? 'en' : 'ko')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-slate-200 bg-white hover:bg-slate-100 text-xs font-extrabold text-slate-700 cursor-pointer transition"
              title="Switch Language"
            >
              <Globe className="w-3.5 h-3.5 text-indigo-600" />
              {lang === 'ko' ? '한국어' : 'EN'}
            </button>
          )}

          {!compact && onGoHome && (
            <button
              onClick={onGoHome}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-slate-200 bg-white hover:bg-slate-100 text-xs font-extrabold text-slate-700 cursor-pointer transition"
              title={t.landing.home}
            >
              <Home className="w-3.5 h-3.5 text-slate-600" />
              <span className="hidden sm:inline">{t.landing.home}</span>
            </button>
          )}
        </div>
      </header>

      {/* Main Slide Area */}
      <main className={`flex-1 w-full max-w-6xl mx-auto px-4 sm:px-8 ${compact ? 'py-5' : 'py-8'} pb-28`}>
        {/* Slide Header */}
        <div className="mb-6 sm:mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-600/10 text-indigo-700 text-xs font-extrabold uppercase tracking-wider mb-2">
            {t.presenter.agendaPrefix}{stageText.agendaNo} · {stageText.title}
          </div>
          <h1 className={`${compact ? 'text-2xl sm:text-3xl' : 'text-3xl sm:text-4xl'} font-extrabold text-slate-900 tracking-tight`}>
            {stageText.prompt}
          </h1>
          <p className="text-slate-500 text-sm sm:text-base mt-1 font-medium">
            {stageText.subtitle}
          </p>
        </div>

        {/* STAGE 2: BRAINSTORMING */}
        {state.stage === 'brainstorming' && (
          <div>
            {visibleCards.length === 0 ? (
              <div className="bg-white/80 border-2 border-dashed border-slate-300 rounded-3xl p-12 text-center">
                <div className="text-4xl mb-3">💡</div>
                <h3 className="text-lg font-bold text-slate-700">{t.presenter.waitingIdeasTitle}</h3>
                <p className="text-sm text-slate-500 mt-1">{t.presenter.waitingIdeasDesc}</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {visibleCards.map((card) => {
                  const cat = CATEGORIES.find((c) => c.id === card.category) || CATEGORIES[0];
                  const catLabel = t.categories[cat.id] || cat.label;
                  const isAlreadyInVote = state.votingOptions.some(
                    (v) => v.label.toLowerCase() === card.text.toLowerCase()
                  );
                  return (
                    <div
                      key={card.id}
                      className={`group relative rounded-2xl border-2 p-5 shadow-sm hover:shadow-md transition animate-pop-in flex flex-col justify-between ${card.color}`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-3">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold border ${cat.badge}`}>
                            <span>{cat.emoji}</span>
                            <span>{catLabel}</span>
                          </span>
                          <span className="text-xs font-bold text-slate-600 flex items-center gap-1">
                            {card.authorCountry === 'IN' ? '🇮🇳' : '🇰🇷'} {card.authorName}
                          </span>
                        </div>
                        <p className="text-lg font-bold text-slate-900 leading-snug">{card.text}</p>
                        <TranslateButton text={card.text} lang={lang} />
                      </div>

                      <div className="flex items-center justify-between mt-4 pt-3 border-t border-black/5">
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-rose-600">
                          <Heart className="w-3.5 h-3.5 fill-rose-500 text-rose-500" />
                          {card.likes}
                        </span>

                        <div className="flex items-center gap-1.5 opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition">
                          <button
                            onClick={() => socket.emit('presenter:set_spotlight', card.id)}
                            title="Spotlight"
                            className="p-1.5 rounded-lg bg-white/90 hover:bg-white text-slate-700 shadow-xs cursor-pointer"
                          >
                            <Maximize2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => socket.emit('presenter:promote_card_to_vote', card.id)}
                            className={`px-2 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 shadow-xs cursor-pointer ${
                              isAlreadyInVote
                                ? 'bg-emerald-600 text-white'
                                : 'bg-white/90 hover:bg-indigo-600 hover:text-white text-indigo-700'
                            }`}
                          >
                            <ArrowRightCircle className="w-3.5 h-3.5" />
                            {isAlreadyInVote ? t.presenter.inVote : t.presenter.toVote}
                          </button>
                          <button
                            onClick={() => socket.emit('presenter:hide_card', card.id)}
                            title="Hide"
                            className="p-1.5 rounded-lg bg-white/90 hover:bg-rose-50 text-rose-600 shadow-xs cursor-pointer"
                          >
                            <EyeOff className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* STAGE 3: VOTING */}
        {state.stage === 'voting' && (
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
              <div className="text-sm font-bold text-slate-500">
                {t.presenter.totalVotes}{' '}
                <span className="text-indigo-600 text-lg font-extrabold">{totalVotes}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => socket.emit('presenter:toggle_hide_results')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
                >
                  {state.votingConfig.hideResults ? (
                    <>
                      <Eye className="w-4 h-4 text-indigo-600" /> {t.presenter.showResults}
                    </>
                  ) : (
                    <>
                      <EyeOff className="w-4 h-4 text-slate-500" /> {t.presenter.hideResults}
                    </>
                  )}
                </button>
                <button
                  onClick={handleAnnounceWinner}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-extrabold shadow-sm cursor-pointer transition"
                >
                  <Trophy className="w-4 h-4" /> {t.presenter.announceWinner}
                </button>
              </div>
            </div>

            <div className="space-y-4">
              {state.votingOptions.map((opt, idx) => {
                const pct = totalVotes > 0 ? Math.round((opt.votes / totalVotes) * 100) : 0;
                const widthPct = state.votingConfig.hideResults
                  ? 0
                  : totalVotes > 0
                  ? Math.max(4, Math.round((opt.votes / maxVotes) * 100))
                  : 0;
                const isWinner = state.votingConfig.winnerId === opt.id;
                const barColor = BAR_COLORS[idx % BAR_COLORS.length];

                return (
                  <div
                    key={opt.id}
                    className={`rounded-2xl p-4 border-2 transition ${
                      isWinner
                        ? 'border-amber-400 bg-amber-50/70 shadow-md'
                        : 'border-slate-100 bg-slate-50/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3 mb-2">
                      <div className="flex items-center gap-2 font-bold text-slate-900 text-base sm:text-lg">
                        {isWinner && <Trophy className="w-5 h-5 text-amber-500 shrink-0" />}
                        <span>{opt.label}</span>
                        {isWinner && (
                          <span className="px-2.5 py-0.5 rounded-full bg-amber-500 text-white text-[11px] font-extrabold uppercase">
                            {t.presenter.selectedBadge}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        {!state.votingConfig.hideResults ? (
                          <span className="text-lg font-extrabold text-slate-800">
                            {opt.votes} <span className="text-xs font-semibold text-slate-500">({pct}%)</span>
                          </span>
                        ) : (
                          <span className="text-xs font-bold text-slate-400 italic">{t.presenter.hiddenLabel}</span>
                        )}
                        <button
                          onClick={() => socket.emit('presenter:remove_voting_option', opt.id)}
                          className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="w-full h-5 bg-slate-200/70 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-700 ease-out ${barColor}`}
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <form onSubmit={handleAddOption} className="mt-6 flex gap-2">
              <input
                type="text"
                value={newOption}
                onChange={(e) => setNewOption(e.target.value)}
                placeholder={t.presenter.addOptionPlaceholder}
                className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold cursor-pointer"
              >
                <Plus className="w-4 h-4" /> {t.presenter.addOptionBtn}
              </button>
            </form>
          </div>
        )}

        {/* STAGE 4: ACTION PLAN */}
        {state.stage === 'action_plan' && (
          <div className="space-y-6">
            {winnerOption && (
              <div className="bg-gradient-to-r from-indigo-600 to-violet-600 text-white rounded-2xl p-5 shadow-md flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-indigo-100">
                    {t.presenter.selectedProblemLabel}
                  </div>
                  <div className="text-xl sm:text-2xl font-extrabold mt-0.5 flex items-center gap-2">
                    <Trophy className="w-6 h-6 text-amber-300" />
                    {winnerOption.label}
                  </div>
                </div>
                <div className="px-4 py-2 rounded-xl bg-white/15 backdrop-blur text-xs font-bold">
                  {state.actionPlans.length} {t.presenter.solutionsProposed}
                </div>
              </div>
            )}

            {state.actionPlans.length === 0 ? (
              <div className="bg-white/80 border-2 border-dashed border-slate-300 rounded-3xl p-12 text-center">
                <div className="text-4xl mb-3">🚀</div>
                <h3 className="text-lg font-bold text-slate-700">{t.presenter.waitingActionTitle}</h3>
                <p className="text-sm text-slate-500 mt-1">{t.presenter.waitingActionDesc}</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {state.actionPlans.map((plan) => (
                  <div
                    key={plan.id}
                    className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm animate-pop-in flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span className="px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-extrabold">
                          {t.presenter.whoLabel} {plan.who}
                        </span>
                        <span className="text-xs font-bold text-slate-600">
                          {plan.authorCountry === 'IN' ? '🇮🇳' : '🇰🇷'} {plan.authorName}
                        </span>
                      </div>
                      <p className="text-lg font-bold text-slate-900 leading-snug">{plan.action}</p>
                      <TranslateButton text={plan.action} lang={lang} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* STAGE 5: CLOSING & GRADUATION */}
        {state.stage === 'closing' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
              <h3 className="text-lg font-extrabold text-slate-900 mb-4 flex items-center gap-2">
                <span>💬</span> {t.presenter.reflectionTitle} ({state.reflections.length})
              </h3>
              {state.reflections.length === 0 ? (
                <p className="text-sm text-slate-500 py-8 text-center">{t.presenter.waitingReflection}</p>
              ) : (
                <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
                  {state.reflections.map((ref) => (
                    <div
                      key={ref.id}
                      className="p-4 rounded-2xl bg-slate-50 border border-slate-100 animate-pop-in flex items-start gap-3"
                    >
                      <div className="text-2xl shrink-0">{ref.mood}</div>
                      <div className="flex-1">
                        <p className="text-sm sm:text-base font-semibold text-slate-800">{ref.message}</p>
                        <TranslateButton text={ref.message} lang={lang} />
                        <div className="text-xs font-bold text-slate-500 mt-1">
                          {ref.authorCountry === 'IN' ? '🇮🇳' : '🇰🇷'} {ref.authorName}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900 mb-2 flex items-center gap-2">
                  <span>🎓</span> {t.presenter.graduationTitle}
                </h3>
                <p className="text-xs text-slate-500 mb-4">{t.presenter.graduationDesc}</p>

                {state.participants.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-4">
                    {state.participants.map((p) => (
                      <button
                        key={p.id}
                        onClick={() => setSelectedCertUser(p)}
                        className={`px-3 py-1.5 rounded-full text-xs font-bold border transition cursor-pointer ${
                          selectedCertUser?.id === p.id
                            ? 'bg-indigo-600 text-white border-indigo-600'
                            : 'bg-slate-50 hover:bg-indigo-50 text-slate-700 border-slate-200'
                        }`}
                      >
                        {p.country === 'IN' ? '🇮🇳' : '🇰🇷'} {p.name}
                      </button>
                    ))}
                  </div>
                )}

                <CertificateCard
                  name={selectedCertUser?.name || (lang === 'ko' ? '한국-인도 친구들' : 'Korea-India Friends')}
                  country={selectedCertUser?.country || 'KR'}
                  compact={true}
                  lang={lang}
                />
              </div>

              <button
                onClick={() =>
                  confetti({
                    particleCount: 140,
                    spread: 90,
                    origin: { y: 0.6 },
                  })
                }
                className="mt-4 w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-rose-500 hover:opacity-95 text-white font-extrabold text-sm shadow-md cursor-pointer flex items-center justify-center gap-2"
              >
                <Sparkles className="w-4 h-4" /> {t.presenter.celebrateBtn}
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Bottom Floating Presenter Control Bar */}
      <footer className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 w-[95%] max-w-4xl bg-slate-900/95 backdrop-blur text-white rounded-2xl shadow-2xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 border border-white/10">
        <div className="flex items-center gap-1.5">
          <button
            disabled={currentStageIndex <= 0}
            onClick={() => socket.emit('presenter:set_stage', STAGES[currentStageIndex - 1].id)}
            className="p-2 rounded-xl hover:bg-white/10 disabled:opacity-30 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-1">
            {STAGES.map((s) => {
              const st = t.stages[s.id];
              return (
                <button
                  key={s.id}
                  onClick={() => socket.emit('presenter:set_stage', s.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                    state.stage === s.id
                      ? 'bg-indigo-500 text-white'
                      : 'text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {st.agendaNo}. {st.shortTitle}
                </button>
              );
            })}
          </div>

          <button
            disabled={currentStageIndex >= STAGES.length - 1}
            onClick={() => socket.emit('presenter:set_stage', STAGES[currentStageIndex + 1].id)}
            className="p-2 rounded-xl hover:bg-white/10 disabled:opacity-30 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          {!state.timer.running ? (
            <button
              onClick={() => socket.emit('presenter:timer_start', 180)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 text-emerald-400" /> {t.presenter.timer3m}
            </button>
          ) : (
            <button
              onClick={() => socket.emit('presenter:timer_stop')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-500/80 hover:bg-rose-500 text-xs font-bold cursor-pointer"
            >
              <Square className="w-3.5 h-3.5" /> {t.presenter.stopTimer}
            </button>
          )}

          <button
            onClick={() => exportConferenceReport(state)}
            title={lang === 'ko' ? '결과 엑셀(CSV) 저장' : 'Save Report (CSV)'}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 text-xs font-bold cursor-pointer"
          >
            <FileDown className="w-3.5 h-3.5" /> {lang === 'ko' ? '결과 저장' : 'Save CSV'}
          </button>

          <button
            onClick={() => socket.emit('presenter:load_sample_data')}
            className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-xs font-bold cursor-pointer"
          >
            {t.presenter.demoData}
          </button>

          <button
            onClick={() => socket.emit('presenter:reset_session')}
            className="p-1.5 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </footer>

      {/* Spotlight Modal */}
      {spotlightCard && (
        <div
          onClick={() => socket.emit('presenter:set_spotlight', null)}
          className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-2xl w-full p-8 shadow-2xl animate-pop-in relative"
          >
            <button
              onClick={() => socket.emit('presenter:set_spotlight', null)}
              className="absolute top-5 right-5 p-2 rounded-full bg-slate-100 hover:bg-slate-200 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="text-sm font-bold text-indigo-600 mb-3">
              {spotlightCard.authorCountry === 'IN' ? '🇮🇳' : '🇰🇷'} {spotlightCard.authorName}
              {t.presenter.spotlightSuffix}
            </div>
            <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 leading-snug">
              &ldquo;{spotlightCard.text}&rdquo;
            </p>
          </div>
        </div>
      )}

      {/* QR Modal */}
      {showQR && (
        <div
          onClick={() => setShowQR(false)}
          className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-sm w-full p-8 text-center shadow-2xl animate-pop-in relative"
          >
            <button
              onClick={() => setShowQR(false)}
              className="absolute top-4 right-4 p-2 rounded-full bg-slate-100 hover:bg-slate-200 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <h3 className="text-xl font-extrabold text-slate-900 mb-1">{t.presenter.qrTitle}</h3>
            <p className="text-xs text-slate-500 mb-5">{t.presenter.qrDesc}</p>
            <div className="inline-block p-4 bg-white rounded-2xl border border-slate-200 shadow-xs mb-4">
              <QRCodeSVG value={studentJoinUrl} size={180} />
            </div>
            <div className="text-xs font-mono bg-slate-100 p-2.5 rounded-xl text-slate-700 break-all mb-2">
              {studentJoinUrl}
            </div>
            <div className="text-sm font-bold text-indigo-600">
              {t.common.roomCode}: {state.roomCode}
            </div>
          </div>
        </div>
      )}
      {/* Floating Emoji Reactions */}
      <div className="fixed bottom-20 right-4 z-40 pointer-events-none">
        {floatingReactions.map((r) => (
          <div
            key={r.id}
            style={{ right: `${r.rightOffset}px` }}
            className="absolute bottom-0 text-3xl sm:text-4xl animate-float-up select-none drop-shadow"
          >
            {r.emoji}
          </div>
        ))}
      </div>
      </div>
    </div>
  );
}
