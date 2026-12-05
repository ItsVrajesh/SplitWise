import { SplitAlertBanner } from "./src/SplitAlerts";
import { disablePhoneAlerts, configureForegroundPush } from "./src/splitPush";
import { GroupInviteReader } from "./src/GroupInviteReader";
import { GroupInviteQr } from "./src/GroupInviteQr";
import { useTheme, themedStyles } from "./src/appearance";
import { OrbitBackdrop, OrbitMark, GroupEmblem } from "./src/OrbitArt";
import { AuthScreen } from "./src/AuthScreen";
import React, {
  createContext,
  useContext,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { router, useLocalSearchParams } from "expo-router";
import {
  ActivityIndicator,
  AppState as DeviceState,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Share as NativeShare,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import Animated, {
  ReduceMotion,
  withTiming,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import {
  ArrowLeft,
  ArrowRight,
  BedDouble,
  CalendarDays,
  CarFront,
  ChartNoAxesCombined,
  Check,
  CheckCheck,
  Circle,
  CircleArrowRight,
  CircleCheck,
  CirclePlus,
  Copy,
  EllipsisVertical,
  GitCompareArrows,
  House,
  Info,
  Lightbulb,
  Link2,
  LogOut,
  Plane,
  Plus,
  Receipt,
  Share2,
  ShoppingBag,
  Sparkles,
  Sun,
  Ticket,
  UserRoundPlus,
  UsersRound,
  Utensils,
} from "lucide-react-native";
import { Alert, NoticeHost } from "./src/notice";
import * as Haptics from "expo-haptics";
import * as Clipboard from "expo-clipboard";
import type { Session } from "@supabase/supabase-js";
import {
  DashboardHome,
  DashboardActivity,
  DashboardInsights,
  DashboardGroups,
  DashboardSettings,
  type DashboardActions,
} from "./src/dashboard";

import { PostcardScenery } from "./src/postcard";
import { MotionReveal, PaymentRing, ShareMeter } from "./src/expenseMotion";
import {
  addLocalMember,
  addExpense,
  configured,
  createGroup,
  Group,
  joinGroup,
  LOCAL_USER_ID,
  loadSnapshot,
  recordSettlement,
  Snapshot,
  supabase,
  voidEntry,
} from "./src/data";
import {
  balances,
  calculateShares,
  formatMoney,
  parseMoney,
  simplifyDebts,
  settlementPlan,
  SplitMode,
} from "./src/money";

const categories = [
  "Food",
  "Travel",
  "Stay",
  "Shopping",
  "Bills",
  "Fun",
  "Other",
];
const iconComponents = {
  "restaurant-outline": Utensils,
  "airplane-outline": Plane,
  "bed-outline": BedDouble,
  "bag-outline": ShoppingBag,
  "receipt-outline": Receipt,
  "sparkles-outline": Sparkles,
  "ellipse-outline": Circle,
  "home-outline": House,
  "calendar-outline": CalendarDays,
  "sunny-outline": Sun,
  "car-outline": CarFront,
  "people-outline": UsersRound,
  "arrow-back": ArrowLeft,
  "git-compare-outline": GitCompareArrows,
  "log-out-outline": LogOut,
  "information-circle-outline": Info,
  "analytics-outline": ChartNoAxesCombined,
  "share-outline": Share2,
  "link-outline": Link2,
  "copy-outline": Copy,
  "arrow-forward-circle-outline": CircleArrowRight,
  "checkmark-done-outline": CheckCheck,
  "ellipsis-vertical": EllipsisVertical,
  "ticket-outline": Ticket,
  "bulb-outline": Lightbulb,
  "arrow-forward": ArrowRight,
  "add-circle-outline": CirclePlus,
  add: Plus,
  "checkmark-circle-outline": CircleCheck,
  "person-add-outline": UserRoundPlus,
  checkmark: Check,
} as const;
type IconName = keyof typeof iconComponents;
function Icon({
  name,
  size,
  color,
}: {
  name: IconName;
  size: number;
  color: string;
}) {
  const Glyph = iconComponents[name];
  return <Glyph size={size} color={color} strokeWidth={2} />;
}
const icons: Record<string, IconName> = {
  Food: "restaurant-outline",
  Travel: "airplane-outline",
  Stay: "bed-outline",
  Shopping: "bag-outline",
  Bills: "receipt-outline",
  Fun: "sparkles-outline",
  Other: "ellipse-outline",
};
type Screen =
  | "home"
  | "group"
  | "add"
  | "create"
  | "join"
  | "settle"
  | "member"
  | "insights"
  | "groups"
  | "settings"
  | "activity";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

function Tap({
  children,
  onPress,
  style,
  disabled,
  label,
}: {
  label?: string;
  children: React.ReactNode;
  onPress: () => void;
  style?: any;
  disabled?: boolean;
}) {
  const scale = useSharedValue(1);
  const motion = useAnimatedStyle(() => ({
    transform: [{ scale: scale.get() }],
  }));
  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={label}
      style={[style, motion]}
      disabled={disabled}
      onPress={() => {
        Haptics.selectionAsync().catch(() => {});
        onPress();
      }}
      onPressIn={() => {
        scale.set(withSpring(0.97, { stiffness: 400, damping: 22 }));
      }}
      onPressOut={() => {
        scale.set(withSpring(1, { stiffness: 400, damping: 22 }));
      }}
    >
      {children}
    </AnimatedPressable>
  );
}
function Button({
  title,
  onPress,
  icon,
  secondary = false,
  disabled = false,
}: {
  title: string;
  onPress: () => void;
  icon?: IconName;
  secondary?: boolean;
  disabled?: boolean;
}) {
  const { palette } = useTheme();
  const s = useStyles();

  return (
    <Tap
      onPress={onPress}
      disabled={disabled}
      style={{ opacity: disabled ? 0.5 : 1 }}
    >
      <View style={[s.button, secondary && s.buttonSecondary]}>
        {icon && (
          <Icon
            name={icon}
            size={19}
            color={secondary ? palette.accent : palette.onAccent}
          />
        )}
        <Text style={[s.buttonText, secondary && { color: palette.accent }]}>
          {title}
        </Text>
      </View>
    </Tap>
  );
}
function Field({
  label,
  value,
  onChange,
  placeholder,
  keyboardType,
  secure,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  keyboardType?: any;
  secure?: boolean;
}) {
  const { palette } = useTheme();
  const s = useStyles();

  return (
    <View style={{ marginBottom: 18 }}>
      <Text style={s.label}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        accessibilityLabel={label}
        placeholderTextColor={palette.muted}
        keyboardType={keyboardType}
        secureTextEntry={secure}
        autoCapitalize={
          secure || keyboardType === "email-address" ? "none" : "sentences"
        }
        style={s.input}
        selectionColor={palette.accent}
      />
    </View>
  );
}
function Pill({
  title,
  active,
  onPress,
}: {
  title: string;
  active: boolean;
  onPress: () => void;
}) {
  const { palette } = useTheme();
  const s = useStyles();

  return (
    <Tap onPress={onPress} style={[s.pill, active && s.pillActive]}>
      <Text style={[s.pillText, active && { color: palette.onAccent }]}>
        {title}
      </Text>
    </Tap>
  );
}
function Header({
  title,
  eyebrow,
  back,
  right,
}: {
  title: string;
  eyebrow?: string;
  back?: () => void;
  right?: React.ReactNode;
}) {
  const { palette } = useTheme();
  const s = useStyles();

  return (
    <>
      <View style={s.detailBrand}>
        <OrbitMark />
        <Text style={s.detailBrandName}>Orbit Split</Text>
      </View>
      <View style={s.header}>
        <View style={{ flexDirection: "row", alignItems: "center", flex: 1 }}>
          {back && (
            <Tap label="Go back" onPress={back} style={s.backButton}>
              <Icon name="arrow-back" size={23} color={palette.ink} />
            </Tap>
          )}
          <View style={{ flex: 1 }}>
            {eyebrow && <Text style={s.eyebrow}>{eyebrow}</Text>}
            <Text style={s.headerTitle} numberOfLines={1}>
              {title}
            </Text>
          </View>
        </View>
        {right}
      </View>
    </>
  );
}
type AppState = {
  session: Session | null;
  authReady: boolean;
  hasSnapshot: boolean;
  data: Snapshot;
  loading: boolean;
  go: (screen: Screen, id?: string) => void;
  refresh: () => void;
  action: (run: () => Promise<any>, after?: (result: any) => void) => void;
};
const AppContext = createContext<AppState | null>(null);
function useApp() {
  const value = useContext(AppContext);
  if (!value) throw new Error("App provider is missing");
  return value;
}
export function AppProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(
      configured ? null : ({ user: { id: LOCAL_USER_ID } } as Session),
    ),
    [authReady, setAuthReady] = useState(!configured);
  const [data, setData] = useState<Snapshot>({
    groups: [],
    expenses: [],
    settlements: [],
  });
  const [loading, setLoading] = useState(false);
  const [hasSnapshot, setHasSnapshot] = useState(false);
  const writing = useRef(false);
  const revision = useRef(0);
  const activeUser = useRef(session?.user.id);
  const pending = useRef(false);
  useEffect(() => {
    if (!supabase) return;
    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, next) => {
        if (activeUser.current !== next?.user.id) {
          revision.current++;
          pending.current = false;
          activeUser.current = next?.user.id;
          setHasSnapshot(false);
          setData({ groups: [], expenses: [], settlements: [] });
          setLoading(false);
        }
        setSession(next);
        setAuthReady(true);
      },
    );
    return () => listener.subscription.unsubscribe();
  }, []);
  const refresh = useCallback(async (quiet = false) => {
    if (!activeUser.current || (quiet && pending.current)) return;
    const version = ++revision.current;
    pending.current = true;
    if (!quiet) setLoading(true);
    try {
      const next = await loadSnapshot();
      if (version === revision.current) {
        setData(next);
        setHasSnapshot(true);
      }
    } catch (error) {
      if (!quiet && version === revision.current)
        Alert.alert(
          "Sync failed",
          error instanceof Error ? error.message : "Please try again.",
        );
    } finally {
      if (version === revision.current) {
        setLoading(false);
        pending.current = false;
      }
    }
  }, []);
  const userId = session?.user.id;
  useEffect(() => {
    if (userId && configured) void configureForegroundPush().catch(() => {});
  }, [userId]);
  useEffect(() => {
    if (!userId) return;
    const firstFrame = requestAnimationFrame(() => void refresh());
    if (!configured) return () => cancelAnimationFrame(firstFrame);
    const listener = DeviceState.addEventListener("change", (state) => {
      if (state === "active") void refresh(true);
    });
    const timer = setInterval(() => {
      if (DeviceState.currentState === "active") void refresh(true);
    }, 15000);
    return () => {
      cancelAnimationFrame(firstFrame);
      clearInterval(timer);
      listener.remove();
    };
  }, [userId, refresh]);
  function go(next: Screen, id?: string) {
    const destination = next === "home" ? "/" : `/${next}`;
    const route = id ? { pathname: destination, params: { id } } : destination;
    router.navigate(route as any);
  }
  async function action(
    run: () => Promise<any>,
    after?: (result: any) => void,
  ) {
    if (writing.current) return;
    writing.current = true;
    try {
      const result = await run();
      await refresh();
      after?.(result);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => {},
      );
    } catch (e: any) {
      Alert.alert("Something went wrong", e.message || "Please try again.");
    } finally {
      writing.current = false;
    }
  }
  return (
    <AppContext.Provider
      value={{
        session,
        authReady,
        hasSnapshot,
        data,
        loading,
        go,
        refresh,
        action,
      }}
    >
      {children}
      {configured && userId && hasSnapshot && (
        <SplitAlertBanner
          key={userId}
          data={data}
          userId={userId}
          open={(id) => go("group", id)}
        />
      )}
      <NoticeHost />
    </AppContext.Provider>
  );
}
function Gate() {
  const { palette } = useTheme();
  const s = useStyles();

  const { authReady, session } = useApp();
  if (!authReady)
    return (
      <SafeAreaView style={s.root}>
        <ActivityIndicator color={palette.accent} style={{ flex: 1 }} />
      </SafeAreaView>
    );
  if (!session) return <AuthScreen />;
  return null;
}
function Frame({ children }: { children: React.ReactNode }) {
  const { palette } = useTheme();
  const s = useStyles();

  const { loading } = useApp();
  return (
    <SafeAreaView style={s.root}>
      <StatusBar style={palette.light ? "dark" : "light"} />
      <OrbitBackdrop />
      <View style={{ flex: 1 }}>{children}</View>
      {loading && (
        <View style={s.syncDot}>
          <ActivityIndicator color={palette.canvas} size="small" />
        </View>
      )}
    </SafeAreaView>
  );
}
function dashboardActions(
  go: (s: Screen, id?: string) => void,
  data: Snapshot,
): DashboardActions {
  return {
    home: () => go("home"),
    activity: () => go("activity"),
    create: () => go("create"),
    join: () => go("join"),
    insights: () => go("insights"),
    groups: () => go("groups"),
    settings: () => go("settings"),
    add: () => {
      if (data.groups.length === 0) go("create");
      else if (data.groups.length === 1) go("add", data.groups[0].id);
      else go("groups", "pick-expense");
    },
  };
}
async function accountAction() {
  if (!configured)
    return Alert.alert("Local preview", "Expenses are saved on this device.");
  try {
    await disablePhoneAlerts();
    const { error } = await supabase!.auth.signOut();
    if (error) throw error;
  } catch (e) {
    Alert.alert(
      "Could not sign out",
      e instanceof Error ? e.message : "Try again.",
    );
  }
}
export function HomeRoute() {
  const { data, session, authReady, hasSnapshot, go } = useApp();
  if (!authReady || !session) return <Gate />;
  return (
    <Frame>
      <DashboardHome
        ready={hasSnapshot}
        data={data}
        userId={session.user.id}
        actions={dashboardActions(go, data)}
        openGroup={(id) => go("group", id)}
        preview={!configured}
      />
    </Frame>
  );
}
export function ActivityRoute() {
  const { data, session, authReady, go } = useApp();
  if (!authReady || !session) return <Gate />;
  return (
    <Frame>
      <DashboardActivity
        data={data}
        userId={session.user.id}
        actions={dashboardActions(go, data)}
        openGroup={(id) => go("group", id)}
      />
    </Frame>
  );
}
export function InsightsRoute() {
  const { data, session, authReady, go } = useApp();
  if (!authReady || !session) return <Gate />;
  return (
    <Frame>
      <DashboardInsights
        data={data}
        userId={session.user.id}
        actions={dashboardActions(go, data)}
      />
    </Frame>
  );
}
export function GroupsRoute() {
  const s = useStyles();

  const { id } = useLocalSearchParams<{ id?: string }>();
  const { data, session, authReady, go } = useApp();
  if (!authReady || !session) return <Gate />;
  if (id === "pick-expense") {
    return (
      <Frame>
        <ScrollView contentContainerStyle={s.page}>
          <Header title="Choose a group" back={() => router.back()} />
          {data.groups.map((group) => (
            <Tap
              key={group.id}
              style={s.optionRow}
              onPress={() => go("add", group.id)}
            >
              <Text style={s.cardTitle}>{group.name}</Text>
              <Text style={s.optionValue}>{group.currency}</Text>
            </Tap>
          ))}
        </ScrollView>
      </Frame>
    );
  }
  return (
    <Frame>
      <DashboardGroups
        data={data}
        userId={session.user.id}
        actions={dashboardActions(go, data)}
        openGroup={(id) => go("group", id)}
        preview={!configured}
      />
    </Frame>
  );
}
export function SettingsRoute() {
  const { data, session, authReady, go, refresh } = useApp();
  if (!authReady || !session) return <Gate />;
  return (
    <Frame>
      <DashboardSettings
        email={session.user.email}
        actions={dashboardActions(go, data)}
        refresh={refresh}
        signOut={accountAction}
        preview={!configured}
      />
    </Frame>
  );
}
export function CreateRoute() {
  const { session, authReady, go, action } = useApp();
  if (!authReady || !session) return <Gate />;
  return (
    <Frame>
      <CreateGroup go={go} action={action} />
    </Frame>
  );
}
export function JoinRoute() {
  const { session, authReady, go, action } = useApp();
  if (!authReady || !session) return <Gate />;
  return (
    <Frame>
      <JoinGroup go={go} action={action} />
    </Frame>
  );
}
function useRouteGroup() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const app = useApp();
  return { ...app, group: app.data.groups.find((g) => g.id === id) };
}
function MissingGroup() {
  const s = useStyles();

  return (
    <Frame>
      <View style={{ padding: 24 }}>
        <Text style={s.quiet}>Loading group, or the group is unavailable.</Text>
      </View>
    </Frame>
  );
}
export function GroupRoute() {
  const { group, data, session, authReady, go, refresh, action } =
    useRouteGroup();
  if (!authReady || !session) return <Gate />;
  return group ? (
    <Frame>
      <GroupDetail
        group={group}
        data={data}
        userId={session.user.id}
        go={go}
        refresh={refresh}
        action={action}
      />
    </Frame>
  ) : (
    <MissingGroup />
  );
}
export function AddRoute() {
  const { group, session, authReady, go, action } = useRouteGroup();
  if (!authReady || !session) return <Gate />;
  return group ? (
    <Frame>
      <AddExpense
        group={group}
        userId={session.user.id}
        go={go}
        action={action}
      />
    </Frame>
  ) : (
    <MissingGroup />
  );
}
export function SettleRoute() {
  const { recipient } = useLocalSearchParams<{ recipient?: string }>();
  const { group, data, session, authReady, go, action } = useRouteGroup();
  if (!authReady || !session) return <Gate />;
  return group ? (
    <Frame>
      <Settle
        key={group.id + ":" + (recipient ?? "")}
        initialRecipient={recipient}
        group={group}
        data={data}
        userId={session.user.id}
        go={go}
        action={action}
      />
    </Frame>
  ) : (
    <MissingGroup />
  );
}
export function MemberRoute() {
  const { group, session, authReady, go, action } = useRouteGroup();
  if (!authReady || !session) return <Gate />;
  return group ? (
    <Frame>
      <AddMember group={group} go={go} action={action} />
    </Frame>
  ) : (
    <MissingGroup />
  );
}
function InvitePostcard({ group, close }: { group: Group; close: () => void }) {
  const s = useStyles();

  const [opened, setOpened] = useState(false);
  const [copied, setCopied] = useState(false);
  const lift = useSharedValue(0);
  const postcardMotion = useAnimatedStyle(() => ({
    transform: [
      { translateY: -67 * lift.get() },
      { rotate: `${-5 + 5 * lift.get()}deg` },
    ],
  }));
  function reveal() {
    setOpened(true);
    lift.set(
      withTiming(1, { duration: 390, reduceMotion: ReduceMotion.System }),
    );
  }
  async function copy() {
    try {
      setCopied(await Clipboard.setStringAsync(group.inviteCode));
    } catch {
      setCopied(false);
    }
  }
  async function share() {
    await NativeShare.share({
      message: `Join my ${group.name} group on Orbit Split. Invite code: ${group.inviteCode}`,
    }).catch(() => {});
  }
  return (
    <Modal transparent animationType="none" onRequestClose={close}>
      <View style={s.inviteBackdrop}>
        <MotionReveal style={s.inviteSheet}>
          <ScrollView contentContainerStyle={s.inviteContent}>
            <View accessibilityViewIsModal>
              <Text accessibilityRole="header" style={s.sectionTitle}>
                Invite friends
              </Text>
              <View
                style={s.envelopeScene}
                accessible={false}
                importantForAccessibility="no-hide-descendants"
              >
                <View style={s.envelopeBack} />
                <Animated.View style={[s.inviteCard, postcardMotion]}>
                  <PostcardScenery />
                  <Text numberOfLines={2} style={s.inviteCardTitle}>
                    {group.name}
                  </Text>
                </Animated.View>
                <View style={s.envelopeFront} />
              </View>
              {opened ? (
                <MotionReveal style={s.inviteActions}>
                  <GroupInviteQr code={group.inviteCode} />
                  <Text selectable style={s.inviteCode}>
                    {group.inviteCode}
                  </Text>
                  <Button
                    title={copied ? "Invite code copied" : "Copy invite code"}
                    icon="copy-outline"
                    onPress={copy}
                  />
                  {Platform.OS !== "web" && (
                    <Button
                      title="Share invite"
                      icon="share-outline"
                      secondary
                      onPress={share}
                    />
                  )}
                </MotionReveal>
              ) : (
                <Button
                  title="Open invite"
                  icon="arrow-forward"
                  onPress={reveal}
                />
              )}
              <View style={{ marginTop: 8 }}>
                <Button title="Close" secondary onPress={close} />
              </View>
            </View>
          </ScrollView>
        </MotionReveal>
      </View>
    </Modal>
  );
}

