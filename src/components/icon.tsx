"use client";

export type IconName =
  | "grid" | "building" | "file" | "receipt" | "upload" | "plug" | "check"
  | "chart" | "users" | "settings" | "spark" | "search" | "bell" | "chevron"
  | "plus" | "arrow" | "more" | "clock" | "alert" | "calendar" | "download"
  | "filter" | "external" | "menu" | "close" | "globe" | "shield" | "mail"
  | "checkCircle" | "xCircle" | "info" | "send" | "paperclip" | "refresh"
  | "sun" | "moon" | "trend" | "document" | "edit" | "home";

const paths: Record<IconName, string> = {
  grid: "M3 3h7v7H3z M14 3h7v7h-7z M14 14h7v7h-7z M3 14h7v7H3z",
  building: "M3 21h18 M5 21V7l7-4 7 4v14 M9 10v2 M15 10v2 M9 15v2 M15 15v2",
  file: "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z M14 2v6h6 M8 13h8 M8 17h8",
  receipt: "M4 3v18l3-2 3 2 3-2 3 2 4-2V3l-4 2-3-2-3 2-3-2z M8 9h8 M8 13h6",
  upload: "M12 16V4 M7 9l5-5 5 5 M4 16v4h16v-4",
  plug: "M9 7V3 M15 7V3 M7 7h10v4a5 5 0 0 1-10 0z M12 16v5",
  check: "m5 12 4 4L19 6",
  chart: "M4 20V10 M10 20V4 M16 20v-7 M22 20H2",
  users: "M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M20 8v6 M23 11h-6",
  settings: "M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-1.7 3-.2-.1a1.7 1.7 0 0 0-1.8.3l-.1.1h-3.5l-.1-.2a1.7 1.7 0 0 0-1.5-1 1.7 1.7 0 0 0-1.5 1l-.1.2H5.8l-.1-.2a1.7 1.7 0 0 0-1.8-.2l-.2.1-1.7-3 .1-.1a1.7 1.7 0 0 0 .3-1.9l-.1-.2V11l.2-.1a1.7 1.7 0 0 0 .7-1.8l-.1-.2 1.7-3 .2.1a1.7 1.7 0 0 0 1.8-.3l.1-.1h3.5l.1.2a1.7 1.7 0 0 0 1.5 1 1.7 1.7 0 0 0 1.5-1l.1-.2h3.5l.1.2a1.7 1.7 0 0 0 1.8.2l.2-.1 1.7 3-.1.1a1.7 1.7 0 0 0-.3 1.9l.1.2v3z",
  spark: "m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-2-5.8L4 11l6-2.2z M19 15l1 2.5 2 .5-2 .8-1 2.2-.8-2.2L16 18l2.2-.5z",
  search: "m20 20-4.5-4.5 M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0z",
  bell: "M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9 M10 21h4",
  chevron: "m6 9 6 6 6-6",
  plus: "M12 5v14 M5 12h14",
  arrow: "M5 12h14 M13 6l6 6-6 6",
  more: "M5 12h.01 M12 12h.01 M19 12h.01",
  clock: "M12 8v4l3 2 M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z",
  alert: "M12 9v4 M12 17h.01 M10.3 3.8 2.2 18a2 2 0 0 0 1.7 3h16.2a2 2 0 0 0 1.7-3L13.7 3.8a2 2 0 0 0-3.4 0z",
  calendar: "M8 2v4 M16 2v4 M3 10h18 M5 4h14a2 2 0 0 1 2 2v14H3V6a2 2 0 0 1 2-2z",
  download: "M12 3v12 M7 10l5 5 5-5 M4 19v2h16v-2",
  filter: "M4 6h16 M7 12h10 M10 18h4",
  external: "M14 3h7v7 M10 14 21 3 M19 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h6",
  menu: "M4 6h16 M4 12h16 M4 18h16",
  close: "m6 6 12 12 M18 6 6 18",
  globe: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z M2 12h20 M12 2a15 15 0 0 1 0 20 M12 2a15 15 0 0 0 0 20",
  shield: "M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z M9 12l2 2 4-4",
  mail: "M4 5h16v14H4z M4 7l8 6 8-6",
  checkCircle: "M22 11.1V12a10 10 0 1 1-5.9-9.1 M22 4 12 14l-3-3",
  xCircle: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z M15 9l-6 6 M9 9l6 6",
  info: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z M12 11v5 M12 7h.01",
  send: "m22 2-7 20-4-9-9-4z M22 2 11 13",
  paperclip: "m21 11.5-8.5 8.5a5 5 0 0 1-7-7l9-9a3.5 3.5 0 0 1 5 5l-9 9a2 2 0 0 1-3-3l8-8",
  refresh: "M20 7v5h-5 M4 17v-5h5 M5.6 9a7 7 0 0 1 11.5-2L20 12 M4 12l2.9 5a7 7 0 0 0 11.5-2",
  sun: "M12 3v2 M12 19v2 M4.2 4.2l1.4 1.4 M18.4 18.4l1.4 1.4 M3 12h2 M19 12h2 M4.2 19.8l1.4-1.4 M18.4 5.6l1.4-1.4 M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z",
  moon: "M20 15.5A8 8 0 0 1 8.5 4 8 8 0 1 0 20 15.5z",
  trend: "m3 17 6-6 4 4 8-8 M15 7h6v6",
  document: "M7 3h7l5 5v13H7z M14 3v5h5 M10 13h6 M10 17h6",
  edit: "M12 20h9 M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4z",
  home: "m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7h-6v7H4a1 1 0 0 1-1-1z"
};

export function Icon({ name, size = 18, strokeWidth = 1.8, className = "" }: { name: IconName; size?: number; strokeWidth?: number; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}
