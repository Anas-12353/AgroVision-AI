"use client";
import { useEffect, useState } from "react";
import {
  Grid, Card, Text, Group, Stack, Badge, SimpleGrid, ThemeIcon,
  Box, SegmentedControl, Loader, Center, Paper, Progress, Divider,
} from "@mantine/core";
import {
  IconTemperature, IconCloudRain, IconPlant, IconAlertTriangle,
  IconFlame, IconLeaf, IconTrendingUp, IconTrendingDown,
} from "@tabler/icons-react";
import { AreaChart, BarChart, LineChart } from "@mantine/charts";
import { loadAppData, getClimateScenarios, months } from "@/lib/realData";
import { backendApi } from "@/lib/backendApi";

type Lang = "en" | "ur";
type Scenario = "baseline" | "moderate" | "severe";

const scenarioMeta: Record<Scenario, {
  label: string; labelUr: string; tempDelta: string;
  badge: string; color: string; yieldImpact: number; riskLabel: string;
}> = {
  baseline: {
    label: "Baseline (Current)", labelUr: "موجودہ بنیاد",
    tempDelta: "+0°C", badge: "Current Climate",
    color: "green", yieldImpact: 0, riskLabel: "Low",
  },
  moderate: {
    label: "+1.5°C Warming (RCP 4.5)", labelUr: "+1.5°C اضافہ",
    tempDelta: "+1.5°C", badge: "Moderate Warming",
    color: "orange", yieldImpact: -11, riskLabel: "Medium",
  },
  severe: {
    label: "+3.2°C Warming (RCP 8.5)", labelUr: "+3.2°C اضافہ",
    tempDelta: "+3.2°C", badge: "Severe Warming",
    color: "red", yieldImpact: -24, riskLabel: "High",
  },
};

const cropImpacts = [
  { crop: "Wheat",     baseline: 2.8, moderate: 2.5, severe: 2.1 },
  { crop: "Rice",      baseline: 2.2, moderate: 2.0, severe: 1.7 },
  { crop: "Cotton",    baseline: 1.6, moderate: 1.4, severe: 1.1 },
  { crop: "Maize",     baseline: 3.1, moderate: 2.8, severe: 2.4 },
  { crop: "Potatoes",  baseline: 9.5, moderate: 8.6, severe: 7.4 },
  { crop: "Tomatoes",  baseline: 8.2, moderate: 7.4, severe: 6.4 },
  { crop: "Sunflower", baseline: 1.5, moderate: 1.3, severe: 1.1 },
  { crop: "Pulses",    baseline: 0.8, moderate: 0.7, severe: 0.6 },
  { crop: "Sorghum",   baseline: 1.9, moderate: 1.7, severe: 1.5 },
];

