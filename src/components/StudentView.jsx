import React, { useState } from 'react';
import { Send, Heart, CheckCircle2, Sparkles, Trophy, Globe, Home } from 'lucide-react';
import { STAGES, CATEGORIES, REFLECTION_MOODS } from '../constants';
import { TRANSLATIONS } from '../i18n';
import CertificateCard from './CertificateCard';
import TranslateButton from './TranslateButton';

export default function StudentView({ state, socket, embedded = false, lang = 'ko', setLang, onGoHome }) {
  const [joined, setJoined] = useState(false);
  const [name, setName] = useState('');
  const [country, setCountry] = useState('KR');
  const [roomCode, setRoomCode] = useState('1812');

  const t = TRANSLATIONS[lang] || TRANSLATIONS.en;

  const [issueText, setIssueText] = useState('');
  const [issueCategory, setIssueCategory] = useState('environment');
  const [whoText, setWhoText] = useState(t.quickChips.who[0]);
  const [actionText, setActionText] = useState('');
  const [reflectionText, setReflectionText] = useState('');
  const [reflectionMood, setReflectionMood] = useState('🤝');
  const [submittedNotice, setSubmittedNotice] = useState('');

  const [voterId] = useState(() => 'stu_' + Math.random().toString(36).slice(2, 9));

  const currentStageMeta = STAGES.find((s) => s.id === state.stage) || STAGES[0];
  const stageText = t.stages[currentStageMeta.id] || t.stages.brainstorming;

  const notify = (msg) => {
    setSubmittedNotice(msg);
    setTimeout(() => setSubmittedNotice(''), 2200);
  };

  const handleJoin = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    socket.emit('join_room', { name: name.trim(), country, role: 'student' });
    setJoined(true);
  };

  const handleSendIssue = (e) => {
    e.preventDefault();
    if (!issueText.trim()) return;
    socket.emit('student:add_brainstorm', {
      text: issueText,
      category: issueCategory,
      authorName: name,
      authorCountry: country,
    });
    setIssueText('');
    notify(t.student.ideaSentNotice);
  };

  const handleSendActionPlan = (e) => {
    e.preventDefault();
    if (!actionText.trim()) return;
    socket.emit('student:add_action_plan', {
      who: whoText,
      action: actionText,
      authorName: name,
      authorCountry: country,
    });
    setActionText('');
    notify(t.student.actionSentNotice);
  };

  const handleSendReflection = (e) => {
    e.preventDefault();
    if (!reflectionText.trim()) return;
    socket.emit('student:add_reflection', {
      message: reflectionText,
      mood: reflectionMood,
      authorName: name,
      authorCountry: country,
    });
    setReflectionText('');
    notify(t.student.reflectionSentNotice);
  };

  const myVoteCount = state.votingOptions.reduce(
    (acc, opt) => acc + (opt.voters.includes(voterId) ? 1 : 0),
    0
  );

  const winnerOption =
    state.votingOptions.find((v) => v.id === state.votingConfig.winnerId) ||
    [...state.votingOptions].sort((a, b) => b.votes - a.votes)[0];

  if (!joined) {
    return (
      <div className={`${embedded ? 'h-full' : 'min-h-screen'} bg-slate-50 flex items-center justify-center p-4 relative`}>
        {!embedded && (
          <div className="absolute top-4 right-4 flex items-center gap-2">
            {onGoHome && (
              <button
                onClick={onGoHome}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-slate-200 bg-white hover:bg-slate-100 text-xs font-extrabold text-slate-700 cursor-pointer"
              >
                <Home className="w-3.5 h-3.5 text-slate-600" />
                {t.landing.home}
              </button>
            )}
            {setLang && (
              <button
                onClick={() => setLang(lang === 'ko' ? 'en' : 'ko')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-slate-200 bg-white hover:bg-slate-100 text-xs font-extrabold text-slate-700 cursor-pointer"
              >
                <Globe className="w-3.5 h-3.5 text-indigo-600" />
                {lang === 'ko' ? '한국어' : 'EN'}
              </button>
            )}
          </div>
        )}

        <form
          onSubmit={handleJoin}
          className="bg-white rounded-3xl border border-slate-200 shadow-lg p-6 sm:p-8 w-full max-w-md space-y-5"
        >
          <div className="text-center">
            <div className="text-3xl mb-2">🇰🇷 🤝 🇮🇳</div>
            <h2 className="text-2xl font-extrabold text-slate-900">{t.student.joinTitle}</h2>
            <p className="text-xs text-slate-500 mt-1">{t.student.joinSubtitle}</p>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1.5">{t.student.roomCodeLabel}</label>
            <input
              type="text"
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 font-extrabold text-center tracking-widest text-indigo-700 bg-indigo-50/40"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1.5">{t.student.nameLabel}</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t.student.namePlaceholder}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1.5">{t.student.countryLabel}</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setCountry('KR')}
                className={`py-3 rounded-xl border-2 font-bold text-sm flex items-center justify-center gap-2 cursor-pointer transition ${
                  country === 'KR'
                    ? 'border-indigo-600 bg-indigo-50 text-indigo-800'
                    : 'border-slate-200 text-slate-600'
                }`}
              >
                <span className="text-xl">🇰🇷</span> {t.common.korea}
              </button>
              <button
                type="button"
                onClick={() => setCountry('IN')}
                className={`py-3 rounded-xl border-2 font-bold text-sm flex items-center justify-center gap-2 cursor-pointer transition ${
                  country === 'IN'
                    ? 'border-amber-500 bg-amber-50 text-amber-800'
                    : 'border-slate-200 text-slate-600'
                }`}
              >
                <span className="text-xl">🇮🇳</span> {t.common.india}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-sm shadow-md cursor-pointer transition"
          >
            {t.student.enterBtn}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className={`${embedded ? 'h-full overflow-y-auto' : 'min-h-screen'} bg-slate-50 flex flex-col`}>
      {/* Student Top Header */}
      <header className="bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-2">
          <span className="text-lg">{country === 'IN' ? '🇮🇳' : '🇰🇷'}</span>
          <span className="font-extrabold text-sm text-slate-900">{name}</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="px-2.5 py-1 rounded-full bg-indigo-100 text-indigo-800 text-[11px] font-extrabold">
            #{stageText.agendaNo} {stageText.shortTitle}
          </div>
          {setLang && !embedded && (
            <button
              onClick={() => setLang(lang === 'ko' ? 'en' : 'ko')}
              className="px-2 py-1 rounded-full border border-slate-200 text-[11px] font-bold text-slate-600 cursor-pointer"
            >
              {lang === 'ko' ? 'EN' : '한국어'}
            </button>
          )}
          {!embedded && onGoHome && (
            <button
              onClick={onGoHome}
              className="p-1.5 rounded-full border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
              title={t.landing.home}
            >
              <Home className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </header>

      <div className="flex-1 p-4 max-w-lg mx-auto w-full space-y-5 pb-12">
        {/* Live Emoji Reaction Bar */}
        <div className="bg-white rounded-2xl border border-slate-200 px-3 py-2 flex items-center justify-between shadow-xs">
          <span className="text-[11px] font-bold text-slate-500">
            {lang === 'ko' ? '실시간 반응 보내기' : 'Live Reaction'}
          </span>
          <div className="flex items-center gap-1.5">
            {['👏', '❤️', '🎉', '🙋'].map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => socket.emit('student:reaction', { emoji })}
                className="w-8 h-8 rounded-xl bg-slate-50 hover:bg-indigo-50 active:scale-90 border border-slate-200 text-base flex items-center justify-center cursor-pointer transition"
              >
                {emoji}
              </button>
            ))}
          </div>
        </div>

        {submittedNotice && (
          <div className="px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-2 shadow-md animate-pop-in">
            <Sparkles className="w-4 h-4" />
            {submittedNotice}
          </div>
        )}

        {/* STAGE 2: BRAINSTORMING */}
        {state.stage === 'brainstorming' && (
          <div className="space-y-5">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-4">
              <h2 className="font-extrabold text-base text-slate-900">{stageText.prompt}</h2>

              <div className="flex flex-wrap gap-1.5">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setIssueCategory(cat.id)}
                    className={`px-2.5 py-1 rounded-full text-xs font-bold border cursor-pointer transition ${
                      issueCategory === cat.id
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-slate-50 text-slate-600 border-slate-200'
                    }`}
                  >
                    {cat.emoji} {t.categories[cat.id] || cat.label}
                  </button>
                ))}
              </div>

              <form onSubmit={handleSendIssue} className="space-y-3">
                <textarea
                  rows={2}
                  value={issueText}
                  onChange={(e) => setIssueText(e.target.value)}
                  placeholder={t.student.ideaPlaceholder}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Send className="w-4 h-4" /> {t.student.sendIdeaBtn}
                </button>
              </form>

              <div>
                <div className="text-[11px] font-bold text-slate-400 uppercase mb-1.5">
                  {t.student.quickIdeasLabel}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {t.quickChips.issues.map((chip, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => {
                        setIssueText(chip.text);
                        setIssueCategory(chip.category);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[11px] font-semibold cursor-pointer text-left"
                    >
                      + {chip.text}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="text-xs font-extrabold text-slate-500 uppercase">
                {t.student.friendsIdeasLabel} ({state.brainstormCards.filter((c) => !c.hidden).length})
              </div>
              {state.brainstormCards
                .filter((c) => !c.hidden)
                .map((card) => (
                  <div
                    key={card.id}
                    className="bg-white rounded-xl border border-slate-200 p-3.5 flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="text-[11px] font-bold text-slate-500 mb-0.5">
                        {card.authorCountry === 'IN' ? '🇮🇳' : '🇰🇷'} {card.authorName}
                      </div>
                      <div className="text-sm font-bold text-slate-800">{card.text}</div>
                      <TranslateButton text={card.text} lang={lang} />
                    </div>
                    <button
                      onClick={() => socket.emit('student:like_card', card.id)}
                      className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-bold cursor-pointer"
                    >
                      <Heart className="w-3.5 h-3.5 fill-rose-500" />
                      {card.likes}
                    </button>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* STAGE 3: VOTING */}
        {state.stage === 'voting' && (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
              <div className="flex items-center justify-between mb-1">
                <h2 className="font-extrabold text-base text-slate-900">{t.student.voteTitle}</h2>
                <span className="px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-700 text-xs font-extrabold">
                  {myVoteCount} / {state.votingConfig.maxVotesPerStudent} {t.student.votesUsed}
                </span>
              </div>
              <p className="text-xs text-slate-500">{t.student.voteHelp}</p>
            </div>

            <div className="space-y-2.5">
              {state.votingOptions.map((opt) => {
                const isSelected = opt.voters.includes(voterId);
                return (
                  <button
                    key={opt.id}
                    onClick={() => socket.emit('student:cast_vote', { optionId: opt.id, voterId })}
                    className={`w-full text-left p-4 rounded-2xl border-2 transition flex items-center justify-between gap-3 cursor-pointer ${
                      isSelected
                        ? 'border-indigo-600 bg-indigo-50 shadow-sm'
                        : 'border-slate-200 bg-white hover:border-indigo-300'
                    }`}
                  >
                    <span className="font-bold text-sm sm:text-base text-slate-900">{opt.label}</span>
                    <CheckCircle2
                      className={`w-6 h-6 shrink-0 ${
                        isSelected ? 'text-indigo-600 fill-indigo-100' : 'text-slate-300'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* STAGE 4: ACTION PLAN */}
        {state.stage === 'action_plan' && (
          <div className="space-y-4">
            {winnerOption && (
              <div className="bg-indigo-600 text-white rounded-2xl p-4 shadow-sm">
                <div className="text-[11px] font-bold uppercase text-indigo-200 flex items-center gap-1">
                  <Trophy className="w-3.5 h-3.5 text-amber-300" /> {t.student.selectedIssueLabel}
                </div>
                <div className="font-extrabold text-base mt-0.5">{winnerOption.label}</div>
              </div>
            )}

            <form
              onSubmit={handleSendActionPlan}
              className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3"
            >
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1.5">{t.student.whoQuestion}</label>
                <div className="flex flex-wrap gap-1.5">
                  {t.quickChips.who.map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => setWhoText(w)}
                      className={`px-2.5 py-1 rounded-full text-xs font-bold border cursor-pointer ${
                        whoText === w
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-slate-50 text-slate-600 border-slate-200'
                      }`}
                    >
                      {w}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1.5">{t.student.actionQuestion}</label>
                <textarea
                  rows={2}
                  value={actionText}
                  onChange={(e) => setActionText(e.target.value)}
                  placeholder={t.student.actionPlaceholder}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Send className="w-4 h-4" /> {t.student.submitActionBtn}
              </button>

              <div className="flex flex-wrap gap-1.5 pt-1">
                {t.quickChips.actions.map((chip, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setActionText(chip)}
                    className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-[11px] font-semibold cursor-pointer text-left"
                  >
                    + {chip}
                  </button>
                ))}
              </div>
            </form>
          </div>
        )}

        {/* STAGE 5: CLOSING & CERTIFICATE */}
        {state.stage === 'closing' && (
          <div className="space-y-5">
            <form
              onSubmit={handleSendReflection}
              className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3"
            >
              <h2 className="font-extrabold text-base text-slate-900">{t.student.reflectionTitle}</h2>
              <div className="flex gap-2">
                {REFLECTION_MOODS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setReflectionMood(m)}
                    className={`w-9 h-9 rounded-xl text-lg flex items-center justify-center border cursor-pointer ${
                      reflectionMood === m ? 'border-indigo-600 bg-indigo-50' : 'border-slate-200'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
              <textarea
                rows={2}
                value={reflectionText}
                onChange={(e) => setReflectionText(e.target.value)}
                placeholder={t.student.reflectionPlaceholder}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm cursor-pointer"
              >
                {t.student.postReflectionBtn}
              </button>
            </form>

            <div className="space-y-2">
              <div className="text-xs font-extrabold text-slate-500 uppercase text-center">
                {t.student.yourCertLabel}
              </div>
              <CertificateCard name={name} country={country} lang={lang} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
