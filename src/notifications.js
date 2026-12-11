import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { DAY_LONG, parseHM } from './dates';

const CHANNEL = 'rappels';
export const notifSupported = Platform.OS !== 'web';

if (notifSupported) {
  // Sans ce handler, une notif qui arrive pendant que l'appli est ouverte ne s'affiche pas.
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

const isGranted = (p) =>
  !!p &&
  (p.granted ||
    p.status === 'granted' ||
    p.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL);

/** Crée le canal Android (obligatoire avant la demande sur Android 13+) puis demande l'autorisation. */
export async function ensurePermission() {
  if (!notifSupported) return false;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: 'Rappels repas et séances',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
    });
  }
  if (isGranted(await Notifications.getPermissionsAsync())) return true;
  return isGranted(await Notifications.requestPermissionsAsync());
}

const daily = (time) => {
  const t = parseHM(time);
  return t && { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: t.hour, minute: t.minute, channelId: CHANNEL };
};

// expo-notifications : 1 = dimanche … 7 = samedi ; chez nous 0 = dimanche.
const weekly = (jsDay, time) => {
  const t = parseHM(time);
  return (
    t && {
      type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
      weekday: jsDay + 1,
      hour: t.hour,
      minute: t.minute,
      channelId: CHANNEL,
    }
  );
};

/** Efface tous les rappels puis reprogramme ceux des réglages. Renvoie le nombre de rappels actifs. */
export async function scheduleAll(settings) {
  if (!notifSupported) return 0;
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!settings.notificationsOn) return 0;

  const jobs = [];

  for (const meal of settings.meals) {
    jobs.push({
      content: {
        title: `${meal.emoji} ${meal.label} (${meal.kcal} kcal)`,
        body: meal.desc,
        data: { kind: 'meal', id: meal.id },
      },
      trigger: daily(meal.time),
    });
  }

  for (const day of settings.trainingDays) {
    jobs.push({
      content: {
        title: "🏋️ C'est l'heure de la séance",
        body: `Sors tes haltères : séance du ${DAY_LONG[day]}, 6 exercices, 45 minutes. Ouvre l'appli pour voir le programme.`,
        data: { kind: 'workout' },
      },
      trigger: weekly(day, settings.workoutTime),
    });
  }

  jobs.push({
    content: {
      title: '⚖️ Pesée de la semaine',
      body: 'À jeun, après être passé aux toilettes. Note ton poids dans l’appli.',
      data: { kind: 'weigh' },
    },
    trigger: weekly(settings.weighDay, settings.weighTime),
  });

  jobs.push({
    content: {
      title: '📋 Bilan du jour',
      body: 'Coche ce que tu as fait. Il manque un repas ? Un shaker de gainer rattrape tout.',
      data: { kind: 'evening' },
    },
    trigger: daily(settings.eveningCheck),
  });

  const valid = jobs.filter((j) => j.trigger);
  await Promise.all(valid.map((j) => Notifications.scheduleNotificationAsync(j)));
  return valid.length;
}

export async function sendTestNotification() {
  if (!notifSupported) return;
  await Notifications.scheduleNotificationAsync({
    content: { title: '✅ Les rappels marchent', body: 'Parfait. Maintenant, va manger 😄' },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 3, channelId: CHANNEL },
  });
}
