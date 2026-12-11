import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { colors, ui } from './theme';

/** Panneau en verre dépoli. */
export function Glass({ style, children }) {
  return <View style={[ui.card, style]}>{children}</View>;
}

/** Petite carte intérieure (comme les 4 cases de « Vue d'ensemble »). */
export function Tile({ style, children }) {
  return <View style={[ui.tile, style]}>{children}</View>;
}

/** Pastille : "On track", "+1", "Rising"… */
export function Pill({ label, tone = 'accent', style }) {
  const t = {
    accent: { bg: colors.accentSoft, fg: colors.accent },
    danger: { bg: colors.dangerSoft, fg: colors.danger },
    neutral: { bg: 'rgba(255,255,255,0.07)', fg: colors.textSoft },
    solid: { bg: colors.accent, fg: colors.accentInk },
  }[tone];
  return (
    <View style={[styles.pill, { backgroundColor: t.bg }, style]}>
      <Text style={[styles.pillText, { color: t.fg }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

/** Bouton rond en verre (cloche, flèche ↗…). */
export function RoundButton({ icon, onPress, size = 44, dot, square }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.round,
        { width: size, height: size, borderRadius: square ? 14 : size / 2 },
        pressed && { opacity: 0.6 },
      ]}
    >
      <Feather name={icon} size={size * 0.4} color={colors.text} />
      {dot && <View style={styles.dot} />}
    </Pressable>
  );
}

/** Avatar rond clair avec initiales ou icône. */
export function Avatar({ text, icon, size = 40, active, done }) {
  const bg = done ? colors.accent : active ? '#DCEBF7' : 'rgba(255,255,255,0.10)';
  const fg = done || active ? colors.accentInk : colors.text;
  return (
    <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2, backgroundColor: bg }]}>
      {done ? (
        <Feather name="check" size={size * 0.45} color={fg} />
      ) : icon ? (
        <Feather name={icon} size={size * 0.42} color={fg} />
      ) : (
        <Text style={{ color: fg, fontWeight: '600', fontSize: size * 0.34 }}>{text}</Text>
      )}
    </View>
  );
}

/** En-tête d'écran : logo à gauche, cloche + profil à droite. */
export function Header({ goalWeight, onBell, bellDot }) {
  return (
    <View style={[ui.between, { marginBottom: 6 }]}>
      <View style={[styles.logo, ui.row]}>
        <View style={styles.logoMark}>
          <Feather name="trending-up" size={13} color={colors.accentInk} />
        </View>
        <Text style={styles.logoText}>Bulk</Text>
      </View>
      <View style={ui.row}>
        <RoundButton icon="bell" onPress={onBell} dot={bellDot} />
        <View style={styles.profile}>
          <Avatar icon="user" size={34} active />
          <View>
            <Text style={styles.profileName}>Prise de masse</Text>
            <Text style={styles.profileSub}>Objectif {goalWeight} kg</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

/** Titre de page : petite ligne en capitales + grand titre fin. */
export function PageTitle({ eyebrow, title, subtitle }) {
  return (
    <View style={{ gap: 4, marginBottom: 4 }}>
      {!!eyebrow && <Text style={ui.eyebrow}>{eyebrow}</Text>}
      <Text style={ui.h1}>{title}</Text>
      {!!subtitle && <Text style={[ui.muted, { fontSize: 14 }]}>{subtitle}</Text>}
    </View>
  );
}

/** Titre de panneau avec action à droite (bouton ↗ ou texte). */
export function PanelTitle({ title, right, onPress, icon = 'arrow-up-right' }) {
  return (
    <View style={ui.between}>
      <Text style={ui.h2}>{title}</Text>
      {right ?? (onPress ? <RoundButton icon={icon} onPress={onPress} size={38} square /> : null)}
    </View>
  );
}

/** Barre segmentée (« Rangs coupés 3/4 »). */
export function Segments({ total, done, height = 10 }) {
  return (
    <View style={[ui.row, { gap: 6 }]}>
      {Array.from({ length: Math.max(total, 1) }, (_, i) => (
        <View
          key={i}
          style={{
            flex: 1,
            height,
            borderRadius: height / 2,
            backgroundColor: i < done ? colors.accent : 'rgba(255,255,255,0.08)',
          }}
        />
      ))}
    </View>
  );
}

export function ProgressBar({ value, color = colors.accent, height = 8 }) {
  const pct = Math.max(0, Math.min(1, value || 0)) * 100;
  return (
    <View style={{ height, borderRadius: height / 2, backgroundColor: 'rgba(255,255,255,0.08)', overflow: 'hidden' }}>
      <View style={{ width: `${pct}%`, height: '100%', backgroundColor: color, borderRadius: height / 2 }} />
    </View>
  );
}

/** Ligne de liste façon « messages récents » : avatar, titre, sous-titre, info à droite. */
export function ListRow({ avatar, title, subtitle, right, onPress, onLongPress, highlight, done, lines = 1 }) {
  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      disabled={!onPress && !onLongPress}
      style={({ pressed }) => [styles.listRow, highlight && styles.listRowHighlight, pressed && { opacity: 0.6 }]}
    >
      {avatar}
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[styles.listTitle, done && styles.listTitleDone]} numberOfLines={1}>
          {title}
        </Text>
        {!!subtitle && (
          <Text style={styles.listSub} numberOfLines={lines}>
            {subtitle}
          </Text>
        )}
      </View>
      {right}
    </Pressable>
  );
}

/** Case à cocher simple (exercices). */
export function CheckRow({ checked, onPress, title, subtitle }) {
  return (
    <ListRow
      onPress={onPress}
      done={checked}
      avatar={<Avatar size={30} done={checked} icon={checked ? undefined : 'circle'} />}
      title={title}
      subtitle={subtitle}
    />
  );
}

/** Pastille sélectionnable (jours, salle/maison). */
export function Chip({ label, active, onPress, style }) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, active && styles.chipOn, style]}>
      <Text style={[styles.chipText, active && styles.chipTextOn]}>{label}</Text>
    </Pressable>
  );
}

/** Zone repliable : en-tête cliquable, contenu affiché au besoin. */
export function useToggle(initial = false) {
  const [open, setOpen] = useState(initial);
  return [open, () => setOpen((o) => !o)];
}

const styles = StyleSheet.create({
  pill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, alignSelf: 'flex-start' },
  pillText: { fontSize: 12, fontWeight: '500' },
  round: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.border,
  },
  dot: {
    position: 'absolute',
    top: 9,
    right: 10,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.accent,
    borderWidth: 1.5,
    borderColor: colors.bg,
  },
  avatar: { alignItems: 'center', justifyContent: 'center' },
  logo: {
    paddingLeft: 6,
    paddingRight: 14,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 8,
  },
  logoMark: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: { color: colors.text, fontSize: 17, fontWeight: '500' },
  profile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingLeft: 5,
    paddingRight: 14,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.border,
  },
  profileName: { color: colors.text, fontSize: 13, fontWeight: '500' },
  profileSub: { color: colors.muted, fontSize: 11 },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  listRowHighlight: { backgroundColor: colors.tile, borderColor: colors.border },
  listTitle: { color: colors.text, fontSize: 15, fontWeight: '500' },
  listTitleDone: { color: colors.muted, textDecorationLine: 'line-through' },
  listSub: { color: colors.muted, fontSize: 12.5, lineHeight: 17 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.tile,
    alignItems: 'center',
  },
  chipOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  chipText: { color: colors.text, fontWeight: '500' },
  chipTextOn: { color: colors.accentInk },
});
