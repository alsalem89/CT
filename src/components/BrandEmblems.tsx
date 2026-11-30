import React from 'react';

export function GoogleFourColorBar({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`grid grid-cols-4 w-full h-1 ${className}`}
    >
      <span className="bg-[#4285F4]" />
      <span className="bg-[#EA4335]" />
      <span className="bg-[#FBBC05]" />
      <span className="bg-[#34A853]" />
    </div>
  );
}

export function GoogleColorMark({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      aria-hidden="true"
    >
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

export function MinistryOfEducationLogo({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className="inline-flex items-center gap-2.5 shrink-0"
      aria-label="شعار وزارة التربية - دولة الكويت"
    >
      <svg
        viewBox="0 0 64 64"
        className={compact ? 'w-9 h-9 shrink-0' : 'w-11 h-11 shrink-0'}
        role="img"
        aria-label="شعار وزارة التربية"
      >
        {/* Outer gold ceremonial ring */}
        <circle cx="32" cy="32" r="29" fill="#FFFFFF" stroke="#C69214" strokeWidth="2.2" />
        <circle cx="32" cy="32" r="25.5" fill="none" stroke="#0B1F3A" strokeWidth="1" strokeDasharray="2 1.5" />

        {/* Kuwaiti green laurel arcs */}
        <path
          d="M14 39C11 31 13 21 20 15"
          fill="none"
          stroke="#34A853"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M50 39C53 31 51 21 44 15"
          fill="none"
          stroke="#34A853"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M19 46C24 49.5 40 49.5 45 46"
          fill="none"
          stroke="#C69214"
          strokeWidth="2.2"
          strokeLinecap="round"
        />

        {/* Knowledge torch / rising sun rays */}
        <path
          d="M32 11L35.2 19.5C35.8 21.1 34.6 23 32 23C29.4 23 28.2 21.1 28.8 19.5L32 11Z"
          fill="#EA4335"
        />
        <path
          d="M32 14.5L33.7 19.3C34 20.1 33.3 21 32 21C30.7 21 30 20.1 30.3 19.3L32 14.5Z"
          fill="#FBBC05"
        />

        {/* Open book emblem */}
        <path
          d="M17 26.5C22.5 24.5 28 25.5 32 28.5C36 25.5 41.5 24.5 47 26.5V41.5C41.5 39.5 36 40.5 32 43C28 40.5 22.5 39.5 17 41.5V26.5Z"
          fill="#0B1F3A"
        />
        <path
          d="M19.5 28.2C24 26.8 28.4 27.6 31.3 30V40.3C28.2 38.4 24 37.8 19.5 39.1V28.2Z"
          fill="#FFFFFF"
        />
        <path
          d="M44.5 28.2C40 26.8 35.6 27.6 32.7 30V40.3C35.8 38.4 40 37.8 44.5 39.1V28.2Z"
          fill="#FFFFFF"
        />
        <line x1="22" y1="32" x2="29" y2="33" stroke="#4285F4" strokeWidth="1.3" strokeLinecap="round" />
        <line x1="22" y1="35.5" x2="29" y2="36.3" stroke="#0B1F3A" strokeWidth="1.2" strokeLinecap="round" />
        <line x1="35" y1="33" x2="42" y2="32" stroke="#4285F4" strokeWidth="1.3" strokeLinecap="round" />
        <line x1="35" y1="36.3" x2="42" y2="35.5" stroke="#0B1F3A" strokeWidth="1.2" strokeLinecap="round" />
      </svg>

      <div className="leading-tight">
        <div
          className={`font-extrabold text-[#0B1F3A] ${
            compact ? 'text-xs' : 'text-sm'
          }`}
        >
          وزارة التربية
        </div>
        <div
          className={`text-slate-500 font-medium ${
            compact ? 'text-[10px]' : 'text-[11px]'
          }`}
        >
          دولة الكويت
        </div>
      </div>
    </div>
  );
}

export function GegLogo({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className="inline-flex items-center gap-2.5 shrink-0"
      aria-label="شعار مجموعات معلمي Google - GEG"
    >
      <svg
        viewBox="0 0 64 64"
        className={compact ? 'w-9 h-9 shrink-0' : 'w-11 h-11 shrink-0'}
        role="img"
        aria-label="شعار GEG"
      >
        {/* Clean GEG 4-color interconnected educator emblem */}
        <rect
          x="3"
          y="3"
          width="58"
          height="58"
          rx="14"
          fill="#FFFFFF"
          stroke="#E2E8F0"
          strokeWidth="2"
        />
        {/* Blue upper-left arc/node */}
        <path
          d="M18 30C18 22.268 24.268 16 32 16C35.8 16 39.2 17.5 41.7 20L36.8 24.9C35.5 23.7 33.8 23 32 23C28.134 23 25 26.134 25 30H18Z"
          fill="#4285F4"
        />
        {/* Red top-right accent */}
        <path
          d="M44.8 22.5L39.6 26.5C40.5 27.9 41 29.5 41 31.2H48C48 28 46.8 24.9 44.8 22.5Z"
          fill="#EA4335"
        />
        {/* Yellow bottom-left curve */}
        <path
          d="M18 32C18 39.732 24.268 46 32 46L32 39C28.134 39 25 35.866 25 32H18Z"
          fill="#FBBC05"
        />
        {/* Green bottom-right educator crossbar */}
        <path
          d="M32 39V46C39.732 46 46 39.732 46 32V29.5H32V35.5H39C37.9 37.6 35.2 39 32 39Z"
          fill="#34A853"
        />
      </svg>

      <div className="leading-tight">
        <div
          dir="ltr"
          className={`font-extrabold tracking-tight flex items-center gap-0.5 ${
            compact ? 'text-xs' : 'text-sm'
          }`}
        >
          <span className="text-[#4285F4]">G</span>
          <span className="text-[#EA4335]">E</span>
          <span className="text-[#34A853]">G</span>
          <span className="text-[#0B1F3A] ms-1">Kuwait</span>
        </div>
        <div
          className={`text-slate-500 font-medium ${
            compact ? 'text-[10px]' : 'text-[11px]'
          }`}
        >
          مجموعات معلمي Google
        </div>
      </div>
    </div>
  );
}
