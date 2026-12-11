import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { DEFAULT_SETTINGS, EQUIPMENT } from '../data';
import { DAY_LONG, DAY_SHORT, normalizeHM } from '../dates';
import { notifSupported, sendTestNotification } from '../notifications';
import { Chip, Header, PageTitle } from '../components';
import { colors, ui } from '../theme';

const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0]; // lundi → dimanche

function TimeInput({ value, onChange }) {
  const bad = normalizeHM(value) == null;
  return (
    <TextInput
      style={[ui.input, styles.time, bad && ui.inputError]}
      value={value}
      onChangeText={onChange}
      placeholder="08:00"
      placeholderTextColor={colors.muted}
      keyboardType="numbers-and-punctuation"
      maxLength={5}
    />
  );
}

export function NumberInput({ value, onChange, suffix, width = 80 }) {
  return (
    <View style={ui.row}>
      <TextInput
        style={[ui.input, { width, textAlign: 'center' }]}
        value={String(value)}
        onChangeText={onChange}
        keyboardType="decimal-pad"
        maxLength={6}
      />
      {!!suffix && <Text style={ui.muted}>{suffix}</Text>}
    </View>
  );
}

export function Field({ label, children, hint }) {
  return (
    <View style={{ gap: 6 }}>
      <View style={ui.between}>
        <Text style={[ui.text, { flex: 1 }]}>{label}</Text>
        {children}
      </View>
      {!!hint && <Text style={ui.muted}>{hint}</Text>}
    </View>
  );
}

export const toNumber = (v) => Number(String(v).replace(',', '.'));

