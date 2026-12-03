import "react-native-url-polyfill/auto";
import Constants from "expo-constants";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { AppState, Platform } from "react-native";
import { createClient } from "@supabase/supabase-js";
import type {
  LedgerExpense,
  LedgerSettlement,
  Share,
  SplitMode,
} from "./money";
import {
  localAddExpense,
  localAddMember,
  localCreateGroup,
  localRecordSettlement,
  localSnapshot,
  localVoidEntry,
} from "./local";
export { LOCAL_USER_ID } from "./local";

const project = Constants.expoConfig?.extra?.supabase;
const url = process.env.EXPO_PUBLIC_SUPABASE_URL || project?.url;
const key =
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY || project?.publishableKey;
export const configured =
  process.env.EXPO_PUBLIC_LOCAL_PREVIEW !== "true" && Boolean(url && key);
export const supabase = configured
  ? createClient(url!, key!, {
      auth: {
        ...(Platform.OS !== "web" ? { storage: AsyncStorage } : {}),
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    })
  : null;

// Recovery must never grant the main navigator an authenticated session.
export function createRecoveryClient() {
  return createClient(url!, key!, {
    auth: {
      storageKey: "orbit-recovery",
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

if (supabase && Platform.OS !== "web") {
  AppState.addEventListener("change", (state) => {
    if (state === "active") supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}

export type Person = { id: string; name: string };
export type Group = {
  id: string;
  name: string;
  emoji: string;
  currency: string;
  inviteCode: string;
  members: Person[];
};
export type Expense = LedgerExpense & {
  id: string;
  groupId: string;
  title: string;
  category: string;
  splitMode: SplitMode;
  createdAt: string;
  createdBy: string;
};
export type Settlement = LedgerSettlement & {
  id: string;
  groupId: string;
  createdAt: string;
  createdBy: string;
};
export type Snapshot = {
  groups: Group[];
  expenses: Expense[];
  settlements: Settlement[];
};

function check<T>(result: {
  data: T | null;
  error: { message: string } | null;
}): T {
  if (result.error) throw new Error(result.error.message);
  return result.data as T;
}

export async function loadSnapshot(): Promise<Snapshot> {
  if (!supabase) return localSnapshot();
  return check(await supabase.rpc("ledger_snapshot")) as Snapshot;
}

export async function createGroup(
  name: string,
  emoji: string,
  currency: string,
) {
  if (!supabase) return localCreateGroup(name, emoji, currency);
  return check(
    await supabase.rpc("create_group", {
      p_name: name,
      p_emoji: emoji,
      p_currency: currency,
    }),
  );
}
export async function joinGroup(code: string) {
  if (!supabase)
    throw new Error(
      "Invite codes need shared cloud sync. Configure Supabase to join friends on other phones.",
    );
  return check(await supabase.rpc("join_group", { p_code: code }));
}
export async function addExpense(
  groupId: string,
  title: string,
  category: string,
  amountCents: number,
  paidBy: string,
  splitMode: SplitMode,
  shares: Share[],
) {
  if (!supabase)
    return localAddExpense(
      groupId,
      title,
      category,
      amountCents,
      paidBy,
      splitMode,
      shares,
    );
  return check(
    await supabase.rpc("add_expense", {
      p_group_id: groupId,
      p_title: title,
      p_category: category,
      p_amount_cents: amountCents,
      p_paid_by: paidBy,
      p_split_mode: splitMode,
      p_shares: shares.map((s) => ({ userId: s.userId, cents: s.cents })),
    }),
  );
}
export async function recordSettlement(
  groupId: string,
  from: string,
  to: string,
  amountCents: number,
) {
  if (!supabase) return localRecordSettlement(groupId, from, to, amountCents);
  return check(
    await supabase.rpc("record_settlement", {
      p_group_id: groupId,
      p_from: from,
      p_to: to,
      p_amount_cents: amountCents,
    }),
  );
}

export async function voidEntry(kind: "expense" | "settlement", id: string) {
  if (!supabase) return localVoidEntry(kind, id);
  return check(
    await supabase.rpc(
      kind === "expense" ? "void_expense" : "void_settlement",
      {
        [kind === "expense" ? "p_expense_id" : "p_settlement_id"]: id,
      },
    ),
  );
}

export async function addLocalMember(groupId: string, name: string) {
  if (supabase)
    throw new Error("Friends join cloud groups with an invite code.");
  return localAddMember(groupId, name);
}
