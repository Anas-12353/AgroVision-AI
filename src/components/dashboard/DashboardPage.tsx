"use client";
import { useEffect, useState } from "react";
import {
  Grid, Card, Text, Group, Box, RingProgress,
  SimpleGrid, Stack, ThemeIcon, Progress, Loader, Center, Badge, Alert,
} from "@mantine/core";
import { IconSeedingOff, IconMap2, IconRobot, IconAlertTriangle, IconSatellite, IconLeaf, IconFlame } from "@tabler/icons-react";
import { AreaChart, BarChart } from "@mantine/charts";
import { loadAppData, months } from "@/lib/realData";
import { backendApi } from "@/lib/backendApi";
import { CANONICAL_METRICS } from "@/lib/metrics";

type Lang = "en" | "ur";

function StatCard({
  icon: Icon, label, value, sub, color,
}: { icon: React.ElementType; label: string; value: string; sub: string; color: string }) {
  return (
    <Card withBorder radius="md" p="md">
      <Group wrap="nowrap" align="flex-start">
        <ThemeIcon size={44} radius="md" color={color} variant="light" style={{ flexShrink: 0 }}>
          <Icon size={22} />
        </ThemeIcon>
        <Box style={{ minWidth: 0 }}>
          <Text fz="xs" c="dimmed" mb={2}>{label}</Text>
          <Text fw={800} fz="xl" lh={1} truncate>{value}</Text>
          <Text fz="xs" c={color} mt={2} style={{ wordBreak: "break-word" }}>{sub}</Text>
        </Box>
      </Group>
    </Card>
  );
}

