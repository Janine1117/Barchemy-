import { useEffect, useState } from "react";
import { Link, Stack, usePathname } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

const ageStorageKey = "barchemy.age-confirmed.v1";
const policyPaths = ["/terms", "/privacy", "/refunds"];

export default function RootLayout() {
  const pathname = usePathname();
  const [confirmed, setConfirmed] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try { setConfirmed(globalThis.localStorage?.getItem(ageStorageKey) === "yes"); } catch {}
    setReady(true);
  }, []);
  const canEnter = policyPaths.includes(pathname) || (ready && confirmed);
  function confirmAge() {
    try { globalThis.localStorage?.setItem(ageStorageKey, "yes"); } catch {}
    setConfirmed(true);
  }
  return <View style={s.page}>
    <View style={{ flex: 1, display: canEnter ? "flex" : "none" }}>
      <Stack screenOptions={{ headerShown: false }} />
    </View>
    {!canEnter ? <ScrollView contentContainerStyle={s.content}>
      <Text style={s.eyebrow}>BARCHEMY PREVIEW · FREE</Text>
      <Text accessibilityRole="header" style={s.title}>Before you enter the bar</Text>
      <Text style={s.copy}>You must be of legal drinking age where you live (21+ in the US) to enter this experience.</Text>
      <Text style={s.copy}>Enjoy responsibly. Consider alcohol-free options. Never drink and drive.</Text>
      <Pressable accessibilityRole="button" disabled={!ready} onPress={confirmAge} style={s.button}>
        <Text style={s.buttonText}>{ready ? "I CONFIRM I AM OF LEGAL DRINKING AGE" : "LOADING PREVIEW"}</Text>
      </Pressable>
      <Text style={s.copy}>If you are under the legal drinking age, please leave this experience. No payment is required for the preview.</Text>
      <View style={s.links}>
        <Link href="/terms" style={s.link}>TERMS</Link>
        <Link href="/privacy" style={s.link}>PRIVACY</Link>
        <Link href="/refunds" style={s.link}>REFUNDS</Link>
      </View>
    </ScrollView> : null}
  </View>;
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#120F14" },
  content: { flexGrow: 1, justifyContent: "center", padding: 28, paddingVertical: 48 },
  eyebrow: { color: "#D6A84F", fontWeight: "700", textAlign: "center", letterSpacing: 2 },
  title: { color: "#F4E9D0", fontSize: 30, lineHeight: 38, fontWeight: "800", textAlign: "center", marginTop: 20 },
  copy: { color: "#F4E9D0", fontSize: 16, lineHeight: 24, textAlign: "center", marginTop: 20 },
  button: { backgroundColor: "#D6A84F", borderRadius: 14, padding: 18, marginTop: 28 },
  buttonText: { color: "#120F14", fontWeight: "800", textAlign: "center" },
  links: { flexDirection: "row", justifyContent: "center", flexWrap: "wrap", gap: 20, marginTop: 28 },
  link: { color: "#D6A84F", fontWeight: "700", paddingVertical: 8 }
});
