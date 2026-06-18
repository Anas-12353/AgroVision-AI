"use client";
import { useState, useEffect } from "react";
import {
  AppShell, Burger, Group, Text, Badge, Avatar, NavLink, Box,
  Tooltip, ActionIcon, useMantineColorScheme, Stack, Menu, Divider,
} from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import {
  IconLayoutDashboard, IconMap, IconRobot, IconTemperature,
  IconMessageChatbot, IconFileText, IconLeaf, IconLanguage, IconSun, IconMoon,
  IconHome2, IconLogout, IconUser, IconChevronDown,
} from "@tabler/icons-react";
import DashboardPage    from "@/components/dashboard/DashboardPage";
import MapPage          from "@/components/map/MapPage";
import PredictionsPage  from "@/components/predictions/PredictionsPage";
import ClimatePage      from "@/components/climate/ClimatePage";
import ChatbotPage      from "@/components/chatbot/ChatbotPage";
import ReportsPage      from "@/components/reports/ReportsPage";
import OverviewPage     from "@/components/overview/OverviewPage";
import { useAuth }      from "@/context/AuthContext";

const navItems = [
  { id: "overview",    label: "Overview",         labelUr: "جائزہ",         icon: IconHome2           },
  { id: "dashboard",   label: "Dashboard",        labelUr: "ڈیش بورڈ",     icon: IconLayoutDashboard },
  { id: "map",         label: "Yield Map",         labelUr: "پیداوار نقشہ",  icon: IconMap             },
  { id: "predictions", label: "AI Predictions",    labelUr: "AI پیشگوئی",    icon: IconRobot           },
  { id: "climate",     label: "Climate Analysis",  labelUr: "موسمی تجزیہ",   icon: IconTemperature     },
  { id: "chatbot",     label: "Chatbot",           labelUr: "چیٹ بوٹ",       icon: IconMessageChatbot  },
  { id: "reports",     label: "Reports",           labelUr: "رپورٹس",        icon: IconFileText        },
];

type Lang = "en" | "ur";

