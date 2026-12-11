import { Platform, StyleSheet } from 'react-native';

// Style « verre dépoli » : panneaux translucides et flous posés sur un fond d'ambiance,
// chiffres fins, une seule couleur d'accent. Pour changer d'ambiance, change `accent*`.
export const colors = {
  bg: '#0C1218',
  text: '#EEF3F8',
  textSoft: 'rgba(232, 240, 248, 0.80)',
  muted: 'rgba(214, 226, 238, 0.56)',
  faint: 'rgba(214, 226, 238, 0.30)',

  accent: '#8CC8F7',
  accentStrong: '#5FA8E6',
  accentSoft: 'rgba(140, 200, 247, 0.16)',
  accentInk: '#0B1824', // texte posé sur l'accent

  glass: 'rgba(30, 41, 54, 0.46)',
  glassStrong: 'rgba(20, 28, 38, 0.72)',
  tile: 'rgba(255, 255, 255, 0.045)',
  field: 'rgba(255, 255, 255, 0.06)',
  border: 'rgba(255, 255, 255, 0.11)',
  borderSoft: 'rgba(255, 255, 255, 0.06)',

  danger: '#F4A6A6',
  dangerSoft: 'rgba(244, 166, 166, 0.14)',

  // Anciens noms, encore utilisés par quelques écrans
  card: 'rgba(30, 41, 54, 0.46)',
  cardAlt: 'rgba(255, 255, 255, 0.06)',
  success: '#8CC8F7',
};

/** Flou d'arrière-plan : vrai flou sur le web (Safari iPhone compris), simple voile ailleurs. */
export const blur = (px) => (Platform.OS === 'web' ? { backdropFilter: `blur(${px}px) saturate(140%)` } : {});

export const ui = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.bg },
  screen: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 130, gap: 14 },

  card: {
    backgroundColor: colors.glass,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 18,
    gap: 12,
    ...blur(24),
  },
  tile: {
    backgroundColor: colors.tile,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    padding: 14,
    gap: 6,
    overflow: 'hidden',
  },

  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },

  eyebrow: { color: colors.muted, fontSize: 11, letterSpacing: 2.4, textTransform: 'uppercase', fontWeight: '500' },
  h1: { color: colors.text, fontSize: 34, fontWeight: '300', letterSpacing: -0.8 },
  h2: { color: colors.text, fontSize: 19, fontWeight: '400', letterSpacing: -0.2 },
  label: { color: colors.textSoft, fontSize: 13, fontWeight: '400' },
  text: { color: colors.text, fontSize: 15 },
  muted: { color: colors.muted, fontSize: 13, lineHeight: 18 },
  big: { color: colors.text, fontSize: 32, fontWeight: '300', letterSpacing: -1 },
  unit: { color: colors.muted, fontSize: 13, marginLeft: 3 },

  input: {
    backgroundColor: colors.field,
    color: colors.text,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 16, // sous 16 px, Safari iPhone zoome à chaque fois qu'on touche le champ
    borderWidth: 1,
    borderColor: colors.borderSoft,
  },
  inputError: { borderColor: colors.danger },

  button: {
    backgroundColor: colors.accent,
    borderRadius: 999,
    paddingVertical: 14,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  buttonText: { color: colors.accentInk, fontWeight: '600', fontSize: 15 },
  buttonGhost: {
    borderRadius: 999,
    paddingVertical: 12,
    paddingHorizontal: 18,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.tile,
  },
  buttonGhostText: { color: colors.text, fontWeight: '500', fontSize: 15 },
});

/** 2800 → "2 800" */
export const fmtInt = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
