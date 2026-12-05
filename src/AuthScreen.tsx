import { useTheme, themedStyles } from "./appearance";
import React, { useEffect, useRef, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { OrbitBackdrop, OrbitMark, GroupEmblem } from "./OrbitArt";
import { StatusBar } from "expo-status-bar";
import { ArrowRight, Eye, EyeOff } from "lucide-react-native";
import { createRecoveryClient, supabase } from "./data";

type Step = "login" | "signup" | "recover" | "code" | "password";
const titles: Record<Step, string> = {
  login: "Welcome back",
  signup: "Create an account",
  recover: "Reset your password",
  code: "Check your inbox",
  password: "Choose a new password",
};
const buttons: Record<Step, string> = {
  login: "Sign in",
  signup: "Create account",
  recover: "Send reset code",
  code: "Verify code",
  password: "Save password",
};

function Field({ label, ...props }: TextInputProps & { label: string }) {
  const { palette: t } = useTheme();
  const s = useStyles();

  const [focus, setFocus] = useState(false);
  const [visible, setVisible] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      <Text style={s.label}>{label}</Text>
      <View style={[s.inputWrap, focus && { borderColor: t.accent }]}>
        <TextInput
          {...props}
          accessibilityLabel={label}
          secureTextEntry={props.secureTextEntry && !visible}
          autoCorrect={false}
          onFocus={() => setFocus(true)}
          onBlur={() => setFocus(false)}
          placeholderTextColor={t.muted}
          style={s.input}
        />
        {props.secureTextEntry && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              (visible ? "Hide " : "Show ") + label.toLowerCase()
            }
            onPress={() => setVisible(!visible)}
            style={s.eye}
          >
            {visible ? (
              <EyeOff size={19} color={t.muted} />
            ) : (
              <Eye size={19} color={t.muted} />
            )}
          </Pressable>
        )}
      </View>
    </View>
  );
}

function AuthLink({
  title,
  action,
  disabled,
}: {
  title: string;
  action: () => void;
  disabled: boolean;
}) {
  const { palette: t } = useTheme();
  const s = useStyles();

  return (
    <Pressable
      disabled={disabled}
      accessibilityRole="button"
      onPress={action}
      style={s.link}
    >
      <Text style={[s.linkText, disabled && { color: t.muted }]}>{title}</Text>
    </Pressable>
  );
}

