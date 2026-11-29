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
          {/* Warm Wind-Waker / Hyrule morning sky */}
          <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#58C4E5" />
            <stop offset="40%" stopColor="#9EE2DF" />
            <stop offset="76%" stopColor="#E3F2CE" />
            <stop offset="100%" stopColor="#FCE9BE" />
          </linearGradient>

          <radialGradient id="sunGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFFCE0" stopOpacity="0.95" />
            <stop offset="45%" stopColor="#FFE694" stopOpacity="0.52" />
            <stop offset="100%" stopColor="#FFE694" stopOpacity="0" />
          </radialGradient>

          <radialGradient id="volcanoGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FF9642" stopOpacity="0.72" />
            <stop offset="55%" stopColor="#FF6B35" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#FF6B35" stopOpacity="0" />
          </radialGradient>

          <radialGradient id="shrineAura" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#2CF6FF" stopOpacity="0.88" />
            <stop offset="55%" stopColor="#20B8E8" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#20B8E8" stopOpacity="0" />
          </radialGradient>

          {/* Mountain & landscape cel-shaded gradients */}
          <linearGradient id="deathMtnGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#8F6372" />
            <stop offset="52%" stopColor="#6E5D7B" />
            <stop offset="100%" stopColor="#5D6F8A" />
          </linearGradient>

          <linearGradient id="snowPeakGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#8EA7C4" />
            <stop offset="100%" stopColor="#6F8EA9" />
          </linearGradient>

          <linearGradient id="duelingPeakGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#7C85A1" />
            <stop offset="55%" stopColor="#5D748F" />
            <stop offset="100%" stopColor="#4C6F7C" />
          </linearGradient>

          <linearGradient id="midRidgeGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#72C488" />
            <stop offset="100%" stopColor="#469967" />
          </linearGradient>

          <linearGradient id="valleyGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#7BD174" />
            <stop offset="100%" stopColor="#49A154" />
          </linearGradient>

          <linearGradient id="riverGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#5CE5F2" />
            <stop offset="52%" stopColor="#2CC1DE" />
            <stop offset="100%" stopColor="#2299C4" />
          </linearGradient>

          <linearGradient id="waterfallGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#B8FBFF" />
            <stop offset="55%" stopColor="#49D6EB" />
            <stop offset="100%" stopColor="#28B5D6" />
          </linearGradient>

          <linearGradient id="foreHillLeft" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#5CC05C" />
            <stop offset="100%" stopColor="#2E7D44" />
          </linearGradient>

          <linearGradient id="foreHillRight" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#54B859" />
            <stop offset="100%" stopColor="#276E3E" />
          </linearGradient>

          <linearGradient id="castleStone" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F5ECD7" />
            <stop offset="100%" stopColor="#CBBFA8" />
          </linearGradient>
        </defs>

        {/* ==================== LAYER 1: SKY, SUN & WIND-WAKER CLOUDS ==================== */}
        <rect width="1440" height="900" fill="url(#skyGrad)" />

        {/* Radiant sunlit glow (upper right, leaving center calm) */}
        <circle cx="1150" cy="145" r="215" fill="url(#sunGlow)" />
        <circle
          cx="1150"
          cy="145"
          r="42"
          fill="#FFF7C8"
          stroke="#EBB94B"
          strokeWidth="3.5"
          opacity="0.88"
        />

        {/* Swirling Wind-Waker cartoon clouds */}
        <g className="cloud-group cloud-slow" opacity="0.78">
          <path
            d="M195 148C195 130 214 118 236 120C248 98 282 93 302 110C322 104 346 116 347 137C364 142 368 164 350 173H210C197 173 191 161 195 148Z"
            fill="#FFFDF5"
            stroke="#5BA8BE"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <path
            d="M258 143C267 135 282 138 279 149C277 156 267 157 263 152"
            fill="none"
            stroke="#9BD4E2"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
        </g>

        <g className="cloud-group cloud-slower" opacity="0.68">
          <path
            d="M845 108C845 92 862 82 882 85C894 68 923 64 941 79C959 74 981 86 981 104C996 108 1000 126 983 134H858C846 134 843 121 845 108Z"
            fill="#FFFDF5"
            stroke="#5BA8BE"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <path
            d="M902 104C911 97 923 100 921 110"
            fill="none"
            stroke="#9BD4E2"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        </g>

        {/* ==================== LAYER 2: FAR HYRULE MOUNTAINS ==================== */}

        {/* Far-left Hebra snowy ridge */}
        <g opacity="0.9">
          <path
            d="M-30 610L48 446L115 505L188 418L285 605Z"
            fill="url(#snowPeakGrad)"
            stroke="#44627E"
            strokeWidth="3.2"
            strokeLinejoin="round"
          />
          {/* Cel-shaded snow caps */}
          <path
            d="M48 446L26 492L46 484L63 498L82 476Z"
            fill="#F4FAFF"
            stroke="#597D9E"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M188 418L155 474L178 462L196 479L217 458L230 472Z"
            fill="#F4FAFF"
            stroke="#597D9E"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </g>

        {/* Iconic Death Mountain (死亡之山) with glowing crater & signature ring cloud */}
        <g opacity="0.92">
          <ellipse cx="204" cy="368" rx="68" ry="38" fill="url(#volcanoGlow)" />
          <path
            d="M52 620L148 414L180 374L228 374L264 418L364 620Z"
            fill="url(#deathMtnGrad)"
            stroke="#4D3D58"
            strokeWidth="3.4"
            strokeLinejoin="round"
          />
          {/* Sunlit right slope facet */}
          <path
            d="M212 376L228 376L264 418L340 590L250 575L224 445Z"
            fill="#A67E86"
            opacity="0.45"
          />
          {/* Warm molten crater rim highlight */}
          <path
            d="M180 374Q204 386 228 374"
            fill="none"
            stroke="#FFB563"
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          {/* Iconic Ocarina/BotW Death Mountain cloud ring halo */}
          <g className="volcano-ring">
            <ellipse
              cx="204"
              cy="346"
              rx="66"
              ry="16"
              fill="none"
              stroke="#FFF8E8"
              strokeWidth="12"
              opacity="0.72"
            />
            <ellipse
              cx="204"
              cy="346"
              rx="66"
              ry="16"
              fill="none"
              stroke="#D6B094"
              strokeWidth="2.4"
              opacity="0.7"
            />
          </g>
        </g>

        {/* Soft misty distant hills across the center horizon (kept low & airy behind the scroll) */}
        <path
          d="M360 620C485 550 615 568 745 595C870 620 965 555 1090 595V690H360Z"
          fill="#8CC7AE"
          stroke="#4F8A7B"
          strokeWidth="2.8"
          opacity="0.72"
        />

        {/* Iconic Dueling Peaks (双子山) on the far right with cleft valley */}
        <g opacity="0.94">
          {/* Left twin peak */}
          <path
            d="M1005 635L1118 408L1178 362L1216 558L1242 635Z"
            fill="url(#duelingPeakGrad)"
            stroke="#3A5468"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          {/* Sunlit cleft face on left peak */}
          <path
            d="M1178 362L1164 468L1185 565L1216 558Z"
            fill="#C7B69B"
            opacity="0.5"
          />
          {/* Right twin peak */}
          <path
            d="M1226 635L1244 548L1286 350L1354 396L1475 635Z"
            fill="url(#duelingPeakGrad)"
            stroke="#3A5468"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          {/* Sunlit western cliff rim on right peak */}
          <path
            d="M1286 350L1256 490L1244 548L1278 552L1308 420Z"
            fill="#EAD2A4"
            opacity="0.58"
          />
          {/* Dramatic cleft shadow strata */}
          <path
            d="M1118 408L1150 448M1318 424L1364 468M1076 495L1128 525"
            stroke="#425D73"
            strokeWidth="2.6"
            strokeLinecap="round"
            opacity="0.65"
          />
        </g>

        {/* ==================== LAYER 3: HYRULE CASTLE & SHEIKAH TOWER ==================== */}

        {/* Hyrule Castle (海拉鲁城堡) framed cleanly on the left valley bluff */}
        <g transform="translate(178 522) scale(0.92)" opacity="0.93">
          {/* Terraced castle crag */}
          <path
            d="M-10 128L20 76H122L152 128Z"
            fill="#66A979"
            stroke="#2E6446"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          {/* Main stone ramparts */}
          <rect
            x="28"
            y="48"
            width="86"
            height="34"
            rx="3"
            fill="url(#castleStone)"
            stroke="#3A475C"
            strokeWidth="2.6"
          />
          {/* Left & right side turrets */}
          <rect
            x="20"
            y="34"
            width="20"
            height="48"
            fill="url(#castleStone)"
            stroke="#3A475C"
            strokeWidth="2.5"
          />
          <polygon
            points="30,6 45,35 15,35"
            fill="#3B74B5"
            stroke="#273A54"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <rect
            x="102"
            y="34"
            width="20"
            height="48"
            fill="url(#castleStone)"
            stroke="#3A475C"
            strokeWidth="2.5"
          />
          <polygon
            points="112,6 127,35 97,35"
            fill="#3B74B5"
            stroke="#273A54"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Tall central Hyrule keep spire */}
          <rect
            x="55"
            y="14"
            width="32"
            height="68"
            fill="url(#castleStone)"
            stroke="#3A475C"
            strokeWidth="2.6"
          />
          <polygon
            points="71,-24 92,16 50,16"
            fill="#2E63A6"
            stroke="#273A54"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          {/* Golden spire finial + fluttering pennant */}
          <line x1="71" y1="-24" x2="71" y2="-36" stroke="#273A54" strokeWidth="2.4" />
          <path
            d="M71 -35L87 -30L71 -25Z"
            fill="#F5B335"
            stroke="#273A54"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          {/* Arched castle gate & glowing windows */}
          <path
            d="M64 82V66C64 61 78 61 78 66V82Z"
            fill="#4D5F7A"
            stroke="#273A54"
            strokeWidth="2"
          />
          <rect x="67" y="28" width="8" height="12" rx="4" fill="#FFE694" stroke="#273A54" strokeWidth="1.6" />
        </g>

        {/* Mid-ground emerald highland ridge */}
        <path
          d="M-30 658C145 588 310 605 520 638C740 672 955 592 1190 612C1310 622 1400 598 1475 615V905H-30Z"
          fill="url(#midRidgeGrad)"
          stroke="#2A6644"
          strokeWidth="3.6"
        />

        {/* Waterfall cascading from the right highland near Dueling Peaks */}
        <g>
          <path
            d="M1196 575C1214 574 1230 577 1240 582L1254 686C1232 695 1200 694 1184 685Z"
            fill="url(#waterfallGrad)"
            stroke="#237A94"
            strokeWidth="2.6"
          />
          <path
            d="M1208 586V675M1224 584V678M1236 592V670"
            stroke="#E2FFFF"
            strokeWidth="2.8"
            strokeLinecap="round"
            opacity="0.75"
          />
          {/* Cartoon waterfall splash mist */}
          <g fill="#F4FFFF" stroke="#4CA9BF" strokeWidth="2">
            <circle cx="1194" cy="686" r="11" />
            <circle cx="1214" cy="690" r="14" />
            <circle cx="1236" cy="688" r="12" />
            <circle cx="1252" cy="684" r="9" />
          </g>
        </g>

        {/* Iconic Sheikah Ancient Tower (希卡之塔) framed cleanly on the right ridge */}
        <g transform="translate(1118 486)">
          <circle className="shrine-beacon" cx="24" cy="24" r="46" fill="url(#shrineAura)" />
          {/* Tapered carved stone shaft */}
          <path
            d="M11 124L16 32H32L37 124Z"
            fill="#6D635B"
            stroke="#2B1A10"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          {/* Tiered ancient rings */}
          <rect x="8" y="34" width="32" height="10" rx="4" fill="#8B7E72" stroke="#2B1A10" strokeWidth="2.6" />
          <rect x="6" y="64" width="36" height="9" rx="4" fill="#8B7E72" stroke="#2B1A10" strokeWidth="2.6" />
          <rect x="4" y="96" width="40" height="10" rx="4" fill="#8B7E72" stroke="#2B1A10" strokeWidth="2.6" />
          {/* Crown fins */}
          <path
            d="M14 34L6 16L18 24L24 6L30 24L42 16L34 34Z"
            fill="#564E48"
            stroke="#2B1A10"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          {/* Glowing Sheikah cyan rune strips & eye */}
          <line x1="24" y1="45" x2="24" y2="116" stroke="#2CF6FF" strokeWidth="3.4" strokeLinecap="round" />
          <circle
            className="shrine-beacon"
            cx="24"
            cy="24"
            r="6.5"
            fill="#7BFFFF"
            stroke="#167B9C"
            strokeWidth="2.2"
          />
        </g>

        {/* ==================== LAYER 4: HYRULE VALLEY, ZORA RIVER & STONE BRIDGE ==================== */}
        <path
          d="M-30 708C210 648 475 712 750 692C1025 672 1245 654 1475 704V905H-30Z"
          fill="url(#valleyGrad)"
          stroke="#26633B"
          strokeWidth="3.8"
        />

        {/* Winding sparkling Hyrule river curving from the waterfall through the valley */}
        <path
          d="M1214 686C1162 710 1075 718 996 728C912 739 875 772 952 802C1030 832 952 872 808 905H615C758 860 854 824 812 786C775 752 848 712 965 702C1062 693 1142 692 1188 684Z"
          fill="url(#riverGrad)"
          stroke="#1E6B80"
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        {/* Animated water glint ripples */}
        <g className="water-shimmer" stroke="#D9FFFF" strokeWidth="3" strokeLinecap="round" opacity="0.82">
          <path d="M1070 706H1112" />
          <path d="M908 726H952" />
          <path d="M848 762H892" />
          <path d="M862 818H914" />
          <path d="M742 864H798" />
        </g>

        {/* Charming cartoon Hylia Stone Arch Bridge spanning the river */}
        <g transform="translate(996 678)">
          <path
            d="M0 44C26 24 82 24 108 44V58H90C80 42 28 42 18 58H0Z"
            fill="#E3D4B4"
            stroke="#2B1A10"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path
            d="M4 37C30 18 78 18 104 37"
            fill="none"
            stroke="#9E7952"
            strokeWidth="5"
            strokeLinecap="round"
          />
          {/* Bridge parapet stone posts */}
          <rect x="2" y="28" width="9" height="14" rx="2" fill="#EFE3C8" stroke="#2B1A10" strokeWidth="2.2" />
          <rect x="49" y="16" width="10" height="14" rx="2" fill="#EFE3C8" stroke="#2B1A10" strokeWidth="2.2" />
          <rect x="97" y="28" width="9" height="14" rx="2" fill="#EFE3C8" stroke="#2B1A10" strokeWidth="2.2" />
        </g>

        {/* Subtle Wind-Waker swirl breeze lines */}
        <path
          d="M112 486C182 478 242 492 292 472C316 462 325 438 307 428C290 419 276 434 285 446"
          fill="none"
          stroke="#FFFDF2"
          strokeWidth="3.8"
          strokeLinecap="round"
          opacity="0.58"
        />
        <path
          d="M1260 286C1306 278 1344 288 1372 272C1388 262 1390 244 1375 239C1362 235 1354 247 1362 254"
          fill="none"
          stroke="#FFFDF2"
          strokeWidth="3.4"
          strokeLinecap="round"
          opacity="0.52"
        />

        {/* ==================== LAYER 5: FOREGROUND HILLS, TREES & ANCIENT RUINS ==================== */}

        {/* Foreground left meadow hill */}
        <path
          d="M-35 742C130 698 310 732 490 806C610 856 710 878 820 908H-35Z"
          fill="url(#foreHillLeft)"
          stroke="#1F4D2D"
          strokeWidth="4.4"
        />

        {/* Foreground right meadow hill */}
        <path
          d="M920 908C1050 845 1190 742 1475 732V908Z"
          fill="url(#foreHillRight)"
          stroke="#1F4D2D"
          strokeWidth="4.4"
        />

        {/* Ancient mossy Hyrule stone ruin arch & Triforce waystone (lower left) */}
        <g transform="translate(156 672)">
          {/* Ruin pillar left & right with broken lintel */}
          <path
            d="M8 78L12 18H30L33 78Z"
            fill="#DFD4BC"
            stroke="#2B1A10"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path
            d="M66 78L70 28H88L91 78Z"
            fill="#D4C7AC"
            stroke="#2B1A10"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path
            d="M2 20L6 6H58L66 15L50 22H2Z"
            fill="#E9DFC9"
            stroke="#2B1A10"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          {/* Moss draped over ancient stone */}
          <path
            d="M10 10C18 14 26 8 34 14C42 18 48 12 52 16"
            fill="none"
            stroke="#48B362"
            strokeWidth="5"
            strokeLinecap="round"
          />
          {/* Small carved Triforce emblem on left pillar */}
          <polygon points="21,36 26,45 16,45" fill="#F5B335" stroke="#2B1A10" strokeWidth="1.5" />
          <polygon points="18,46 23,55 13,55" fill="#F5B335" stroke="#2B1A10" strokeWidth="1.5" />
          <polygon points="24,46 29,55 19,55" fill="#F5B335" stroke="#2B1A10" strokeWidth="1.5" />
        </g>

        {/* Stylized American-cartoon broadleaf trees (Left Framing) */}
        <g transform="translate(18 618)">
          {/* Tree trunk */}
          <path
            d="M44 152L49 88H65L71 152Z"
            fill="#8D562B"
            stroke="#2B1A10"
            strokeWidth="3.4"
            strokeLinejoin="round"
          />
          {/* Layered cel-shaded canopy */}
          <path
            d="M12 96C4 72 22 48 44 48C48 24 84 18 100 40C122 44 128 74 110 92C116 112 92 126 70 116C48 126 18 118 12 96Z"
            fill="#349E52"
            stroke="#2B1A10"
            strokeWidth="3.6"
            strokeLinejoin="round"
          />
          {/* Sunlit canopy highlight blob */}
          <path
            d="M36 62C42 40 74 34 88 52C100 56 102 74 86 80C68 84 44 78 36 62Z"
            fill="#69D66D"
          />
        </g>

        {/* Smaller companion bush & tree on left edge */}
        <g transform="translate(-14 714)">
          <path
            d="M6 72C0 50 18 32 42 36C52 16 86 16 96 40C114 44 114 70 96 76H18Z"
            fill="#47B55C"
            stroke="#2B1A10"
            strokeWidth="3.4"
            strokeLinejoin="round"
          />
          <circle cx="48" cy="48" r="14" fill="#7DE072" opacity="0.7" />
        </g>

        {/* Stylized Hyrule pine & broadleaf trees (Right Framing) */}
        <g transform="translate(1292 612)">
          {/* Pine tree */}
          <rect x="64" y="108" width="16" height="44" fill="#7D4C25" stroke="#2B1A10" strokeWidth="3.2" />
          <polygon
            points="72,18 110,74 34,74"
            fill="#2E8B4D"
            stroke="#2B1A10"
            strokeWidth="3.4"
            strokeLinejoin="round"
          />
          <polygon
            points="72,46 118,112 26,112"
            fill="#3AA359"
            stroke="#2B1A10"
            strokeWidth="3.4"
            strokeLinejoin="round"
          />
          <polygon points="72,26 88,68 62,68" fill="#69D174" opacity="0.55" />
        </g>

        {/* Adventure wooden signpost on lower-right hill */}
        <g transform="translate(1224 734)">
          <rect x="16" y="10" width="11" height="58" rx="3" fill="#8B562B" stroke="#2B1A10" strokeWidth="3" />
          <path
            d="M4 16H44L54 25L44 34H4Z"
            fill="#C78A4B"
            stroke="#2B1A10"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <line x1="12" y1="25" x2="36" y2="25" stroke="#6B3D1A" strokeWidth="2.4" strokeLinecap="round" />
        </g>

        {/* Cartoon wildflowers & grass tufts across foreground */}
        <g stroke="#1F4D2D" strokeWidth="2.8" strokeLinecap="round" fill="none">
          <path d="M292 786L286 774M294 786L298 772M296 786L306 777" />
          <path d="M435 836L429 824M438 836L442 822" />
          <path d="M1142 832L1136 819M1146 832L1152 820" />
          <path d="M1284 794L1278 781M1288 794L1294 782" />
        </g>
        <g stroke="#2B1A10" strokeWidth="1.8">
          <circle cx="268" cy="796" r="5" fill="#FFE169" />
          <circle cx="338" cy="816" r="4.5" fill="#74EEFF" />
          <circle cx="486" cy="856" r="4.5" fill="#FFE169" />
          <circle cx="1114" cy="852" r="5" fill="#FFE169" />
          <circle cx="1186" cy="814" r="4.5" fill="#74EEFF" />
          <circle cx="1338" cy="836" r="5" fill="#FF9E9E" />
        </g>

        {/* Gentle floating fairy/Korok sunlight motes */}
        <g className="fairy-motes" fill="#FFF8BE">
          <circle cx="242" cy="592" r="3.6" opacity="0.8" />
          <circle cx="1018" cy="548" r="3.2" opacity="0.75" />
          <circle cx="1148" cy="634" r="3.8" opacity="0.7" />
          <circle cx="324" cy="662" r="3" opacity="0.75" />
        </g>
      </svg>
    </div>
  );
};
