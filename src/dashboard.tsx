import { useTheme, themedStyles } from "./appearance";
import { LinearGradient } from "expo-linear-gradient";
import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, {
  FadeInDown,
  FadeInRight,
  useReducedMotion,
} from "react-native-reanimated";
import {
  Activity,
  House,
  Settings,
  Bell,
  QrCode,
  Check,
  ChevronRight,
  CircleUserRound,
  LayoutGrid,
  Plus,
  RefreshCw,
  UsersRound,
  Wallet,
  ArrowLeftRight,
  LogOut,
} from "lucide-react-native";
import type { Group, Snapshot } from "./data";
import { balances, formatMoney } from "./money";
import { MotionReveal } from "./expenseMotion";
import { categoryColors } from "./theme";
import {
  OrbitBackdrop,
  OrbitMark,
  LiveOrbitMark,
  GroupEmblem,
} from "./OrbitArt";
import { themes, type ThemeName } from "./appearance";

export type DashboardActions = {
  home: () => void;
  groups: () => void;
  activity: () => void;
  settings: () => void;
  insights: () => void;
  add: () => void;
  create: () => void;
  join: () => void;
};
type Common = { data: Snapshot; userId: string; actions: DashboardActions };
type GroupView = Common & { openGroup: (id: string) => void };
const tabs = [
  { key: "home", label: "Overview", Icon: House },
  { key: "groups", label: "Groups", Icon: UsersRound },
  { key: "activity", label: "Activity", Icon: Activity },
  { key: "settings", label: "Account", Icon: CircleUserRound },
] as const;

