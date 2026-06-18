"use client";
import {
  Stack, Card, Text, Group, Badge, SimpleGrid, ThemeIcon, Box,
  Grid, Divider, Timeline, Paper, ScrollArea, List,
} from "@mantine/core";
import {
  IconLeaf, IconSatellite, IconCloudRain, IconSeeding,
  IconBrain, IconWorld, IconBuildingFactory2, IconFlame,
  IconDroplets, IconChartLine, IconRocket,
  IconCheckbox, IconAlertTriangle, IconServer, IconDatabase,
  IconMap, IconMessageChatbot, IconFileAnalytics, IconApi,
  IconCircleCheck, IconDeviceDesktop, IconTrendingUp,
} from "@tabler/icons-react";

type Lang = "en" | "ur";

const sdgs = [
  { num: "SDG 2",  title: "Zero Hunger",              color: "yellow", icon: IconSeeding,          desc: "Improve food security through accurate yield forecasting" },
  { num: "SDG 9",  title: "Industry & Innovation",     color: "orange", icon: IconBuildingFactory2, desc: "AI-driven smart agriculture innovation" },
  { num: "SDG 12", title: "Responsible Consumption",   color: "teal",   icon: IconLeaf,             desc: "Optimize resource use via precision farming" },
  { num: "SDG 13", title: "Climate Action",            color: "red",    icon: IconFlame,            desc: "Equip policymakers to respond to climate threats" },
];

const dataSources = [
  {
    icon: IconSatellite,   color: "teal",   title: "NDVI Satellite Imagery",
    sub:  "Landsat 8-9",   detail: "Vegetation health index, kharif & rabi seasons",
  },
  {
    icon: IconCloudRain,   color: "blue",   title: "Climate Time-Series",
    sub:  "PMD Pakistan",  detail: "Annual rainfall, temperature (1901–2016), seasonal breakdown",
  },
  {
    icon: IconDroplets,    color: "green",  title: "Soil Quality Records",
    sub:  "NARC / FAO",    detail: "pH, moisture, irrigation data aggregated per crop-year",
  },
  {
    icon: IconChartLine,   color: "orange", title: "Crop Yield Statistics",
    sub:  "Punjab / KPK",  detail: "Provincial yield (t/ha) for 9 crops, 2002–2016",
  },
];

const modelSteps = [
  { title: "Data Ingestion",   desc: "4 CSV sources → 22 features per record",                   color: "blue"   },
  { title: "Preprocessing",    desc: "7-day moving avg, min-max normalisation, 80:20 split",     color: "teal"   },
  { title: "CNN Block",        desc: "Spatial feature extraction from multi-channel input",       color: "green"  },
  { title: "LSTM Block",       desc: "Temporal sequence learning over climate time-series",      color: "yellow" },
  { title: "Dense Output",     desc: "Regression head → yield (t/ha) per crop per region",      color: "orange" },
  { title: "Evaluation",       desc: "RMSE, MAE, R² across 9 crops — R² 0.87, Accuracy 88%", color: "red"    },
];

const features22 = [
  "year_norm", "crop_encoded", "season_encoded",
  "annual_rainfall_mm", "kharif_rainfall_mm", "rabi_rainfall_mm",
  "avg_temp_celsius", "kharif_avg_temp", "rabi_avg_temp",
  "avg_ndvi", "kharif_ndvi", "rabi_ndvi", "avg_viq",
  "national_avg_ph", "national_avg_moisture", "national_avg_irrigation",
  "yield_lag_1", "yield_lag_2", "yield_rolling_3yr",
  "rainfall_rolling_3yr", "temp_rolling_3yr", "ndvi_rolling_3yr",
];

