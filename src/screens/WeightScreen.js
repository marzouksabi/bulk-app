import { useState } from 'react';
import { Alert, Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { addDays, dayKey, fmtShort, parseKey } from '../dates';
import { rateAdvice, weeklyRate } from '../logic';
import { Avatar, Glass, Header, ListRow, PageTitle, PanelTitle, Pill, Tile } from '../components';
import { Bars, Ring } from '../charts';
import { blur, colors, ui } from '../theme';

const toneOf = { muted: 'neutral', danger: 'danger', success: 'accent', accent: 'accent' };

export default function WeightScreen({ settings, weights, setWeights, now, go }) {
  const [input, setInput] = useState('');
  const [error, setError] = useState('');

  const sorted = [...weights].sort((a, b) => a.date.localeCompare(b.date));
  const latest = sorted.at(-1);
  const current = latest?.kg ?? null;
  const start = Number(settings.startWeight);
  const goal = Number(settings.goalWeight);
  const progress = current == null || goal === start ? 0 : (current - start) / (goal - start);
  const rate = weeklyRate(sorted);
  const advice = rateAdvice(rate);
  const weeksLeft = rate && rate > 0.05 && current != null && goal > current ? Math.ceil((goal - current) / rate) : null;
  const weighedToday = latest?.date === dayKey(now);
  const daysSince = latest ? Math.round((now - parseKey(latest.date)) / 86400000) : null;
  const recent = sorted.slice(-10);

  const save = () => {
    const kg = parseFloat(input.replace(',', '.'));
    if (!(kg > 25 && kg < 250)) {
      setError('Entre un poids valide, par exemple 50,4');
      return;
    }
    const date = dayKey(now);
    setWeights((prev) => [...prev.filter((w) => w.date !== date), { date, kg: Math.round(kg * 10) / 10 }]);
    setInput('');
    setError('');
    Keyboard.dismiss();
  };

  const remove = (w) =>
    Alert.alert('Supprimer cette pesée ?', `${fmtShort(w.date)} : ${w.kg} kg`, [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Supprimer', style: 'destructive', onPress: () => setWeights((prev) => prev.filter((x) => x.date !== w.date)) },
    ]);

  return (
    <ScrollView contentContainerStyle={ui.screen} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
      <Header goalWeight={goal} onBell={() => go('settings')} />
      <PageTitle eyebrow="Suivi" title="Poids" subtitle="Une pesée par semaine, le matin à jeun." />

      <Glass>
        <PanelTitle title="Évolution" right={<Pill label={rate == null ? 'Tendance à venir' : `${rate >= 0 ? '+' : ''}${rate.toFixed(2)} kg/sem`} tone={toneOf[advice.tone]} />} />
        <View style={styles.value}>
          <Text style={[ui.big, { fontSize: 44 }]}>{current == null ? '–' : current.toFixed(1)}</Text>
          <Text style={ui.unit}>kg</Text>
          {current != null && (
            <Pill
              label={`${current - start >= 0 ? '+' : ''}${(current - start).toFixed(1)} kg depuis ${start}`}
              tone="neutral"
              style={{ marginLeft: 10, alignSelf: 'center' }}
            />
          )}
        </View>
        {recent.length > 0 ? (
          <Bars values={recent.map((w) => w.kg)} labels={recent.map((w) => fmtShort(w.date))} accentLast={Math.min(3, recent.length)} />
        ) : (
          <Text style={ui.muted}>Enregistre ta première pesée ci-dessous pour voir ta courbe.</Text>
        )}
        <Text style={[ui.muted, advice.tone === 'danger' && { color: colors.danger }]}>{advice.text}</Text>
      </Glass>

      <View style={styles.grid}>
        <Tile style={[styles.half, { alignItems: 'center' }]}>
          <Text style={[ui.label, { alignSelf: 'flex-start' }]}>Objectif</Text>
          <Ring value={progress} center={`${Math.round(Math.max(0, progress) * 100)}%`} sub="atteint" />
          <View style={{ alignSelf: 'stretch', gap: 3 }}>
            {[
              ['Départ', `${start} kg`],
              ['Actuel', current == null ? '–' : `${current} kg`],
              ['Objectif', `${goal} kg`],
            ].map(([k, v]) => (
              <View key={k} style={ui.between}>
                <Text style={styles.legendKey}>● {k}</Text>
                <Text style={styles.legendVal}>{v}</Text>
              </View>
            ))}
          </View>
        </Tile>
        <Tile style={styles.half}>
          <Text style={ui.label}>Arrivée estimée</Text>
          <View style={styles.value}>
            <Text style={ui.big}>{weeksLeft == null ? '–' : weeksLeft}</Text>
            {weeksLeft != null && <Text style={ui.unit}>sem.</Text>}
          </View>
          <Pill
            label={weeksLeft == null ? 'Pas assez de pesées' : `vers le ${fmtShort(dayKey(addDays(now, weeksLeft * 7)))}`}
            tone={weeksLeft == null ? 'neutral' : 'accent'}
          />
          <Text style={[ui.muted, { marginTop: 'auto' }]}>
            Vise +0,25 à 0,5 kg par semaine : assez pour prendre du muscle, sans trop de gras.
          </Text>
        </Tile>
      </View>

      <Glass>
        <PanelTitle title={weighedToday ? 'Pesée enregistrée' : 'Nouvelle pesée'} right={weighedToday ? <Pill label="Aujourd'hui ✓" tone="solid" /> : null} />
        {daysSince != null && daysSince >= 8 && <Text style={ui.muted}>Dernière pesée il y a {daysSince} jours.</Text>}
        <View style={ui.row}>
          <TextInput
            style={[ui.input, { flex: 1 }, !!error && ui.inputError]}
            value={input}
            onChangeText={(t) => {
              setInput(t);
              setError('');
            }}
            placeholder={current ? `ex : ${current}` : 'ex : 50,0'}
            placeholderTextColor={colors.faint}
            keyboardType="decimal-pad"
            returnKeyType="done"
            onSubmitEditing={save}
          />
          <Pressable style={[ui.button, { paddingVertical: 12 }]} onPress={save}>
            <Text style={ui.buttonText}>{weighedToday ? 'Corriger' : 'Enregistrer'}</Text>
          </Pressable>
        </View>
        {!!error && <Text style={[ui.muted, { color: colors.danger }]}>{error}</Text>}
      </Glass>

      {sorted.length > 0 && (
        <Glass style={{ gap: 4 }}>
          <PanelTitle title="Historique" right={<Text style={ui.muted}>Appui long : supprimer</Text>} />
          {[...sorted]
            .reverse()
            .slice(0, 12)
            .map((w, i, arr) => {
              const prev = arr[i + 1];
              const delta = prev ? w.kg - prev.kg : null;
              const ago = Math.round((now - parseKey(w.date)) / 86400000);
              return (
                <ListRow
                  key={w.date}
                  onLongPress={() => remove(w)}
                  avatar={<Avatar text={fmtShort(w.date).slice(0, 2)} size={38} active={i === 0} />}
                  title={`${w.kg} kg`}
                  subtitle={delta == null ? 'Première pesée' : `${delta >= 0 ? '+' : ''}${delta.toFixed(1)} kg depuis la précédente`}
                  right={<Text style={styles.legendKey}>{ago === 0 ? "aujourd'hui" : `il y a ${ago} j`}</Text>}
                />
              );
            })}
        </Glass>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  value: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  half: {
    flexBasis: '46%',
    flexGrow: 1,
    backgroundColor: colors.glass,
    borderColor: colors.border,
    borderRadius: 24,
    padding: 16,
    gap: 10,
    ...blur(24),
  },
  legendKey: { color: colors.muted, fontSize: 12 },
  legendVal: { color: colors.text, fontSize: 12, fontWeight: '500' },
});
