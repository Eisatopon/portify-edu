// One set of simple line icons for the whole site (decorative: labels carry the meaning).
const PATHS = {
  search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
  heart: <path d="M12 20.5 4.2 12.7a5 5 0 0 1 7.1-7.1l.7.7.7-.7a5 5 0 0 1 7.1 7.1z" />,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>,
  moon: <path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7z" />,
  chat: <><path d="M21 12a8 8 0 0 1-8 8H4l1.8-2.9A8 8 0 1 1 21 12z" /><path d="M9 12h.01M13 12h.01M17 12h.01" /></>,
  home: <><path d="m3 11 9-7 9 7" /><path d="M5.5 9.5V20h13V9.5M10 20v-6h4v6" /></>,
  filter: <path d="M4 7h9M17 7h3M4 17h3M11 17h9M15 4.8v4.4M9 14.8v4.4" />,
  download: <path d="M12 4v11M7.5 11 12 15.5 16.5 11M5 20h14" />,
  share: <><circle cx="6" cy="12" r="2.5" /><circle cx="17.5" cy="5.5" r="2.5" /><circle cx="17.5" cy="18.5" r="2.5" /><path d="m8.2 10.8 7-4M8.2 13.2l7 4" /></>,
  open: <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />,
  book: <path d="M12 6.5C10.5 5 8 4.5 4 4.5v14c4 0 6.5.5 8 2 1.5-1.5 4-2 8-2v-14c-4 0-6.5.5-8 2zM12 6.5v14" />,
  box: <path d="m12 3 8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9" />,
  dimotiko: <><path d="M4 20h16M6 20V10l6-5 6 5v10M12 5V2h4v2h-4" /><path d="M10.5 20v-4h3v4M12 11.5h.01" /></>,
  gymnasio: <path d="M4 20h16M4 9l8-5 8 5zM6.5 9v8M12 9v8M17.5 9v8M5 17h14" />,
  lykeio: <path d="M2 9.5 12 5l10 4.5L12 14zM6.5 11.800V16c1.5 1.5 3.300 2.200 5.5 2.200s4-.7 5.5-2.200v-4.200M22 9.5V15" />,
  down: <path d="m6 9 6 6 6-6" />,
  right: <path d="M5 12h14M13 6l6 6-6 6" />,
};

export default function Icon({ name, size = 20, fill = 'none', style }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke="currentColor" strokeWidth="1.8"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" style={{ flexShrink: 0, ...style }}>
      {PATHS[name]}
    </svg>
  );
}