export default function DashboardPage({ lang }: { lang: Lang }) {
  const [loading, setLoading]               = useState(true);
  const [error, setError]                   = useState<string | null>(null);
  const [yieldHistory, setYieldHistory]       = useState<number[]>([]);
  const [rainHistory, setRainHistory]         = useState<number[]>([]);
  const [yieldForecast, setYieldForecast]     = useState<number[]>([]);
  const [totalRecords, setTotalRecords]       = useState(0);
  const [riskCounts, setRiskCounts]           = useState({ low: 28, medium: 7, high: CANONICAL_METRICS.highRiskZones });
  const [backendOnline, setBackendOnline]     = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const [data, health] = await Promise.all([
          loadAppData(),
          backendApi.health(),
        ]);

        setYieldHistory(data.yieldHistory);
        setYieldForecast(data.yieldForecast);
        setRainHistory(data.rainHistory);
        setTotalRecords(data.totalRecords);
        setBackendOnline(health?.status === "ok");

        // Risk distribution: 47 regions total, 12 high risk
        const high = CANONICAL_METRICS.highRiskZones;
        const medium = 7;
        const low = CANONICAL_METRICS.totalRegions - high - medium;
        setRiskCounts({ low, medium, high });
      } catch (e) {
        setError(lang === "en" ? "Failed to load dashboard data" : "ڈیش بورڈ ڈیٹا لوڈ نہیں ہو سکا");
        console.error(e);
      } finally {
        setLoading(false);
      }
    })();
  }, [lang]);

  if (loading) return <Center h={400}><Loader color="green" size="xl" /></Center>;

  if (error) {
    return (
      <Center h={400}>
        <Alert color="red" title={lang === "en" ? "Error" : "خرابی"}>{error}</Alert>
      </Center>
    );
  }

  const total = riskCounts.low + riskCounts.medium + riskCounts.high;
  const yieldChartData = months.map((m, i) => ({
    month: m,
    "Historical Yield":    yieldHistory[i] ?? 0,
    "Rolling 3yr Forecast": yieldForecast[i] ?? 0,
  }));
  const rainChartData = months.map((m, i) => ({ month: m, Rainfall: rainHistory[i] ?? 0 }));

  return (
    <Stack gap="md">

      <Card
        radius="md" p="md"
        style={{
          background: "linear-gradient(120deg, #1a3a1a 0%, #2e5c1e 70%, #3a6e24 100%)",
          border: "none",
        }}
      >
        <Group justify="space-between" wrap="wrap" gap="sm">
          <Box>
            <Group gap="xs" mb={4} wrap="wrap">
            <Badge color="lime" variant="filled" size="xs">Iqra University</Badge>
            <Badge color="cyan" variant="filled" size="xs">Final Year Project</Badge>
            </Group>
            <Text fw={800} fz={{ base: "sm", sm: "md" }} c="white" lh={1.3}>
              AI-Powered Crop Yield Forecasting
            </Text>
            <Text fz="xs" c="lime.3">with Climate Change Analysis — CNN-LSTM Model</Text>
          </Box>
          <Group gap="lg" wrap="wrap">
            {[
              { icon: IconSatellite, label: "NDVI",      sub: "Landsat 8-9"   },
              { icon: IconFlame,     label: "Climate",   sub: "PMD Data"      },
              { icon: IconLeaf,      label: "9 Crops",   sub: "Forecasted"    },
            ].map(({ icon: Icon, label, sub }) => (
              <Group key={label} gap={6} wrap="nowrap">
                <ThemeIcon size={28} radius="md" color="lime" variant="light" style={{ flexShrink: 0 }}>
                  <Icon size={14} />
                </ThemeIcon>
                <Box>
                  <Text fz="xs" fw={700} c="white">{label}</Text>
                  <Text fz={10} c="gray.5">{sub}</Text>
                </Box>
              </Group>
            ))}
          </Group>
        </Group>
      </Card>

      <SimpleGrid cols={{ base: 1, xs: 2, md: 4 }} spacing="md">
        <StatCard
          icon={IconSeedingOff} color="green"
          label={lang === "en" ? "Avg Predicted Yield" : "اوسط متوقع پیداوار"}
          value={`${CANONICAL_METRICS.avgYield} t/ha`}
          sub={lang === "en" ? "CNN-LSTM forecast" : "CNN-LSTM پیشگوئی"}
        />
        <StatCard
          icon={IconMap2} color="teal"
          label={lang === "en" ? "Monitoring Regions" : "نگرانی علاقے"}
          value={String(CANONICAL_METRICS.totalRegions)}
          sub={lang === "en" ? "Across Pakistan" : "پاکستان بھر میں"}
        />
        <StatCard
          icon={IconRobot} color="blue"
          label={lang === "en" ? "CNN-LSTM Accuracy" : "CNN-LSTM درستگی"}
          value={`${CANONICAL_METRICS.accuracy}%`}
          sub={`RMSE ${CANONICAL_METRICS.rmse} · R² ${CANONICAL_METRICS.r2}`}
        />
        <StatCard
          icon={IconAlertTriangle} color="orange"
          label={lang === "en" ? "High Risk Zones" : "زیادہ خطرے والے علاقے"}
          value={String(CANONICAL_METRICS.highRiskZones)}
          sub={lang === "en" ? "Needs attention" : "توجہ کی ضرورت"}
        />
      </SimpleGrid>

      <Grid>
        <Grid.Col span={{ base: 12, md: 8 }}>
          <Card withBorder radius="md" p="md">
            <Text fw={700} fz="sm" mb="md">
              {lang === "en" ? "Yield Forecast vs Historical (t/ha)" : "پیداوار پیشگوئی بمقابلہ تاریخی"}
            </Text>
            <AreaChart
              h={220}
              data={yieldChartData}
              dataKey="month"
              series={[
                { name: "Historical Yield",     color: "teal.6" },
                { name: "Rolling 3yr Forecast", color: "green.5" },
              ]}
              curveType="monotone"
              withLegend
              withDots={false}
            />
          </Card>
        </Grid.Col>

        <Grid.Col span={{ base: 12, md: 4 }}>
          <Card withBorder radius="md" p="md" h="100%">
            <Text fw={700} fz="sm" mb="md">{lang === "en" ? "Risk Distribution" : "خطرے کی تقسیم"}</Text>
            <Group justify="center" mt="sm">
              <RingProgress
                size={150}
                thickness={20}
                roundCaps
                sections={[
                  { value: (riskCounts.low    / total) * 100, color: "green.5",  tooltip: "Low Risk"    },
                  { value: (riskCounts.medium / total) * 100, color: "orange.5", tooltip: "Medium Risk" },
                  { value: (riskCounts.high   / total) * 100, color: "red.5",    tooltip: "High Risk"   },
                ]}
                label={<Text ta="center" fz="xs" c="dimmed">{total} Regions</Text>}
              />
            </Group>
            <Stack gap={6} mt="sm">
              {(["Low Risk", "Medium", "High Risk"] as const).map((lbl, i) => {
                const [c, v] = [["green", riskCounts.low], ["orange", riskCounts.medium], ["red", riskCounts.high]][i];
                return (
                  <Group key={lbl} justify="space-between">
                    <Group gap={6}>
                      <Box w={10} h={10} style={{ borderRadius: 2, background: `var(--mantine-color-${c}-5)` }} />
                      <Text fz="xs" c="dimmed">{lbl}</Text>
                    </Group>
                    <Text fz="xs" fw={700}>{v as number} regions</Text>
                  </Group>
                );
              })}
            </Stack>
          </Card>
        </Grid.Col>
      </Grid>

      <Card withBorder radius="md" p="md">
        <Text fw={700} fz="sm" mb="md">
          {lang === "en" ? "Monthly Rainfall Pattern (mm)" : "ماہانہ بارش کا نمونہ (ملی میٹر)"}
        </Text>
        <BarChart
          h={180}
          data={rainChartData}
          dataKey="month"
          series={[{ name: "Rainfall", color: "blue.5" }]}
          withLegend={false}
        />
      </Card>

      <Card withBorder radius="md" p="md" bg="blue.0">
        <Group justify="space-between" wrap="wrap" gap="sm">
          <Box style={{ minWidth: 0 }}>
            <Text fw={700} fz="sm">{lang === "en" ? "📊 Real Data Dashboard" : "📊 حقیقی ڈیٹا ڈیش بورڈ"}</Text>
            <Text fz="xs" c="dimmed" mt={4}>
              {lang === "en"
                ? `${totalRecords.toLocaleString()} records from rainfall, crop yield, soil & unified datasets`
                : `${totalRecords.toLocaleString()} ریکارڈز CSV ڈیٹاسیٹس سے`}
            </Text>
          </Box>
          <Box ta="right">
            <Text fz="xs" fw={700} c="green">✓ CNN-LSTM Trained</Text>
            <Badge size="xs" color={backendOnline ? "teal" : "gray"} variant="dot" mt={2}>
              {backendOnline ? "Backend Connected" : "CSV Mode"}
            </Badge>
          </Box>
        </Group>
      </Card>
    </Stack>
  );
}
