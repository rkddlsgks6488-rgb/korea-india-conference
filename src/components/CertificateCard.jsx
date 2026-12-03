import React, { useRef, useState } from 'react';
import html2canvas from 'html2canvas';
import { Download, Award } from 'lucide-react';
import { TRANSLATIONS } from '../i18n';

export default function CertificateCard({ name = 'Student Name', country = 'KR', compact = false, lang = 'en' }) {
  const certRef = useRef(null);
  const [downloading, setDownloading] = useState(false);
  const t = TRANSLATIONS[lang]?.cert || TRANSLATIONS.en.cert;
  const tc = TRANSLATIONS[lang]?.common || TRANSLATIONS.en.common;

  const handleDownload = async () => {
    if (!certRef.current) return;
    setDownloading(true);
    try {
      const canvas = await html2canvas(certRef.current, {
        scale: 2,
        backgroundColor: '#ffffff',
        useCORS: true,
      });
      const link = document.createElement('a');
      link.download = `Certificate_${name.replace(/\s+/g, '_')}_Dec18.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } catch (err) {
      console.error('Certificate download failed:', err);
    } finally {
      setDownloading(false);
    }
  };

  const flag = country === 'IN' ? `🇮🇳 ${tc.india}` : `🇰🇷 ${tc.korea}`;

  return (
    <div className="flex flex-col items-center gap-3 w-full">
      <div
        ref={certRef}
        style={{
          background: 'linear-gradient(135deg, #fffdf7 0%, #ffffff 55%, #f0f9ff 100%)',
          border: '6px solid #1e3a8a',
          boxShadow: '0 10px 25px rgba(30, 58, 138, 0.12)',
          color: '#0f172a',
        }}
        className={`relative w-full rounded-2xl overflow-hidden ${compact ? 'p-4' : 'p-6 sm:p-8'}`}
      >
        {/* Inner decorative border */}
        <div
          style={{ border: '2px dashed #f59e0b' }}
          className="rounded-xl p-4 sm:p-6 flex flex-col items-center text-center"
        >
          <div className="flex items-center gap-2 mb-2">
            <span className="text-2xl">🇰🇷</span>
            <div
              style={{ backgroundColor: '#1e3a8a', color: '#ffffff' }}
              className="px-3 py-1 rounded-full text-[11px] font-bold tracking-wider uppercase flex items-center gap-1"
            >
              <Award className="w-3.5 h-3.5" />
              {t.badge}
            </div>
            <span className="text-2xl">🇮🇳</span>
          </div>

          <h3
            style={{ color: '#1e3a8a' }}
            className={`${compact ? 'text-lg' : 'text-2xl sm:text-3xl'} font-extrabold tracking-tight mt-1`}
          >
            {t.title}
          </h3>

          <p style={{ color: '#475569' }} className="text-xs sm:text-sm mt-1 font-medium">
            {t.subtitle}
          </p>

          <div
            style={{ backgroundColor: '#f8fafc', borderColor: '#cbd5e1' }}
            className="my-4 px-6 py-3 rounded-xl border w-full max-w-md"
          >
            <div style={{ color: '#64748b' }} className="text-[11px] uppercase tracking-widest font-semibold">
              {t.presentedTo}
            </div>
            <div
              style={{ color: '#0f172a' }}
              className={`${compact ? 'text-xl' : 'text-2xl sm:text-3xl'} font-extrabold mt-0.5`}
            >
              {name}
            </div>
            <div style={{ color: '#334155' }} className="text-xs font-semibold mt-1">
              {flag} {t.repSuffix}
            </div>
          </div>

          <p style={{ color: '#334155' }} className="text-xs sm:text-sm max-w-md leading-relaxed">
            {t.bodyBefore}{' '}
            <strong style={{ color: '#1e3a8a' }}>
              {t.bodyTheme}
            </strong>{' '}
            {t.bodyAfter}
          </p>

          <div className="flex items-center justify-between w-full max-w-md mt-5 pt-3 border-t border-slate-200 text-xs">
            <div className="text-left">
              <div style={{ color: '#64748b' }} className="text-[10px] uppercase">{t.dateLabel}</div>
              <div style={{ color: '#0f172a' }} className="font-bold">{t.dateValue}</div>
            </div>
            <div className="text-right">
              <div style={{ color: '#64748b' }} className="text-[10px] uppercase">{t.programLabel}</div>
              <div style={{ color: '#0f172a' }} className="font-bold">{t.programValue}</div>
            </div>
          </div>
        </div>
      </div>

      {!compact && (
        <button
          onClick={handleDownload}
          disabled={downloading}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-md transition cursor-pointer disabled:opacity-60"
        >
          <Download className="w-4 h-4" />
          {downloading ? t.downloadingBtn : t.downloadBtn}
        </button>
      )}
    </div>
  );
}
