// Notifications de la version web (iPhone : appli ajoutée à l'écran d'accueil, iOS 16.4+).
// Le site s'abonne au service de push du navigateur ; le cron GitHub envoie ensuite
// les rappels à cet abonnement (secret PUSH_SUBSCRIPTION).
import { Platform } from 'react-native';
import PUSH from '../config/push.json';

const isWeb = Platform.OS === 'web' && typeof window !== 'undefined';

export const pushSupported = () =>
  isWeb && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

export const isIOS = () => isWeb && /iPhone|iPad|iPod/.test(navigator.userAgent);

export const isStandalone = () =>
  isWeb && (window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true);

/** Dossier du site : "/" en local, "/nom-du-depot/" sur GitHub Pages. */
const basePath = () => window.location.pathname.replace(/[^/]*$/, '');

export async function registerServiceWorker() {
  if (!isWeb || !('serviceWorker' in navigator)) return null;
  try {
    return await navigator.serviceWorker.register(`${basePath()}sw.js`, { scope: basePath() });
  } catch (e) {
    console.warn('Service worker', e);
    return null;
  }
}

function urlBase64ToUint8Array(base64) {
  const padding = '='.repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

export async function currentSubscription() {
  if (!pushSupported()) return null;
  const reg = await navigator.serviceWorker.getRegistration(basePath());
  const sub = reg ? await reg.pushManager.getSubscription() : null;
  return sub ? sub.toJSON() : null;
}

/** À appeler directement dans un appui sur un bouton (exigé par Safari). */
export async function subscribe() {
  // requestPermission doit partir avant tout await, sinon iOS refuse (geste utilisateur perdu).
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    throw new Error('Notifications refusées. Réglages iPhone → Notifications → Bulk pour les autoriser.');
  }
  await registerServiceWorker();
  const reg = await navigator.serviceWorker.ready;
  const existing = await reg.pushManager.getSubscription();
  const sub =
    existing ||
    (await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(PUSH.vapidPublicKey),
    }));
  return sub.toJSON();
}

/** Liens vers le dépôt GitHub, déduits de l'adresse https://pseudo.github.io/depot/. */
export function githubLinks() {
  if (!isWeb) return null;
  const owner = /^([^.]+)\.github\.io$/i.exec(window.location.hostname)?.[1];
  const repo = window.location.pathname.split('/').filter(Boolean)[0];
  if (!owner || !repo) return null;
  const base = `https://github.com/${owner}/${repo}`;
  return {
    secrets: `${base}/settings/secrets/actions`,
    config: `${base}/edit/main/config/rappels.json`,
    workflow: `${base}/actions/workflows/rappels.yml`,
  };
}
