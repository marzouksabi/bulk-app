import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { EQUIPMENT, PROGRAM, QUOTES } from '../data';
import { addDays, DAY_LONG, dayKey, fmtDateFR, minutesOf } from '../dates';
import { dayScore, isTrainingDay, nextTrainingDay, sessionFor, streak } from '../logic';
import { Avatar, Glass, Header, ListRow, PageTitle, PanelTitle, Pill, RoundButton, Segments, Tile, useToggle } from '../components';
import { AreaChart, Gauge, Lollipops } from '../charts';
import { colors, fmtInt, ui } from '../theme';

const MEAL_ICONS = { petitdej: 'sunrise', collation: 'coffee', dejeuner: 'sun', gainer: 'droplet', diner: 'moon' };

function TileHead({ label, icon }) {
  return (
    <View style={ui.between}>
      <Text style={ui.label}>{label}</Text>
      <Feather name={icon} size={14} color={colors.muted} />
    </View>
  );
}

function Value({ value, unit }) {
  return (
    <View style={styles.value}>
      <Text style={ui.big} numberOfLines={1}>
        {value}
      </Text>
      {!!unit && <Text style={ui.unit}>{unit}</Text>}
    </View>
  );
}

export default function TodayScreen({ settings, log, setLog, weights, now, go }) {
  const [open, toggleOpen] = useToggle(false);
  const key = dayKey(now);
  const entry = log[key] || {};
  const training = isTrainingDay(settings, now);
  const session = sessionFor(log, now);
  const exercises = PROGRAM[session] ?? PROGRAM.A;
  const score = dayScore(settings, log, now);
  const days = streak(settings, log, now);
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const target = Number(settings.kcalTarget) || 1;

  const kcalOf = (e) => settings.meals.reduce((s, m) => s + (e?.meals?.[m.id] ? Number(m.kcal) || 0 : 0), 0);
  const kcalDone = kcalOf(entry);
  const kcalExpected = settings.meals.filter((m) => minutesOf(m.time) <= nowMin).reduce((s, m) => s + (Number(m.kcal) || 0), 0);
  const mealsDone = settings.meals.filter((m) => entry.meals?.[m.id]).length;
  const nextMeal = settings.meals.find((m) => !entry.meals?.[m.id] && minutesOf(m.time) >= nowMin - 30);

  const week = Array.from({ length: 7 }, (_, i) => addDays(now, i - 6));
  const kcalWeek = week.map((d) => kcalOf(log[dayKey(d)]));
  const ratioWeek = week.map((d) => dayScore(settings, log, d).ratio);

  const sorted = [...weights].sort((a, b) => a.date.localeCompare(b.date));
  const latest = sorted.at(-1);
  const gained = latest ? latest.kg - settings.startWeight : null;
  const weightSeries = sorted.slice(-8).map((w) => w.kg);

  const exDone = exercises.filter((_, i) => entry.exercises?.[i]).length;
  const nextEx = exercises.find((_, i) => !entry.exercises?.[i]);
  const quote = QUOTES[Math.floor(now.getTime() / 86400000) % QUOTES.length];
  const hardDay = nowMin >= 17 * 60 && score.ratio < 0.5;
  const nextTraining = training ? null : nextTrainingDay(settings, now);

  // Séances prévues / faites cette semaine (lundi → dimanche)
  const monday = addDays(now, -((now.getDay() + 6) % 7));
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(monday, i)).filter((d) => isTrainingDay(settings, d));
  const weekDone = weekDays.filter((d) => log[dayKey(d)]?.workoutDone).length;

  const kcalPill =
    kcalDone >= target
      ? { label: 'Objectif atteint', tone: 'solid' }
      : kcalDone >= kcalExpected
        ? { label: 'Dans les temps', tone: 'accent' }
        : { label: 'En retard', tone: 'danger' };

  const patch = (fn) => setLog((prev) => ({ ...prev, [key]: fn(prev[key] || {}) }));
  const toggleMeal = (id) => patch((e) => ({ ...e, meals: { ...e.meals, [id]: !e.meals?.[id] } }));
  const toggleExercise = (i) =>
    patch((e) => {
      const ex = { ...e.exercises, [i]: !e.exercises?.[i] };
      const allDone = exercises.every((_, j) => ex[j]);
      return { ...e, session, exercises: ex, workoutDone: allDone || (e.workoutDone && ex[i]) };
    });
  const toggleWorkout = () => patch((e) => ({ ...e, session, workoutDone: !e.workoutDone }));

  return (
    <ScrollView contentContainerStyle={ui.screen} showsVerticalScrollIndicator={false}>
      <Header goalWeight={settings.goalWeight} onBell={() => go('settings')} bellDot={!!nextMeal} />

      <PageTitle eyebrow={fmtDateFR(now)} title={now.getHours() < 18 ? 'Bonjour.' : 'Bonsoir.'} subtitle={quote} />

      <Glass>
        <PanelTitle title="Vue d'ensemble" onPress={() => go('weight')} />
        <View style={styles.grid}>
          <Tile style={styles.half}>
            <TileHead label="Calories" icon="zap" />
            <Value value={fmtInt(kcalDone)} unit="kcal" />
            <Pill {...kcalPill} />
            <AreaChart data={kcalWeek} bleed={14} height={58} />
          </Tile>

          <Tile style={styles.half}>
            <TileHead label="Série" icon="activity" />
            <Value value={days} unit={days > 1 ? 'jours' : 'jour'} />
            <Pill label={score.success ? 'Jour validé' : `${score.done}/${score.total} aujourd'hui`} tone={score.success ? 'solid' : 'accent'} />
            <Lollipops values={ratioWeek} highlight={6} height={66} />
          </Tile>

          <Tile style={styles.half}>
            <TileHead label="Poids" icon="trending-up" />
            <Value value={latest ? latest.kg.toFixed(1) : '–'} unit="kg" />
            <Pill
              label={gained == null ? 'À peser' : `${gained >= 0 ? '+' : ''}${gained.toFixed(1)} kg`}
              tone={gained == null ? 'neutral' : gained >= 0 ? 'accent' : 'danger'}
            />
            <AreaChart data={weightSeries.length > 1 ? weightSeries : [0, 0]} grid height={58} marker={weightSeries.length > 1} />
          </Tile>

          <Tile style={styles.half}>
            <TileHead label="Journée" icon="target" />
            <Gauge value={score.ratio} label="tâches" height={96} />
          </Tile>
        </View>
      </Glass>

      {hardDay && (
        <Glass style={{ borderColor: 'rgba(140,200,247,0.35)' }}>
          <Pill label="Minimum vital" tone="solid" />
          <Text style={ui.h2}>Journée compliquée ? Pas grave.</Text>
          <Text style={ui.muted}>
            Ce soir, juste le gainer et le dîner. Une journée moyenne vaut mieux qu'une journée à zéro, et c'est ça qui garde
            ta série en vie.
          </Text>
        </Glass>
      )}

      {training ? (
        <Glass>
          <Pressable onPress={toggleOpen} style={ui.between}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={styles.orderEyebrow}>
                Séance {session} · {settings.workoutTime}
              </Text>
              <Text style={styles.orderTitle}>Full body · Maison</Text>
              <Text style={styles.smallMuted}>{EQUIPMENT} + poids du corps</Text>
            </View>
            <RoundButton icon={open ? 'chevron-up' : 'chevron-down'} onPress={toggleOpen} size={38} square />
          </Pressable>

          <View style={[ui.row, { gap: 10 }]}>
            <Avatar text={session} size={38} active={!entry.workoutDone} done={entry.workoutDone} />
            <View style={{ flex: 1 }}>
              <Text style={styles.smallMuted}>{entry.workoutDone ? 'Séance validée' : 'Exercice suivant'}</Text>
              <Text style={ui.text} numberOfLines={1}>
                {entry.workoutDone ? 'Bien joué, va manger.' : nextEx ? nextEx.name : 'Tout est fait'}
              </Text>
              {!entry.workoutDone && nextEx && (
                <Text style={styles.smallMuted} numberOfLines={1}>
                  {nextEx.sets}
                </Text>
              )}
            </View>
          </View>

          <View style={{ gap: 8 }}>
            <Text style={styles.smallMuted}>
              Exercices {exDone}/{exercises.length}
            </Text>
            <Segments total={exercises.length} done={exDone} />
          </View>

          {open && (
            <View style={{ gap: 2 }}>
              {exercises.map((ex, i) => {
                const done = !!entry.exercises?.[i];
                return (
                  <ListRow
                    key={`${session}-${i}`}
                    onPress={() => toggleExercise(i)}
                    done={done}
                    avatar={<Avatar size={30} text={String(i + 1)} done={done} />}
                    title={ex.name}
                    subtitle={`${ex.sets}\n${ex.harder}`}
                    lines={3}
                  />
                );
              })}
              <Text style={[ui.muted, { marginVertical: 8 }]}>
                Échauffe-toi 5 min. Repos 1 min 30 entre les séries. Avec des haltères de 10 kg, tu progresses en
                ajoutant des reps. Quand tu atteins le haut de la fourchette sur toutes les séries, passe à la version
                « trop facile ».
              </Text>
              <Pressable style={entry.workoutDone ? ui.buttonGhost : ui.button} onPress={toggleWorkout}>
                <Text style={entry.workoutDone ? ui.buttonGhostText : ui.buttonText}>
                  {entry.workoutDone ? 'Séance validée · annuler' : 'Valider la séance'}
                </Text>
              </Pressable>
            </View>
          )}
        </Glass>
      ) : (
        <Glass>
          <View style={{ gap: 4 }}>
            <Text style={styles.orderEyebrow}>Repos</Text>
            <Text style={styles.orderTitle}>Récupération</Text>
          </View>
          <Text style={ui.muted}>
            Le muscle grandit pendant le repos, à condition de manger. Aujourd'hui, ton seul boulot : cocher tes repas.
            {nextTraining ? `\nProchaine séance : ${DAY_LONG[nextTraining.getDay()]} à ${settings.workoutTime}.` : ''}
          </Text>
          {weekDays.length > 0 && (
            <View style={{ gap: 8 }}>
              <Text style={styles.smallMuted}>
                Séances cette semaine {weekDone}/{weekDays.length}
              </Text>
              <Segments total={weekDays.length} done={weekDone} />
            </View>
          )}
        </Glass>
      )}

      <Glass style={{ gap: 6 }}>
        <PanelTitle
          title="Repas du jour"
          right={
            <Text style={ui.muted}>
              {mealsDone}/{settings.meals.length} · {fmtInt(kcalDone)} kcal
            </Text>
          }
        />
        {settings.meals.map((m) => {
          const done = !!entry.meals?.[m.id];
          const isNext = nextMeal?.id === m.id;
          const late = !done && minutesOf(m.time) < nowMin - 30;
          return (
            <ListRow
              key={m.id}
              onPress={() => toggleMeal(m.id)}
              done={done}
              highlight={isNext}
              lines={isNext ? 3 : 1}
              avatar={<Avatar icon={MEAL_ICONS[m.id] || 'circle'} size={38} done={done} active={isNext} />}
              title={m.label}
              subtitle={m.desc}
              right={
                <View style={{ alignItems: 'flex-end', gap: 2 }}>
                  <Text style={[styles.time, late && { color: colors.danger }]}>{m.time}</Text>
                  <Text style={styles.smallMuted}>{m.kcal} kcal</Text>
                </View>
              }
            />
          );
        })}
      </Glass>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  half: { flexBasis: '46%', flexGrow: 1, minHeight: 168 },
  value: { flexDirection: 'row', alignItems: 'baseline' },
  orderEyebrow: { color: colors.muted, fontSize: 12, letterSpacing: 0.3 },
  orderTitle: { color: colors.text, fontSize: 21, fontWeight: '400', letterSpacing: -0.3 },
  smallMuted: { color: colors.muted, fontSize: 12 },
  time: { color: colors.text, fontSize: 14, fontWeight: '500' },
});
