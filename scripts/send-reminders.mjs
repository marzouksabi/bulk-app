// Envoie les rappels dus à l'iPhone (notifications push web).
// Lancé toutes les 10 minutes par .github/workflows/rappels.yml.
//
// Variables d'environnement :
//   PUSH_SUBSCRIPTION   abonnement copié depuis l'appli (JSON, ou tableau JSON pour plusieurs appareils)
//   VAPID_PRIVATE_KEY   clé privée (secret GitHub) ; la clé publique est dans config/push.json
//   STATE_FILE          fichier où on note les rappels déjà envoyés aujourd'hui
//   TEST=true           envoie tout de suite une notification de test
//   DRY_RUN=1           prépare les requêtes sans rien envoyer
//   NOW=2026-12-14T07:58:00Z   simule une heure (pour tester)
import { createHash } from 'node:crypto';
import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import * as webpush from 'web-push';

const root = new URL('..', import.meta.url);
const readJSON = (rel) => JSON.parse(readFileSync(new URL(rel, root), 'utf8'));

const EARLY = 3; // minutes d'avance acceptées (le cron passe toutes les 10 min, souvent en retard)
const MAX_LATE = 75; // au-delà, le rappel n'a plus de sens (pas de « petit-déj » à midi)
const DAYS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const WEEKDAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const pad = (n) => String(n).padStart(2, '0');
const hhmm = (min) => `${pad(Math.floor(min / 60))}:${pad(min % 60)}`;

/** Date, jour de la semaine et minutes depuis minuit dans le fuseau donné. */
export function localNow(timeZone, date = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      weekday: 'short',
      hourCycle: 'h23',
    })
      .formatToParts(date)
      .map((p) => [p.type, p.value]),
  );
  return {
    day: `${parts.year}-${parts.month}-${parts.day}`,
    weekday: WEEKDAYS_EN.indexOf(parts.weekday),
    minutes: Number(parts.hour) * 60 + Number(parts.minute),
  };
}

function toMinutes(hm) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(hm ?? '').trim());
  if (!m || Number(m[1]) > 23 || Number(m[2]) > 59) {
    throw new Error(`Heure invalide dans config/rappels.json : "${hm}" (format attendu 08:00)`);
  }
  return Number(m[1]) * 60 + Number(m[2]);
}

/** Tous les rappels prévus un jour donné (0 = dimanche). */
export function remindersFor(config, weekday) {
  const list = config.meals.map((m) => ({
    id: `repas:${m.id}`,
    at: toMinutes(m.time),
    title: `${m.emoji} ${m.label} (${m.kcal} kcal)`,
    body: m.desc,
  }));
  if (config.trainingDays.includes(weekday)) {
    list.push({
      id: 'seance',
      at: toMinutes(config.workoutTime),
      title: "🏋️ C'est l'heure de la séance",
      body: `Sors tes haltères : séance du ${DAYS[weekday]}, 6 exercices, 45 minutes. Ouvre l'appli pour voir le programme.`,
    });
  }
  if (config.weighDay === weekday) {
    list.push({
      id: 'pesee',
      at: toMinutes(config.weighTime),
      title: '⚖️ Pesée de la semaine',
      body: 'À jeun, après être passé aux toilettes. Note ton poids dans l’appli.',
    });
  }
  list.push({
    id: 'bilan',
    at: toMinutes(config.eveningCheck),
    title: '📋 Bilan du jour',
    body: 'Coche ce que tu as fait. Il manque un repas ? Un shaker de gainer rattrape tout.',
  });
  return list;
}

/** Rappels à envoyer maintenant : l'heure est passée (ou presque), pas trop vieux, pas déjà envoyés. */
export function dueReminders(config, now, alreadySent) {
  return remindersFor(config, now.weekday).filter(
    (r) => !alreadySent.includes(r.id) && r.at - EARLY <= now.minutes && now.minutes - r.at <= MAX_LATE,
  );
}

function parseSubscriptions(raw) {
  if (!raw || !raw.trim()) return [];
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error('PUSH_SUBSCRIPTION n’est pas du JSON valide : recopie le code affiché dans l’appli.');
  }
  const list = Array.isArray(parsed) ? parsed : [parsed];
  for (const s of list) {
    if (!s?.endpoint || !s?.keys?.p256dh || !s?.keys?.auth) {
      throw new Error('PUSH_SUBSCRIPTION incomplet (endpoint ou keys manquants) : recopie le code de l’appli.');
    }
  }
  return list;
}

