"use client";
import { useState, useRef, useEffect } from "react";
import {
  Grid, Card, Text, Group, Stack, Badge, Box, TextInput,
  Button, ActionIcon, ScrollArea, Paper, ThemeIcon, Loader, Center,
} from "@mantine/core";
import { IconSend, IconLeaf, IconRobot, IconBrandOpenai } from "@tabler/icons-react";
import { loadAppData } from "@/lib/realData";

type Lang = "en" | "ur";

interface Message {
  id: string;
  role: "bot" | "user";
  text: string;
}

// History entry sent to backend for multi-turn context
interface HistoryEntry {
  role: "user" | "assistant";
  content: string;
}

import { apiUrl } from "@/lib/api";

const topicQueriesEn = [
  "Which crop has the highest yield in Pakistan?",
  "Soil health report for Punjab",
  "How does climate change affect wheat?",
  "NDVI satellite analysis by province",
  "Rainfall trend 2002-2016",
  "Best crop for Balochistan conditions",
];
const topicQueriesUr = [
  "گندم کی پیداوار کتنی ہے؟",
  "مٹی کی صحت رپورٹ",
  "موسمیاتی تبدیلی کا اثر",
  "NDVI سیٹلائٹ تجزیہ",
  "سب سے زیادہ پیداوار والی فصل؟",
  "بلوچستان کے لیے بہترین فصل",
];
const topicQueriesRomanUr = [
  "Gandum ki paidawar kitni hai?",
  "Mitti ki sehat report Punjab",
  "Climate change ka asar kya hai?",
  "Sabse zyada paidawar wali fasal?",
  "Kharif faslein konsi hain?",
  "Balochistan ke liye best fasal",
];

const capabilities = [
  ["🌾", "Yield forecast for any crop"],
  ["🌱", "Soil health analysis"],
  ["🌡️", "Climate change projections"],
  ["🛰️", "NDVI satellite data"],
  ["📊", "Real dataset 2002–2016"],
  ["🌿", "9 crop comparisons"],
  ["🗣️", "English / Roman Urdu / اردو"],
];