export default function SettingsScreen({ settings, onSave }) {
  const [draft, setDraft] = useState(settings);
  const [message, setMessage] = useState(null);
  const [saving, setSaving] = useState(false);

  const set = (patch) => {
    setDraft((d) => ({ ...d, ...patch }));
    setMessage(null);
  };
  const setMeal = (id, patch) => set({ meals: draft.meals.map((m) => (m.id === id ? { ...m, ...patch } : m)) });
  const toggleDay = (day) =>
    set({
      trainingDays: draft.trainingDays.includes(day)
        ? draft.trainingDays.filter((d) => d !== day)
        : [...draft.trainingDays, day].sort(),
    });

  const totalKcal = draft.meals.reduce((s, m) => s + (toNumber(m.kcal) || 0), 0);

  const save = async () => {
    const times = [draft.workoutTime, draft.weighTime, draft.eveningCheck, ...draft.meals.map((m) => m.time)];
    if (times.some((t) => normalizeHM(t) == null)) {
      setMessage({ tone: 'danger', text: 'Une heure est invalide (en rouge). Format attendu : 08:00.' });
      return;
    }
    const nums = [draft.kcalTarget, draft.startWeight, draft.goalWeight, ...draft.meals.map((m) => m.kcal)].map(toNumber);
    if (nums.some((n) => !Number.isFinite(n) || n <= 0)) {
      setMessage({ tone: 'danger', text: 'Un nombre est invalide (calories ou poids).' });
      return;
    }
    const clean = {
      ...draft,
      workoutTime: normalizeHM(draft.workoutTime),
      weighTime: normalizeHM(draft.weighTime),
      eveningCheck: normalizeHM(draft.eveningCheck),
      kcalTarget: Math.round(toNumber(draft.kcalTarget)),
      startWeight: toNumber(draft.startWeight),
      goalWeight: toNumber(draft.goalWeight),
      meals: draft.meals
        .map((m) => ({ ...m, time: normalizeHM(m.time), kcal: Math.round(toNumber(m.kcal)) }))
        .sort((a, b) => a.time.localeCompare(b.time)),
    };
    setSaving(true);
    try {
      const res = await onSave(clean);
      setDraft(clean);
      if (!notifSupported) setMessage({ tone: 'muted', text: 'Réglages enregistrés (pas de notifications sur le web).' });
      else if (!clean.notificationsOn) setMessage({ tone: 'muted', text: 'Réglages enregistrés. Rappels désactivés.' });
      else if (!res.granted)
        setMessage({
          tone: 'danger',
          text: 'Réglages enregistrés, mais les notifications sont refusées. Active-les dans les réglages du téléphone (Expo Go → Notifications).',
        });
      else setMessage({ tone: 'success', text: `✅ Enregistré. ${res.count} rappels programmés.` });
    } catch (e) {
      setMessage({ tone: 'danger', text: `Erreur : ${e?.message ?? e}` });
    } finally {
      setSaving(false);
    }
  };

  const test = async () => {
    try {
      await sendTestNotification();
      setMessage({ tone: 'muted', text: 'Notification de test dans 3 secondes. Tu peux fermer l’appli pour voir.' });
    } catch (e) {
      setMessage({ tone: 'danger', text: `Erreur : ${e?.message ?? e}` });
    }
  };

  const msgColor = { danger: colors.danger, success: colors.success, muted: colors.muted }[message?.tone];

  return (
    <ScrollView contentContainerStyle={ui.screen} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
      <Header goalWeight={settings.goalWeight} />
      <PageTitle eyebrow="Configuration" title="Réglages" />

      <View style={ui.card}>
        <Field label="Rappels activés">
          <Switch
            value={draft.notificationsOn}
            onValueChange={(v) => set({ notificationsOn: v })}
            trackColor={{ true: colors.accent, false: colors.cardAlt }}
            thumbColor={colors.text}
          />
        </Field>
        <Pressable style={ui.buttonGhost} onPress={test} disabled={!notifSupported}>
          <Text style={ui.buttonGhostText}>Envoyer une notification de test</Text>
        </Pressable>
      </View>

      <View style={ui.card}>
        <View style={ui.between}>
          <Text style={ui.h2}>Repas</Text>
          <Text style={[ui.muted, { color: totalKcal < toNumber(draft.kcalTarget) ? colors.danger : colors.success }]}>
            {totalKcal} / {draft.kcalTarget} kcal
          </Text>
        </View>
        <Text style={ui.muted}>Mets les heures où tu peux vraiment manger, et ce que tu manges vraiment.</Text>
        {draft.meals.map((m) => (
          <View key={m.id} style={styles.meal}>
            <View style={ui.between}>
              <Text style={[ui.text, { fontWeight: '500', flex: 1 }]}>{m.label}</Text>
              <TimeInput value={m.time} onChange={(t) => setMeal(m.id, { time: t })} />
              <NumberInput value={m.kcal} onChange={(t) => setMeal(m.id, { kcal: t })} suffix="kcal" width={64} />
            </View>
            <TextInput
              style={[ui.input, { fontSize: 14, minHeight: 64, textAlignVertical: 'top' }]}
              value={m.desc}
              onChangeText={(t) => setMeal(m.id, { desc: t })}
              multiline
              placeholderTextColor={colors.muted}
            />
          </View>
        ))}
      </View>

      <View style={ui.card}>
        <Text style={ui.h2}>Entraînement</Text>
        <Text style={ui.muted}>Programme maison : {EQUIPMENT} + poids du corps.</Text>
        <Text style={ui.muted}>Jours de séance (3 par semaine, avec un jour de repos entre deux, c'est l'idéal) :</Text>
        <View style={[ui.row, { justifyContent: 'space-between' }]}>
          {WEEK_ORDER.map((d) => (
            <Chip
              key={d}
              label={DAY_SHORT[d]}
              active={draft.trainingDays.includes(d)}
              onPress={() => toggleDay(d)}
              style={{ paddingHorizontal: 0, width: 40 }}
            />
          ))}
        </View>
        <Field label="Heure de la séance">
          <TimeInput value={draft.workoutTime} onChange={(t) => set({ workoutTime: t })} />
        </Field>
      </View>

      <View style={ui.card}>
        <Text style={ui.h2}>Objectifs et suivi</Text>
        <Field label="Calories visées par jour">
          <NumberInput value={draft.kcalTarget} onChange={(t) => set({ kcalTarget: t })} suffix="kcal" />
        </Field>
        <Field label="Poids de départ">
          <NumberInput value={draft.startWeight} onChange={(t) => set({ startWeight: t })} suffix="kg" />
        </Field>
        <Field label="Objectif">
          <NumberInput value={draft.goalWeight} onChange={(t) => set({ goalWeight: t })} suffix="kg" />
        </Field>
        <Field label={`Pesée du ${DAY_LONG[draft.weighDay]}`}>
          <TimeInput value={draft.weighTime} onChange={(t) => set({ weighTime: t })} />
        </Field>
        <Field label="Bilan du soir">
          <TimeInput value={draft.eveningCheck} onChange={(t) => set({ eveningCheck: t })} />
        </Field>
      </View>

      {message && <Text style={[ui.text, { color: msgColor }]}>{message.text}</Text>}

      <Pressable style={[ui.button, saving && { opacity: 0.6 }]} onPress={save} disabled={saving}>
        <Text style={ui.buttonText}>{saving ? 'Enregistrement…' : 'Enregistrer et reprogrammer les rappels'}</Text>
      </Pressable>

      <Pressable style={ui.buttonGhost} onPress={() => set({ ...DEFAULT_SETTINGS })}>
        <Text style={[ui.buttonGhostText, { color: colors.muted }]}>Remettre les valeurs par défaut</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  time: { width: 70, textAlign: 'center' },
  meal: { gap: 8, padding: 12, borderRadius: 18, backgroundColor: colors.tile, borderWidth: 1, borderColor: colors.borderSoft },
});
