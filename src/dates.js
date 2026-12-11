export const DAY_LONG = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
export const DAY_SHORT = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];
const MONTHS = [
  'janvier', 'février', 'mars', 'avril', 'mai', 'juin',
  'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre',
];

export const pad = (n) => String(n).padStart(2, '0');

/** Clé locale AAAA-MM-JJ (pas d'UTC, sinon la journée change à 1 h du matin). */
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const parseKey = (key) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
};

export const addDays = (d, n) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};

/** "8:00", "08:00" ou "8h00" → { hour, minute }, sinon null. */
export function parseHM(str) {
  const m = /^(\d{1,2})\s*[:hH]\s*(\d{2})$/.exec(String(str ?? '').trim());
  if (!m) return null;
  const hour = Number(m[1]);
  const minute = Number(m[2]);
  if (hour > 23 || minute > 59) return null;
  return { hour, minute };
}

export const normalizeHM = (str) => {
  const t = parseHM(str);
  return t ? `${pad(t.hour)}:${pad(t.minute)}` : null;
};

export const minutesOf = (str) => {
  const t = parseHM(str);
  return t ? t.hour * 60 + t.minute : 0;
};

export const fmtDateFR = (d) => `${DAY_LONG[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;

export const fmtShort = (key) => {
  const d = parseKey(key);
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`;
};