export function AuthScreen() {
  const { palette: t } = useTheme();
  const s = useStyles();

  const [step, setStep] = useState<Step>("login");
  const [email, setEmail] = useState(""),
    [name, setName] = useState(""),
    [password, setPassword] = useState(""),
    [confirm, setConfirm] = useState(""),
    [code, setCode] = useState("");
  const [message, setMessage] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [seconds, setSeconds] = useState(0);
  const locked = useRef(false),
    recovery = useRef<ReturnType<typeof createRecoveryClient> | null>(null);
  function discard() {
    const client = recovery.current;
    recovery.current = null;
    if (client) void client.auth.signOut({ scope: "local" }).catch(() => {});
  }
  useEffect(() => discard, []);
  useEffect(() => {
    if (step !== "code" || !seconds) return;
    const timer = setTimeout(() => setSeconds(seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [step, seconds]);
  function navigate(next: Step) {
    discard();
    setStep(next);
    setPassword("");
    setConfirm("");
    setCode("");
    setError("");
    setMessage("");
  }
  async function submit(resend = false) {
    if (locked.current) return;
    setError("");
    setMessage("");
    const address = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address))
      return setError("Enter a valid email address.");
    if (step === "signup" && !name.trim())
      return setError("Enter the name your friends will see.");
    if (step === "login" && !password) return setError("Enter your password.");
    if ((step === "signup" || step === "password") && password.length < 8)
      return setError("Use at least 8 characters for your password.");
    if (step === "password" && password !== confirm)
      return setError("Your passwords don’t match.");
    if (step === "code" && !resend && !/^\d{6,10}$/.test(code))
      return setError("Enter the numeric code from your email.");
    locked.current = true;
    setBusy(true);
    try {
      if (step === "login") {
        const { error } = await supabase!.auth.signInWithPassword({
          email: address,
          password,
        });
        if (error) throw error;
      } else if (step === "signup") {
        const { data, error } = await supabase!.auth.signUp({
          email: address,
          password,
          options: { data: { display_name: name.trim() } },
        });
        if (error) throw error;
        if (!data.session) {
          navigate("login");
          setMessage(
            "Check your inbox for the confirmation link, then sign in.",
          );
        }
      } else if (step === "recover" || resend) {
        const client =
          recovery.current ?? (recovery.current = createRecoveryClient());
        const { error } = await client.auth.resetPasswordForEmail(address);
        if (error) throw error;
        setEmail(address);
        setCode("");
        setSeconds(60);
        setStep("code");
        if (resend) setMessage("A new code was requested.");
      } else if (step === "code") {
        const { data, error } = await recovery.current!.auth.verifyOtp({
          email: address,
          token: code,
          type: "recovery",
        });
        if (error || !data.session)
          throw new Error(
            "That code is invalid or expired. Check your email or request a new code.",
          );
        setCode("");
        setStep("password");
      } else {
        const { error } = await recovery.current!.auth.updateUser({ password });
        if (error) throw error;
        navigate("login");
        setMessage("Password updated. Sign in with your new password.");
      }
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Couldn’t connect. Please try again.",
      );
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={s.page}>
      <StatusBar style={t.light ? "dark" : "light"} />
      <OrbitBackdrop />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={s.scroll}
        >
          <View style={s.card}>
            <View style={s.cover}>
              <View style={s.art}>
                <GroupEmblem />
              </View>
              <View
                style={{ flexDirection: "row", alignItems: "center", gap: 9 }}
              >
                <OrbitMark />
                <Text style={s.brand}>Orbit Split</Text>
              </View>
            </View>
            <View style={s.sheet}>
              <Text accessibilityRole="header" style={s.title}>
                {titles[step]}
              </Text>
              <Text style={s.description}>
                {step === "login"
                  ? "Sign in to your shared groups."
                  : step === "signup"
                    ? "Use the name your friends know you by."
                    : step === "recover"
                      ? "Enter the email you use for Orbit Split."
                      : step === "code"
                        ? "If an account exists for " +
                          email +
                          ", you’ll receive a reset code."
                        : "Use at least 8 characters."}
              </Text>
              {step === "signup" && (
                <Field
                  label="Your name"
                  autoComplete="name"
                  maxLength={60}
                  value={name}
                  onChangeText={setName}
                />
              )}
              {["signup", "login", "recover"].includes(step) && (
                <Field
                  label="Email"
                  placeholder="you@example.com"
                  autoComplete="email"
                  autoCapitalize="none"
                  keyboardType="email-address"
                  value={email}
                  onChangeText={setEmail}
                />
              )}
              {step === "code" && (
                <Field
                  label="Email code"
                  keyboardType="number-pad"
                  autoComplete="one-time-code"
                  maxLength={10}
                  value={code}
                  onChangeText={(v) => setCode(v.replace(/\D/g, ""))}
                />
              )}
              {["login", "signup", "password"].includes(step) && (
                <Field
                  key={step}
                  label={step === "password" ? "New password" : "Password"}
                  secureTextEntry
                  autoCapitalize="none"
                  autoComplete={
                    step === "login" ? "current-password" : "new-password"
                  }
                  placeholder={
                    step === "login"
                      ? "Enter your password"
                      : "At least 8 characters"
                  }
                  value={password}
                  onChangeText={setPassword}
                />
              )}
              {step === "password" && (
                <Field
                  label="Confirm new password"
                  secureTextEntry
                  autoComplete="new-password"
                  autoCapitalize="none"
                  value={confirm}
                  onChangeText={setConfirm}
                />
              )}
              {step === "login" && (
                <AuthLink
                  title="Forgot password?"
                  disabled={busy}
                  action={() => navigate("recover")}
                />
              )}
              {!!(error || message) && (
                <Text
                  accessibilityRole="alert"
                  style={{ color: error ? t.red : t.green }}
                >
                  {error || message}
                </Text>
              )}
              <Pressable
                accessibilityRole="button"
                disabled={busy}
                onPress={() => void submit()}
                style={({ pressed }) => [
                  s.primary,
                  { opacity: busy || pressed ? 0.7 : 1 },
                ]}
              >
                <Text style={s.primaryText}>
                  {busy ? "Please wait…" : buttons[step]}
                </Text>
                <ArrowRight color={t.onAccent} size={18} />
              </Pressable>
              {step === "code" && (
                <AuthLink
                  title={seconds ? "Resend in " + seconds + "s" : "Resend code"}
                  action={() => void submit(true)}
                  disabled={busy || seconds > 0}
                />
              )}
              {step === "code" && (
                <AuthLink
                  title="Change email"
                  disabled={busy}
                  action={() => navigate("recover")}
                />
              )}
              <AuthLink
                title={
                  step === "login" ? "Create an account" : "Back to sign in"
                }
                action={() => navigate(step === "login" ? "signup" : "login")}
                disabled={busy}
              />
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
const useStyles = themedStyles((t) =>
  StyleSheet.create({
    page: { flex: 1, backgroundColor: t.canvas },
    scroll: { flexGrow: 1, justifyContent: "center", padding: 20 },
    card: {
      width: "100%",
      maxWidth: 440,
      alignSelf: "center",
      borderRadius: 22,
      overflow: "hidden",
      backgroundColor: t.surface,
      borderColor: t.line,
      borderWidth: 1,
    },
    cover: {
      height: 102,
      backgroundColor: t.heroStart,
      justifyContent: "flex-end",
      padding: 22,
    },
    art: {
      position: "absolute",
      right: 0,
      top: 0,
      height: "100%",
      width: "43%",
    },
    brand: { color: t.moon, fontWeight: "700", fontSize: 26 },
    sheet: { padding: 22, gap: 12 },
    title: { fontWeight: "700", fontSize: 31, color: t.ink },
    description: { color: t.muted, lineHeight: 21, marginBottom: 6 },
    label: { fontWeight: "600", color: t.ink },
    inputWrap: {
      borderRadius: 10,
      borderWidth: 1,
      borderColor: t.line,
      flexDirection: "row",
      alignItems: "center",
    },
    input: {
      flex: 1,
      minWidth: 0,
      padding: 12,
      minHeight: 48,
      fontSize: 16,
      color: t.ink,
    },
    eye: {
      width: 44,
      minHeight: 44,
      alignItems: "center",
      justifyContent: "center",
    },
    primary: {
      backgroundColor: t.primary,
      borderRadius: 10,
      minHeight: 50,
      alignItems: "center",
      justifyContent: "center",
      flexDirection: "row",
      gap: 9,
    },
    primaryText: { color: t.onAccent, fontSize: 16, fontWeight: "600" },
    link: { minHeight: 44, justifyContent: "center", alignSelf: "center" },
    linkText: { color: t.accent, fontWeight: "600" },
  }),
);
