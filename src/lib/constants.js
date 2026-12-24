export const LEVELS = {
  dimotiko: { label: 'Δημοτικό',  slug: 'dimotiko', grades: [1,2,3,4,5,6],   color: '#166534', bg: '#dcfce7', accent: 'var(--green)' },
  gymnasio: { label: 'Γυμνάσιο', slug: 'gymnasio', grades: [7,8,9],          color: '#92400e', bg: '#fef3c7', accent: 'var(--amber)' },
  lykeio:   { label: 'Λύκειο',   slug: 'lykeio',   grades: [10,11,12],        color: '#5b21b6', bg: '#ede9fe', accent: '#7c3aed' },
};

export const GRADE_LABELS = {
  1: "Α΄ Δημοτικού", 2: "Β΄ Δημοτικού", 3: "Γ΄ Δημοτικού",
  4: "Δ΄ Δημοτικού", 5: "Ε΄ Δημοτικού", 6: "ΣΤ΄ Δημοτικού",
  7: "Α΄ Γυμνασίου", 8: "Β΄ Γυμνασίου", 9: "Γ΄ Γυμνασίου",
  10: "Α΄ Λυκείου",  11: "Β΄ Λυκείου",  12: "Γ΄ Λυκείου",
};

export const SUBJECT_ICONS = {
  'Μαθηματικά':           '∑',
  'Άλγεβρα':              '∑',
  'Γεωμετρία':            '△',
  'Γλώσσα':               'Α',
  'Νεοελληνική Γλώσσα':   'Α',
  'Αρχαία Ελληνικά':      'Ω',
  'Ιστορία':              '⚑',
  'Μελέτη Περιβάλλοντος': '🌿',
  'Φυσική':               '⚛',
  'Χημεία':               '⚗',
  'Γεωγραφία':            '🌍',
  'Θρησκευτικά':          '✦',
  'Πληροφορική':          '⌨',
  'Τ.Π.Ε.':               '⌨',
  'Βιολογία':             '🧬',
  'Οικιακή Οικονομία':    '⌂',
  'Κοιν. & Πολ. Αγωγή':  '⚖',
  'Θεατρική Αγωγή':       '🎭',
  'Φυσική Αγωγή':         '⚽',
  'Μουσική':              '♪',
  'default':              '📖',
};

// text: on the badge's own light background. ink: on the page, follows the theme.
export const LEVEL_BADGE = {
  dimotiko: { bg: '#dcfce7', text: '#166534', ink: 'var(--green-deep)', label: 'Δημοτικό'  },
  gymnasio: { bg: '#fef3c7', text: '#92400e', ink: 'var(--amber-deep)', label: 'Γυμνάσιο' },
  lykeio:   { bg: '#ede9fe', text: '#5b21b6', ink: 'var(--violet-deep)', label: 'Λύκειο'   },
};