export default function ClimatePage({ lang }: { lang: Lang }) {
  const [loading, setLoading]             = useState(true);
  const [scenario, setScenario]           = useState<Scenario>("baseline");
  const [rainHistory, setRainHistory]     = useState<number[]>([]);
  const [annualChart, setAnnualChart]     = useState<{ year: string; Rainfall: number }[]>([]);
  const [scenarios, setScenarios]         = useState<Record<Scenario, { temp: string; rain: string; impact: string }>>({
    baseline: { temp: "—", rain: "—", impact: "0%" },
    moderate: { temp: "—", rain: "—", impact: "−11%" },
    severe:   { temp: "—", rain: "—", impact: "−24%" },
  });
  const [projectionData, setProjectionData] = useState<{ year: string; Baseline: number; Moderate: number; Severe: number }[]>([]);

  useEffect(() => {
    (async () => {
      try {
        // ── Try backend /api/climate first ────────────────────────────────
        const [backendClimate, data, csvClimate] = await Promise.all([
          backendApi.getClimate(),
          loadAppData(),
          getClimateScenarios(),
        ]);

        // Rainfall charts always from CSV (finer monthly data)
        setRainHistory(data.rainHistory);
        setAnnualChart(
          data.annualRainfall.slice(-20).map((r) => ({
            year: String(r.year),
            Rainfall: parseFloat(r.annual_rainfall_mm.toFixed(1)),
          }))
        );

        if (backendClimate?.scenarios) {
          const s = backendClimate.scenarios;
          setScenarios({
            baseline: { temp: s.baseline.temp, rain: s.baseline.rain, impact: s.baseline.impact },
            moderate: { temp: s.rcp45.temp,    rain: s.rcp45.rain,    impact: s.rcp45.impact    },
            severe:   { temp: s.rcp85.temp,    rain: s.rcp85.rain,    impact: s.rcp85.impact    },
          });
          setProjectionData(backendClimate.projectionYears);
        } else {
          setScenarios({ baseline: csvClimate.baseline, moderate: csvClimate.moderate, severe: csvClimate.severe });
          setProjectionData(csvClimate.projectionYears);
        }
      } catch {
        /* silent fallback */
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) {
    return (
      <Center h={400}>
        <Loader color="green" size="xl" />
      </Center>
    );
  }

  const sc  = scenarios[scenario];
  const meta = scenarioMeta[scenario];
  const rainData = months.map((m, i) => ({ month: m, "Rainfall (mm)": rainHistory[i] || 0 }));

  const cropChartData = cropImpacts.map((c) => ({
    crop:     c.crop,
    Baseline: c.baseline,
    "+1°C":   c.moderate,
    "+2°C":   c.severe,
  }));

  return (
    <Stack gap="md">

      {/* ── Scenario selector ─────────────────────────────────── */}
      <Card withBorder radius="md" p="md">
        <Group justify="space-between" wrap="wrap" mb="sm">
          <Box>
            <Text fw={700} fz="sm">
              {lang === "en" ? "Climate Scenario Simulator" : "موسمی منظر نامہ سمیولیٹر"}
            </Text>
            <Text fz="xs" c="dimmed" mt={2}>
              {lang === "en"
                ? "Simulate crop yield under IPCC warming projections (+1°C and +2°C)"
                : "+1°C اور +2°C کے تحت فصل کی پیداوار کا تخمینہ لگائیں"}
            </Text>
          </Box>
          <Badge color={meta.color} variant="filled" size="md">{meta.badge}</Badge>
        </Group>
        <SegmentedControl
          value={scenario}
          onChange={(v) => setScenario(v as Scenario)}
          data={[
            { value: "baseline", label: lang === "en" ? "Baseline (+0°C)" : "موجودہ" },
            { value: "moderate", label: lang === "en" ? "+1°C (RCP 4.5)"  : "+1°C"  },
            { value: "severe",   label: lang === "en" ? "+2°C (RCP 8.5)"  : "+2°C"  },
          ]}
          color={meta.color}
          fullWidth
        />
      </Card>

      {/* ── Climate impact KPI cards ───────────────────────────── */}
      <SimpleGrid cols={{ base: 2, md: 4 }}>
        <Card withBorder radius="md" p="md"
          style={{ borderLeft: `4px solid var(--mantine-color-orange-5)` }}>
          <Group gap="xs" wrap="nowrap">
            <ThemeIcon size={36} radius="md" color="orange" variant="light"><IconFlame size={18} /></ThemeIcon>
            <Box style={{ minWidth: 0 }}>
              <Text fz="xs" c="dimmed">{lang === "en" ? "Temperature Shift" : "درجہ حرارت تبدیلی"}</Text>
              <Text fw={800} fz="xl" lh={1} c="orange">{sc.temp !== "—" ? sc.temp : meta.tempDelta}</Text>
            </Box>
          </Group>
        </Card>

        <Card withBorder radius="md" p="md"
          style={{ borderLeft: `4px solid var(--mantine-color-blue-5)` }}>
          <Group gap="xs" wrap="nowrap">
            <ThemeIcon size={36} radius="md" color="blue" variant="light"><IconCloudRain size={18} /></ThemeIcon>
            <Box style={{ minWidth: 0 }}>
              <Text fz="xs" c="dimmed">{lang === "en" ? "Annual Rainfall" : "سالانہ بارش"}</Text>
              <Text fw={800} fz="xl" lh={1}>{sc.rain}</Text>
            </Box>
          </Group>
        </Card>

        <Card withBorder radius="md" p="md"
          style={{ borderLeft: `4px solid var(--mantine-color-${meta.color}-5)` }}>
          <Group gap="xs" wrap="nowrap">
            <ThemeIcon size={36} radius="md" color={meta.color} variant="light">
              {meta.yieldImpact < 0 ? <IconTrendingDown size={18} /> : <IconTrendingUp size={18} />}
            </ThemeIcon>
            <Box style={{ minWidth: 0 }}>
              <Text fz="xs" c="dimmed">{lang === "en" ? "Yield Impact" : "پیداوار اثر"}</Text>
              <Text fw={800} fz="xl" lh={1} c={meta.color}>{sc.impact}</Text>
            </Box>
          </Group>
        </Card>

        <Card withBorder radius="md" p="md"
          style={{ borderLeft: `4px solid var(--mantine-color-${meta.color}-5)` }}>
          <Group gap="xs" wrap="nowrap">
            <ThemeIcon size={36} radius="md" color={meta.color} variant="light"><IconAlertTriangle size={18} /></ThemeIcon>
            <Box style={{ minWidth: 0 }}>
              <Text fz="xs" c="dimmed">{lang === "en" ? "Risk Level" : "خطرے کی سطح"}</Text>
              <Text fw={800} fz="xl" lh={1} c={meta.color}>{meta.riskLabel}</Text>
            </Box>
          </Group>
        </Card>
      </SimpleGrid>

      {/* ── Yield projection chart ─────────────────────────────── */}
      <Card withBorder radius="md" p="md">
        <Group justify="space-between" mb="md" wrap="wrap">
          <Box>
            <Text fw={700} fz="sm">
              {lang === "en" ? "Yield Projection — Climate Scenarios Compared" : "پیداوار پیش گوئی — موسمی منظرنامے"}
            </Text>
            <Text fz="xs" c="dimmed">
              {lang === "en"
                ? "Historical baseline vs. +1°C and +2°C warming trajectories"
                : "تاریخی بنیاد بمقابلہ +1°C اور +2°C"}
            </Text>
          </Box>
          <Group gap={6}>
            <Badge color="green"  variant="dot" size="sm">Baseline</Badge>
            <Badge color="orange" variant="dot" size="sm">+1°C</Badge>
            <Badge color="red"    variant="dot" size="sm">+2°C</Badge>
          </Group>
        </Group>
        <LineChart
          h={{ base: 200, sm: 250 } as any}
          data={projectionData}
          dataKey="year"
          series={[
            { name: "Baseline", color: "green.6"  },
            { name: "Moderate", color: "orange.5" },
            { name: "Severe",   color: "red.5"    },
          ]}
          curveType="monotone"
          withLegend
          withDots
        />
      </Card>

      {/* ── Per-crop impact table ──────────────────────────────── */}
      <Card withBorder radius="md" p="md">
        <Text fw={700} fz="sm" mb="xs">
          {lang === "en"
            ? "Per-Crop Yield Impact (t/ha) Under Warming Scenarios"
            : "ہر فصل پر گرمی کے منظرنامے کا اثر (t/ha)"}
        </Text>
        <Text fz="xs" c="dimmed" mb="md">
          {lang === "en"
            ? "Estimated yield reduction for each of 9 crops under +1°C and +2°C warming"
            : "9 فصلوں کے لیے +1°C اور +2°C پر پیداوار میں کمی کا تخمینہ"}
        </Text>
        <Stack gap="xs">
          {cropImpacts.map((c) => {
            const active = scenario === "baseline" ? c.baseline : scenario === "moderate" ? c.moderate : c.severe;
            const pct    = (active / c.baseline) * 100;
            const drop   = c.baseline - active;
            const col    = scenario === "baseline" ? "green" : scenario === "moderate" ? "orange" : "red";
            return (
              <Box key={c.crop}>
                <Group justify="space-between" mb={3}>
                  <Group gap="xs">
                    <ThemeIcon size={20} radius="sm" color={col} variant="light"><IconPlant size={11} /></ThemeIcon>
                    <Text fz="sm" fw={500}>{c.crop}</Text>
                  </Group>
                  <Group gap={8}>
                    <Text fz="xs" c="dimmed">{c.baseline} → <strong>{active}</strong> t/ha</Text>
                    {drop > 0 && (
                      <Badge color="red" variant="light" size="xs">−{drop.toFixed(1)} t/ha</Badge>
                    )}
                    <Text fz="xs" c={col} fw={700}>{pct.toFixed(0)}%</Text>
                  </Group>
                </Group>
                <Progress value={pct} color={col} size="sm" radius="xl" />
              </Box>
            );
          })}
        </Stack>
      </Card>

      {/* ── Charts row: rainfall ──────────────────────────────── */}
      <Grid>
        <Grid.Col span={{ base: 12, md: 6 }}>
          <Card withBorder radius="md" p="md">
            <Text fw={700} fz="sm" mb="md">
              {lang === "en" ? "Annual Rainfall Trend (mm)" : "سالانہ بارش کا رجحان"}
            </Text>
            <AreaChart
              h={{ base: 160, sm: 200 } as any}
              data={annualChart}
              dataKey="year"
              series={[{ name: "Rainfall", color: "blue.5" }]}
              curveType="monotone"
              withDots={false}
            />
          </Card>
        </Grid.Col>
        <Grid.Col span={{ base: 12, md: 6 }}>
          <Card withBorder radius="md" p="md">
            <Text fw={700} fz="sm" mb="md">
              {lang === "en" ? "Monthly Rainfall Pattern (mm)" : "ماہانہ بارش کا نمونہ"}
            </Text>
            <BarChart
              h={{ base: 160, sm: 200 } as any}
              data={rainData}
              dataKey="month"
              series={[{ name: "Rainfall (mm)", color: "blue.5" }]}
            />
          </Card>
        </Grid.Col>
      </Grid>

      {/* ── NDVI impact explainer ─────────────────────────────── */}
      <Card withBorder radius="md" p="md"
        style={{ borderLeft: "4px solid var(--mantine-color-teal-5)" }}>
        <Group gap="sm" mb="sm">
          <ThemeIcon size={36} radius="md" color="teal" variant="light"><IconLeaf size={18} /></ThemeIcon>
          <Box>
            <Text fw={700} fz="sm">
              {lang === "en" ? "NDVI Satellite Data & Climate Change" : "NDVI سیٹلائٹ ڈیٹا اور موسمی تبدیلی"}
            </Text>
            <Text fz="xs" c="dimmed">Landsat 8-9 Vegetation Index</Text>
          </Box>
        </Group>
        <Text fz="sm" c="dimmed" lh={1.7} mb="sm">
          {lang === "en"
            ? "The Normalised Difference Vegetation Index (NDVI) from Landsat 8-9 satellite imagery provides a direct measure of vegetation health across Pakistan's crop-growing zones. As temperatures rise under climate change scenarios, NDVI values decline — indicating reduced photosynthetic activity, crop stress, and ultimately lower yields."
            : "لینڈسیٹ 8-9 سے NDVI پاکستان کے زرعی علاقوں میں نباتات کی صحت کا براہ راست پیمانہ فراہم کرتا ہے۔ درجہ حرارت بڑھنے سے NDVI کم ہوتا ہے جو فصل کی کمزوری اور کم پیداوار کی نشاندہی کرتا ہے۔"}
        </Text>
        <SimpleGrid cols={{ base: 1, xs: 3 }} spacing="sm">
          {[
            { range: "0.6 – 1.0", label: "Dense Vegetation",  color: "green",  desc: "Healthy, high-yield crop"     },
            { range: "0.3 – 0.6", label: "Moderate Stress",   color: "yellow", desc: "Reduced productivity risk"    },
            { range: "0.0 – 0.3", label: "Severe Stress",     color: "red",    desc: "Drought / heat wave impact"   },
          ].map((n) => (
            <Paper key={n.range} withBorder p="sm" radius="md" ta="center">
              <Badge color={n.color} variant="filled" size="sm" mb={4}>{n.range}</Badge>
              <Text fz="xs" fw={600}>{n.label}</Text>
              <Text fz={10} c="dimmed">{n.desc}</Text>
            </Paper>
          ))}
        </SimpleGrid>
      </Card>

      {/* ── Policy implications ───────────────────────────────── */}
      <Card withBorder radius="md" p="md" bg={scenario === "severe" ? "red.0" : scenario === "moderate" ? "orange.0" : "green.0"}>
        <Group gap="sm" mb="sm">
          <ThemeIcon size={32} radius="md" color={meta.color} variant="filled">
            <IconAlertTriangle size={16} color="#fff" />
          </ThemeIcon>
          <Text fw={700} fz="sm" c={`${meta.color}.8`}>
            {lang === "en"
              ? `Policy Implications — ${meta.label}`
              : `پالیسی اثرات — ${meta.labelUr}`}
          </Text>
        </Group>
        <Text fz="xs" c="dimmed" lh={1.7}>
          {scenario === "baseline" && (lang === "en"
            ? "Under current climate conditions, yields are stable. Maintaining soil health, irrigation systems, and seed quality is sufficient to sustain current productivity levels."
            : "موجودہ موسمی حالات میں پیداوار مستحکم ہے۔ مٹی، آبپاشی اور بیج کا معیار برقرار رکھنا کافی ہے۔")}
          {scenario === "moderate" && (lang === "en"
            ? "+1.5°C warming (RCP 4.5) projects an average 11% yield decline. Adaptive measures such as heat-tolerant crop varieties, adjusted sowing schedules, and improved water management are recommended for near-term implementation."
            : "+1.5°C گرمی سے اوسطاً 11% پیداوار میں کمی متوقع ہے۔ گرمی برداشت کرنے والی اقسام اور بہتر آبپاشی کی سفارش ہے۔")}
          {scenario === "severe" && (lang === "en"
            ? "+3.2°C warming (RCP 8.5) projects up to 24% yield loss across major crops. Immediate structural interventions — including large-scale irrigation upgrades, crop diversification, and climate-resilient seed programs — are critical for national food security."
            : "+3.2°C گرمی سے 24% تک پیداوار کم ہو سکتی ہے۔ فوری اقدامات — آبپاشی کی بہتری، فصل تنوع، اور آب و ہوا سے مزاحم بیج — قومی غذائی سلامتی کے لیے ضروری ہیں۔")}
        </Text>
      </Card>

    </Stack>
  );
}
