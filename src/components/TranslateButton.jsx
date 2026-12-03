import React, { useState } from 'react';
import { Languages } from 'lucide-react';
import { translateText } from '../utils/translate';

export default function TranslateButton({ text, lang = 'ko' }) {
  const [translated, setTranslated] = useState(null);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);

  const handleToggle = async (e) => {
    e.stopPropagation();
    if (translated) {
      setOpen((prev) => !prev);
      return;
    }
    setLoading(true);
    try {
      // If text has Korean, translate to English; otherwise translate to Korean
      const hasKorean = /[ㄱ-ㅎ|ㅏ-ㅣ|가-힣]/.test(text);
      const target = hasKorean ? 'en' : 'ko';
      const result = await translateText(text, target);
      setTranslated(result);
      setOpen(true);
    } catch {
      setTranslated(lang === 'ko' ? '번역을 불러오지 못했습니다.' : 'Translation failed.');
      setOpen(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mt-2">
      <button
        type="button"
        onClick={handleToggle}
        disabled={loading}
        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-black/5 hover:bg-black/10 text-[11px] font-bold text-slate-600 cursor-pointer transition"
      >
        <Languages className="w-3 h-3" />
        {loading ? '...' : open ? (lang === 'ko' ? '번역 접기' : 'Hide') : lang === 'ko' ? '번역 보기' : 'Translate'}
      </button>
      {open && translated && (
        <div className="mt-1.5 px-2.5 py-1.5 rounded-lg bg-white/80 border border-slate-200/80 text-xs font-semibold text-slate-700 leading-snug">
          {translated}
        </div>
      )}
    </div>
  );
}
