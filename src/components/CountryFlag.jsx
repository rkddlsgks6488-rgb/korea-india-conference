import React from 'react';

export default function CountryFlag({ code = 'KR', className = 'w-5 h-3.5' }) {
  if (code === 'IN') {
    return (
      <svg viewBox="0 0 36 24" className={`${className} rounded-[3px] shadow-xs inline-block shrink-0`} aria-label="India">
        <rect width="36" height="8" y="0" fill="#FF9933" />
        <rect width="36" height="8" y="8" fill="#FFFFFF" />
        <rect width="36" height="8" y="16" fill="#138808" />
        <circle cx="18" cy="12" r="3" fill="none" stroke="#000080" strokeWidth="0.9" />
        <circle cx="18" cy="12" r="0.8" fill="#000080" />
      </svg>
    );
  }

  if (code === 'US' || code === 'EN') {
    return (
      <svg viewBox="0 0 36 24" className={`${className} rounded-[3px] shadow-xs inline-block shrink-0`} aria-label="English">
        <rect width="36" height="24" fill="#B22234" />
        <rect width="36" height="2.4" y="2.4" fill="#FFFFFF" />
        <rect width="36" height="2.4" y="7.2" fill="#FFFFFF" />
        <rect width="36" height="2.4" y="12" fill="#FFFFFF" />
        <rect width="36" height="2.4" y="16.8" fill="#FFFFFF" />
        <rect width="36" height="2.4" y="21.6" fill="#FFFFFF" />
        <rect width="16" height="13" fill="#3C3B6E" />
      </svg>
    );
  }

  // KR
  return (
    <svg viewBox="0 0 36 24" className={`${className} rounded-[3px] shadow-xs inline-block shrink-0 border border-slate-200`} aria-label="Korea">
      <rect width="36" height="24" fill="#FFFFFF" />
      <g transform="translate(18,12) rotate(-33)">
        <path d="M-5,0 A5,5 0 0,1 5,0 Z" fill="#CD2E3A" />
        <path d="M-5,0 A5,5 0 0,0 5,0 Z" fill="#0047A0" />
        <circle cx="-2.5" cy="0" r="2.5" fill="#CD2E3A" />
        <circle cx="2.5" cy="0" r="2.5" fill="#0047A0" />
      </g>
      <g fill="#111827">
        <rect x="6" y="4.5" width="4.5" height="1" transform="rotate(-33 8 5)" />
        <rect x="6" y="6.2" width="4.5" height="1" transform="rotate(-33 8 6.7)" />
        <rect x="25.5" y="17" width="4.5" height="1" transform="rotate(-33 27.5 17.5)" />
        <rect x="25.5" y="18.7" width="4.5" height="1" transform="rotate(-33 27.5 19.2)" />
      </g>
    </svg>
  );
}