async function callChatApi(
  message: string,
  history: HistoryEntry[]
): Promise<{ reply: string; aiPowered: boolean; lang?: string }> {
  const res = await fetch(apiUrl("/api/chat"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, history }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

const WELCOME_EN = "Hello! I'm AgroVision AI — trained on real Pakistan crop data (2002–2016). Ask me about any crop, soil, climate, or NDVI satellite data. You can also chat in Roman Urdu!";
const WELCOME_UR = "السلام علیکم! میں AgroVision AI ہوں — پاکستان کے زرعی ڈیٹا پر تربیت یافتہ۔ کسی بھی فصل، مٹی، موسم یا NDVI ڈیٹا کے بارے میں پوچھیں۔";

export default function ChatbotPage({ lang }: { lang: Lang }) {
  const [messages, setMessages]     = useState<Message[]>([
    { id: "welcome", role: "bot", text: lang === "en" ? WELCOME_EN : WELCOME_UR },
  ]);
  const [history, setHistory]       = useState<HistoryEntry[]>([]);
  const [input, setInput]           = useState("");
  const [loading, setLoading]       = useState(false);
  const [aiPowered, setAiPowered]   = useState(false);
  const [detectedLang, setDetectedLang] = useState<string>("en");
  const [cropQueries, setCropQueries] = useState<string[]>([]);
  const [backendOnline, setBackendOnline] = useState<boolean | null>(null);
  const [dataLoading, setDataLoading] = useState(true);
  const viewport = useRef<HTMLDivElement>(null);

  useEffect(() => {
    Promise.all([loadAppData(), fetch(apiUrl("/api/health")).then((r) => r.ok)])
      .then(([data, online]) => {
        setCropQueries(data.crops.slice(0, 5).map((c) => `${c} yield forecast`));
        setBackendOnline(online);
        setDataLoading(false);
      })
      .catch(() => {
        setBackendOnline(false);
        setDataLoading(false);
      });
  }, []);

  // Update welcome message when language toggles
  useEffect(() => {
    setMessages((prev) => {
      if (prev.length === 0 || prev[0].id !== "welcome") return prev;
      return [{ ...prev[0], text: lang === "en" ? WELCOME_EN : WELCOME_UR }, ...prev.slice(1)];
    });
  }, [lang]);

  useEffect(() => {
    viewport.current?.scrollTo({ top: viewport.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  const send = async (text?: string) => {
    const msg = text ?? input;
    if (!msg.trim() || loading) return;

    setMessages((p) => [...p, { id: `user-${Date.now()}`, role: "user", text: msg }]);
    setInput("");
    setLoading(true);

    try {
      const data = await callChatApi(msg, history);
      const reply = data?.reply;
      if (!reply) throw new Error("Empty response");

      setHistory((h) => [
        ...h.slice(-10),
        { role: "user",      content: msg   },
        { role: "assistant", content: reply },
      ]);

      setAiPowered(!!data.aiPowered);
      if (data.lang) setDetectedLang(data.lang);
      setBackendOnline(true);
      setMessages((p) => [...p, { id: `bot-${Date.now()}`, role: "bot", text: reply }]);
    } catch {
      setBackendOnline(false);
      setMessages((p) => [
        ...p,
        {
          id: `err-${Date.now()}`,
          role: "bot",
          text:
            lang === "ur"
              ? "معذرت، جواب نہیں مل سکا۔ کنیکشن چیک کریں اور دوبارہ کوشش کریں۔"
              : "Sorry, could not get a response. Please check the connection and try again.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const quickButtons =
    lang === "ur"
      ? [...cropQueries, ...topicQueriesUr]
      : [...topicQueriesRomanUr, ...topicQueriesEn];

  return (
    <Grid>
      <Grid.Col span={{ base: 12, md: 8 }}>
        <Card withBorder radius="md" p={0} style={{ display: "flex", flexDirection: "column", height: "min(540px, 72vh)" }}>
          {/* Chat header */}
          <Group p="md" style={{ borderBottom: "1px solid var(--mantine-color-default-border)" }}>
            <ThemeIcon size={40} radius="xl" color="green">
              <IconLeaf size={20} />
            </ThemeIcon>
            <Box flex={1}>
              <Text fw={700} fz="sm">AgroAI Assistant</Text>
              <Group gap={6}>
                <Badge size="xs" color={backendOnline ? "green" : "red"} variant="dot">
                  {backendOnline === null ? "Checking…" : backendOnline ? "Online" : "Offline"}
                </Badge>
                {aiPowered ? (
                  <Badge size="xs" color="violet" variant="light" leftSection={<IconBrandOpenai size={10} />}>
                    Claude AI
                  </Badge>
                ) : (
                  <Badge size="xs" color="gray" variant="light">Keyword Mode</Badge>
                )}
                <Text fz="xs" c="dimmed">English / اردو</Text>
              </Group>
            </Box>
          </Group>

          {/* Messages */}
          <ScrollArea flex={1} p="md" viewportRef={viewport}>
            <Stack gap="sm">
              {messages.map((m) => (
                <Group key={m.id} justify={m.role === "user" ? "flex-end" : "flex-start"} align="flex-end">
                  {m.role === "bot" && (
                    <ThemeIcon size={28} radius="xl" color="green" variant="light">
                      <IconRobot size={14} />
                    </ThemeIcon>
                  )}
                  <Paper
                    p="sm"
                    radius="md"
                    style={{
                      maxWidth: "75%",
                      background:
                        m.role === "user"
                          ? "var(--mantine-color-teal-6)"
                          : "var(--mantine-color-default-hover)",
                      color:
                        m.role === "user" ? "#fff" : "var(--mantine-color-text)",
                      direction: /[\u0600-\u06FF]/.test(m.text) ? "rtl" : "ltr",
                      borderRadius:
                        m.role === "user"
                          ? "12px 12px 4px 12px"
                          : "12px 12px 12px 4px",
                    }}
                  >
                    <Text fz="sm" lh={1.6} style={{ whiteSpace: "pre-wrap" }}>
                      {m.text}
                    </Text>
                  </Paper>
                </Group>
              ))}

              {/* Typing indicator */}
              {loading && (
                <Group align="flex-end">
                  <ThemeIcon size={28} radius="xl" color="green" variant="light">
                    <IconRobot size={14} />
                  </ThemeIcon>
                  <Paper
                    p="sm"
                    radius="md"
                    style={{
                      background: "var(--mantine-color-default-hover)",
                      borderRadius: "12px 12px 12px 4px",
                    }}
                  >
                    <Group gap={4}>
                      <Box w={7} h={7} style={{ borderRadius: "50%", background: "#639922" }} className="bounce-1" />
                      <Box w={7} h={7} style={{ borderRadius: "50%", background: "#639922" }} className="bounce-2" />
                      <Box w={7} h={7} style={{ borderRadius: "50%", background: "#639922" }} className="bounce-3" />
                    </Group>
                  </Paper>
                </Group>
              )}
            </Stack>
          </ScrollArea>

          {/* Input */}
          <Box p="md" style={{ borderTop: "1px solid var(--mantine-color-default-border)" }}>
            <Group>
              <TextInput
                flex={1}
                value={input}
                onChange={(e) => setInput(e.currentTarget.value)}
                onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && send()}
                placeholder={
                  lang === "en"
                    ? "Ask about any crop, soil, or climate..."
                    : "کسی بھی فصل، مٹی یا موسم کے بارے میں پوچھیں..."
                }
                radius="md"
                disabled={loading}
              />
              <ActionIcon
                size="lg"
                variant="filled"
                color="green"
                radius="md"
                onClick={() => send()}
                loading={loading}
                disabled={!input.trim()}
              >
                <IconSend size={18} />
              </ActionIcon>
            </Group>
          </Box>
        </Card>
      </Grid.Col>

      <Grid.Col span={{ base: 12, md: 4 }}>
        <Stack gap="md">
          {/* Quick Queries */}
          <Card withBorder radius="md" p="md">
            <Text fw={700} fz="sm" mb="sm">
              {lang === "en" ? "Quick Queries" : "فوری سوالات"}
            </Text>
            {dataLoading ? (
              <Center py="sm">
                <Loader size="xs" color="green" />
              </Center>
            ) : (
              <Stack gap={6}>
                {quickButtons.map((q) => (
                  <Button
                    key={q}
                    variant="default"
                    size="xs"
                    justify="left"
                    radius="md"
                    onClick={() => send(q)}
                    disabled={loading}
                    style={{ direction: /[\u0600-\u06FF]/.test(q) ? "rtl" : "ltr" }}
                  >
                    {q}
                  </Button>
                ))}
              </Stack>
            )}
          </Card>

          {/* Capabilities */}
          <Card withBorder radius="md" p="md">
            <Text fw={700} fz="sm" mb="sm">
              {lang === "en" ? "Capabilities" : "صلاحیتیں"}
            </Text>
            <Stack gap={6}>
              {capabilities.map(([icon, cap]) => (
                <Group key={cap} gap={8}>
                  <Text fz="md">{icon}</Text>
                  <Text fz="xs" c="dimmed">{cap}</Text>
                </Group>
              ))}
            </Stack>
          </Card>

          {/* AI status info */}
          <Card withBorder radius="md" p="md" style={{ background: aiPowered ? "var(--mantine-color-violet-0)" : undefined }}>
            <Group gap={8} mb={6}>
              <IconBrandOpenai size={16} color={aiPowered ? "var(--mantine-color-violet-6)" : "gray"} />
              <Text fw={600} fz="xs" c={aiPowered ? "violet" : "dimmed"}>
                {aiPowered ? "Claude AI Active" : "Keyword Mode"}
              </Text>
            </Group>
            <Text fz="xs" c="dimmed" mb={6}>
              {aiPowered
                ? "Powered by Claude 3.5 Haiku with real Pakistan agriculture data."
                : "Add ANTHROPIC_API_KEY to backend/.env to enable Claude AI."}
            </Text>
            <Group gap={4} mt={4}>
              <Badge size="xs" variant="light" color="blue">English</Badge>
              <Badge size="xs" variant="light" color="orange">Roman Urdu</Badge>
              <Badge size="xs" variant="light" color="green">اردو</Badge>
            </Group>
            {detectedLang !== "en" && (
              <Badge mt={6} size="xs" color="teal" variant="filled">
                {detectedLang === "roman-urdu" ? "Roman Urdu detected" : "Urdu script detected"}
              </Badge>
            )}
          </Card>
        </Stack>
      </Grid.Col>
    </Grid>
  );
}
