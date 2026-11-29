import React from 'react';

interface IconProps {
  className?: string;
  size?: number;
}

export const RupeeBadgeIcon: React.FC<IconProps> = ({ className, size = 22 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 28 28"
    fill="none"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M14 2L23 8.5V19.5L14 26L5 19.5V8.5L14 2Z"
      fill="#2EE07A"
      stroke="#2B1A10"
      strokeWidth="2.6"
      strokeLinejoin="round"
    />
    <path
      d="M14 6.2L19.2 10.2V17.8L14 21.8L8.8 17.8V10.2L14 6.2Z"
      fill="#7BFFB0"
      stroke="#1C7C46"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    <path d="M10.5 9.5L14 6.8L17.2 9.4" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

export const ScrollBookIcon: React.FC<IconProps> = ({ className, size = 24 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 32 32"
    fill="none"
    className={className}
    aria-hidden="true"
  >
    <rect
      x="5"
      y="5"
      width="22"
      height="22"
      rx="5"
      fill="#3B82F6"
      stroke="#2B1A10"
      strokeWidth="2.6"
    />
    <path
      d="M9 5V27"
      stroke="#2B1A10"
      strokeWidth="2.4"
    />
    <path
      d="M13 11H22M13 16H22M13 21H18.5"
      stroke="#FFF4D6"
      strokeWidth="2.4"
      strokeLinecap="round"
    />
    <path
      d="M19.5 4.5V10.5L22 8.7L24.5 10.5V4.5"
      fill="#F6B73C"
      stroke="#2B1A10"
      strokeWidth="2"
      strokeLinejoin="round"
    />
  </svg>
);

export const MistakeHeartIcon: React.FC<IconProps> = ({ className, size = 24 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 32 32"
    fill="none"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M16 27.2C16 27.2 5 20.4 5 11.9C5 8.1 7.9 5.2 11.4 5.2C13.6 5.2 15.2 6.4 16 7.9C16.8 6.4 18.4 5.2 20.6 5.2C24.1 5.2 27 8.1 27 11.9C27 20.4 16 27.2 16 27.2Z"
      fill="#EE5253"
      stroke="#2B1A10"
      strokeWidth="2.6"
      strokeLinejoin="round"
    />
    <path
      d="M10.2 9.4C8.9 10.1 8.4 11.4 8.7 12.8"
      stroke="#FFD1D1"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
    <path
      d="M16.2 11.2L14.5 15.5L17.8 16.7L15.6 21.5"
      stroke="#FFF3B0"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const NewSproutIcon: React.FC<IconProps> = ({ className, size = 24 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 32 32"
    fill="none"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M16 26V15"
      stroke="#2B1A10"
      strokeWidth="3"
      strokeLinecap="round"
    />
    <path
      d="M16 17C16 10.5 20.5 6 26.5 6C26.5 12 22 17 16 17Z"
      fill="#38D36E"
      stroke="#2B1A10"
      strokeWidth="2.5"
      strokeLinejoin="round"
    />
    <path
      d="M16 19C16 13.5 11.8 9.5 6.2 9.5C6.2 15 10.5 19 16 19Z"
      fill="#7CEB56"
      stroke="#2B1A10"
      strokeWidth="2.5"
      strokeLinejoin="round"
    />
    <path
      d="M16 4L17.3 7.1L20.4 8.3L17.3 9.5L16 12.6L14.7 9.5L11.6 8.3L14.7 7.1L16 4Z"
      fill="#FFE066"
      stroke="#2B1A10"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
  </svg>
);

export const SoundOnIcon: React.FC<IconProps> = ({ className, size = 22 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 28 28"
    fill="none"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M5 11H9.8L16 6.2V21.8L9.8 17H5C4.2 17 3.6 16.4 3.6 15.6V12.4C3.6 11.6 4.2 11 5 11Z"
      fill="#F6B73C"
      stroke="#2B1A10"
      strokeWidth="2.4"
      strokeLinejoin="round"
    />
    <path
      d="M19.5 10.5C21.1 12.1 21.1 15.9 19.5 17.5"
      stroke="#2B1A10"
      strokeWidth="2.4"
      strokeLinecap="round"
    />
    <path
      d="M22.5 7.8C25.4 10.8 25.4 17.2 22.5 20.2"
      stroke="#1CA9C9"
      strokeWidth="2.4"
      strokeLinecap="round"
    />
  </svg>
);

export const SoundOffIcon: React.FC<IconProps> = ({ className, size = 22 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 28 28"
    fill="none"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M5 11H9.8L16 6.2V21.8L9.8 17H5C4.2 17 3.6 16.4 3.6 15.6V12.4C3.6 11.6 4.2 11 5 11Z"
      fill="#C7B69B"
      stroke="#2B1A10"
      strokeWidth="2.4"
      strokeLinejoin="round"
    />
    <path
      d="M19.5 11L24.5 16M24.5 11L19.5 16"
      stroke="#D94B4B"
      strokeWidth="2.6"
      strokeLinecap="round"
    />
  </svg>
);

export const HeartPipIcon: React.FC<{ filled: boolean; size?: number }> = ({
  filled,
  size = 18,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M12 20.5C12 20.5 3.5 15.2 3.5 8.8C3.5 6 5.7 3.8 8.4 3.8C10.1 3.8 11.4 4.7 12 5.9C12.6 4.7 13.9 3.8 15.6 3.8C18.3 3.8 20.5 6 20.5 8.8C20.5 15.2 12 20.5 12 20.5Z"
      fill={filled ? '#EE5253' : '#E7D8B9'}
      stroke="#2B1A10"
      strokeWidth="2.2"
      strokeLinejoin="round"
    />
    {filled && (
      <path
        d="M7.6 7.3C6.8 7.8 6.5 8.6 6.7 9.6"
        stroke="#FFD6D6"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    )}
  </svg>
);

export const RunePipIcon: React.FC<{ filled: boolean; size?: number }> = ({
  filled,
  size = 17,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M12 2.5L20 12L12 21.5L4 12L12 2.5Z"
      fill={filled ? '#28D7EB' : '#E7D8B9'}
      stroke="#2B1A10"
      strokeWidth="2.2"
      strokeLinejoin="round"
    />
    {filled && (
      <path d="M12 6.8L15.8 12L12 17.2L8.2 12L12 6.8Z" fill="#FFF4B8" />
    )}
  </svg>
);

export const CloseIcon: React.FC<IconProps> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M6 6L18 18M18 6L6 18"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
    />
  </svg>
);

export const TriforceCrestIcon: React.FC<IconProps> = ({ className, size = 24 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 32 32"
    fill="none"
    className={className}
    aria-hidden="true"
  >
    <polygon
      points="16,4 22,14.5 10,14.5"
      fill="#FFD54F"
      stroke="#2B1A10"
      strokeWidth="2.2"
      strokeLinejoin="round"
    />
    <polygon
      points="10,15.5 16,26 4,26"
      fill="#F6B73C"
      stroke="#2B1A10"
      strokeWidth="2.2"
      strokeLinejoin="round"
    />
    <polygon
      points="22,15.5 28,26 16,26"
      fill="#F6B73C"
      stroke="#2B1A10"
      strokeWidth="2.2"
      strokeLinejoin="round"
    />
  </svg>
);

export const MasteredMedalIcon: React.FC<IconProps> = ({ className, size = 24 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 32 32"
    fill="none"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M10.5 19.5L8 28L13.2 25.4L16 28.5L18.8 25.4L24 28L21.5 19.5"
      fill="#26B8D4"
      stroke="#2B1A10"
      strokeWidth="2.4"
      strokeLinejoin="round"
    />
    <circle
      cx="16"
      cy="13"
      r="9"
      fill="#F7C242"
      stroke="#2B1A10"
      strokeWidth="2.6"
    />
    <path
      d="M16 7.4L17.7 10.9L21.6 11.5L18.8 14.2L19.5 18L16 16.2L12.5 18L13.2 14.2L10.4 11.5L14.3 10.9L16 7.4Z"
      fill="#FFF7C2"
      stroke="#2B1A10"
      strokeWidth="1.9"
      strokeLinejoin="round"
    />
  </svg>
);

export const PronounceHintIcon: React.FC<IconProps> = ({ className, size = 22 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 28 28"
    fill="none"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M4.5 10.8H9.2L15.4 6V22L9.2 17.2H4.5C3.7 17.2 3.1 16.6 3.1 15.8V12.2C3.1 11.4 3.7 10.8 4.5 10.8Z"
      fill="#2CEEF0"
      stroke="#2B1A10"
      strokeWidth="2.4"
      strokeLinejoin="round"
    />
    <path
      d="M19 10.4C20.9 12.1 20.9 15.9 19 17.6"
      stroke="#2B1A10"
      strokeWidth="2.4"
      strokeLinecap="round"
    />
    <path
      d="M22.2 7.6C25.3 10.8 25.3 17.2 22.2 20.4"
      stroke="#D98216"
      strokeWidth="2.4"
      strokeLinecap="round"
    />
  </svg>
);
