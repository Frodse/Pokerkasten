/* Einfache Strich-Icons (2 px, currentColor) statt Emojis, docs/design.md 4.16 */

const Svg = ({ children, label }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
    aria-hidden={label ? undefined : true} aria-label={label} role={label ? "img" : undefined}>
    {children}
  </svg>
);

export const IconPeople = () => (
  <Svg><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.6-3.6 3.3-5.5 6.5-5.5s5.9 1.9 6.5 5.5" /><circle cx="17" cy="9" r="2.5" /><path d="M16.5 14.6c2.6.1 4.5 1.8 5 4.9" /></Svg>
);
export const IconUndo = () => (
  <Svg><path d="M9 7H4V2" /><path d="M4 7c2-3 5-4.5 8.5-4.5A8.5 8.5 0 1 1 4.6 15" /></Svg>
);
export const IconPause = ({ label }) => (
  <Svg label={label}><path d="M9 5v14M15 5v14" /></Svg>
);
export const IconPlay = ({ label }) => (
  <Svg label={label}><path d="M7 4.5v15l12-7.5z" /></Svg>
);
export const IconWarning = () => (
  <Svg><path d="M12 3 2 20h20z" /><path d="M12 10v4M12 17v.5" /></Svg>
);
export const IconCards = () => (
  <Svg><rect x="3" y="5" width="11" height="15" rx="2" /><path d="M10 4.5 12 3.6a2 2 0 0 1 2.6 1.1L19.7 17a2 2 0 0 1-1.1 2.6l-3.6 1.5" /></Svg>
);
export const IconClock = () => (
  <Svg><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2.5 2.5M9.5 2.5h5" /></Svg>
);
export const IconTable = () => (
  <Svg><ellipse cx="12" cy="12" rx="9.5" ry="6.5" /><circle cx="12" cy="12" r="2" /></Svg>
);
export const IconRanking = () => (
  <Svg><path d="M3 21V14h5v7M8 21V9h8v12M16 21v-5h5v5M2 21h20" /><path d="M12 3.2l.9 1.8 2 .3-1.4 1.4.3 2-1.8-.9-1.8.9.3-2-1.4-1.4 2-.3z" /></Svg>
);
export const IconTrash = () => (
  <Svg><path d="M4 7h16M10 11v6M14 11v6M5.5 7l1 13h11l1-13M9 7V4h6v3" /></Svg>
);
// Teilen-Icon wie in Safari (Kasten mit Pfeil nach oben)
export const IconShare = () => (
  <Svg><path d="M12 3v12M8 7l4-4 4 4" /><path d="M8.5 10H6v10.5h12V10h-2.5" /></Svg>
);
export const IconCheck = () => (
  <Svg><path d="M4.5 12.5 9.5 17.5 19.5 6.5" /></Svg>
);
export const IconGear = () => (
  <Svg><circle cx="12" cy="12" r="3" /><path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8" /><circle cx="12" cy="12" r="6.5" /></Svg>
);
export const IconChevronDown = () => (
  <Svg><path d="M6 9.5 12 15.5 18 9.5" /></Svg>
);