const fingerprint = (sub) => createHash('sha256').update(sub.endpoint).digest('hex').slice(0, 16);

function setOutput(name, value) {
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `${name}=${value}\n`);
}

function siteUrl() {
  const [owner, repo] = (process.env.GITHUB_REPOSITORY || '').split('/');
  // Le « subject » VAPID doit être une URL https ou un mailto ; Apple refuse localhost.
  return owner && repo ? `https://${owner.toLowerCase()}.github.io/${repo}/` : 'https://github.com/';
}

async function main() {
  const config = readJSON('config/rappels.json');
  const { vapidPublicKey } = readJSON('config/push.json');
  const test = process.env.TEST === 'true';
  const dryRun = process.env.DRY_RUN === '1';
  const stateFile = process.env.STATE_FILE || 'etat.json';

  const now = localNow(config.timezone || 'Europe/Paris', process.env.NOW ? new Date(process.env.NOW) : new Date());
  const state = existsSync(stateFile) ? JSON.parse(readFileSync(stateFile, 'utf8') || '{}') : {};
  const sentToday = state.day === now.day ? (state.sent ?? []) : [];
  const deadSubs = state.deadSubs ?? [];

  const toSend = test
    ? [{ id: 'test', title: '✅ Les rappels marchent', body: 'Parfait. Maintenant, va manger 😄' }]
    : dueReminders(config, now, sentToday);

  console.log(`${now.day} ${hhmm(now.minutes)} (${DAYS[now.weekday]}, ${config.timezone}) : ${toSend.length} rappel(s) dû(s)`);
  if (toSend.length === 0) return setOutput('changed', 'false');

  const subs = parseSubscriptions(process.env.PUSH_SUBSCRIPTION);
  if (subs.length === 0) {
    // Pas encore configuré : on ne fait pas échouer le workflow (sinon un e-mail toutes les 10 min).
    console.log('Secret PUSH_SUBSCRIPTION absent : rien à envoyer. Active les notifications dans l’appli (Réglages).');
    return setOutput('changed', 'false');
  }
  if (!process.env.VAPID_PRIVATE_KEY && !dryRun) {
    throw new Error('Secret VAPID_PRIVATE_KEY absent : voir LISEZMOI.md.');
  }
  webpush.setVapidDetails(siteUrl(), vapidPublicKey, process.env.VAPID_PRIVATE_KEY || webpush.generateVAPIDKeys().privateKey);

  const delivered = [];
  const newlyDead = [];
  let failures = 0;

  for (const r of toSend) {
    const payload = JSON.stringify({ title: r.title, body: r.body, tag: r.id });
    let ok = false;
    for (const sub of subs) {
      const fp = fingerprint(sub);
      if (deadSubs.includes(fp) && !test) continue;
      if (dryRun) {
        const req = webpush.generateRequestDetails(sub, payload, { TTL: 3600, urgency: 'high' });
        console.log(`[essai] ${r.id} → ${new URL(req.endpoint).host}, ${req.body.length} octets chiffrés`);
        ok = true;
        continue;
      }
      try {
        await webpush.sendNotification(sub, payload, { TTL: 3600, urgency: 'high' });
        console.log(`Envoyé : ${r.title}`);
        ok = true;
      } catch (e) {
        failures += 1;
        console.error(`Échec pour « ${r.title} » : ${e.statusCode ?? ''} ${e.body || e.message}`);
        if (e.statusCode === 404 || e.statusCode === 410) {
          console.error('Abonnement expiré : réactive les notifications dans l’appli et mets à jour PUSH_SUBSCRIPTION.');
          if (!newlyDead.includes(fp)) newlyDead.push(fp);
        }
      }
    }
    if (ok) delivered.push(r.id);
  }

  if (!test && !dryRun) {
    const next = {
      day: now.day,
      sent: [...sentToday, ...delivered],
      deadSubs: [...deadSubs, ...newlyDead],
    };
    writeFileSync(stateFile, `${JSON.stringify(next, null, 2)}\n`);
    setOutput('changed', 'true');
  }

  if (failures > 0) process.exitCode = 1;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  });
}