function GroupDetail({
  group,
  data,
  userId,
  go,
  refresh,
  action,
}: {
  group: Group;
  data: Snapshot;
  userId: string;
  go: (s: Screen, id?: string) => void;
  refresh: () => void;
  action: (run: () => Promise<any>, after?: (result: any) => void) => void;
}) {
  const { palette } = useTheme();
  const s = useStyles();

  const [showBalances, setShowBalances] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const expenses = data.expenses.filter((e) => e.groupId === group.id),
    settlements = data.settlements.filter((t) => t.groupId === group.id);
  const net = balances(
      group.members.map((m) => m.id),
      expenses,
      settlements,
    ),
    transfers = simplifyDebts(net);
  const name = (id: string) =>
    id === userId
      ? "You"
      : group.members.find((m) => m.id === id)?.name || "Friend";
  const activity = [
    ...expenses.map((e) => ({ ...e, kind: "expense" as const })),
    ...settlements.map((t) => ({ ...t, kind: "settlement" as const })),
  ].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  function monthLabel(date: string) {
    return new Date(date).toLocaleDateString("en-IN", {
      month: "long",
      year: "numeric",
    });
  }
  function openEntry(item: (typeof activity)[number]) {
    const title = item.kind === "expense" ? item.title : "Settle up Recorded";
    const lines =
      item.kind === "expense"
        ? [
            `${name(item.paidBy)} paid ${formatMoney(item.amountCents, group.currency)}`,
            ...item.shares.map(
              (share) =>
                `${name(share.userId)} · ${formatMoney(share.cents, group.currency)}`,
            ),
          ]
        : [
            `${name(item.from)} → ${name(item.to)} · ${formatMoney(item.amountCents, group.currency)}`,
          ];
    Alert.alert(title, lines.join("\n"), [
      { text: "Close", style: "cancel" },
      ...(item.createdBy === userId
        ? [{ text: "Remove entry", onPress: () => confirmCorrection(item) }]
        : []),
    ]);
  }
  function confirmCorrection(item: (typeof activity)[number]) {
    if (item.createdBy !== userId) return;
    Alert.alert(
      `Remove ${item.kind}?`,
      "This corrects the group balance. The original record stays in the database for audit.",
      [
        { text: "Keep it", style: "cancel" },
        {
          text: "Remove entry",
          style: "destructive",
          onPress: () => action(() => voidEntry(item.kind, item.id)),
        },
      ],
    );
  }
  return (
    <ScrollView contentContainerStyle={s.page}>
      <Header
        title={group.name}
        eyebrow={
          group.members.length +
          (group.members.length === 1 ? " member" : " members") +
          " · " +
          group.currency
        }
        back={() => go("home")}
      />
      <View style={s.groupBalance}>
        <View pointerEvents="none" style={s.balanceArt}>
          <GroupEmblem />
        </View>
        <Text style={s.coverLabel}>
          {(net[userId] || 0) > 0
            ? "YOU ARE OWED"
            : (net[userId] || 0) < 0
              ? "YOU OWE"
              : transfers.length
                ? "YOUR BALANCE IS SETTLED"
                : "ALL SETTLED"}
        </Text>
        <Text style={s.coverFigure}>
          {formatMoney(Math.abs(net[userId] || 0), group.currency)}
        </Text>
      </View>
      <View style={{ flexDirection: "row", gap: 10, marginTop: 14 }}>
        <View style={{ flex: 1 }}>
          <Button
            title="Add expense"
            icon="add"
            onPress={() => go("add", group.id)}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Button
            title="Settle up"
            disabled={group.members.length < 2}
            icon="checkmark-circle-outline"
            secondary
            onPress={() => go("settle", group.id)}
          />
        </View>
      </View>
      <Tap
        style={s.optionRow}
        onPress={() =>
          configured ? setInviteOpen(true) : go("member", group.id)
        }
      >
        <Text style={s.cardTitle}>
          {configured ? "Invite friends" : "Add a friend"}
        </Text>
        <Icon name="person-add-outline" size={20} color={palette.accent} />
      </Tap>
      {inviteOpen && (
        <InvitePostcard group={group} close={() => setInviteOpen(false)} />
      )}
      <Tap style={s.optionRow} onPress={() => setShowBalances((open) => !open)}>
        <Text style={s.cardTitle}>
          {showBalances ? "Hide balances" : "View balances"}
        </Text>
        <Text style={s.cardSub}>
          {transfers.length ? `${transfers.length} suggested` : "Settled"}
        </Text>
      </Tap>
      {showBalances &&
        (transfers.length ? (
          transfers.map((transfer) => {
            const row = (
              <>
                <Icon
                  name="arrow-forward-circle-outline"
                  size={24}
                  color={palette.accent}
                />
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={s.cardTitle}>
                    {transfer.from === userId
                      ? `Settle up with ${name(transfer.to)}`
                      : transfer.to === userId
                        ? `${name(transfer.from)} owes you`
                        : `${name(transfer.from)} pays ${name(transfer.to)}`}
                  </Text>
                </View>
                <Text style={s.balance}>
                  {formatMoney(transfer.cents, group.currency)}
                </Text>
              </>
            );
            const key = transfer.from + ":" + transfer.to;
            return transfer.from === userId ? (
              <Tap
                key={key}
                style={s.transferCard}
                onPress={() =>
                  router.navigate({
                    pathname: "/settle",
                    params: { id: group.id, recipient: transfer.to },
                  })
                }
              >
                {row}
              </Tap>
            ) : (
              <View key={key} style={s.transferCard}>
                {row}
              </View>
            );
          })
        ) : (
          <Text style={s.quiet}>No payments are needed right now.</Text>
        ))}
      <View style={s.sectionRow}>
        <Text style={s.sectionTitle}>Receipts &amp; payments</Text>
        <Text style={s.count}>
          {activity.length} {activity.length === 1 ? "entry" : "entries"}
        </Text>
      </View>
      {activity.map((item, index) => {
        const month = monthLabel(item.createdAt);
        const day = new Date(item.createdAt).getDate();
        const newMonth =
          index === 0 || monthLabel(activity[index - 1].createdAt) !== month;
        const share =
          item.kind === "expense"
            ? (item.shares.find((entry) => entry.userId === userId)?.cents ?? 0)
            : 0;
        const paid = item.kind === "expense" && item.paidBy === userId;
        const change =
          item.kind === "expense"
            ? paid
              ? item.amountCents - share
              : -share
            : 0;
        return (
          <React.Fragment key={`${item.kind}:${item.id}`}>
            {newMonth && (
              <Text style={s.activityMonth} accessibilityRole="header">
                {month}
              </Text>
            )}
            <Tap onPress={() => openEntry(item)}>
              <View style={s.activityCard}>
                <Text style={s.activityDay}>
                  {String(day).padStart(2, "0")}
                </Text>
                <View style={s.activityIcon}>
                  <Icon
                    name={
                      item.kind === "expense"
                        ? icons[item.category] || "ellipse-outline"
                        : "checkmark-done-outline"
                    }
                    size={19}
                    color={palette.accent}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.cardTitle}>
                    {item.kind === "expense"
                      ? item.title
                      : `${name(item.from)} → ${name(item.to)}`}
                  </Text>
                  <Text style={s.cardSub}>
                    {item.kind === "expense"
                      ? `${name(item.paidBy)} paid ${formatMoney(item.amountCents, group.currency)}`
                      : "Settle up Recorded"}
                  </Text>
                </View>
                <View style={s.activityEnd}>
                  {item.kind === "settlement" ? (
                    <Text style={s.balance}>
                      {formatMoney(item.amountCents, group.currency)}
                    </Text>
                  ) : change === 0 ? (
                    <Text style={s.cardSub}>
                      {paid || share > 0 ? "No balance change" : "Not involved"}
                    </Text>
                  ) : (
                    <>
                      <Text style={s.cardSub}>
                        {change > 0 ? "You lent" : "You owe"}
                      </Text>
                      <Text
                        style={[
                          s.balance,
                          { color: change > 0 ? palette.green : palette.red },
                        ]}
                      >
                        {formatMoney(Math.abs(change), group.currency)}
                      </Text>
                    </>
                  )}
                </View>
              </View>
            </Tap>
          </React.Fragment>
        );
      })}
      {activity.length === 0 && (
        <Text style={s.quiet}>
          No activity yet. Add an expense to get started.
        </Text>
      )}
      <Tap onPress={refresh} style={{ alignItems: "center", marginTop: 20 }}>
        <Text style={s.quiet}>Sync latest activity ↻</Text>
      </Tap>
    </ScrollView>
  );
}
function CreateGroup({
  go,
  action,
}: {
  go: (s: Screen, id?: string) => void;
  action: (run: () => Promise<any>, after?: (result: any) => void) => void;
}) {
  const s = useStyles();

  const [name, setName] = useState(""),
    [emoji, setEmoji] = useState("✈️"),
    [currency, setCurrency] = useState("INR");
  return (
    <ScrollView contentContainerStyle={s.page}>
      <Header title="New group" eyebrow="GROUPS" back={() => go("home")} />
      <Field
        label="GROUP NAME"
        value={name}
        onChange={setName}
        placeholder="e.g. Weekend trip"
      />
      <Text style={s.label}>GROUP TYPE</Text>
      <View style={s.pillRow}>
        {[
          ["✈️", "Trip"],
          ["🏠", "Home"],
          ["🍜", "Dining"],
          ["🎉", "Event"],
          ["🏖️", "Holiday"],
          ["🚗", "Travel"],
        ].map(([value, title]) => (
          <Pill
            key={value}
            title={title}
            active={emoji === value}
            onPress={() => setEmoji(value)}
          />
        ))}
      </View>
      <Text style={s.label}>CURRENCY</Text>
      <View style={s.pillRow}>
        {["INR", "USD", "EUR", "GBP"].map((v) => (
          <Pill
            key={v}
            title={v}
            active={currency === v}
            onPress={() => setCurrency(v)}
          />
        ))}
      </View>
      <Button
        title="Create group"
        icon="arrow-forward"
        onPress={() => {
          if (!name.trim()) return Alert.alert("Add a group name");
          action(
            () => createGroup(name, emoji, currency),
            (id) => go("group", id),
          );
        }}
      />
    </ScrollView>
  );
}
function JoinGroup({
  go,
  action,
}: {
  go: (s: Screen, id?: string) => void;
  action: (run: () => Promise<any>, after?: (result: any) => void) => void;
}) {
  const s = useStyles();

  const [code, setCode] = useState("");
  return (
    <ScrollView contentContainerStyle={s.page}>
      <Header title="Join a group" eyebrow="GROUPS" back={() => go("home")} />
      <GroupInviteReader onCode={setCode} />
      <Field
        label="INVITE CODE"
        value={code}
        onChange={setCode}
        placeholder="e.g. A1B2C3D4E5"
      />
      <Button
        title="Join group"
        icon="arrow-forward"
        onPress={() => {
          if (!code.trim()) return Alert.alert("Enter a code");
          action(
            () => joinGroup(code),
            (id) => go("group", id),
          );
        }}
      />
    </ScrollView>
  );
}
function AddMember({
  group,
  go,
  action,
}: {
  group: Group;
  go: (s: Screen, id?: string) => void;
  action: (run: () => Promise<any>, after?: (result: any) => void) => void;
}) {
  const s = useStyles();

  const [name, setName] = useState("");
  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView contentContainerStyle={s.page}>
        <Header
          title="Add a friend"
          eyebrow="LOCAL PREVIEW"
          back={() => go("group", group.id)}
        />
        <Text style={s.subtitle}>
          Add a name to try splitting with more people on this phone.
        </Text>
        <Field
          label="FRIEND'S NAME"
          value={name}
          onChange={setName}
          placeholder="Your friend's name"
        />
        <Button
          title="Add friend"
          icon="person-add-outline"
          onPress={() =>
            action(
              () => addLocalMember(group.id, name),
              () => go("group", group.id),
            )
          }
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
function AddExpense({
  group,
  userId,
  go,
  action,
}: {
  group: Group;
  userId: string;
  go: (s: Screen, id?: string) => void;
  action: (run: () => Promise<any>, after?: (result: any) => void) => void;
}) {
  const { palette } = useTheme();
  const s = useStyles();

  const [title, setTitle] = useState(""),
    [amount, setAmount] = useState(""),
    [category, setCategory] = useState("Food"),
    [payer, setPayer] = useState(userId),
    [mode, setMode] = useState<SplitMode>("equal");
  const [selected, setSelected] = useState<string[]>(
    group.members.map((m) => m.id),
  );
  const [editing, setEditing] = useState<"payer" | "split" | "category" | null>(
    null,
  );
  const modes = {
    equal: "Equally",
    exact: "Exact amounts",
    percent: "Percentages",
    shares: "Shares",
  };
  const [modeValues, setModeValues] = useState<
    Partial<Record<SplitMode, Record<string, string>>>
  >({});
  const values = modeValues[mode] ?? {};
  const cents = parseMoney(amount),
    ids = group.members.filter((m) => selected.includes(m.id)).map((m) => m.id);
  let preview: ReturnType<typeof calculateShares> | undefined;
  let splitError = "";
  if (cents) {
    try {
      preview = calculateShares(
        cents,
        ids,
        mode,
        ids.map((id) => values[id] ?? ""),
      );
    } catch (error) {
      splitError =
        error instanceof Error ? error.message : "Check the split values.";
    }
  }
  const memberName = (id: string) =>
    id === userId
      ? "You"
      : group.members.find((member) => member.id === id)?.name ||
        "Group member";
  function toggle(panel: typeof editing) {
    setEditing((current) => (current === panel ? null : panel));
  }
  function save() {
    if (!title.trim() || !cents) {
      Alert.alert("Check the expense", "Add a description and a valid amount.");
      return;
    }
    if (!preview) {
      setEditing("split");
      Alert.alert("Check the split", splitError);
      return;
    }
    const shares = preview;
    action(
      () =>
        addExpense(
          group.id,
          title.trim(),
          category,
          cents,
          payer,
          mode,
          shares,
        ),
      () => go("group", group.id),
    );
  }
  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 25 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={s.editor}>
          <Header
            title="Add expense"
            eyebrow={group.name}
            back={() => go("group", group.id)}
          />
          <View style={s.amountCard}>
            <Text style={s.label}>AMOUNT · {group.currency}</Text>
            <View style={s.amountLine}>
              <Text style={s.amountUnit}>
                {formatMoney(0, group.currency).replace(/[\d.,\s\u00a0]/g, "")}
              </Text>
              <TextInput
                value={amount}
                onChangeText={setAmount}
                placeholder="0.00"
                placeholderTextColor={palette.muted}
                keyboardType="decimal-pad"
                style={s.amountInput}
                accessibilityLabel={`Amount in ${group.currency}`}
              />
            </View>
          </View>
          <Field
            label="DESCRIPTION"
            value={title}
            onChange={setTitle}
            placeholder="What was this for?"
          />
          <View style={s.optionsCard}>
            <Tap style={s.optionRow} onPress={() => toggle("payer")}>
              <Text style={s.cardTitle}>Paid by</Text>
              <Text style={s.optionValue}>{memberName(payer)}</Text>
            </Tap>
            {editing === "payer" && (
              <View style={s.optionPanel}>
                {group.members.map((member) => (
                  <Pill
                    key={member.id}
                    title={memberName(member.id)}
                    active={payer === member.id}
                    onPress={() => {
                      setPayer(member.id);
                      setEditing(null);
                    }}
                  />
                ))}
              </View>
            )}
            <Tap style={s.optionRow} onPress={() => toggle("split")}>
              <Text style={s.cardTitle}>Split</Text>
              <Text style={s.optionValue}>
                {modes[mode]} · {ids.length}{" "}
                {ids.length === 1 ? "person" : "people"}
              </Text>
            </Tap>
            {editing === "split" && (
              <View style={s.splitPanel}>
                <View style={s.optionPanel}>
                  {(Object.keys(modes) as SplitMode[]).map((value) => (
                    <Pill
                      key={value}
                      title={modes[value]}
                      active={mode === value}
                      onPress={() => setMode(value)}
                    />
                  ))}
                </View>
                <Text style={s.cardTitle}>Participants</Text>
                <View style={s.optionPanel}>
                  {group.members.map((member) => (
                    <Pill
                      key={member.id}
                      title={memberName(member.id)}
                      active={selected.includes(member.id)}
                      onPress={() =>
                        setSelected((current) =>
                          current.includes(member.id)
                            ? current.filter((id) => id !== member.id)
                            : [...current, member.id],
                        )
                      }
                    />
                  ))}
                </View>
                {mode !== "equal" &&
                  ids.map((id) => (
                    <Field
                      key={`${mode}:${id}`}
                      label={`${memberName(id)} · ${mode === "exact" ? group.currency : mode === "percent" ? "%" : "shares"}`}
                      value={values[id] ?? ""}
                      onChange={(value) =>
                        setModeValues((current) => ({
                          ...current,
                          [mode]: { ...current[mode], [id]: value },
                        }))
                      }
                      placeholder="0"
                      keyboardType="decimal-pad"
                    />
                  ))}
                {!!splitError && <Text style={s.splitError}>{splitError}</Text>}
                {preview?.map((share, index) => (
                  <MotionReveal
                    key={share.userId}
                    delay={Math.min(index, 4) * 45}
                    style={s.shareLine}
                  >
                    <View style={s.shareRow}>
                      <Text style={s.cardSub}>{memberName(share.userId)}</Text>
                      <Text style={s.cardTitle}>
                        {formatMoney(share.cents, group.currency)}
                      </Text>
                    </View>
                    <ShareMeter fraction={share.cents / (cents || 1)} />
                  </MotionReveal>
                ))}
              </View>
            )}
            <Tap style={s.optionRow} onPress={() => toggle("category")}>
              <Text style={s.cardTitle}>Category</Text>
              <Text style={s.optionValue}>{category}</Text>
            </Tap>
            {editing === "category" && (
              <View style={s.optionPanel}>
                {categories.map((value) => (
                  <Pill
                    key={value}
                    title={value}
                    active={category === value}
                    onPress={() => {
                      setCategory(value);
                      setEditing(null);
                    }}
                  />
                ))}
              </View>
            )}
          </View>
          {preview && (
            <View style={s.personalShare}>
              <Text style={s.cardTitle}>Your share</Text>
              <Text style={s.balance}>
                {formatMoney(
                  preview.find((entry) => entry.userId === userId)?.cents || 0,
                  group.currency,
                )}
              </Text>
            </View>
          )}
        </View>
      </ScrollView>
      <View style={s.addSaveBar}>
        <Button
          title={
            cents
              ? `Save expense · ${formatMoney(cents, group.currency)}`
              : "Save expense"
          }
          icon="checkmark"
          onPress={save}
        />
      </View>
    </KeyboardAvoidingView>
  );
}
function Settle({
  group,
  initialRecipient,
  data,
  userId,
  go,
  action,
}: {
  group: Group;
  initialRecipient?: string;
  data: Snapshot;
  userId: string;
  go: (s: Screen, id?: string) => void;
  action: (run: () => Promise<any>, after?: (result: any) => void) => void;
}) {
  const s = useStyles();

  const net = balances(
    group.members.map((m) => m.id),
    data.expenses.filter((e) => e.groupId === group.id),
    data.settlements.filter((t) => t.groupId === group.id),
  );
  const { outgoing, incoming } = settlementPlan(net, userId);
  const [recipient, setRecipient] = useState(initialRecipient);
  const [enteredAmount, setEnteredAmount] = useState<string>();
  const to =
    group.members.find(
      (member) => member.id === recipient && member.id !== userId,
    )?.id ?? outgoing[0]?.to;
  const suggestion = outgoing.find((transfer) => transfer.to === to);
  const amount =
    enteredAmount ?? (suggestion ? (suggestion.cents / 100).toFixed(2) : "");
  const paymentCents = parseMoney(amount);
  const remaining =
    suggestion && Math.max(0, suggestion.cents - (paymentCents ?? 0));
  const name = (id: string) =>
    group.members.find((member) => member.id === id)?.name || "Group member";

  function selectRecipient(id: string) {
    setRecipient(id);
    setEnteredAmount(undefined);
  }

  function save() {
    const cents = paymentCents;
    if (
      !cents ||
      !to ||
      to === userId ||
      !group.members.some((member) => member.id === to)
    ) {
      Alert.alert(
        "Check the payment",
        "Choose a friend and enter a valid amount.",
      );
      return;
    }
    const record = () =>
      action(
        () => recordSettlement(group.id, userId, to, cents),
        () => go("group", group.id),
      );
    if (cents > (suggestion?.cents ?? 0)) {
      const detail = suggestion
        ? `You entered ${formatMoney(cents, group.currency)}. Your suggested payment to ${name(to)} is ${formatMoney(suggestion.cents, group.currency)}.`
        : `You have no suggested payment to ${name(to)}. Recording ${formatMoney(cents, group.currency)} will change your balances.`;
      Alert.alert("Confirm this payment", detail, [
        { text: "Go back", style: "cancel" },
        { text: "Record payment", onPress: record },
      ]);
      return;
    }
    record();
  }
  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={s.page}
        keyboardShouldPersistTaps="handled"
      >
        <Header
          title="Settle up"
          eyebrow={group.name.toUpperCase()}
          back={() => go("group", group.id)}
        />
        <Text style={s.subtitle}>
          Record money you have already sent. Suggested payments use the net
          balance of everyone in this group.
        </Text>
        {incoming.length > 0 && (
          <View>
            <Text style={s.label}>OWED TO YOU</Text>
            {incoming.map((transfer) => (
              <View key={transfer.from} style={s.optionRow}>
                <Text style={s.cardTitle}>{name(transfer.from)} owes you</Text>
                <Text style={s.balance}>
                  {formatMoney(transfer.cents, group.currency)}
                </Text>
              </View>
            ))}
            <Text style={s.quiet}>
              The person who sends a payment records it.
            </Text>
          </View>
        )}
        {outgoing.length > 0 ? (
          <View>
            <Text style={s.label}>SUGGESTED PAYMENTS</Text>
            {outgoing.map((transfer) => (
              <Tap
                key={transfer.to}
                onPress={() => selectRecipient(transfer.to)}
                style={s.optionRow}
              >
                <Text style={s.cardTitle}>
                  Settle up with {name(transfer.to)}
                </Text>
                <Text style={s.balance}>
                  {formatMoney(transfer.cents, group.currency)}
                </Text>
              </Tap>
            ))}
          </View>
        ) : (
          <Text style={s.quiet}>You have no suggested payments to send.</Text>
        )}
        <Text style={s.label}>WHO DID YOU PAY?</Text>
        <View style={s.pillRow}>
          {group.members
            .filter((member) => member.id !== userId)
            .map((member) => (
              <Pill
                key={member.id}
                title={member.name}
                active={to === member.id}
                onPress={() => selectRecipient(member.id)}
              />
            ))}
        </View>
        {to && (
          <View style={suggestion ? s.settleSummary : s.optionRow}>
            <View style={{ flex: 1 }}>
              <Text style={suggestion ? s.coverLabel : s.cardTitle}>
                Paying {name(to)}
              </Text>
              {suggestion && (
                <Text style={s.settleDue}>
                  {formatMoney(suggestion.cents, group.currency)} due
                </Text>
              )}
            </View>
            {suggestion && (
              <PaymentRing
                key={to}
                fraction={Math.min(1, (paymentCents ?? 0) / suggestion.cents)}
              />
            )}
          </View>
        )}
        <Field
          label={`PAYMENT AMOUNT · ${group.currency}`}
          value={amount}
          onChange={(value) => {
            setRecipient(to);
            setEnteredAmount(value);
          }}
          placeholder="0.00"
          keyboardType="decimal-pad"
        />
        {suggestion && paymentCents && paymentCents <= suggestion.cents && (
          <View style={s.personalShare} accessibilityLiveRegion="polite">
            <Text style={s.cardTitle}>Remaining after payment</Text>
            <Text style={s.balance}>
              {formatMoney(remaining ?? 0, group.currency)}
            </Text>
          </View>
        )}
        <View style={{ marginTop: 14 }}>
          <Button title="Record payment" icon="checkmark" onPress={save} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
const useStyles = themedStyles((palette, compact) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: palette.canvas },
    settleSummary: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      padding: 16,
      marginBottom: 14,
      borderRadius: 15,
      backgroundColor: palette.heroStart,
    },
    settleDue: {
      color: palette.ink,
      fontSize: 26,
      fontWeight: "700",
      marginTop: 5,
    },
    inviteBackdrop: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      padding: 18,
      backgroundColor: "#18122899",
    },
    inviteSheet: {
      width: "100%",
      maxWidth: 410,
      maxHeight: "88%",
      backgroundColor: palette.canvas,
      borderRadius: 22,
    },
    inviteContent: { padding: 18 },
    inviteActions: { gap: 8 },
    inviteCode: {
      textAlign: "center",
      color: palette.ink,
      fontSize: 19,
      fontWeight: "700",
      letterSpacing: 2,
      paddingVertical: 5,
    },
    envelopeScene: {
      height: 200,
      marginTop: 10,
      marginBottom: 14,
      borderRadius: 15,
      backgroundColor: palette.heroStart,
      overflow: "hidden",
    },
    envelopeBack: {
      position: "absolute",
      bottom: 14,
      left: "8%",
      right: "8%",
      height: 90,
      borderRadius: 10,
      backgroundColor: palette.ridge,
    },
    envelopeFront: {
      position: "absolute",
      bottom: 14,
      left: "8%",
      right: "8%",
      height: 52,
      borderRadius: 10,
      backgroundColor: palette.ridge,
      borderTopWidth: 2,
      borderTopColor: palette.horizon,
    },
    inviteCard: {
      position: "absolute",
      bottom: 26,
      left: "12%",
      right: "12%",
      height: 94,
      justifyContent: "center",
      paddingHorizontal: 16,
      borderRadius: 10,
      overflow: "hidden",
      backgroundColor: palette.heroMiddle,
    },
    inviteCardTitle: {
      color: palette.ink,
      fontWeight: "700",
      fontSize: 27,
      textShadowColor: palette.heroStart,
      textShadowRadius: 4,
      textShadowOffset: { width: 0, height: 1 },
    },
    shareLine: { marginBottom: 7 },

    balanceArt: {
      position: "absolute",
      right: 8,
      top: 5,
      bottom: 5,
      width: "32%",
      opacity: 0.6,
    },
    groupBalance: {
      borderWidth: 1,
      borderColor: palette.line,
      overflow: "hidden",
      padding: 20,
      borderRadius: 17,
      backgroundColor: palette.heroStart,
    },
    coverLabel: {
      color: palette.muted,
      fontSize: 11,
      letterSpacing: 1.4,
      fontWeight: "700",
    },
    coverFigure: {
      color: palette.ink,
      fontWeight: "700",
      fontVariant: ["tabular-nums"],
      fontSize: 41,
      marginTop: 5,
    },
    editor: {
      width: "100%",
      maxWidth: 560,
      alignSelf: "center",
      paddingHorizontal: 20,
    },
    amountCard: {
      backgroundColor: palette.surface,
      borderRadius: 16,
      padding: 18,
      marginBottom: 22,
      borderWidth: 1,
      borderColor: palette.line,
    },
    amountLine: { flexDirection: "row", gap: 8, alignItems: "center" },
    amountUnit: { fontWeight: "700", fontSize: 30, color: palette.accent },
    amountInput: {
      flex: 1,
      color: palette.ink,
      fontWeight: "700",
      fontSize: 38,
      paddingVertical: 2,
    },
    optionsCard: {
      paddingHorizontal: 15,
      paddingBottom: 2,
      borderWidth: 1,
      borderColor: palette.line,
      borderRadius: 16,
      backgroundColor: palette.surface,
    },
    personalShare: {
      flexDirection: "row",
      justifyContent: "space-between",
      padding: 16,
      marginTop: 14,
      borderRadius: 14,
      backgroundColor: palette.pale,
    },
    page: {
      width: "100%",
      maxWidth: 560,
      alignSelf: "center",
      paddingHorizontal: 20,
      paddingBottom: 54,
    },
    authScroll: {
      width: "100%",
      maxWidth: 500,
      alignSelf: "center",
      padding: 26,
      flexGrow: 1,
      justifyContent: "center",
    },
    detailBrand: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      paddingTop: 18,
    },
    detailBrandName: { fontSize: 18, fontWeight: "700", color: palette.ink },
    backButton: {
      width: 42,
      height: 42,
      marginRight: 12,
      borderRadius: 14,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: palette.surface,
      borderColor: palette.line,
      borderWidth: 1,
    },
    header: {
      paddingTop: 16,
      paddingBottom: 22,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    headerTitle: {
      color: palette.ink,
      fontSize: 31,
      fontWeight: "700",
      letterSpacing: -0.7,
    },
    eyebrow: {
      color: palette.muted,
      fontSize: 10,
      fontWeight: "700",
      letterSpacing: 1.5,
      marginBottom: 7,
    },
    brand: {
      width: 62,
      height: 62,
      borderRadius: 17,
      backgroundColor: palette.accent,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 27,
    },
    authTitle: {
      color: palette.ink,
      fontSize: 38,
      fontWeight: "700",
      letterSpacing: -1.5,
      lineHeight: 45,
    },
    subtitle: {
      color: palette.muted,
      fontSize: 16,
      lineHeight: 24,
      marginTop: 12,
      marginBottom: 28,
    },
    authCard: {
      backgroundColor: palette.surface,
      borderRadius: 22,
      padding: 22,
      marginTop: 14,
      borderWidth: 1,
      borderColor: palette.line,
    },
    sectionTitle: {
      color: palette.ink,
      fontSize: 19,
      fontWeight: "700",
      letterSpacing: -0.4,
    },
    label: {
      color: palette.muted,
      fontSize: 11,
      fontWeight: "700",
      letterSpacing: 1,
      marginBottom: 9,
    },
    input: {
      backgroundColor: palette.surfaceMuted,
      borderWidth: 1,
      borderColor: palette.line,
      borderRadius: 13,
      paddingHorizontal: 16,
      height: 54,
      color: palette.ink,
      fontSize: 16,
    },
    optionRow: {
      minHeight: compact ? 44 : 52,
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      gap: 12,
      paddingVertical: compact ? 8 : 12,
      borderBottomWidth: 1,
      borderColor: palette.line,
    },
    optionValue: {
      color: palette.accent,
      fontSize: 14,
      flexShrink: 1,
      textAlign: "right",
    },
    optionPanel: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
      paddingVertical: compact ? 8 : 12,
    },
    splitPanel: {
      backgroundColor: palette.surface,
      paddingHorizontal: 12,
      paddingBottom: 10,
      borderRadius: 12,
    },
    splitError: { color: palette.red, marginBottom: 8 },
    shareRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      gap: 12,
      paddingVertical: 6,
    },
    activityMonth: {
      color: palette.muted,
      fontSize: 13,
      fontWeight: "700",
      marginTop: 14,
      marginBottom: 7,
    },
    activityDay: {
      color: palette.muted,
      fontSize: 12,
      fontVariant: ["tabular-nums"],
    },
    activityEnd: { alignItems: "flex-end", maxWidth: "33%" },
    addSaveBar: {
      width: "100%",
      maxWidth: 560,
      alignSelf: "center",
      backgroundColor: palette.surface,
      borderTopWidth: 1,
      borderTopColor: palette.line,
      paddingHorizontal: 20,
      paddingTop: 10,
      paddingBottom: 7,
    },
    button: {
      height: 56,
      borderRadius: 15,
      backgroundColor: palette.primary,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 9,
      paddingHorizontal: 13,
    },
    buttonSecondary: {
      backgroundColor: palette.surface,
      borderWidth: 1,
      borderColor: palette.accent,
    },
    buttonText: { color: palette.onAccent, fontSize: 15, fontWeight: "700" },
    sectionRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginTop: 29,
      marginBottom: 15,
    },
    count: { color: palette.muted, fontSize: 13 },
    cardTitle: { color: palette.ink, fontSize: 15, fontWeight: "700" },
    cardSub: { color: palette.muted, fontSize: 12, marginTop: 4 },
    balance: { color: palette.ink, fontWeight: "700", fontSize: 14 },
    empty: {
      alignItems: "center",
      backgroundColor: palette.surface,
      borderWidth: 1,
      borderColor: palette.line,
      borderRadius: 16,
      padding: 28,
      marginVertical: 14,
    },
    emptyTitle: {
      color: palette.ink,
      fontSize: 20,
      fontWeight: "800",
      marginTop: 14,
    },
    emptyBody: {
      color: palette.muted,
      fontSize: 14,
      textAlign: "center",
      lineHeight: 21,
      marginTop: 6,
    },
    syncDot: {
      position: "absolute",
      right: 15,
      bottom: 15,
      width: 27,
      height: 27,
      borderRadius: 14,
      backgroundColor: palette.accent,
      justifyContent: "center",
    },
    transferCard: {
      flexDirection: "row",
      alignItems: "center",
      borderWidth: 1,
      borderColor: palette.line,
      backgroundColor: palette.surface,
      borderRadius: 14,
      padding: 14,
      marginBottom: 9,
    },
    activityCard: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: palette.surface,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: palette.line,
      padding: 14,
      marginBottom: 9,
      gap: 11,
    },
    activityIcon: {
      width: 42,
      height: 42,
      backgroundColor: palette.surfaceMuted,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: 13,
    },
    quiet: {
      color: palette.muted,
      fontSize: 14,
      lineHeight: 22,
      marginBottom: 8,
    },
    pillRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 9,
      marginBottom: 23,
    },
    pill: {
      paddingHorizontal: 14,
      paddingVertical: 10,
      borderRadius: 11,
      borderWidth: 1,
      borderColor: palette.line,
      backgroundColor: palette.surface,
    },
    pillActive: {
      backgroundColor: palette.primary,
      borderColor: palette.accent,
    },
    pillText: { color: palette.ink, fontSize: 13, fontWeight: "600" },
    preview: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      backgroundColor: palette.surfaceMuted,
      borderRadius: 10,
      paddingHorizontal: 13,
      paddingVertical: 10,
      marginBottom: 16,
    },
    previewText: {
      color: palette.accent,
      fontSize: 12,
      lineHeight: 17,
      flex: 1,
      fontWeight: "600",
    },
  }),
);
