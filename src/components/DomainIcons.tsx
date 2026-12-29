import React from 'react';

interface IconProps {
  className?: string;
}

/** Karpi Daily Home brand logo */
export const KarpiLogoMark: React.FC<IconProps> = ({ className = 'w-7 h-7' }) => (
  <img
    src="/assets/aistudio/karpi-daily-home_42a9ace5.png"
    alt="Karpi Daily Home"
    referrerPolicy="no-referrer"
    className={`${className} rounded-lg object-cover bg-white shrink-0`}
  />
);

/** Minimalist milk bottle illustration for the Milk subscription card */
export const MilkBottleIcon: React.FC<IconProps> = ({ className = 'w-7 h-7' }) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <rect x="12" y="4" width="8" height="3" rx="1.2" fill="#0F6A52" />
    <path
      d="M12.5 7H19.5V10.2C19.5 11 19.8 11.7 20.3 12.3L21.7 14C22.2 14.6 22.5 15.3 22.5 16.1V25.5C22.5 26.88 21.38 28 20 28H12C10.62 28 9.5 26.88 9.5 25.5V16.1C9.5 15.3 9.8 14.6 10.3 14L11.7 12.3C12.2 11.7 12.5 11 12.5 10.2V7Z"
      fill="#FFFFFF"
      stroke="#0F6A52"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <path
      d="M10.4 17.8H21.6V25.5C21.6 26.38 20.88 27.1 20 27.1H12C11.12 27.1 10.4 26.38 10.4 25.5V17.8Z"
      fill="#D7EDE5"
    />
    <line x1="12.5" y1="21" x2="19.5" y2="21" stroke="#0F6A52" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

/** Minimalist 20L water dispenser jar illustration */
export const WaterCanIcon: React.FC<IconProps> = ({ className = 'w-7 h-7' }) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <rect x="12.5" y="4" width="7" height="3.2" rx="1.2" fill="#155E95" />
    <path
      d="M11 9.5C11 8.4 11.9 7.5 13 7.5H19C20.1 7.5 21 8.4 21 9.5V10.5L23.2 12.7C23.7 13.2 24 13.9 24 14.6V25.5C24 26.88 22.88 28 21.5 28H10.5C9.12 28 8 26.88 8 25.5V14.6C8 13.9 8.3 13.2 8.8 12.7L11 10.5V9.5Z"
      fill="#FFFFFF"
      stroke="#155E95"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <rect x="9.5" y="15.5" width="13" height="11" rx="1.5" fill="#D5E6F6" />
    <line x1="9.5" y1="19.2" x2="22.5" y2="19.2" stroke="#155E95" strokeWidth="1.3" strokeOpacity="0.65" />
    <line x1="9.5" y1="22.8" x2="22.5" y2="22.8" stroke="#155E95" strokeWidth="1.3" strokeOpacity="0.65" />
  </svg>
);
