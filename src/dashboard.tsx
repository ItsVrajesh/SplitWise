import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, {
  FadeInDown,
  useReducedMotion,
} from "react-native-reanimated";
import {
  Activity,
  ArrowDownLeft,
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronRight,
  CircleUserRound,
  LayoutGrid,
  Plus,
  RefreshCw,
  UsersRound,
} from "lucide-react-native";
import type { Group, Snapshot } from "./data";
import { balances, formatMoney } from "./money";
import { palette as T, categoryColors } from "./theme";
import { postcardSerif, PostcardScenery } from "./postcard";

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
  { key: "home", label: "Overview", Icon: BookOpen },
  { key: "groups", label: "Groups", Icon: UsersRound },
  { key: "activity", label: "Activity", Icon: Activity },
  { key: "settings", label: "Account", Icon: CircleUserRound },
] as const;

function Touch({
  children,
  onPress,
  label,
  style,
}: {
  children: React.ReactNode;
  onPress: () => void;
  label?: string;
  style?: import("react-native").StyleProp<import("react-native").ViewStyle>;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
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
}: {
  title: string;
  tab: (typeof tabs)[number]["key"];
  actions: DashboardActions;
  children: React.ReactNode;
  trailing?: React.ReactNode;
}) {
  const reduced = useReducedMotion();
  return (
    <View style={s.page}>
      <ScrollView
        contentContainerStyle={s.scroll}
        showsVerticalScrollIndicator={false}
      >
        <View style={s.brand}>
          <View style={s.mark}>
            <BookOpen size={15} color="white" />
          </View>
          <Text style={s.brandText}>Orbit Split</Text>
        </View>
        <View style={s.titleRow}>
          <Text accessibilityRole="header" style={s.title}>
            {title}
          </Text>
          {trailing}
        </View>
        <Animated.View
          entering={reduced ? undefined : FadeInDown.duration(240)}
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
                <Icon size={20} color={tab === key ? T.purple : T.muted} />
              </View>
              <Text
                style={[
                  s.navText,
                  tab === key && { color: T.purple, fontWeight: "700" },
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
function Section({
  title,
  link,
  onPress,
}: {
  title: string;
  link?: string;
  onPress?: () => void;
}) {
  return (
    <View style={s.section}>
      <Text style={s.sectionTitle}>{title}</Text>
      {link && onPress && (
        <Touch onPress={onPress} style={s.link}>
          <Text style={s.linkText}>{link}</Text>
          <ChevronRight size={15} color={T.purple} />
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
  return (
    <Touch onPress={onPress} style={[s.action, secondary && s.secondary]}>
      {!secondary && <Plus size={18} color="white" />}
      <Text style={[s.actionText, secondary && { color: T.purple }]}>
        {title}
      </Text>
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
          <Text style={[s.filterText, value === option && { color: "white" }]}>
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
  return (
    <View style={s.panel}>
      {groups.length === 0 && (
        <Text style={s.empty}>Create a group to start sharing expenses.</Text>
      )}
      {groups.map((group, i) => {
        const net = groupNet(data, group, userId);
        return (
          <Touch
            key={group.id}
            label={group.name}
            onPress={() => openGroup(group.id)}
            style={[s.row, i > 0 && s.divider]}
          >
            <View style={s.tile}>
              <Text style={{ fontSize: 21 }}>{group.emoji}</Text>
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
                  { color: net > 0 ? T.green : net < 0 ? T.red : T.muted },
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
}: Omit<GroupView, "actions"> & { rows: ReturnType<typeof journal> }) {
  return (
    <View style={s.panel}>
      {rows.length === 0 && <Text style={s.empty}>No entries here yet.</Text>}
      {rows.map((entry, i) => {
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
        return (
          <Touch
            key={entry.kind + entry.id}
            label={title}
            onPress={() => openGroup(group.id)}
            style={[s.row, i > 0 && s.divider]}
          >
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
        );
      })}
    </View>
  );
}
export function DashboardHome(props: GroupView & { preview: boolean }) {
  const { data, userId, actions, preview } = props;
  const { value: currency, picker } = useCurrency(data);
  const groups = data.groups.filter((g) => g.currency === currency);
  const nets = groups.map((g) => groupNet(data, g, userId));
  const receive = nets.reduce((n, v) => n + Math.max(0, v), 0);
  const pay = nets.reduce((n, v) => n + Math.max(0, -v), 0);
  const net = receive - pay;
  return (
    <Page
      title="Overview"
      tab="home"
      actions={actions}
      trailing={
        <Text style={s.meta}>
          {new Date().toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric",
          })}
        </Text>
      }
    >
      {picker}
      <View style={s.cover}>
        <View pointerEvents="none" style={s.art}>
          <PostcardScenery />
        </View>
        <Text style={s.coverLabel}>NET BALANCE · {currency}</Text>
        <Text adjustsFontSizeToFit numberOfLines={1} style={s.coverAmount}>
          {formatMoney(Math.abs(net), currency)}
        </Text>
        <Text style={s.coverMeaning}>
          {net > 0
            ? "In your favour"
            : net < 0
              ? "Left to pay"
              : "Balanced overall"}
        </Text>
      </View>
      <View style={s.summary}>
        {[
          {
            title: "You are owed",
            value: receive,
            Icon: ArrowDownLeft,
            color: T.green,
          },
          { title: "You owe", value: pay, Icon: ArrowUpRight, color: T.red },
        ].map(({ title, value, Icon, color }, i) => (
          <View key={title} style={[s.metric, i === 1 && s.metricRule]}>
            <View style={s.inline}>
              <Icon size={17} color={color} />
              <Text style={s.meta}>{title}</Text>
            </View>
            <Text style={s.metricValue}>{formatMoney(value, currency)}</Text>
          </View>
        ))}
      </View>
      <View style={s.actions}>
        <Action
          title={data.groups.length ? "Add expense" : "Create group"}
          onPress={actions.add}
        />
        <Action title="Spending" onPress={actions.insights} secondary />
      </View>
      <Section title="Your groups" link="Manage" onPress={actions.groups} />
      <GroupRows {...props} groups={data.groups.slice(0, 3)} />
      <Section
        title="Recent activity"
        link="View all"
        onPress={actions.activity}
      />
      <JournalRows {...props} rows={journal(data).slice(0, 3)} />
      {preview && (
        <Text style={s.foot}>Local preview · saved on this device</Text>
      )}
    </Page>
  );
}
export function DashboardGroups(props: GroupView & { preview: boolean }) {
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
      <JournalRows {...props} rows={rows} />
    </Page>
  );
}
export function DashboardInsights({ data, userId, actions }: Common) {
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
                  backgroundColor: categoryColors[name] || T.purple,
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
  return (
    <Page title="Account" tab="settings" actions={actions}>
      <View style={s.panel}>
        <View style={s.row}>
          <CircleUserRound color={T.purple} size={30} />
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
          { label: "Manage groups", fn: actions.groups, Icon: LayoutGrid },
          ...(!preview
            ? [{ label: "Sign out", fn: signOut, Icon: Check }]
            : []),
        ].map(({ label, fn, Icon }, i) => (
          <Touch key={label} onPress={fn} style={[s.row, i > 0 && s.divider]}>
            <Icon size={19} color={T.purple} />
            <Text style={[s.rowTitle, s.flex]}>{label}</Text>
            <ChevronRight size={17} color={T.muted} />
          </Touch>
        ))}
      </View>
    </Page>
  );
}
const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: T.canvas },
  scroll: {
    width: "100%",
    maxWidth: 720,
    alignSelf: "center",
    paddingHorizontal: 20,
    paddingTop: 22,
    paddingBottom: 34,
  },
  brand: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 12,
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
    fontSize: 14,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  title: {
    fontSize: 38,
    fontFamily: postcardSerif,
    letterSpacing: -1.5,
    color: T.ink,
    marginBottom: 15,
  },
  nav: { backgroundColor: T.surface, borderTopWidth: 1, borderColor: T.line },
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
    fontFamily: postcardSerif,
    fontSize: 23,
    letterSpacing: -0.65,
  },
  link: { flexDirection: "row", alignItems: "center", minHeight: 40, gap: 2 },
  linkText: { color: T.purple, fontSize: 13, fontWeight: "600" },
  cover: {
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
    fontSize: 10,
    color: "#E4D9F2",
    fontWeight: "700",
    letterSpacing: 1.5,
  },
  coverAmount: {
    fontFamily: postcardSerif,
    color: "white",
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
    minHeight: 46,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    backgroundColor: T.purpleDeep,
  },
  secondary: { backgroundColor: T.pale },
  actionText: { color: "white", fontWeight: "700", fontSize: 14 },
  filters: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: 14 },
  filter: {
    borderRadius: 12,
    paddingHorizontal: 15,
    minHeight: 40,
    justifyContent: "center",
    backgroundColor: T.surfaceMuted,
  },
  selected: { backgroundColor: T.purpleDeep },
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
  dateTile: { width: 40, alignItems: "center", justifyContent: "center" },
  dateMonth: {
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 0.7,
    color: T.muted,
  },
  dateDay: { fontSize: 22, fontFamily: postcardSerif, color: T.ink },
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
});
