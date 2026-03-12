import React from 'react';

export const RobotAvatar = ({ type, className = "" }: { type: string, className?: string }) => {
  const svgClass = `block ${className}`;
  
  if (type === 'robot1') {
    return (
      <svg viewBox="5 3.5 90 90" fill="none" xmlns="http://www.w3.org/2000/svg" className={svgClass}>
        <rect x="25" y="35" width="50" height="55" rx="20" fill="#E91E63" />
        <rect x="15" y="55" width="10" height="15" rx="2" fill="#E91E63" />
        <rect x="75" y="55" width="10" height="15" rx="2" fill="#E91E63" />
        <path d="M40 35 L50 15 L60 35 Z" fill="#F48FB1" />
        <circle cx="50" cy="15" r="8" fill="#F48FB1" />
        <path d="M50 7 L50 23 M42 15 L58 15" stroke="#FFF" strokeWidth="2" />
        <rect x="30" y="50" width="40" height="20" rx="4" fill="#1A1A1A" />
        <path d="M65 52 L35 68" stroke="#FFFFFF" strokeWidth="2" strokeOpacity="0.3" />
        <rect x="38" y="55" width="6" height="10" rx="2" fill="#69F0AE" />
        <rect x="56" y="55" width="6" height="10" rx="2" fill="#69F0AE" />
        <rect x="35" y="75" width="30" height="8" rx="2" fill="#FFFFFF" />
        <path d="M40 75 L40 83 M45 75 L45 83 M50 75 L50 83 M55 75 L55 83 M60 75 L60 83" stroke="#E91E63" strokeWidth="2" />
      </svg>
    );
  }
  if (type === 'robot2') {
    return (
      <svg viewBox="5 5 90 90" fill="none" xmlns="http://www.w3.org/2000/svg" className={svgClass}>
        <path d="M20 35 L80 35 L75 80 C75 90, 25 90, 25 80 Z" fill="#42A5F5" />
        <rect x="12" y="55" width="8" height="5" fill="#42A5F5" />
        <rect x="12" y="65" width="8" height="5" fill="#42A5F5" />
        <rect x="80" y="60" width="8" height="10" fill="#42A5F5" />
        <path d="M45 35 L50 20 L55 35 Z" fill="#E0E0E0" />
        <circle cx="50" cy="18" r="8" fill="#E0E0E0" />
        <path d="M50 10 L50 26 M42 18 L58 18" stroke="#FFF" strokeWidth="2" />
        <rect x="30" y="50" width="40" height="20" rx="4" fill="#1A1A1A" />
        <path d="M65 52 L35 68" stroke="#FFFFFF" strokeWidth="2" strokeOpacity="0.3" />
        <rect x="38" y="55" width="6" height="10" rx="2" fill="#69F0AE" />
        <rect x="56" y="55" width="6" height="10" rx="2" fill="#69F0AE" />
        <path d="M35 80 L35 88 M45 80 L45 88 M55 80 L55 88 M65 80 L65 88" stroke="#1E88E5" strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  }
  if (type === 'robot3') {
    return (
      <svg viewBox="10 10 80 80" fill="none" xmlns="http://www.w3.org/2000/svg" className={svgClass}>
        <rect x="25" y="35" width="50" height="50" rx="10" fill="#AED581" />
        <path d="M35 35 Q30 20 40 15 Q40 25 45 35 Z" fill="#DCE775" />
        <path d="M65 35 Q70 20 60 15 Q60 25 55 35 Z" fill="#DCE775" />
        <circle cx="20" cy="60" r="5" fill="#AED581" />
        <rect x="75" y="55" width="5" height="10" fill="#AED581" />
        <circle cx="45" cy="55" r="14" fill="#33691E" />
        <circle cx="48" cy="52" r="4" fill="#FFFFFF" />
        <path d="M59 55 L75 55" stroke="#FFFFFF" strokeWidth="2" />
        <circle cx="75" cy="55" r="3" fill="#FFFFFF" />
        <rect x="35" y="75" width="30" height="8" rx="2" fill="#1A1A1A" />
        <path d="M38 79 L45 79 L48 76 L52 82 L55 79 L62 79" stroke="#69F0AE" strokeWidth="2" fill="none" />
      </svg>
    );
  }
  if (type === 'robot4') {
    return (
      <svg viewBox="7.5 5 85 85" fill="none" xmlns="http://www.w3.org/2000/svg" className={svgClass}>
        <path d="M25 35 L75 35 L75 70 C75 85, 25 85, 25 70 Z" fill="#9C27B0" />
        <path d="M50 10 L65 35 L35 35 Z" fill="#E1BEE7" />
        <path d="M50 10 L65 35 L50 35 Z" fill="#CE93D8" />
        <rect x="20" y="55" width="5" height="10" rx="2" fill="#9C27B0" />
        <rect x="75" y="55" width="5" height="10" rx="2" fill="#9C27B0" />
        <rect x="30" y="50" width="40" height="18" rx="4" fill="#1A1A1A" />
        <rect x="38" y="54" width="6" height="10" rx="2" fill="#69F0AE" />
        <rect x="56" y="54" width="6" height="10" rx="2" fill="#69F0AE" />
        <path d="M35 78 L35 84 M45 78 L45 84 M55 78 L55 84 M65 78 L65 84" stroke="#7B1FA2" strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  }
  if (type === 'robot5') {
    return (
      <svg viewBox="8 1.5 84 84" fill="none" xmlns="http://www.w3.org/2000/svg" className={svgClass}>
        <path d="M20 50 C20 20, 80 20, 80 50 C80 80, 20 80, 20 50 Z" fill="#FF9800" />
        <rect x="15" y="45" width="5" height="15" fill="#FF9800" />
        <path d="M10 52 L15 52" stroke="#FF9800" strokeWidth="2" />
        <circle cx="10" cy="52" r="3" fill="#FF9800" />
        <rect x="80" y="45" width="5" height="15" fill="#FF9800" />
        <path d="M45 25 L50 15 L55 25 Z" fill="#E0E0E0" />
        <circle cx="50" cy="15" r="8" fill="#E0E0E0" />
        <path d="M50 7 L50 23 M42 15 L58 15" stroke="#FFF" strokeWidth="2" />
        
        <path d="M35 45 C35 38, 45 38, 40 50 C35 55, 30 50, 35 45 Z" fill="#F44336" />
        <path d="M35 45 C35 38, 25 38, 30 50 C35 55, 40 50, 35 45 Z" fill="#F44336" />
        
        <path d="M65 45 C65 38, 75 38, 70 50 C65 55, 60 50, 65 45 Z" fill="#F44336" />
        <path d="M65 45 C65 38, 55 38, 60 50 C65 55, 70 50, 65 45 Z" fill="#F44336" />
        
        <path d="M40 70 Q50 80 60 70" stroke="#1A1A1A" strokeWidth="3" fill="none" strokeLinecap="round" />
      </svg>
    );
  }
  
  if (type === 'axolotl') {
    return (
      <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={svgClass}>
        {/* Gills */}
        <path d="M20 40 L5 30 L25 45 Z" fill="#F06292" />
        <path d="M15 55 L0 55 L20 60 Z" fill="#F06292" />
        <path d="M20 70 L5 80 L25 65 Z" fill="#F06292" />
        <path d="M80 40 L95 30 L75 45 Z" fill="#F06292" />
        <path d="M85 55 L100 55 L80 60 Z" fill="#F06292" />
        <path d="M80 70 L95 80 L75 65 Z" fill="#F06292" />
        {/* Head */}
        <rect x="20" y="30" width="60" height="50" rx="25" fill="#F8BBD0" />
        {/* Eyes */}
        <circle cx="35" cy="50" r="5" fill="#1A1A1A" />
        <circle cx="65" cy="50" r="5" fill="#1A1A1A" />
        {/* Smile */}
        <path d="M45 60 Q50 65 55 60" stroke="#1A1A1A" strokeWidth="3" strokeLinecap="round" />
        {/* Blushes */}
        <ellipse cx="25" cy="55" rx="6" ry="4" fill="#F48FB1" />
        <ellipse cx="75" cy="55" rx="6" ry="4" fill="#F48FB1" />
      </svg>
    );
  }
  if (type === 'capybara') {
    return (
      <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={svgClass}>
        {/* Ears */}
        <circle cx="25" cy="35" r="8" fill="#795548" />
        <circle cx="75" cy="35" r="8" fill="#795548" />
        {/* Head */}
        <rect x="20" y="30" width="60" height="55" rx="20" fill="#8D6E63" />
        {/* Snout */}
        <rect x="30" y="55" width="40" height="30" rx="15" fill="#A1887F" />
        {/* Eyes (chill, half closed) */}
        <path d="M30 45 L40 45" stroke="#1A1A1A" strokeWidth="3" strokeLinecap="round" />
        <path d="M60 45 L70 45" stroke="#1A1A1A" strokeWidth="3" strokeLinecap="round" />
        {/* Nose */}
        <ellipse cx="50" cy="60" rx="6" ry="4" fill="#3E2723" />
        {/* Mouth */}
        <path d="M50 64 L50 70 M45 70 Q50 75 55 70" stroke="#3E2723" strokeWidth="2" strokeLinecap="round" fill="none" />
      </svg>
    );
  }
  if (type === 'platypus') {
    return (
      <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={svgClass}>
        {/* Head */}
        <rect x="20" y="25" width="60" height="50" rx="25" fill="#00838F" />
        {/* Eyes */}
        <circle cx="35" cy="45" r="5" fill="#1A1A1A" />
        <circle cx="65" cy="45" r="5" fill="#1A1A1A" />
        {/* Bill */}
        <rect x="25" y="55" width="50" height="25" rx="12.5" fill="#FF8F00" />
        <path d="M35 65 L65 65" stroke="#E65100" strokeWidth="2" strokeLinecap="round" />
        {/* Nostrils */}
        <circle cx="40" cy="60" r="2" fill="#E65100" />
        <circle cx="60" cy="60" r="2" fill="#E65100" />
      </svg>
    );
  }
  if (type === 'dino') {
    return (
      <svg viewBox="0 0 26 26" fill="none" xmlns="http://www.w3.org/2000/svg" className={svgClass}>
        <rect x="0" y="0" width="26" height="26" rx="4" fill="#FFFFFF" />
        <path d="M14 2h8v1h-8Z M13 3h10v1h-10Z M13 4h2v1h-2Z M16 4h7v1h-7Z M13 5h10v1h-10Z M13 6h10v1h-10Z M13 7h10v1h-10Z M13 8h5v1h-5Z M13 9h8v1h-8Z M3 10h1v1h-1Z M12 10h5v1h-5Z M3 11h1v1h-1Z M11 11h6v1h-6Z M3 12h2v1h-2Z M9 12h10v1h-10Z M3 13h3v1h-3Z M8 13h9v1h-9Z M18 13h1v1h-1Z M3 14h14v1h-14Z M3 15h14v1h-14Z M4 16h12v1h-12Z M5 17h11v1h-11Z M6 18h9v1h-9Z M7 19h7v1h-7Z M8 20h3v1h-3Z M12 20h2v1h-2Z M8 21h2v1h-2Z M13 21h1v1h-1Z M8 22h1v1h-1Z M13 22h1v1h-1Z M8 23h2v1h-2Z M13 23h2v1h-2Z" fill="#535353" />
      </svg>
    );
  }
  if (type === 'android') {
    return (
      <svg viewBox="10 10 80 80" fill="none" xmlns="http://www.w3.org/2000/svg" className={svgClass}>
        {/* Antennas */}
        <path d="M35 25 L28 12" stroke="#A4C639" strokeWidth="4" strokeLinecap="round" />
        <path d="M65 25 L72 12" stroke="#A4C639" strokeWidth="4" strokeLinecap="round" />
        {/* Head */}
        <path d="M25 40 C25 15, 75 15, 75 40 Z" fill="#A4C639" />
        {/* Eyes */}
        <circle cx="38" cy="30" r="4" fill="#FFFFFF" />
        <circle cx="62" cy="30" r="4" fill="#FFFFFF" />
        {/* Body */}
        <path d="M25 43 H75 V65 C75 72, 70 77, 63 77 H37 C30 77, 25 72, 25 65 Z" fill="#A4C639" />
        {/* Arms */}
        <rect x="11" y="43" width="11" height="30" rx="5.5" fill="#A4C639" />
        <rect x="78" y="43" width="11" height="30" rx="5.5" fill="#A4C639" />
        {/* Legs */}
        <rect x="35" y="70" width="11" height="18" rx="5.5" fill="#A4C639" />
        <rect x="54" y="70" width="11" height="18" rx="5.5" fill="#A4C639" />
      </svg>
    );
  }
  
  return <span className={`flex items-center justify-center leading-none ${className}`}>{type}</span>;
};
