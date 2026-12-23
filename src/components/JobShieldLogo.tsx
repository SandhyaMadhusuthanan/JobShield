import React from "react";

interface JobShieldLogoProps {
  size?: number;
  className?: string;
}

/**
 * Minimal architectural shield emblem with a precision verification bisect.
 * Coordinates dynamically with JobShield's active theme tokens across Light, Dark, and Custom themes.
 */
export const JobShieldLogo: React.FC<JobShieldLogoProps> = ({
  size = 36,
  className = "",
}) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="1"
        y="1"
        width="38"
        height="38"
        rx="10"
        fill="var(--primary-color)"
        stroke="var(--primary-border)"
        strokeWidth="1.5"
      />
      <path
        d="M20 8L10.5 12.2V19.7C10.5 25.85 14.55 31.45 20 33.1C25.45 31.45 29.5 25.85 29.5 19.7V12.2L20 8Z"
        stroke="var(--button-text, #FFFFFF)"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M15.6 20.2L18.6 23.2L24.8 16.8"
        stroke="var(--logo-accent, #22D3EE)"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};
