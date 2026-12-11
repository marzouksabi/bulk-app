import RAPPELS from '../config/rappels.json';

// Horaires des rappels : config/rappels.json (fichier partagé avec le cron GitHub).
// Jours : 0 = dimanche, 1 = lundi … 6 = samedi (comme Date.getDay()).
export const SCHEDULE_KEYS = ['meals', 'trainingDays', 'workoutTime', 'weighDay', 'weighTime', 'eveningCheck'];

export const SCHEDULE_FROM_CONFIG = Object.fromEntries(SCHEDULE_KEYS.map((k) => [k, RAPPELS[k]]));

// Valeurs par défaut : sur Expo Go, tout est modifiable dans l'onglet Réglages.
// Sur la version web, les horaires viennent toujours de config/rappels.json.
export const DEFAULT_SETTINGS = {
  notificationsOn: true,
  kcalTarget: 2800,
  startWeight: 48,
  goalWeight: 60,
  ...SCHEDULE_FROM_CONFIG,
};

export const EQUIPMENT = '2 haltères de 10 kg';

// Full body à la maison, 3 séances par semaine en alternant A et B.
// Matériel : 2 haltères de 10 kg, une chaise solide, le sol.
// Avec des charges fixes, on progresse en reps puis en difficulté (`harder`) :
// quand tu fais le haut de la fourchette sur toutes les séries, passe à la version plus dure.
export const PROGRAM = {
  A: [
    {
      name: 'Squat haltères',
      sets: '4 × 12–20 · descente en 3 s',
      harder: 'Trop facile : pause 2 s en bas, ou passe aux fentes bulgares.',
    },
    {
      name: 'Pompes',
      sets: '4 × max · garde 1–2 reps en réserve',
      harder: 'Trop facile : pieds surélevés sur une chaise.',
    },
    {
      name: 'Rowing un bras',
      sets: '4 × 10–15 par bras · main sur une chaise',
      harder: 'Trop facile : pause 1 s en haut, descente en 3 s.',
    },
    {
      name: 'Développé militaire haltères',
      sets: '3 × 8–12',
      harder: 'Trop facile : debout, un bras à la fois.',
    },
    {
      name: 'Curl haltères',
      sets: '3 × 10–15',
      harder: 'Trop facile : descente en 4 s.',
    },
    {
      name: 'Gainage planche',
      sets: '3 × 30–60 s',
      harder: 'Trop facile : lève un bras devant toi, en alternant.',
    },
  ],
  B: [
    {
      name: 'Fentes bulgares haltères',
      sets: '3 × 8–12 par jambe · pied arrière sur une chaise',
      harder: 'Trop facile : descente en 3 s et pause en bas.',
    },
    {
      name: 'Soulevé de terre roumain haltères',
      sets: '4 × 12–15 · descente en 3 s',
      harder: 'Trop facile : sur une jambe, avec les deux haltères.',
    },
    {
      name: 'Développé couché au sol',
      sets: '4 × 10–15',
      harder: 'Trop facile : pause 2 s coudes au sol, ou un bras à la fois.',
    },
    {
      name: 'Pompes piquées (pike)',
      sets: '3 × 6–12',
      harder: 'Trop facile : pieds surélevés sur une chaise.',
    },
    {
      name: 'Extension triceps au-dessus de la tête',
      sets: '3 × 10–15 · un haltère à deux mains',
      harder: 'Trop facile : descente en 4 s.',
    },
    {
      name: 'Hollow hold',
      sets: '3 × 20–40 s',
      harder: 'Trop facile : bras tendus derrière la tête.',
    },
  ],
};

export const QUOTES = [
  'La régularité bat la motivation.',
  "Pas besoin d'une journée parfaite. Juste d'une journée cochée.",
  "Un repas de plus aujourd'hui, c'est des kilos dans trois mois.",
  'Les muscles se construisent à table autant qu’à la salle.',
  'Tu rates un repas ? OK. Jamais deux de suite.',
  'Le gainer, c’est 2 minutes. Pas besoin d’avoir faim.',
  'Ceux qui progressent ne sont pas plus motivés. Ils ont juste un rythme.',
];
