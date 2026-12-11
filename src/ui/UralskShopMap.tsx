import React from 'react';
import { ExternalLink, Navigation } from 'lucide-react';
import { SHOP_INFO } from '../data/products';

/**
 * Custom Left-Bank Astana district map centered on ул. Алихан Бокейхан, 16 (ЖК Asylym Prime, Гастроном №1)
 * with verified nearby landmarks along пр. Мәңгілік Ел and the Triumphal Arch.
 */
export const UralskShopMap: React.FC = () => {
  return (
    <div className="map-wrapper" aria-label="Карта расположения магазина Море продуктов в Астане">
      <svg
        className="uralsk-map-svg"
        viewBox="0 0 720 520"
        role="img"
        aria-label="Карта Астаны: ул. Алихан Бокейхан, 16 (ЖК Asylym Prime) и ориентиры рядом"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <pattern id="astanaGrid" width="48" height="48" patternUnits="userSpaceOnUse">
            <path d="M 48 0 L 0 0 0 48" fill="none" stroke="rgba(13, 46, 76, 0.06)" strokeWidth="1" />
          </pattern>
          <filter id="pinShadowAstana" x="-40%" y="-40%" width="180%" height="180%">
            <feDropShadow dx="0" dy="8" stdDeviation="8" floodColor="#0D2E4C" floodOpacity="0.32" />
          </filter>
        </defs>

        <rect width="720" height="520" fill="#EDF4F8" />
        <rect width="720" height="520" fill="url(#astanaGrid)" />

        {/* Parks & Squares */}
        <rect x="34" y="42" width="166" height="122" rx="22" fill="#D5EBDC" />
        <rect x="492" y="346" width="188" height="118" rx="20" fill="#D5EBDC" />
        <rect x="228" y="190" width="234" height="148" rx="18" fill="#E2ECF2" />

        {/* Streets */}
        <path d="M -20 144 L 740 132" fill="none" stroke="#FFFFFF" strokeWidth="18" strokeLinecap="round" />
        <path d="M -20 356 L 740 342" fill="none" stroke="#FFFFFF" strokeWidth="16" strokeLinecap="round" />
        <path d="M 206 -20 L 214 540" fill="none" stroke="#FFFFFF" strokeWidth="18" />

        {/* Major Avenue: пр. Мәңгілік Ел */}
        <path d="M 550 -20 Q 544 260 554 540" fill="none" stroke="#D9E7F2" strokeWidth="30" />
        <path d="M 550 -20 Q 544 260 554 540" fill="none" stroke="#FFFFFF" strokeWidth="22" />
        <path d="M 550 -20 Q 544 260 554 540" fill="none" stroke="#8FB2CD" strokeWidth="1.5" strokeDasharray="10 8" />

        {/* Approach path */}
        <path d="M 548 242 L 382 242" fill="none" stroke="#0E7C90" strokeWidth="3.5" strokeDasharray="6 6" strokeLinecap="round" />

        {/* Residential Blocks & Landmarks */}
        <g fill="#D9E5EE" stroke="#BDD0DE" strokeWidth="1.2">
          <rect x="238" y="64" width="96" height="48" rx="7" />
          <rect x="358" y="64" width="102" height="48" rx="7" />
          <rect x="236" y="210" width="78" height="106" rx="8" />
          <rect x="326" y="284" width="114" height="42" rx="8" fill="#E6EEF5" stroke="#A6C1D4" />
          <rect x="596" y="72" width="96" height="46" rx="8" />
          <rect x="596" y="220" width="94" height="54" rx="8" fill="#E6EEF5" stroke="#A6C1D4" />
        </g>

        <g fill="#4F6B82" fontFamily="'Manrope', sans-serif" fontSize="10.5" fontWeight="700" textAnchor="middle">
          <text x="286" y="92">Asylym Park</text>
          <text x="409" y="92">корп. 2</text>
          <text x="275" y="266">Asylym Prime</text>
        </g>

        {/* LANDMARKS */}
        <g transform="translate(506, 268)">
          <rect x="-82" y="-14" width="164" height="28" rx="14" fill="#FFFFFF" stroke="#B6CEDF" strokeWidth="1.3" />
          <circle cx="-68" cy="0" r="5" fill="#E0482D" />
          <text x="6" y="4" fill="#0D2E4C" fontFamily="'Manrope', sans-serif" fontSize="10.2" fontWeight="800" textAnchor="middle">
            Триумфальная арка · 350 м
          </text>
        </g>

        <g transform="translate(382, 305)">
          <rect x="-54" y="-13" width="108" height="26" rx="13" fill="#FFFFFF" stroke="#B6CEDF" strokeWidth="1.2" />
          <circle cx="-41" cy="0" r="4.5" fill="#0E7C90" />
          <text x="6" y="4" fill="#0D2E4C" fontFamily="'Manrope', sans-serif" fontSize="10.5" fontWeight="700" textAnchor="middle">
            Гастроном №1
          </text>
        </g>

        <g transform="translate(160, 114)">
          <rect x="-66" y="-13" width="132" height="26" rx="13" fill="#FFFFFF" stroke="#BCE0C8" strokeWidth="1.2" />
          <text x="0" y="4" fill="#176944" fontFamily="'Manrope', sans-serif" fontSize="10.2" fontWeight="700" textAnchor="middle">
            Дет. сад «Карлыгаш»
          </text>
        </g>

        {/* TARGET BUILDING 16 */}
        <rect x="334" y="208" width="94" height="58" rx="10" fill="#E4F5F8" stroke="#0E7C90" strokeWidth="2.5" />
        <text x="381" y="242" fill="#0D2E4C" fontFamily="'Manrope', sans-serif" fontSize="13.5" fontWeight="800" textAnchor="middle">
          дом 16
        </text>

        {/* Street Names */}
        <g fill="#42617A" fontFamily="'Manrope', sans-serif" fontWeight="700">
          <text x="564" y="290" fontSize="12.5" transform="rotate(-90 564 290)">
            пр. Мәңгілік Ел
          </text>
          <text x="196" y="280" fontSize="11.5" transform="rotate(-90 196 280)">
            ул. Алихан Бокейхан
          </text>
          <text x="410" y="130" fontSize="11">
            ул. Енбекшилер
          </text>
          <text x="348" y="346" fontSize="11">
            ул. Каратобе
          </text>
        </g>

        {/* Main Store Pin */}
        <g transform="translate(381, 214)" filter="url(#pinShadowAstana)">
          <path
            d="M 0 0 C -18 -20 -26 -35 -26 -49 A 26 26 0 1 1 26 -49 C 26 -35 18 -20 0 0 Z"
            fill="#0D2E4C"
            stroke="#FFFFFF"
            strokeWidth="3"
          />
          <circle cx="0" cy="-49" r="10.5" fill="#4ED3E6" />
          <g transform="translate(0, -88)">
            <rect x="-112" y="-22" width="224" height="36" rx="18" fill="#0D2E4C" />
            <text
              x="0"
              y="1"
              fill="#FFFFFF"
              fontFamily="'Manrope', sans-serif"
              fontSize="12"
              fontWeight="800"
              textAnchor="middle"
            >
              Море продуктов · Бокейхан, 16
            </text>
          </g>
        </g>
      </svg>

      <div className="map-overlay-card">
        <div>
          <span className="map-coords">
            Астана · Левый берег · {SHOP_INFO.lat.toFixed(4)}° N, {SHOP_INFO.lng.toFixed(4)}° E
          </span>
          <strong>ул. Алихан Бокейхан, 16 · Гастроном №1</strong>
          <p className="map-landmarks-note">
            ЖК Asylym Prime · вход со стороны Бокейхана · 350 м от Триумфальной арки «Мәңгілік Ел»
          </p>
        </div>
        <div className="map-links">
          <a href={SHOP_INFO.links.twoGis} target="_blank" rel="noreferrer" className="map-btn-primary">
            <Navigation size={15} />
            <span>Маршрут в 2ГИС</span>
          </a>
          <a href={SHOP_INFO.links.yandexMaps} target="_blank" rel="noreferrer" className="map-btn-secondary">
            <span>Яндекс Карты</span>
            <ExternalLink size={14} />
          </a>
        </div>
      </div>
    </div>
  );
};
