import { useEffect, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { DAY_LONG } from '../dates';
import { currentSubscription, githubLinks, isIOS, isStandalone, pushSupported, subscribe } from '../webpush';
import { Header, PageTitle } from '../components';
import { Field, NumberInput, toNumber } from './SettingsScreen';
import { colors, ui } from '../theme';

const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

function LinkButton({ label, url }) {
  if (!url) return null;
  return (
    <Pressable style={ui.buttonGhost} onPress={() => Linking.openURL(url)}>
      <Text style={ui.buttonGhostText}>{label} ↗</Text>
    </Pressable>
  );
}

function Step({ n, title, children }) {
  return (
    <View style={{ gap: 8 }}>
      <Text style={[ui.text, { fontWeight: '500' }]}>
        {n}. {title}
      </Text>
      {children}
    </View>
  );
}

export default function WebSettingsScreen({ settings, onSave }) {
  const links = githubLinks();
  const [sub, setSub] = useState(null);
  const [pushMsg, setPushMsg] = useState(null);
  const [copied, setCopied] = useState(false);
  const [draft, setDraft] = useState({
    kcalTarget: settings.kcalTarget,
    startWeight: settings.startWeight,
    goalWeight: settings.goalWeight,
  });
  const [saveMsg, setSaveMsg] = useState(null);

  useEffect(() => {
    currentSubscription().then(setSub).catch(() => {});
  }, []);

  const needsHomeScreen = isIOS() && !isStandalone();
  const canPush = pushSupported() && !needsHomeScreen;
  const subText = sub ? JSON.stringify(sub) : '';

  const activate = () => {
    setPushMsg(null);
    subscribe()
      .then((s) => {
        setSub(s);
        setPushMsg({ ok: true, text: 'Notifications autorisées. Passe à l’étape 2.' });
      })
      .catch((e) => setPushMsg({ ok: false, text: e?.message ?? String(e) }));
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(subText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setPushMsg({ ok: false, text: 'Copie impossible : sélectionne le texte à la main.' });
    }
  };

  const save = async () => {
    const clean = {
      ...settings,
      kcalTarget: Math.round(toNumber(draft.kcalTarget)),
      startWeight: toNumber(draft.startWeight),
      goalWeight: toNumber(draft.goalWeight),
    };
    if ([clean.kcalTarget, clean.startWeight, clean.goalWeight].some((n) => !Number.isFinite(n) || n <= 0)) {
      setSaveMsg({ ok: false, text: 'Un nombre est invalide.' });
      return;
    }
    await onSave(clean);
    setSaveMsg({ ok: true, text: '✅ Enregistré.' });
  };

  const days = WEEK_ORDER.filter((d) => settings.trainingDays.includes(d)).map((d) => DAY_LONG[d]);

  return (
    <ScrollView contentContainerStyle={ui.screen} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
      <Header goalWeight={settings.goalWeight} bellDot={!sub} />
      <PageTitle eyebrow="Configuration" title="Réglages" />

      <View style={ui.card}>
        <Text style={ui.h2}>Notifications</Text>
        {!pushSupported() && !needsHomeScreen ? (
          <Text style={ui.muted}>Ce navigateur ne gère pas les notifications push.</Text>
        ) : needsHomeScreen ? (
          <Text style={ui.muted}>
            Sur iPhone, les notifications ne marchent que depuis l'écran d'accueil :{'\n'}1. Dans Safari, touche le
            bouton Partager (carré avec une flèche).{'\n'}2. Choisis « Sur l'écran d'accueil ».{'\n'}3. Ouvre Bulk depuis
            sa nouvelle icône et reviens ici.
          </Text>
        ) : (
          <>
            <Step n={1} title="Autoriser les notifications">
              <Pressable style={sub ? ui.buttonGhost : ui.button} onPress={activate}>
                <Text style={sub ? ui.buttonGhostText : ui.buttonText}>
                  {sub ? 'Notifications activées ✅ (toucher pour revérifier)' : 'Activer les notifications'}
                </Text>
              </Pressable>
            </Step>
            {sub && (
              <Step n={2} title="Donner ton abonnement à GitHub">
                <Text style={ui.muted}>
                  Copie ce code, puis sur GitHub : Settings → Secrets and variables → Actions → « New repository secret
                  ». Nom : PUSH_SUBSCRIPTION, valeur : le code. (À refaire seulement si tu réinstalles l'appli.)
                </Text>
                <TextInput style={[ui.input, styles.code]} value={subText} editable={false} multiline selectTextOnFocus />
                <Pressable style={ui.button} onPress={copy}>
                  <Text style={ui.buttonText}>{copied ? 'Copié ✅' : 'Copier le code'}</Text>
                </Pressable>
                <LinkButton label="Ouvrir les secrets GitHub" url={links?.secrets} />
              </Step>
            )}
            {sub && (
              <Step n={3} title="Tester">
                <Text style={ui.muted}>
                  Sur GitHub : onglet Actions → « Rappels » → « Run workflow ». La notif arrive en moins d'une minute.
                </Text>
                <LinkButton label="Ouvrir le workflow Rappels" url={links?.workflow} />
              </Step>
            )}
          </>
        )}
        {pushMsg && <Text style={[ui.muted, { color: pushMsg.ok ? colors.success : colors.danger }]}>{pushMsg.text}</Text>}
      </View>

      <View style={ui.card}>
        <Text style={ui.h2}>Horaires des rappels</Text>
        {settings.meals.map((m) => (
          <View key={m.id} style={ui.between}>
            <Text style={ui.text}>{m.label}</Text>
            <Text style={ui.muted}>
              {m.time} · {m.kcal} kcal
            </Text>
          </View>
        ))}
        <View style={ui.between}>
          <Text style={ui.text}>Séances</Text>
          <Text style={[ui.muted, { flexShrink: 1, textAlign: 'right' }]}>
            {days.join(', ') || 'aucune'} à {settings.workoutTime}
          </Text>
        </View>
        <View style={ui.between}>
          <Text style={ui.text}>Pesée</Text>
          <Text style={ui.muted}>
            {DAY_LONG[settings.weighDay]} à {settings.weighTime}
          </Text>
        </View>
        <View style={ui.between}>
          <Text style={ui.text}>Bilan du soir</Text>
          <Text style={ui.muted}>{settings.eveningCheck}</Text>
        </View>
        <Text style={ui.muted}>
          Ces horaires sont dans config/rappels.json sur GitHub. Modifie-les là-bas : le site et les rappels se mettent à
          jour tout seuls en 2 ou 3 minutes. Les rappels arrivent avec 5 à 15 minutes de retard environ (le cron de
          GitHub n'est pas à la minute près).
        </Text>
        <LinkButton label="Modifier les horaires sur GitHub" url={links?.config} />
      </View>

      <View style={ui.card}>
        <Text style={ui.h2}>Objectifs</Text>
        <Field label="Calories visées par jour">
          <NumberInput value={draft.kcalTarget} onChange={(t) => setDraft({ ...draft, kcalTarget: t })} suffix="kcal" />
        </Field>
        <Field label="Poids de départ">
          <NumberInput value={draft.startWeight} onChange={(t) => setDraft({ ...draft, startWeight: t })} suffix="kg" />
        </Field>
        <Field label="Objectif">
          <NumberInput value={draft.goalWeight} onChange={(t) => setDraft({ ...draft, goalWeight: t })} suffix="kg" />
        </Field>
        {saveMsg && <Text style={[ui.muted, { color: saveMsg.ok ? colors.success : colors.danger }]}>{saveMsg.text}</Text>}
        <Pressable style={ui.button} onPress={save}>
          <Text style={ui.buttonText}>Enregistrer</Text>
        </Pressable>
        <Text style={ui.muted}>Ces réglages et ton suivi restent sur ton téléphone, ils ne vont pas sur GitHub.</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  code: { fontFamily: 'monospace', fontSize: 11, minHeight: 90, color: colors.muted },
});
