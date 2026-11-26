import React from 'react';

export const HyruleBackdrop: React.FC = () => {
  return (
    <div className="hyrule-backdrop" aria-hidden="true">
      <svg
        className="hyrule-sky-svg"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMax slice"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#6DCFE3" />
            <stop offset="52%" stopColor="#B8EBDD" />
            <stop offset="100%" stopColor="#F4E8C6" />
          </linearGradient>
          <linearGradient id="farHillGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#77C987" />
            <stop offset="100%" stopColor="#4EA86A" />
          </linearGradient>
          <linearGradient id="nearHillGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#5BB85D" />
            <stop offset="100%" stopColor="#358249" />
          </linearGradient>
          <radialGradient id="sunGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFF8D2" stopOpacity="0.95" />
            <stop offset="55%" stopColor="#FFE48F" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#FFE48F" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Sunlit cel-shaded sky */}
        <rect width="1440" height="900" fill="url(#skyGrad)" />
        <circle cx="1170" cy="175" r="185" fill="url(#sunGlow)" />
        <circle
          cx="1170"
          cy="175"
          r="46"
          fill="#FFF4BD"
          stroke="#EAB949"
          strokeWidth="4"
          opacity="0.85"
        />

        {/* Wind-Waker inspired swirling cartoon clouds */}
        <g className="cloud-group cloud-slow" opacity="0.72">
          <path
            d="M150 185C150 165 170 150 194 152C206 130 240 124 262 142C282 135 308 148 310 170C328 174 335 198 316 208H166C152 208 146 197 150 185Z"
            fill="#FFFDF5"
            stroke="#5BA8B8"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path
            d="M214 176C222 168 238 170 236 182C234 190 224 191 220 186"
            fill="none"
            stroke="#9AD2DC"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </g>

        <g className="cloud-group cloud-slower" opacity="0.65">
          <path
            d="M840 130C840 112 858 100 878 103C892 84 924 80 944 96C964 90 988 104 988 124C1004 128 1008 148 990 156H854C842 156 838 143 840 130Z"
            fill="#FFFDF5"
            stroke="#5BA8B8"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path
            d="M902 126C912 118 926 121 924 132"
            fill="none"
            stroke="#9AD2DC"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </g>

        {/* Distant rolling Hyrule meadow hills */}
        <path
          d="M-40 735C180 620 420 645 690 715C960 785 1190 610 1480 695V920H-40V735Z"
          fill="url(#farHillGrad)"
          stroke="#2E6B47"
          strokeWidth="4"
        />

        {/* Subtle Wind-Waker swirl breeze line */}
        <path
          d="M88 530C155 524 210 536 258 518C280 510 290 486 272 476C256 468 242 482 250 494"
          fill="none"
          stroke="#FFF9E6"
          strokeWidth="4"
          strokeLinecap="round"
          opacity="0.55"
        />

        {/* Foreground warm meadow curve */}
        <path
          d="M-40 800C240 725 495 835 790 790C1065 748 1255 715 1480 785V920H-40V800Z"
          fill="url(#nearHillGrad)"
          stroke="#245633"
          strokeWidth="4.5"
        />

        {/* Tiny distant adventure spire on the right hill */}
        <g transform="translate(1228 656)" opacity="0.72">
          <path
            d="M12 48L17 16H27L32 48H12Z"
            fill="#EDE0C2"
            stroke="#2B1A10"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <polygon
            points="22,2 34,19 10,19"
            fill="#D95D48"
            stroke="#2B1A10"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <circle cx="22" cy="27" r="3.2" fill="#2CEEF0" stroke="#2B1A10" strokeWidth="1.8" />
        </g>
      </svg>
    </div>
  );
};
