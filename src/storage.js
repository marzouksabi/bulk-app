import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_SETTINGS, SCHEDULE_FROM_CONFIG } from './data';

const KEYS = {
  settings: 'bulk.settings',
  log: 'bulk.log', // { 'AAAA-MM-JJ': { meals: {id: bool}, exercises: {i: bool}, workoutDone, session } }
  weights: 'bulk.weights', // [{ date: 'AAAA-MM-JJ', kg }]
};

async function readJSON(key, fallback) {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

const writeJSON = (key, value) => AsyncStorage.setItem(key, JSON.stringify(value)).catch(() => {});

export async function loadAll() {
  const [settings, log, weights] = await Promise.all([
    readJSON(KEYS.settings, null),
    readJSON(KEYS.log, {}),
    readJSON(KEYS.weights, []),
  ]);
  // Sur le web, le cron GitHub envoie les rappels d'après config/rappels.json :
  // on affiche donc toujours ces horaires-là, pour que l'appli et les notifs restent d'accord.
  const schedule = Platform.OS === 'web' ? SCHEDULE_FROM_CONFIG : {};
  return {
    settings: { ...DEFAULT_SETTINGS, ...(settings || {}), ...schedule },
    log: log || {},
    weights: Array.isArray(weights) ? weights : [],
  };
}

export const saveSettings = (s) => writeJSON(KEYS.settings, s);
export const saveLog = (l) => writeJSON(KEYS.log, l);
export const saveWeights = (w) => writeJSON(KEYS.weights, w);