export default function AgroAppShell() {
  const [opened, { toggle }] = useDisclosure();
  const [page, setPage]      = useState("overview");
  const [lang, setLang]      = useState<Lang>("en");
  const [mounted, setMounted] = useState(false);
  const { colorScheme, toggleColorScheme } = useMantineColorScheme();
  const dark = mounted && colorScheme === "dark";
  const { user, logout } = useAuth();

  useEffect(() => {
    setMounted(true);
    import("@/lib/realData").then(({ loadAppData }) => {
      loadAppData().catch(console.error);
    });
  }, []);

  const currentNav = navItems.find((n) => n.id === page);
  const pageLabel  = currentNav ? (lang === "en" ? currentNav.label : currentNav.labelUr) : "";

  // User avatar letter
  const avatarLetter = user?.name ? user.name[0].toUpperCase() : "A";

  return (
    <AppShell
      navbar={{ width: 240, breakpoint: "sm", collapsed: { mobile: !opened } }}
      header={{ height: 56 }}
      padding={0}
    >
      {/* ── Header ─────────────────────────────────────────── */}
      <AppShell.Header
        style={{
          background: dark ? "#161e16" : "#fff",
          borderBottom: `1px solid ${dark ? "#2a3a2a" : "#dde8d0"}`,
        }}
      >
        <Group h="100%" px="md" justify="space-between" wrap="nowrap">
          <Group gap="xs" style={{ minWidth: 0, flex: 1 }}>
            <Burger opened={opened} onClick={toggle} hiddenFrom="sm" size="sm" />
            <Text fw={700} fz="sm" c={dark ? "gray.2" : "dark.8"} truncate style={{ maxWidth: 160 }}>
              {pageLabel}
            </Text>
          </Group>

          <Group gap={6} wrap="nowrap" style={{ flexShrink: 0 }}>
            <Badge color="green" variant="light" size="sm" visibleFrom="xs">
              <Group gap={4}>
                <span className="live-dot">●</span>CNN-LSTM
              </Group>
            </Badge>
            <Tooltip label={lang === "en" ? "Switch to اردو" : "Switch to English"}>
              <ActionIcon variant="subtle" color="green" size="sm" onClick={() => setLang((l) => (l === "en" ? "ur" : "en"))}>
                <IconLanguage size={16} />
              </ActionIcon>
            </Tooltip>
            <Tooltip label={dark ? "Light mode" : "Dark mode"}>
              <ActionIcon variant="subtle" color="gray" size="sm" onClick={() => toggleColorScheme()}>
                {dark ? <IconSun size={16} /> : <IconMoon size={16} />}
              </ActionIcon>
            </Tooltip>

            {/* User menu */}
            <Menu shadow="md" width={200} position="bottom-end">
              <Menu.Target>
                <Group gap={6} style={{ cursor: "pointer" }}>
                  <Avatar color="green" radius="xl" size={28} style={{ background: "#639922" }}>
                    {avatarLetter}
                  </Avatar>
                  <Text fz="xs" fw={500} c={dark ? "gray.3" : "dark.6"} visibleFrom="sm">
                    {user?.name ?? "User"}
                  </Text>
                  <IconChevronDown size={12} color={dark ? "#aaa" : "#555"} />
                </Group>
              </Menu.Target>
              <Menu.Dropdown>
                <Menu.Label>
                  <Text fz="xs" fw={600}>{user?.name}</Text>
                  <Text fz="xs" c="dimmed">{user?.email}</Text>
                </Menu.Label>
                <Menu.Divider />
                <Menu.Item leftSection={<IconUser size={14} />} disabled>
                  My Profile
                </Menu.Item>
                <Menu.Divider />
                <Menu.Item
                  color="red"
                  leftSection={<IconLogout size={14} />}
                  onClick={logout}
                >
                  Logout
                </Menu.Item>
              </Menu.Dropdown>
            </Menu>
          </Group>
        </Group>
      </AppShell.Header>

      {/* ── Sidebar ────────────────────────────────────────── */}
      <AppShell.Navbar style={{ background: "#1a2e1a", borderRight: "none", display: "flex", flexDirection: "column" }}>
        {/* Logo */}
        <Box p="md" style={{ borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
          <Group gap="sm">
            <Box
              w={36} h={36}
              style={{
                borderRadius: 10, background: "#639922",
                display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
              }}
            >
              <IconLeaf size={20} color="#fff" />
            </Box>
            <Text fw={800} fz="sm" c="white" lh={1.2}>AgroVision AI</Text>
          </Group>
        </Box>

        {/* Nav links */}
        <Stack gap={2} p="xs" style={{ flex: 1 }}>
          {navItems.map((n) => (
            <NavLink
              key={n.id}
              label={
                <Text fz="sm" fw={page === n.id ? 600 : 400} c={page === n.id ? "green.3" : "gray.5"}>
                  {lang === "en" ? n.label : n.labelUr}
                </Text>
              }
              leftSection={<n.icon size={17} color={page === n.id ? "#97C459" : "#607060"} />}
              active={page === n.id}
              onClick={() => { setPage(n.id); if (opened) toggle(); }}
              style={{
                borderRadius: 8,
                borderLeft: page === n.id ? "3px solid #639922" : "3px solid transparent",
                background:  page === n.id ? "rgba(99,153,34,0.18)" : "transparent",
              }}
            />
          ))}
        </Stack>

        {/* Language switch */}
        <Box px="xs" style={{ borderTop: "1px solid rgba(255,255,255,0.08)" }}>
          <NavLink
            label={<Text fz="xs" c="gray.6">{lang === "en" ? "Switch to اردو" : "Switch to English"}</Text>}
            leftSection={<IconLanguage size={15} color="#607060" />}
            onClick={() => setLang((l) => (l === "en" ? "ur" : "en"))}
            style={{ borderRadius: 8 }}
          />
        </Box>

        {/* User footer */}
        <Box
          p="md"
          style={{
            borderTop: "1px solid rgba(255,255,255,0.08)",
            background: "rgba(0,0,0,0.2)",
          }}
        >
          <Group justify="space-between" wrap="nowrap">
            <Group gap="xs" style={{ minWidth: 0 }}>
              <Avatar color="green" radius="xl" size={32} style={{ background: "#639922", flexShrink: 0 }}>
                {avatarLetter}
              </Avatar>
              <Box style={{ minWidth: 0 }}>
                <Text fz="xs" fw={600} c="gray.2" truncate>{user?.name ?? "User"}</Text>
                <Text fz={10} c="gray.6" truncate>{user?.email ?? ""}</Text>
              </Box>
            </Group>
            <Tooltip label="Logout">
              <ActionIcon
                variant="subtle"
                color="red"
                size="sm"
                onClick={logout}
                style={{ flexShrink: 0 }}
              >
                <IconLogout size={16} />
              </ActionIcon>
            </Tooltip>
          </Group>
        </Box>

        <Divider color="rgba(255,255,255,0.05)" />
      </AppShell.Navbar>

      {/* ── Main content ───────────────────────────────────── */}
      <AppShell.Main style={{ background: dark ? "#111812" : "#f4f6f0" }}>
        <Box
          px={{ base: "xs", sm: "md", lg: "lg" }}
          py={{ base: "xs", sm: "sm", lg: "md" }}
          className="page-enter"
          key={page}
        >
          {page === "overview"    && <OverviewPage     lang={lang} />}
          {page === "dashboard"   && <DashboardPage    lang={lang} />}
          {page === "map"         && <MapPage           lang={lang} />}
          {page === "predictions" && <PredictionsPage   lang={lang} />}
          {page === "climate"     && <ClimatePage        lang={lang} />}
          {page === "chatbot"     && <ChatbotPage        lang={lang} />}
          {page === "reports"     && <ReportsPage        lang={lang} />}
        </Box>
      </AppShell.Main>
    </AppShell>
  );
}
