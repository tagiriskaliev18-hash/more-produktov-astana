import React from 'react';
import { SHOP_INFO } from '../data/products';

interface LogoProps {
  compact?: boolean;
}

/**
 * Official @more_produktovastana circular store emblem extracted from Instagram.
 */
export const AinushaLogo: React.FC<LogoProps> = ({ compact = false }) => {
  const base = import.meta.env.BASE_URL || './';
  const size = compact ? 44 : 52;

  return (
    <span className={`ainusha-logo ${compact ? 'ainusha-logo--compact' : ''}`}>
      <img
        src={`${base}images/logo.png`}
        alt={`${SHOP_INFO.brandName} — логотип ${SHOP_INFO.handle}`}
        width={size}
        height={size}
        className="brand-logo-img"
      />
      <span className="brand-logo-text">
        <span className="brand-logo-title">{SHOP_INFO.brandName}</span>
        <span className="brand-logo-sub">АСТАНА · БОКЕЙХАНА, 16</span>
      </span>
    </span>
  );
};