export default function OverviewPage({ lang }: { lang: Lang }) {
  return (
    <Stack gap="md">

      {/* ── Hero banner ─────────────────────────────────────────── */}
      <Card
        radius="md" p="xl"
        style={{
          background: "linear-gradient(135deg, #1a3a1a 0%, #2e5c1e 60%, #3d7a28 100%)",
          border: "none",
          position: "relative",
          overflow: "hidden",
        }}
      >
        <Box
          style={{
            position: "absolute", top: -40, right: -40,
            width: 200, height: 200, borderRadius: "50%",
            background: "rgba(255,255,255,0.04)",
          }}
        />
        <Stack gap="xs">
          <Group gap="sm" wrap="wrap">
            <Badge color="lime" variant="filled" size="sm">Final Year Project</Badge>
            <Badge color="cyan" variant="filled" size="sm">Iqra University</Badge>
          </Group>
          <Text fw={800} fz={{ base: "lg", sm: "xl", md: 24 }} c="white" lh={1.3}>
            AI-Powered Crop Yield Forecasting
          </Text>
          <Text fw={600} fz={{ base: "sm", md: "md" }} c="lime.3">
            with Climate Change Analysis
          </Text>
          <Text fz="xs" c="gray.4" maw={620} mt={4}>
            A hybrid CNN-LSTM deep learning platform that integrates satellite imagery, climate
            time-series, soil records and historical yield data to forecast crop productivity
            under volatile climate conditions across Pakistan.
          </Text>
          <Group gap="xl" mt="xs" wrap="wrap">
            <Box>
              <Text fz={22} fw={800} c="cyan.3">22 Features</Text>
              <Text fz={10} c="gray.5">Input dimensions</Text>
            </Box>
            <Box>
              <Text fz={22} fw={800} c="orange.3">R² 0.87</Text>
              <Text fz={10} c="gray.5">Model accuracy</Text>
            </Box>
            <Box>
              <Text fz={22} fw={800} c="yellow.3">9 Crops</Text>
              <Text fz={10} c="gray.5">Forecasted</Text>
            </Box>
          </Group>
        </Stack>
      </Card>

      {/* ── Problem statement ───────────────────────────────────── */}
      <Card withBorder radius="md" p="md">
        <Group gap="sm" mb="sm">
          <ThemeIcon size={36} radius="md" color="red" variant="light"><IconAlertTriangle size={18} /></ThemeIcon>
          <Text fw={700} fz="sm">
            {lang === "en" ? "Problem Statement" : "مسئلے کا بیان"}
          </Text>
        </Group>
        <Text fz="sm" c="dimmed" lh={1.7}>
          Pakistan is classified among the world's most <strong>climate-vulnerable</strong> nations.
          Traditional crop forecasting fails under increasingly volatile monsoons, droughts, and
          temperature extremes — resulting in annual agricultural losses that threaten food security
          for over <strong>220 million people</strong>. No existing single-model approach captures
          both the spatial and temporal dimensions of climate impact on crops.
        </Text>
        <SimpleGrid cols={{ base: 1, xs: 3 }} mt="md" spacing="sm">
          {[
            { label: "Climate-Vulnerable Rank", value: "Top 10", color: "red"    },
            { label: "Affected Population",     value: "220M+",  color: "orange" },
            { label: "Annual Crop Loss Risk",   value: "High",   color: "yellow" },
          ].map((s) => (
            <Paper key={s.label} withBorder p="sm" radius="md" ta="center">
              <Text fw={800} fz="xl" c={s.color}>{s.value}</Text>
              <Text fz="xs" c="dimmed">{s.label}</Text>
            </Paper>
          ))}
        </SimpleGrid>
      </Card>

      {/* ── How the system addresses climate change ─────────────── */}
      <Card withBorder radius="md" p="md">
        <Group gap="sm" mb="md">
          <ThemeIcon size={36} radius="md" color="teal" variant="light"><IconFlame size={18} /></ThemeIcon>
          <Text fw={700} fz="sm">
            {lang === "en" ? "How the System Analyses Climate Change" : "نظام موسمی تبدیلی کا تجزیہ کیسے کرتا ہے"}
          </Text>
        </Group>
        <Grid gutter="sm">
          {[
            {
              step: "01", color: "blue", title: "Long-term Temperature Trends",
              desc: "Temperature records from 1901–2016 (PMD) are fed as a time-series to the LSTM block, which learns warming patterns and their lag effects on crop yield.",
            },
            {
              step: "02", color: "teal", title: "Rainfall Variability",
              desc: "Annual, kharif-season, and rabi-season rainfall — plus 3-year rolling averages — capture monsoon irregularity that disrupts planting cycles.",
            },
            {
              step: "03", color: "green", title: "Vegetation Health via NDVI",
              desc: "Landsat 8-9 NDVI values quantify vegetation stress caused by heat waves and drought, acting as a real-time proxy for climate-driven crop damage.",
            },
            {
              step: "04", color: "orange", title: "Climate Scenario Simulation",
              desc: "The platform simulates yield impacts under Baseline, +1°C (RCP 4.5) and +2°C (RCP 8.5) warming scenarios — providing actionable intelligence for policymakers.",
            },
          ].map((item) => (
            <Grid.Col key={item.step} span={{ base: 12, sm: 6 }}>
              <Paper withBorder p="md" radius="md" h="100%"
                style={{ borderLeft: `4px solid var(--mantine-color-${item.color}-5)` }}>
                <Group mb={6} gap="xs">
                  <Badge color={item.color} variant="filled" size="xs" radius="sm">{item.step}</Badge>
                  <Text fw={700} fz="sm">{item.title}</Text>
                </Group>
                <Text fz="xs" c="dimmed" lh={1.6}>{item.desc}</Text>
              </Paper>
            </Grid.Col>
          ))}
        </Grid>
      </Card>

      {/* ── Data Sources ────────────────────────────────────────── */}
      <Card withBorder radius="md" p="md">
        <Text fw={700} fz="sm" mb="md">
          {lang === "en" ? "Data Pipeline — 4 Sources → 22 Features" : "ڈیٹا پائپ لائن — 4 ذرائع → 22 خصوصیات"}
        </Text>
        <SimpleGrid cols={{ base: 1, xs: 2, md: 4 }} spacing="sm">
          {dataSources.map((ds) => (
            <Paper key={ds.title} withBorder p="sm" radius="md">
              <Group gap="xs" mb={6}>
                <ThemeIcon size={32} radius="md" color={ds.color} variant="light">
                  <ds.icon size={16} />
                </ThemeIcon>
                <Box style={{ minWidth: 0 }}>
                  <Text fw={700} fz="xs" truncate>{ds.title}</Text>
                  <Text fz={10} c={ds.color}>{ds.sub}</Text>
                </Box>
              </Group>
              <Text fz={11} c="dimmed" lh={1.5}>{ds.detail}</Text>
            </Paper>
          ))}
        </SimpleGrid>

        <Divider my="sm" label="22 Input Features" labelPosition="center" />
        <ScrollArea type="auto">
          <Group gap={6} wrap="wrap" pb={4}>
            {features22.map((f) => (
              <Badge key={f} variant="outline" color="gray" size="xs" radius="sm">{f}</Badge>
            ))}
          </Group>
        </ScrollArea>
      </Card>

      {/* ── CNN-LSTM Architecture ────────────────────────────────── */}
      <Card withBorder radius="md" p="md">
        <Group gap="sm" mb="md">
          <ThemeIcon size={36} radius="md" color="violet" variant="light"><IconBrain size={18} /></ThemeIcon>
          <Box>
            <Text fw={700} fz="sm">CNN-LSTM Hybrid Architecture</Text>
            <Text fz="xs" c="dimmed">Spatial extraction × Temporal learning</Text>
          </Box>
        </Group>
        <Text fz="xs" c="dimmed" mb="md" lh={1.7}>
          The CNN block extracts <strong>spatial features</strong> from multi-channel climate inputs
          (temperature, rainfall, NDVI maps), while the LSTM block models <strong>temporal
          dependencies</strong> — learning how climate patterns evolve over years. This dual
          architecture is uniquely suited to the spatio-temporal nature of climate-driven yield
          forecasting.
        </Text>
        <Timeline active={5} bulletSize={24} lineWidth={2} color="green">
          {modelSteps.map((s) => (
            <Timeline.Item
              key={s.title}
              bullet={<ThemeIcon size={20} radius="xl" color={s.color} variant="filled"><IconCheckbox size={11} /></ThemeIcon>}
              title={<Text fz="sm" fw={600}>{s.title}</Text>}
            >
              <Text fz="xs" c="dimmed">{s.desc}</Text>
            </Timeline.Item>
          ))}
        </Timeline>
      </Card>

      {/* ── SDG Alignment ───────────────────────────────────────── */}
      <Card withBorder radius="md" p="md">
        <Group gap="sm" mb="md">
          <ThemeIcon size={36} radius="md" color="blue" variant="light"><IconWorld size={18} /></ThemeIcon>
          <Text fw={700} fz="sm">
            {lang === "en" ? "UN Sustainable Development Goals Alignment" : "اقوام متحدہ کے پائیدار ترقی اہداف"}
          </Text>
        </Group>
        <SimpleGrid cols={{ base: 1, xs: 2, md: 4 }} spacing="sm">
          {sdgs.map((sdg) => (
            <Paper key={sdg.num} withBorder p="md" radius="md" ta="center">
              <ThemeIcon size={44} radius="xl" color={sdg.color} variant="light" mx="auto" mb="xs">
                <sdg.icon size={22} />
              </ThemeIcon>
              <Badge color={sdg.color} variant="filled" size="sm" mb={6}>{sdg.num}</Badge>
              <Text fw={700} fz="xs" mb={4}>{sdg.title}</Text>
              <Text fz={11} c="dimmed" lh={1.5}>{sdg.desc}</Text>
            </Paper>
          ))}
        </SimpleGrid>
      </Card>

      {/* ── System components ───────────────────────────────────── */}
      <Card withBorder radius="md" p="md">
        <Group gap="sm" mb="md">
          <ThemeIcon size={36} radius="md" color="indigo" variant="light"><IconRocket size={18} /></ThemeIcon>
          <Text fw={700} fz="sm">System Components</Text>
        </Group>
        <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="sm">
          {[
            {
              num: "01", color: "green", title: "Interactive Geospatial Dashboard",
              tech: "React / Next.js",
              desc: "Color-coded yield map overlays across Pakistan's agro-ecological zones with risk classification (Low / Medium / High).",
            },
            {
              num: "02", color: "blue", title: "CNN-LSTM Inference Engine",
              tech: "TensorFlow / Python",
              desc: "Trained model served via API, predicting crop yield from climate + soil + NDVI features in real time.",
            },
            {
              num: "03", color: "teal", title: "Bilingual AI Chatbot",
              tech: "English / اردو",
              desc: "Democratises agricultural insights for local farming communities in both English and Urdu.",
            },
          ].map((c) => (
            <Paper key={c.num} withBorder p="md" radius="md"
              style={{ borderTop: `3px solid var(--mantine-color-${c.color}-5)` }}>
              <Badge color={c.color} variant="light" size="xs" mb={6}>{c.num}</Badge>
              <Text fw={700} fz="sm" mb={2}>{c.title}</Text>
              <Badge color="gray" variant="outline" size="xs" mb={8}>{c.tech}</Badge>
              <Text fz="xs" c="dimmed" lh={1.6}>{c.desc}</Text>
            </Paper>
          ))}
        </SimpleGrid>
      </Card>

    </Stack>
  );
}