function Touch({
  children,
  onPress,
  label,
  style,
  expanded,
}: {
  children: React.ReactNode;
  onPress: () => void;
  label?: string;
  expanded?: boolean;
  style?: import("react-native").StyleProp<import("react-native").ViewStyle>;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      aria-expanded={expanded}
      onPress={onPress}
      style={({ pressed }) => [
        style,
        pressed && { opacity: 0.72, transform: [{ scale: 0.99 }] },
      ]}
    >
      {children}
    </Pressable>
  );
}
function Page({
  title,
  tab,
  children,
  actions,
  trailing,
  liveLogo = false,
}: {
  title: string;
  tab: (typeof tabs)[number]["key"];
  actions: DashboardActions;
  children: React.ReactNode;
  trailing?: React.ReactNode;
  liveLogo?: boolean;
}) {
  const { palette: T } = useTheme();
  const s = useStyles();

  const reduced = useReducedMotion();
  return (
    <View style={s.page}>
      <OrbitBackdrop />
      <ScrollView
        contentContainerStyle={s.scroll}
        showsVerticalScrollIndicator={false}
      >
        <View style={s.brand}>
          {liveLogo ? <LiveOrbitMark /> : <OrbitMark />}
          <Text style={[s.brandText, s.flex]}>Orbit Split</Text>
          <Touch
            label="Open activity"
            onPress={actions.activity}
            style={s.headerButton}
          >
            <Bell size={21} color={T.ink} />
          </Touch>
          <Touch
            label="Open account settings"
            onPress={actions.settings}
            style={s.headerButton}
          >
            <Settings size={21} color={T.ink} />
          </Touch>
        </View>
        <View style={s.titleRow}>
          <Text accessibilityRole="header" style={s.title}>
            {title}
          </Text>
          {trailing}
        </View>
        <Text style={s.intro}>
          {title === "Spending"
            ? "Your share across groups"
            : {
                home: "Track and split expenses with ease",
                groups: "Create or join a group to split expenses",
                activity: "All your group expenses and payments",
                settings: "Manage your profile and app settings",
              }[tab]}
        </Text>
        <Animated.View
          entering={
            reduced
              ? undefined
              : FadeInDown.duration(320).springify().damping(22)
          }
        >
          {children}
        </Animated.View>
      </ScrollView>
      <View style={s.nav}>
        <View style={s.navInner}>
          {tabs.map(({ key, Icon, label }) => (
            <Pressable
              key={key}
              accessibilityRole="tab"
              accessibilityState={{ selected: tab === key }}
              onPress={actions[key]}
              style={s.navItem}
            >
              <View
                style={[s.navIcon, tab === key && { backgroundColor: T.pale }]}
              >
                <Icon size={20} color={tab === key ? T.accent : T.muted} />
              </View>
              <Text
                style={[
                  s.navText,
                  tab === key && { color: T.accent, fontWeight: "700" },
                ]}
              >
                {label}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
    </View>
  );
}
function CardLight({ hero = false }: { hero?: boolean }) {
  const { palette: p } = useTheme();
  return (
    <LinearGradient
      pointerEvents="none"
      colors={
        hero
          ? [p.heroMiddle, p.heroStart, p.canvas]
          : [p.surfaceMuted, p.surface, p.heroEnd]
      }
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 0.85 }}
      style={StyleSheet.absoluteFill}
    />
  );
}
function Section({
  title,
  link,
  onPress,
}: {
  title: string;
  link?: string;
  onPress?: () => void;
}) {
  const { palette: T } = useTheme();
  const s = useStyles();

  return (
    <View style={s.section}>
      <Text style={s.sectionTitle}>{title}</Text>
      {link && onPress && (
        <Touch onPress={onPress} style={s.link}>
          <Text style={s.linkText}>{link}</Text>
          <ChevronRight size={15} color={T.accent} />
        </Touch>
      )}
    </View>
  );
}
function Action({
  title,
  onPress,
  secondary = false,
}: {
  title: string;
  onPress: () => void;
  secondary?: boolean;
}) {
  const { palette: T } = useTheme();
  const s = useStyles();

  return (
    <Touch onPress={onPress} style={[s.action, secondary && s.secondary]}>
      {secondary && title === "Join with code" && (
        <QrCode size={17} color={T.ink} />
      )}
      {!secondary && <Plus size={18} color={T.onAccent} />}
      {!secondary && (
        <LinearGradient
          pointerEvents="none"
          colors={[T.moon, T.primary, T.horizon]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[StyleSheet.absoluteFill, { zIndex: -1 }]}
        />
      )}
      <Text style={[s.actionText, secondary && { color: T.ink }]}>{title}</Text>
    </Touch>
  );
}
function Filter({
  options,
  value,
  onChange,
}: {
  options: string[];
  value: string;
  onChange: (value: string) => void;
}) {
  const { palette: T } = useTheme();
  const s = useStyles();

  return (
    <View style={s.filters}>
      {options.map((option) => (
        <Pressable
          key={option}
          accessibilityRole="button"
          accessibilityState={{ selected: value === option }}
          onPress={() => onChange(option)}
          style={[s.filter, value === option && s.selected]}
        >
          {option === "Expenses" && (
            <Wallet size={16} color={value === option ? T.onAccent : T.ink} />
          )}
          {option === "Payments" && (
            <ArrowLeftRight
              size={16}
              color={value === option ? T.onAccent : T.ink}
            />
          )}
          <Text
            style={[s.filterText, value === option && { color: T.onAccent }]}
          >
            {option}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
function useCurrency(data: Snapshot) {
  const options = [...new Set(data.groups.map((g) => g.currency))].sort();
  const [choice, setChoice] = useState("");
  const value = options.includes(choice) ? choice : options[0] || "INR";
  return {
    value,
    picker:
      options.length > 1 ? (
        <Filter options={options} value={value} onChange={setChoice} />
      ) : null,
  };
}
function groupNet(data: Snapshot, group: Group, userId: string) {
  return (
    balances(
      group.members.map((m) => m.id),
      data.expenses.filter((e) => e.groupId === group.id),
      data.settlements.filter((t) => t.groupId === group.id),
    )[userId] || 0
  );
}
function GroupRows({
  groups,
  data,
  userId,
  openGroup,
}: Omit<GroupView, "actions"> & { groups: Group[] }) {
  const { palette: T } = useTheme();
  const s = useStyles();

  return (
    <View style={{ gap: 10 }}>
      {groups.length === 0 && (
        <Text style={s.empty}>Create a group to start sharing expenses.</Text>
      )}
      {groups.map((group) => {
        const net = groupNet(data, group, userId);
        return (
          <Touch
            key={group.id}
            label={group.name}
            onPress={() => openGroup(group.id)}
            style={[s.panel, s.row]}
          >
            <CardLight />
            <View style={s.tile}>
              {["🏠", "🏡"].includes(group.emoji) ? (
                <House size={25} color={T.accent} />
              ) : (
                <Text style={{ fontSize: 23 }}>{group.emoji}</Text>
              )}
            </View>
            <View style={s.flex}>
              <Text style={s.rowTitle}>{group.name}</Text>
              <Text style={s.meta}>
                {group.members.length}{" "}
                {group.members.length === 1 ? "member" : "members"} ·{" "}
                {group.currency}
              </Text>
            </View>
            <View style={s.end}>
              <Text
                style={[
                  s.amount,
                  !net && s.settled,
                  { color: net > 0 ? T.green : net < 0 ? T.red : T.ink },
                ]}
              >
                {net ? formatMoney(Math.abs(net), group.currency) : "Settled"}
              </Text>
              {net !== 0 && (
                <Text style={s.meta}>
                  {net > 0 ? "owed to you" : "you owe"}
                </Text>
              )}
            </View>
          </Touch>
        );
      })}
    </View>
  );
}
function journal(data: Snapshot) {
  return [
    ...data.expenses.map((item) => ({ ...item, kind: "Expense" as const })),
    ...data.settlements.map((item) => ({ ...item, kind: "Payment" as const })),
  ].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
function JournalRows({
  rows,
  data,
  userId,
  openGroup,
  expandable = false,
}: Omit<GroupView, "actions"> & {
  rows: ReturnType<typeof journal>;
  expandable?: boolean;
}) {
  const { palette: T } = useTheme();
  const s = useStyles();

  const [expandedEntry, setExpandedEntry] = useState<string>();
  return (
    <View style={{ gap: 6 }}>
      {rows.length === 0 && <Text style={s.empty}>No entries here yet.</Text>}
      {rows.map((entry) => {
        const group = data.groups.find((g) => g.id === entry.groupId);
        if (!group) return null;
        const person = (id: string) =>
          id === userId
            ? "You"
            : group.members.find((m) => m.id === id)?.name || "Member";
        const date = new Date(entry.createdAt);
        const title =
          entry.kind === "Expense" ? entry.title : "Settle up Recorded";
        const detail =
          entry.kind === "Expense"
            ? person(entry.paidBy) + " paid"
            : person(entry.from) + " → " + person(entry.to);
        const key = entry.kind + entry.id;
        const expanded = expandedEntry === key;
        return (
          <React.Fragment key={key}>
            <Touch
              label={title}
              expanded={expandable ? expanded : undefined}
              onPress={() =>
                expandable
                  ? setExpandedEntry(expanded ? undefined : key)
                  : openGroup(group.id)
              }
              style={[s.panel, s.row]}
            >
              <CardLight />
              <View style={s.dateTile}>
                <Text style={s.dateMonth}>
                  {date
                    .toLocaleDateString("en", { month: "short" })
                    .toUpperCase()}
                </Text>
                <Text style={s.dateDay}>{date.getDate()}</Text>
              </View>
              <View style={s.flex}>
                <Text style={s.rowTitle}>{title}</Text>
                <Text style={s.meta}>
                  {group.name} · {detail}
                </Text>
              </View>
              <Text style={s.amount}>
                {formatMoney(entry.amountCents, group.currency)}
              </Text>
            </Touch>
            {expandable && expanded && (
              <MotionReveal style={s.journalDetail}>
                {entry.kind === "Expense" &&
                  entry.shares.map((share) => (
                    <View key={share.userId} style={s.journalShare}>
                      <Text style={s.meta}>
                        {share.userId === userId
                          ? "Your share"
                          : person(share.userId)}
                      </Text>
                      <Text style={s.amount}>
                        {formatMoney(share.cents, group.currency)}
                      </Text>
                    </View>
                  ))}
                <Touch
                  onPress={() => openGroup(group.id)}
                  style={s.journalShare}
                >
                  <Text style={s.journalLink}>Open group</Text>
                  <ChevronRight size={16} color={T.accent} />
                </Touch>
              </MotionReveal>
            )}
          </React.Fragment>
        );
      })}
    </View>
  );
}
export function DashboardHome(
  props: GroupView & { preview: boolean; ready: boolean },
) {
  const s = useStyles();

  const { data, actions, preview, ready } = props;
  const reduced = useReducedMotion();
  return (
    <Page title="Your groups" tab="home" actions={actions} liveLogo>
      <View style={s.cover}>
        <CardLight hero />
        <Animated.View
          pointerEvents="none"
          entering={reduced ? undefined : FadeInRight.delay(100).duration(520)}
          style={s.art}
        >
          <GroupEmblem />
        </Animated.View>
        <Text style={s.coverLabel}>Total Groups</Text>
        <Text style={s.coverAmount}>
          {ready ? data.groups.length : "\u2026"}
        </Text>
      </View>
      <View style={s.actions}>
        <Action title="Create group" onPress={actions.create} />
        {!preview && (
          <Action title="Join with code" secondary onPress={actions.join} />
        )}
      </View>
      {ready && (
        <View style={{ marginTop: 16 }}>
          <GroupRows {...props} groups={data.groups} />
        </View>
      )}
    </Page>
  );
}
export function DashboardGroups(props: GroupView & { preview: boolean }) {
  const s = useStyles();

  const { data, actions, preview } = props;
  return (
    <Page tab="groups" title="Groups" actions={actions}>
      <View style={s.actions}>
        <Action title="Create group" onPress={actions.create} />
        {!preview && (
          <Action title="Join with code" secondary onPress={actions.join} />
        )}
      </View>
      <Section title={`Your groups (${data.groups.length})`} />
      <GroupRows {...props} groups={data.groups} />
    </Page>
  );
}
export function DashboardActivity(props: GroupView) {
  const [filter, setFilter] = useState("All");
  const rows = journal(props.data).filter(
    (e) =>
      filter === "All" ||
      (filter === "Payments" ? e.kind === "Payment" : e.kind === "Expense"),
  );
  return (
    <Page tab="activity" title="Activity" actions={props.actions}>
      <Filter
        options={["All", "Expenses", "Payments"]}
        value={filter}
        onChange={setFilter}
      />
      <JournalRows {...props} rows={rows} expandable />
    </Page>
  );
}
export function DashboardInsights({ data, userId, actions }: Common) {
  const { palette: T } = useTheme();
  const s = useStyles();

  const { value: currency, picker } = useCurrency(data);
  const [period, setPeriod] = useState("This month");
  const now = new Date();
  const amounts = new Map<string, number>();
  for (const e of data.expenses) {
    if (data.groups.find((g) => g.id === e.groupId)?.currency !== currency)
      continue;
    const date = new Date(e.createdAt);
    if (
      period === "This month" &&
      (date.getFullYear() !== now.getFullYear() ||
        date.getMonth() !== now.getMonth())
    )
      continue;
    const share = e.shares.find((p) => p.userId === userId)?.cents || 0;
    if (share) amounts.set(e.category, (amounts.get(e.category) || 0) + share);
  }
  const categories = [...amounts].sort((a, b) => b[1] - a[1]);
  const total = categories.reduce((sum, c) => sum + c[1], 0);
  return (
    <Page title="Spending" tab="home" actions={actions}>
      {picker}
      <Filter
        options={["This month", "All time"]}
        value={period}
        onChange={setPeriod}
      />
      <View style={s.cover}>
        <CardLight hero />
        <Text style={s.coverLabel}>YOUR SHARE · {currency}</Text>
        <Text style={s.coverAmount}>{formatMoney(total, currency)}</Text>
        <Text style={s.coverMeaning}>
          {period === "This month"
            ? now.toLocaleDateString("en", { month: "long", year: "numeric" })
            : "Across all recorded expenses"}
        </Text>
      </View>
      <Section title="By category" />
      <View style={s.panel}>
        {categories.map(([name, value]) => (
          <View key={name} style={s.category}>
            <View style={s.titleRow}>
              <Text style={s.rowTitle}>{name}</Text>
              <Text style={s.amount}>{formatMoney(value, currency)}</Text>
            </View>
            <View style={s.track}>
              <View
                style={{
                  height: 5,
                  width: `${(value / total) * 100}%`,
                  backgroundColor: categoryColors[name] || T.accent,
                }}
              />
            </View>
          </View>
        ))}
        {!categories.length && (
          <Text style={s.empty}>Your share of expenses will appear here.</Text>
        )}
      </View>
    </Page>
  );
}
export function DashboardSettings({
  actions,
  refresh,
  signOut,
  preview,
  email,
}: {
  actions: DashboardActions;
  refresh: () => void;
  signOut: () => void;
  preview: boolean;
  email?: string;
}) {
  const { palette: T } = useTheme();
  const s = useStyles();

  const { name, select } = useTheme();
  return (
    <Page title="Account" tab="settings" actions={actions}>
      <View style={s.panel}>
        <View style={s.row}>
          <CardLight hero />
          <View style={s.avatar}>
            <CircleUserRound color={T.ink} size={28} />
          </View>
          <View style={s.flex}>
            <Text style={s.rowTitle}>
              {preview ? "On this device" : email || "Signed in"}
            </Text>
            <Text style={s.meta}>
              {preview
                ? "Expenses are stored locally."
                : "Group changes sync while the app is open."}
            </Text>
          </View>
        </View>
      </View>
      <Section title="Account actions" />
      <View style={s.panel}>
        {[
          {
            label: preview ? "Reload expenses" : "Sync expenses",
            fn: refresh,
            Icon: RefreshCw,
          },
          { label: "Spending insights", fn: actions.insights, Icon: Activity },
          { label: "Manage groups", fn: actions.groups, Icon: LayoutGrid },
          ...(!preview
            ? [{ label: "Sign out", fn: signOut, Icon: LogOut }]
            : []),
        ].map(({ label, fn, Icon }, i) => (
          <Touch key={label} onPress={fn} style={[s.row, i > 0 && s.divider]}>
            <Icon size={19} color={T.accent} />
            <Text style={[s.rowTitle, s.flex]}>{label}</Text>
            <ChevronRight size={17} color={T.muted} />
          </Touch>
        ))}
      </View>
      <Section title="Appearance" />
      <View accessibilityRole="radiogroup" style={s.themeRow}>
        {(Object.keys(themes) as ThemeName[]).map((option) => (
          <Pressable
            key={option}
            accessibilityRole="radio"
            accessibilityLabel={option}
            aria-checked={name === option}
            accessibilityState={{ checked: name === option }}
            onPress={() => select(option)}
            style={[
              s.themeChoice,
              { borderColor: name === option ? T.accent : T.line },
            ]}
          >
            <View
              style={[s.swatch, { backgroundColor: themes[option].accent }]}
            >
              {name === option && (
                <Check size={15} color={themes[option].onAccent} />
              )}
            </View>
            <Text style={s.rowTitle}>{option}</Text>
          </Pressable>
        ))}
      </View>
    </Page>
  );
}
const useStyles = themedStyles((T) =>
  StyleSheet.create({
    avatar: {
      height: 47,
      width: 47,
      borderRadius: 24,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: T.ridge,
    },
    intro: { color: T.muted, fontSize: 15, lineHeight: 22, marginBottom: 24 },
    headerButton: {
      minWidth: 42,
      minHeight: 44,
      alignItems: "center",
      justifyContent: "center",
    },
    settled: {
      backgroundColor: T.pale,
      borderRadius: 12,
      paddingHorizontal: 9,
      paddingVertical: 4,
      overflow: "hidden",
    },
    themeRow: { flexDirection: "row", gap: 8 },
    themeChoice: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      gap: 7,
      padding: 12,
      borderWidth: 1,
      borderRadius: 14,
      backgroundColor: T.surface,
    },
    swatch: {
      width: 24,
      height: 24,
      borderRadius: 12,
      alignItems: "center",
      justifyContent: "center",
    },
    journalDetail: {
      paddingHorizontal: 16,
      paddingVertical: 5,
      backgroundColor: T.surfaceMuted,
    },
    journalShare: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      minHeight: 38,
      gap: 10,
    },
    journalLink: { fontSize: 13, fontWeight: "700", color: T.accent },
    page: { flex: 1, backgroundColor: T.canvas },
    scroll: {
      width: "100%",
      maxWidth: 720,
      alignSelf: "center",
      paddingHorizontal: 20,
      paddingTop: 24,
      paddingBottom: 34,
    },
    brand: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      marginBottom: 24,
    },
    mark: {
      width: 25,
      height: 25,
      borderRadius: 7,
      backgroundColor: T.heroStart,
      alignItems: "center",
      justifyContent: "center",
    },
    brandText: {
      color: T.ink,
      fontWeight: "700",
      letterSpacing: 0.2,
      fontSize: 19,
    },
    titleRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 10,
    },
    title: {
      fontSize: 34,
      fontWeight: "700",
      letterSpacing: -1.5,
      color: T.ink,
      marginBottom: 4,
    },
    nav: {
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      backgroundColor: T.canvas,
      borderTopWidth: 1,
      borderColor: T.line,
    },
    navInner: {
      flexDirection: "row",
      width: "100%",
      maxWidth: 720,
      alignSelf: "center",
    },
    navItem: {
      flex: 1,
      alignItems: "center",
      paddingVertical: 6,
      gap: 2,
      minHeight: 54,
    },
    navIcon: {
      alignItems: "center",
      justifyContent: "center",
      width: 48,
      height: 26,
      borderRadius: 10,
    },
    navText: { fontSize: 11, color: T.muted },
    section: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginTop: 24,
      marginBottom: 10,
    },
    sectionTitle: {
      color: T.ink,
      fontWeight: "700",
      fontSize: 23,
      letterSpacing: -0.65,
    },
    link: { flexDirection: "row", alignItems: "center", minHeight: 40, gap: 2 },
    linkText: { color: T.accent, fontSize: 13, fontWeight: "600" },
    cover: {
      borderWidth: 1,
      borderColor: T.line,
      backgroundColor: T.heroStart,
      paddingVertical: 20,
      paddingHorizontal: 20,
      borderRadius: 18,
      overflow: "hidden",
    },
    art: {
      position: "absolute",
      width: "38%",
      height: "100%",
      right: 0,
      top: 0,
      opacity: 0.9,
    },
    coverLabel: {
      fontSize: 16,
      color: T.muted,
      fontWeight: "500",
      letterSpacing: 0,
    },
    coverAmount: {
      fontWeight: "700",
      color: T.ink,
      fontSize: 43,
      letterSpacing: -1.4,
      marginVertical: 5,
      maxWidth: "85%",
      fontVariant: ["tabular-nums"],
    },
    coverMeaning: { color: "#E4D9F2", fontSize: 13 },
    summary: {
      backgroundColor: T.surface,
      borderWidth: 1,
      borderColor: T.line,
      borderRadius: 14,
      flexDirection: "row",
      marginTop: 8,
      paddingVertical: 12,
    },
    metric: { flex: 1, paddingHorizontal: 14 },
    metricRule: { borderLeftWidth: 1, borderColor: T.line },
    inline: { flexDirection: "row", gap: 5, alignItems: "center" },
    metricValue: {
      color: T.ink,
      fontWeight: "600",
      fontVariant: ["tabular-nums"],
      fontSize: 20,
      marginTop: 4,
    },
    actions: { flexDirection: "row", gap: 9, marginTop: 12 },
    action: {
      flex: 1,
      minHeight: 49,
      overflow: "hidden",
      borderRadius: 12,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 7,
      backgroundColor: T.primary,
    },
    secondary: {
      backgroundColor: T.surfaceMuted,
      borderColor: T.line,
      borderWidth: 1,
    },
    actionText: { color: T.onAccent, fontWeight: "700", fontSize: 14 },
    filters: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 6,
      marginBottom: 14,
    },
    filter: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      borderWidth: 1,
      borderColor: T.line,
      borderRadius: 12,
      paddingHorizontal: 15,
      minHeight: 40,
      justifyContent: "center",
      backgroundColor: T.surfaceMuted,
    },
    selected: { backgroundColor: T.primary },
    filterText: { fontSize: 13, fontWeight: "600", color: T.muted },
    panel: {
      borderWidth: 1,
      borderColor: T.line,
      borderRadius: 16,
      backgroundColor: T.surface,
      overflow: "hidden",
    },
    row: {
      minHeight: 74,
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      paddingHorizontal: 14,
      paddingVertical: 13,
    },
    divider: { borderTopWidth: 1, borderColor: T.line },
    tile: {
      height: 44,
      width: 44,
      borderRadius: 13,
      backgroundColor: T.pale,
      alignItems: "center",
      justifyContent: "center",
    },
    flex: { flex: 1, minWidth: 0 },
    end: { alignItems: "flex-end", maxWidth: "42%" },
    rowTitle: { fontSize: 15, fontWeight: "600", color: T.ink },
    meta: { fontSize: 12, lineHeight: 17, color: T.muted },
    amount: {
      fontSize: 14,
      fontWeight: "700",
      color: T.ink,
      fontVariant: ["tabular-nums"],
      flexShrink: 1,
    },
    dateTile: {
      borderLeftWidth: 2,
      borderColor: T.accent,
      width: 40,
      alignItems: "center",
      justifyContent: "center",
    },
    dateMonth: {
      fontSize: 9,
      fontWeight: "700",
      letterSpacing: 0.7,
      color: T.muted,
    },
    dateDay: { fontSize: 22, fontWeight: "700", color: T.ink },
    empty: { color: T.muted, padding: 18, lineHeight: 21 },
    foot: { color: T.muted, fontSize: 12, marginTop: 18 },
    category: { padding: 15 },
    track: {
      height: 5,
      borderRadius: 3,
      overflow: "hidden",
      backgroundColor: T.surfaceMuted,
      marginTop: 9,
    },
  }),
);
