/**
 * Bindgram's own line icons: 24px, 1.75 stroke, round caps and joins, drawn in currentColor.
 * Everything else comes from Lucide at the same stroke weight.
 */
function Icon({ size = 20, children, className, label }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden={label ? undefined : "true"}
      role={label ? "img" : undefined}
      aria-label={label}
      focusable="false"
    >
      {children}
    </svg>
  );
}

export const BookOpenIcon = (p) => (
  <Icon {...p}>
    <path d="M12 6.5C10 5 7.5 4.5 4 4.5v13c3.5 0 6 .5 8 2 2-1.5 4.5-2 8-2v-13c-3.5 0-6 .5-8 2z" />
    <path d="M12 6.5v13" />
  </Icon>
);

export const BookmarkIcon = (p) => (
  <Icon {...p}>
    <path d="M7 3.5h10v17l-5-4-5 4z" />
  </Icon>
);

export const QuickNoteIcon = (p) => (
  <Icon {...p}>
    <path d="M5 4.5h9l5 5v10H5z" />
    <path d="M14 4.5v5h5" />
    <path d="M8.5 13h7M8.5 16.5h4.5" />
  </Icon>
);

export const CalendarIcon = (p) => (
  <Icon {...p}>
    <rect x="4" y="5.5" width="16" height="14" rx="2" />
    <path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" />
  </Icon>
);

export const SessionTimerIcon = (p) => (
  <Icon {...p}>
    <circle cx="12" cy="13.5" r="7" />
    <path d="M12 10v3.5l2.5 1.5M10 3.5h4" />
  </Icon>
);

export const SproutIcon = (p) => (
  <Icon {...p}>
    <path d="M12 20v-8" />
    <path d="M12 12c0-4 2.5-6.5 7-6.5 0 4.5-2.5 6.5-7 6.5z" />
    <path d="M12 14.5C12 11.5 10 9.5 5 9.5c0 3.5 2 5 7 5z" />
  </Icon>
);

export const ReviseIcon = (p) => (
  <Icon {...p}>
    <path d="M19.5 12a7.5 7.5 0 0 1-13 5.1" />
    <path d="M4.5 12a7.5 7.5 0 0 1 13-5.1" />
    <path d="M17.5 3.5v3.4h-3.4" />
    <path d="M6.5 20.5v-3.4h3.4" />
  </Icon>
);

/** Marks AI-generated content. Always paired with a text label. */
export const AiAssistIcon = (p) => (
  <Icon {...p}>
    <path d="M12 3.5l1.8 5.2 5.2 1.8-5.2 1.8L12 17.5l-1.8-5.2L5 10.5l5.2-1.8z" />
    <path d="M18.5 16v4M16.5 18h4" />
  </Icon>
);
