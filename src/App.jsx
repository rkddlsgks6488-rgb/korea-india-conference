import React, { useEffect, useState } from 'react';
import { Monitor, Smartphone, Columns2, Globe2, Globe } from 'lucide-react';
import PresenterView from './components/PresenterView';
import StudentView from './components/StudentView';
import CountryFlag from './components/CountryFlag';
import { TRANSLATIONS } from './i18n';
import { syncClient as socket } from './syncClient';
import bgImage from './assets/bg-conference.jpg';

export default function App() {
  const [mode, setMode] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    const m = params.get('mode');
    if (m === 'student' || m === 'presenter' || m === 'split') return m;
    return 'landing';
  });

  const [lang, setLang] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    const l = params.get('lang');
    if (l === 'en' || l === 'ko') return l;
    return 'ko';
  });

  const [state, setState] = useState(null);
  const [connected, setConnected] = useState(false);

  const t = TRANSLATIONS[lang] || TRANSLATIONS.ko;

  useEffect(() => {
    if (mode === 'presenter' || mode === 'split') {
      socket.enableHost();
    }
  }, [mode]);

  useEffect(() => {
    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));
    socket.on('state_update', (newState) => {
      setState(newState);
    });
    socket.on('timer_tick', (timer) => {
      setState((prev) => (prev ? { ...prev, timer } : prev));
    });

    return () => {
      socket.off('connect');
      socket.off('disconnect');
      socket.off('state_update');
      socket.off('timer_tick');
    };
  }, []);

  const handleGoHome = () => {
    setMode('landing');
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('mode');
      window.history.replaceState({}, '', url.toString());
    } catch {
      // ignore
    }
  };

  if (!state) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-600 font-bold text-sm">
        {t.common.connecting}
      </div>
    );
  }

  if (mode === 'presenter') {
    return <PresenterView state={state} socket={socket} lang={lang} setLang={setLang} onGoHome={handleGoHome} />;
  }

  if (mode === 'student') {
    return <StudentView state={state} socket={socket} lang={lang} setLang={setLang} onGoHome={handleGoHome} />;
  }

  if (mode === 'split') {
    return (
      <div className="h-screen flex flex-col overflow-hidden bg-slate-200">
        <div className="bg-slate-900 text-white px-4 py-2 flex items-center justify-between text-xs shrink-0">
          <div className="flex items-center gap-2 font-bold">
            <Columns2 className="w-4 h-4 text-indigo-400" />
            <span>{t.landing.splitHeader}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setLang(lang === 'ko' ? 'en' : 'ko')}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-indigo-600 hover:bg-indigo-500 cursor-pointer font-bold"
            >
              <Globe className="w-3.5 h-3.5" />
              {lang === 'ko' ? '한국어 → EN' : 'EN → 한국어'}
            </button>
            <button
              onClick={() => setMode('presenter')}
              className="px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 cursor-pointer font-semibold"
            >
              {t.landing.fullPresenter}
            </button>
            <button
              onClick={() => setMode('landing')}
              className="px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 cursor-pointer font-semibold"
            >
              {t.landing.home}
            </button>
          </div>
        </div>
        <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
          <div className="flex-1 overflow-y-auto border-r border-slate-300">
            <PresenterView state={state} socket={socket} compact={true} lang={lang} />
          </div>
          <div className="w-full lg:w-[390px] h-[45vh] lg:h-auto bg-slate-100 border-t lg:border-t-0 border-slate-300 shrink-0 overflow-hidden">
            <StudentView state={state} socket={socket} embedded={true} lang={lang} />
          </div>
        </div>
      </div>
    );
  }

  // Landing screen
  return (
    <div
      className="min-h-screen bg-cover bg-center bg-no-repeat flex items-center justify-center p-4 relative"
      style={{ backgroundImage: `url(${bgImage})` }}
    >
      <div className="absolute inset-0 bg-slate-900/20 backdrop-blur-[2px]" />
      <div className="max-w-3xl w-full bg-white/92 backdrop-blur-md rounded-3xl border border-white/60 shadow-2xl p-6 sm:p-10 text-center relative z-10">
        {/* Language Toggle */}
        <div className="flex justify-end mb-2">
          <div className="inline-flex rounded-full bg-slate-100 p-1 border border-slate-200">
            <button
              onClick={() => setLang('ko')}
              className={`px-3 py-1 rounded-full text-xs font-extrabold cursor-pointer transition inline-flex items-center gap-1.5 ${
                lang === 'ko' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600'
              }`}
            >
              <CountryFlag code="KR" className="w-4 h-3" /> 한국어
            </button>
            <button
              onClick={() => setLang('en')}
              className={`px-3 py-1 rounded-full text-xs font-extrabold cursor-pointer transition inline-flex items-center gap-1.5 ${
                lang === 'en' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600'
              }`}
            >
              <CountryFlag code="US" className="w-4 h-3" /> English
            </button>
          </div>
        </div>

        <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-700 text-xs font-extrabold tracking-wide mb-4">
          <CountryFlag code="KR" className="w-4 h-3" />
          <span>{t.common.sessionBadge}</span>
          <CountryFlag code="IN" className="w-4 h-3" />
        </div>

        <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight bg-gradient-to-r from-indigo-700 via-violet-600 to-amber-600 bg-clip-text text-transparent pb-1">
          {t.landing.title}
        </h1>
        <p className="text-slate-600 font-medium mt-2 text-sm sm:text-base">{t.landing.subtitle}</p>

        <div className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600">
          <span className={`w-2 h-2 rounded-full ${connected ? 'bg-emerald-500' : 'bg-rose-500'}`} />
          {connected ? t.landing.connected : t.landing.connecting}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-8 text-left">
          <button
            onClick={() => setMode('split')}
            className="group p-5 rounded-2xl border-2 border-indigo-600 bg-indigo-50/50 hover:bg-indigo-50 transition cursor-pointer flex flex-col justify-between"
          >
            <div>
              <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center mb-3">
                <Columns2 className="w-5 h-5" />
              </div>
              <div className="text-xs font-extrabold text-indigo-600 uppercase mb-1">{t.landing.recTag}</div>
              <h3 className="font-extrabold text-slate-900 text-lg">{t.landing.splitTitle}</h3>
              <p className="text-xs text-slate-600 mt-1">{t.landing.splitDesc}</p>
            </div>
            <div className="mt-4 text-xs font-extrabold text-indigo-700">{t.landing.splitBtn}</div>
          </button>

          <button
            onClick={() => setMode('presenter')}
            className="group p-5 rounded-2xl border-2 border-slate-200 hover:border-slate-900 bg-white transition cursor-pointer flex flex-col justify-between"
          >
            <div>
              <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center mb-3">
                <Monitor className="w-5 h-5" />
              </div>
              <div className="text-xs font-extrabold text-slate-400 uppercase mb-1">{t.landing.presenterTag}</div>
              <h3 className="font-extrabold text-slate-900 text-lg">{t.landing.presenterTitle}</h3>
              <p className="text-xs text-slate-600 mt-1">{t.landing.presenterDesc}</p>
            </div>
            <div className="mt-4 text-xs font-extrabold text-slate-800">{t.landing.presenterBtn}</div>
          </button>

          <button
            onClick={() => setMode('student')}
            className="group p-5 rounded-2xl border-2 border-slate-200 hover:border-amber-500 bg-white transition cursor-pointer flex flex-col justify-between"
          >
            <div>
              <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center mb-3">
                <Smartphone className="w-5 h-5" />
              </div>
              <div className="text-xs font-extrabold text-amber-600 uppercase mb-1">{t.landing.studentTag}</div>
              <h3 className="font-extrabold text-slate-900 text-lg">{t.landing.studentTitle}</h3>
              <p className="text-xs text-slate-600 mt-1">{t.landing.studentDesc}</p>
            </div>
            <div className="mt-4 text-xs font-extrabold text-amber-600">{t.landing.studentBtn}</div>
          </button>
        </div>

        <div className="mt-7 pt-4 border-t border-slate-200/70 text-xs font-bold text-slate-500">
          {lang === 'ko' ? '출처: 하모쌤' : 'Created by 하모쌤'}
        </div>
      </div>
    </div>
  );
}
