import { addDays, dayKey, parseKey } from './dates';

export const isTrainingDay = (settings, date) => settings.trainingDays.includes(date.getDay());

/** Score d'une journée : repas cochés + séance (si jour d'entraînement). Réussie à 80 %. */
export function dayScore(settings, log, date) {
  const entry = log[dayKey(date)] || {};
  const mealsDone = settings.meals.filter((m) => entry.meals?.[m.id]).length;
  const training = isTrainingDay(settings, date);
  const total = settings.meals.length + (training ? 1 : 0);
  const done = mealsDone + (training && entry.workoutDone ? 1 : 0);
  const ratio = total ? done / total : 0;
  return { done, total, ratio, success: total > 0 && ratio >= 0.8 };
}

/** Jours réussis d'affilée. Si aujourd'hui n'est pas encore réussi, on compte depuis hier. */
export function streak(settings, log, today = new Date()) {
  let d = new Date(today);
  if (!dayScore(settings, log, d).success) d = addDays(d, -1);
  let n = 0;
  while (n < 3650 && dayScore(settings, log, d).success) {
    n += 1;
    d = addDays(d, -1);
  }
  return n;
}

/** Séance A ou B : on alterne selon le nombre de séances déjà validées. */
export function sessionFor(log, date) {
  const key = dayKey(date);
  if (log[key]?.session) return log[key].session;
  const done = Object.entries(log).filter(([k, e]) => k < key && e?.workoutDone).length;
  return done % 2 === 0 ? 'A' : 'B';
}

export function nextTrainingDay(settings, date) {
  for (let i = 1; i <= 7; i += 1) {
    const d = addDays(date, i);
    if (isTrainingDay(settings, d)) return d;
  }
  return null;
}

/** Prise de poids en kg / semaine sur les ~4 dernières semaines (null si pas assez de recul). */
export function weeklyRate(sorted) {
  if (sorted.length < 2) return null;
  const last = sorted[sorted.length - 1];
  const lastDate = parseKey(last.date);
  const cutoff = addDays(lastDate, -28);
  let base = sorted.find((w) => parseKey(w.date) >= cutoff);
  if (!base || base === last) base = sorted[sorted.length - 2];
  const days = (lastDate - parseKey(base.date)) / 86400000;
  if (days < 6) return null;
  return ((last.kg - base.kg) / days) * 7;
}

export function rateAdvice(rate) {
  if (rate == null) return { tone: 'muted', text: 'Pèse-toi chaque dimanche matin pour voir ta tendance.' };
  if (rate < 0.2)
    return {
      tone: 'danger',
      text: "Ça monte trop lentement. Ajoute ~200 kcal par jour (un verre de lait entier + une poignée d'amandes, ou un 2e shaker).",
    };
  if (rate <= 0.6) return { tone: 'success', text: 'Rythme idéal (0,25 à 0,5 kg/semaine). Continue exactement comme ça.' };
  return {
    tone: 'accent',
    text: "Ça monte vite. Normal au début (eau et réserves), mais si ça dure plus d'un mois, retire ~150 kcal par jour.",
  };
}
