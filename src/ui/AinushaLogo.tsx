import React from 'react';

interface LogoProps {
  compact?: boolean;
}

/**
 * Brand circular coastal emblem inspired directly by @more_produktovastana Instagram profile badge.
 */
export const AinushaLogo: React.FC<LogoProps> = ({ compact = false }) => {
  return (
    <span className={`ainusha-logo ${compact ? 'ainusha-logo--compact' : ''}`}>
      <svg
        viewBox="0 0 218 54"
        width={compact ? 174 : 210}
        height={compact ? 42 : 52}
        role="img"
        aria-label="Море продуктов — Астана"
      >
        <circle cx="27" cy="27" r="24" fill="#0D2E4C" stroke="#0E7C90" strokeWidth="2.5" />
        {/* Stylized stylized fish wave */}
        <path
          d="M15 27 C20 19, 31 19, 37 27 C31 35, 20 35, 15 27 Z M36 27 L42 22 L42 32 Z"
          fill="#FFFFFF"
        />
        <circle cx="21" cy="25.5" r="1.7" fill="#0D2E4C" />
        <path
          d="M14 38 Q27 34 40 38"
          fill="none"
          stroke="#4ED3E6"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <text
          x="60"
          y="26"
          fill="#0D2E4C"
          fontFamily="'Cormorant Garamond', Georgia, serif"
          fontWeight="700"
          fontSize="19.5"
          letterSpacing="0.02em"
        >
          Море продуктов
        </text>
        <text
          x="60"
          y="42"
          fill="#0E7C90"
          fontFamily="'Manrope', sans-serif"
          fontWeight="700"
          fontSize="10.2"
          letterSpacing="0.09em"
        >
          АСТАНА · БОКЕЙХАНА, 16
        </text>
      </svg>
    </span>
  );
};
