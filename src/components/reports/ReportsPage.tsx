"use client";
import { useEffect, useState } from "react";
import {
  Card, Text, Group, Stack, Badge, SimpleGrid,
  ThemeIcon, Box, Button, Table, Progress, Loader, Center, Divider, Title,
} from "@mantine/core";
import {
  IconFileAnalytics, IconDownload, IconRobot, IconDatabase,
  IconTemperature, IconCloudRain, IconMapPin, IconLeaf,
  IconChartBar, IconSatellite, IconDroplet, IconAlertTriangle,
  IconCircleCheck, IconSeeding, IconWorld,
} from "@tabler/icons-react";
import { notifications } from "@mantine/notifications";
import { loadAppData } from "@/lib/realData";
import { backendApi } from "@/lib/backendApi";
import { downloadReport, REPORT_LABELS, type ReportExportId } from "@/lib/reportExport";
import { CANONICAL_METRICS, CROP_ACCURACY, REGION_REPORT, CLIMATE_SCENARIOS, r2Badge } from "@/lib/metrics";

type Lang = "en" | "ur";

const SEASONS = [
  {
    id: "rabi",
    name: "Rabi Season",
    period: "Oct – Mar",
    crops: "Wheat, Pulses, Sunflower",
    yield: "2.1 t/ha",
    rainfall: "156 mm",
    temp: "16.4°C",
    status: "Normal Season",
    statusColor: "green" as const,
    icon: IconSeeding,
  },
  {
    id: "kharif",
    name: "Kharif Season",
    period: "Apr – Sep",
    crops: "Rice, Maize, Cotton, Sorghum",
    yield: "2.8 t/ha",
    rainfall: "186 mm",
    temp: "29.8°C",
    status: "High Risk — Heat Stress",
    statusColor: "red" as const,
    icon: IconTemperature,
  },
];

const REGIONS = REGION_REPORT.map((r) => ({
  ...r,
  yield: `${r.yield} t/ha`,
  riskColor: r.risk === "Low" ? "green" as const : r.risk === "Medium" ? "yellow" as const : "red" as const,
}));

const DATASETS = [
  {
    title: "Crop Yield Dataset",
    icon: IconLeaf,
    color: "green",
    fields: [
      { label: "Source",   value: "FAO (Food and Agriculture Organization)" },
      { label: "Years",    value: "1961 to 2023" },
      { label: "Records",  value: "535 clean records" },
      { label: "Crops",    value: "9 crops" },
    ],
  },
  {
    title: "Rainfall Dataset",
    icon: IconCloudRain,
    color: "blue",
    fields: [
      { label: "Source",   value: "Pakistan Meteorological Department" },
      { label: "Years",    value: "1901 to 2016" },
      { label: "Records",  value: "1,392 monthly records" },
      { label: "Coverage", value: "All Pakistan national level" },
    ],
  },
  {
    title: "Temperature Dataset",
    icon: IconTemperature,
    color: "orange",
    fields: [
      { label: "Source",   value: "Pakistan Meteorological Department" },
      { label: "Years",    value: "1901 to 2016" },
      { label: "Records",  value: "1,392 monthly records" },
      { label: "Coverage", value: "All Pakistan national level" },
    ],
  },
  {
    title: "NDVI Satellite Dataset",
    icon: IconSatellite,
    color: "teal",
    fields: [
      { label: "Source",    value: "MODIS Satellite (NASA)" },
      { label: "Years",     value: "2002 to 2026" },
      { label: "Records",   value: "30,960 readings" },
      { label: "Coverage",  value: "5 provinces, 30 districts" },
      { label: "Frequency", value: "Every 10 days" },
    ],
  },
  {
    title: "Soil Health Dataset",
    icon: IconDroplet,
    color: "grape",
    fields: [
      { label: "Source",     value: "NARC Pakistan" },
      { label: "Records",    value: "500 soil samples" },
      { label: "Districts",  value: "8 districts" },
      { label: "Soil types", value: "Clay, Sandy, Loamy, Silty, Peaty" },
    ],
  },
];

const CLIMATE_SCENARIOS_DISPLAY = [
  { label: "Baseline", pct: CLIMATE_SCENARIOS.baseline.yieldRetention, color: "green",  temp: null,   rain: null,   loss: "0%"   },
  { label: "RCP 4.5",  pct: CLIMATE_SCENARIOS.rcp45.yieldRetention,    color: "yellow", temp: CLIMATE_SCENARIOS.rcp45.temp,    rain: CLIMATE_SCENARIOS.rcp45.rain,    loss: CLIMATE_SCENARIOS.rcp45.impact,    risk: CLIMATE_SCENARIOS.rcp45.risk,    riskColor: "yellow" as const },
  { label: "RCP 8.5",  pct: CLIMATE_SCENARIOS.rcp85.yieldRetention,    color: "red",    temp: CLIMATE_SCENARIOS.rcp85.temp,    rain: CLIMATE_SCENARIOS.rcp85.rain,    loss: CLIMATE_SCENARIOS.rcp85.impact,    risk: CLIMATE_SCENARIOS.rcp85.risk,    riskColor: "red"    as const },
];

const DOWNLOAD_REPORTS: { id: ReportExportId; label: string }[] = [
  { id: "model",    label: REPORT_LABELS.model },
  { id: "seasonal", label: REPORT_LABELS.seasonal },
  { id: "region",   label: REPORT_LABELS.region },
  { id: "climate",  label: REPORT_LABELS.climate },
];

// ── Helpers ───────────────────────────────────────────────────────────────────
function ndviColor(ndvi: number) {
  if (ndvi >= 0.4) return "green";
  if (ndvi >= 0.25) return "yellow";
  return "red";
}

function SectionHeader({
  icon: Icon, title, subtitle, lang,
}: { icon: React.ElementType; title: string; subtitle: string; lang: Lang }) {
  return (
    <Group gap="sm" mb="md" wrap="nowrap">
      <ThemeIcon size={42} radius="md" color="green" variant="light" style={{ flexShrink: 0 }}>
        <Icon size={22} />
      </ThemeIcon>
      <Box>
        <Title order={4} fw={700} c="dark.8">{title}</Title>
        <Text fz="xs" c="dimmed">{subtitle}</Text>
      </Box>
    </Group>
  );
}

// ── Main component ────────────────────────────────────────────────────────────
export default function ReportsPage({ lang }: { lang: Lang }) {
  const [loading, setLoading] = useState(true);
  const [backendOnline, setBackendOnline] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const [health] = await Promise.all([
          backendApi.health(),
          loadAppData(),
        ]);
        setBackendOnline(health?.status === "ok");
      } catch {
        await loadAppData();
        setBackendOnline(false);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const handleDownload = (id: ReportExportId, reportLabel: string) => {
    try {
      notifications.show({
        title:   lang === "en" ? "Preparing Report" : "رپورٹ تیار ہو رہی ہے",
        message: `${reportLabel} — ${lang === "en" ? "Preparing PDF..." : "PDF تیار ہو رہی ہے..."}`,
        color:   "green",
        icon:    <IconDownload size={16} />,
        autoClose: 2000,
        id: `prep-${id}`,
      });

      const filename = downloadReport(id);

      setTimeout(() => {
        notifications.show({
          title:   lang === "en" ? "Download Complete" : "ڈاؤن لوڈ مکمل",
          message: lang === "en"
            ? `${reportLabel} saved as ${filename}. Open in browser → Ctrl+P to save as PDF.`
            : `${reportLabel} محفوظ ہو گئی۔`,
          color:   "green",
          icon:    <IconCircleCheck size={16} />,
          autoClose: 6000,
        });
      }, 400);
    } catch {
      notifications.show({
        title:   lang === "en" ? "Download Failed" : "ڈاؤن لوڈ ناکام",
        message: lang === "en" ? "Could not export report. Please try again." : "رپورٹ برآمد نہیں ہو سکی۔",
        color:   "red",
        icon:    <IconAlertTriangle size={16} />,
      });
    }
  };

  if (loading) {
    return (
      <Center h={400}>
        <Loader color="green" size="xl" />
      </Center>
    );
  }

  const t = (en: string, ur: string) => (lang === "en" ? en : ur);

  return (
    <Stack gap="lg">

      {/* Page header */}
      <Card withBorder radius="md" p="md" style={{ background: "linear-gradient(135deg, #f4f9ee 0%, #fff 100%)" }}>
        <Group justify="space-between" wrap="wrap" gap="sm">
          <Group gap="sm">
            <ThemeIcon size={48} radius="md" color="green" variant="filled">
              <IconFileAnalytics size={26} />
            </ThemeIcon>
            <Box>
              <Title order={3} fw={800} c="#1a2e1a">
                {t("Analytics Reports", "تجزیاتی رپورٹس")}
              </Title>
              <Text fz="sm" c="dimmed">
                {t("Comprehensive crop yield, climate & regional analysis", "جامع فصل، موسم اور علاقائی تجزیہ")}
              </Text>
            </Box>
          </Group>
          <Badge color={backendOnline ? "green" : "gray"} variant="dot" size="lg">
            {backendOnline ? t("Live Data", "لائیو ڈیٹا") : t("Offline Mode", "آف لائن موڈ")}
          </Badge>
        </Group>
      </Card>

      {/* ── SECTION 1: Model Performance ─────────────────────────────────── */}
      <Card withBorder radius="md" p="lg">
        <SectionHeader
          icon={IconRobot}
          title={t("CNN-LSTM Model Performance Report", "CNN-LSTM ماڈل کارکردگی رپورٹ")}
          subtitle={t("Deep learning model evaluation on 9 crops (2002–2016)", "9 فصلوں پر گہری سیکھنے کا ماڈل")}
          lang={lang}
        />

        <SimpleGrid cols={{ base: 1, sm: 2, md: 3 }} spacing="md" mb="lg">
          {[
            { label: t("Overall Accuracy", "کل درستگی"), value: `${CANONICAL_METRICS.accuracy}%`, sub: t("Prediction accuracy", "پیشگوئی درستگی"), pct: CANONICAL_METRICS.accuracy, color: "green" },
            { label: "RMSE", value: CANONICAL_METRICS.rmse.toFixed(2), sub: t("Lower is better", "کم بہتر ہے"), pct: 88, color: "teal" },
            { label: t("R² Score", "R² اسکور"), value: CANONICAL_METRICS.r2.toFixed(2), sub: t("Closer to 1", "1 کے قریب"), pct: CANONICAL_METRICS.r2 * 100, color: "green" },
            { label: "MAE", value: CANONICAL_METRICS.mae.toFixed(2), sub: t("Mean Abs Error", "اوسط مطلق خرابی"), pct: 85, color: "lime" },
            { label: "MAPE", value: `${CANONICAL_METRICS.mape}%`, sub: t("% Error", "فیصد خرابی"), pct: 100 - CANONICAL_METRICS.mape, color: "green" },
          ].map((m) => (
            <Box key={m.label} p="sm" style={{ border: "1px solid #e8f0e0", borderRadius: 10 }}>
              <Group justify="space-between" mb={6}>
                <Text fz="xs" c="dimmed" fw={600}>{m.label}</Text>
                <Text fw={800} fz="lg" c="green.8">{m.value}</Text>
              </Group>
              <Text fz="xs" c="dimmed" mb={6}>{m.sub}</Text>
              <Progress value={m.pct} color={m.color} size="sm" radius="xl" />
            </Box>
          ))}
        </SimpleGrid>

        <Text fw={700} fz="sm" mb="sm" c="dark.7">
          {t("Per-Crop Accuracy", "ہر فصل کی درستگی")}
        </Text>
        <Box style={{ overflowX: "auto" }}>
          <Table striped highlightOnHover withTableBorder fz="sm">
            <Table.Thead>
              <Table.Tr style={{ background: "#f4f9ee" }}>
                <Table.Th>{t("Crop", "فصل")}</Table.Th>
                <Table.Th>RMSE</Table.Th>
                <Table.Th>R²</Table.Th>
                <Table.Th>{t("Confidence", "اعتماد")}</Table.Th>
                <Table.Th>{t("Rating", "درجہ")}</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {CROP_ACCURACY.map((row) => {
                const badge = r2Badge(row.r2);
                return (
                  <Table.Tr key={row.crop}>
                    <Table.Td fw={600}>{row.crop}</Table.Td>
                    <Table.Td>{row.rmse.toFixed(2)}</Table.Td>
                    <Table.Td fw={700} c="green.8">{row.r2.toFixed(2)}</Table.Td>
                    <Table.Td>
                      <Group gap={6} wrap="nowrap">
                        <Progress value={row.confidence} color="green" size="xs" style={{ width: 60 }} />
                        <Text fz="xs">{row.confidence}%</Text>
                      </Group>
                    </Table.Td>
                    <Table.Td>
                      <Badge color={badge.color} variant="light" size="sm">{badge.label}</Badge>
                    </Table.Td>
                  </Table.Tr>
                );
              })}
            </Table.Tbody>
          </Table>
        </Box>
      </Card>

      {/* ── SECTION 2: Seasonal Analysis ─────────────────────────────────── */}
      <Card withBorder radius="md" p="lg">
        <SectionHeader
          icon={IconChartBar}
          title={t("Seasonal Analysis Report", "موسمی تجزیہ رپورٹ")}
          subtitle={t("Rabi vs Kharif crop performance comparison", "ربیع بمقابلہ خریف فصل کا موازنہ")}
          lang={lang}
        />
        <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
          {SEASONS.map((s) => (
            <Card key={s.id} withBorder radius="md" p="md" style={{ borderColor: s.statusColor === "green" ? "#c8e6a0" : "#ffc9c9" }}>
              <Group justify="space-between" mb="md">
                <Group gap="sm">
                  <ThemeIcon size={40} radius="md" color={s.statusColor} variant="light">
                    <s.icon size={20} />
                  </ThemeIcon>
                  <Box>
                    <Text fw={700} fz="md">{s.name}</Text>
                    <Text fz="xs" c="dimmed">{s.period}</Text>
                  </Box>
                </Group>
                <Badge color={s.statusColor} variant="filled" size="sm">{s.status}</Badge>
              </Group>
              <Stack gap="xs">
                {[
                  { label: t("Main crops", "اہم فصلیں"),  value: s.crops },
                  { label: t("Avg yield", "اوسط پیداوار"), value: s.yield },
                  { label: t("Avg rainfall", "اوسط بارش"), value: s.rainfall },
                  { label: t("Avg temp", "اوسط درجہ حرارت"), value: s.temp },
                ].map((f) => (
                  <Group key={f.label} justify="space-between">
                    <Text fz="xs" c="dimmed">{f.label}</Text>
                    <Text fz="sm" fw={600}>{f.value}</Text>
                  </Group>
                ))}
              </Stack>
            </Card>
          ))}
        </SimpleGrid>
      </Card>

      {/* ── SECTION 3: Region Wise Yield ─────────────────────────────────── */}
      <Card withBorder radius="md" p="lg">
        <SectionHeader
          icon={IconMapPin}
          title={t("Region-Wise Yield Report", "علاقہ وار پیداوار رپورٹ")}
          subtitle={t("Province-level crop yield, NDVI health & risk assessment", "صوبہ وار پیداوار، NDVI اور خطرے کا جائزہ")}
          lang={lang}
        />
        <Box style={{ overflowX: "auto" }}>
          <Table striped highlightOnHover withTableBorder fz="sm">
            <Table.Thead>
              <Table.Tr style={{ background: "#f4f9ee" }}>
                <Table.Th>{t("Region", "علاقہ")}</Table.Th>
                <Table.Th>{t("Main Crop", "اہم فصل")}</Table.Th>
                <Table.Th>{t("Yield", "پیداوار")}</Table.Th>
                <Table.Th>NDVI</Table.Th>
                <Table.Th>{t("Risk", "خطرہ")}</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {REGIONS.map((r) => (
                <Table.Tr key={r.region}>
                  <Table.Td fw={700}>{r.region}</Table.Td>
                  <Table.Td>{r.crop}</Table.Td>
                  <Table.Td fw={600} c="green.8">{r.yield}</Table.Td>
                  <Table.Td>
                    <Group gap={8} wrap="nowrap">
                      <Progress
                        value={r.ndvi * 100}
                        color={ndviColor(r.ndvi)}
                        size="sm"
                        style={{ width: 80 }}
                      />
                      <Text fz="xs" fw={600}>{r.ndvi.toFixed(2)}</Text>
                    </Group>
                  </Table.Td>
                  <Table.Td>
                    <Badge color={r.riskColor} variant="light" size="sm">{r.risk}</Badge>
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Box>
      </Card>

      {/* ── SECTION 4: Dataset Summary ─────────────────────────────────── */}
      <Card withBorder radius="md" p="lg">
        <SectionHeader
          icon={IconDatabase}
          title={t("Dataset Summary Report", "ڈیٹاسیٹ خلاصہ رپورٹ")}
          subtitle={t("Data sources used in CNN-LSTM model training", "CNN-LSTM ماڈل کی تربیت میں استعمال شدہ ذرائع")}
          lang={lang}
        />
        <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="md">
          {DATASETS.map((ds) => (
            <Card key={ds.title} withBorder radius="md" p="md" style={{ borderTop: `3px solid var(--mantine-color-${ds.color}-5)` }}>
              <Group gap="sm" mb="md">
                <ThemeIcon size={38} radius="md" color={ds.color} variant="light">
                  <ds.icon size={20} />
                </ThemeIcon>
                <Text fw={700} fz="sm" style={{ flex: 1 }}>{ds.title}</Text>
              </Group>
              <Stack gap={6}>
                {ds.fields.map((f) => (
                  <Group key={f.label} justify="space-between" align="flex-start" wrap="nowrap" gap="xs">
                    <Text fz="xs" c="dimmed" style={{ flexShrink: 0 }}>{f.label}</Text>
                    <Text fz="xs" fw={500} ta="right" style={{ wordBreak: "break-word" }}>{f.value}</Text>
                  </Group>
                ))}
              </Stack>
              <Divider my="sm" />
              <Badge color="green" variant="light" size="sm" leftSection={<IconCircleCheck size={12} />}>
                {t("Used in training", "تربیت میں استعمال")}
              </Badge>
            </Card>
          ))}
        </SimpleGrid>
      </Card>

      {/* ── SECTION 5: Climate Impact ────────────────────────────────────── */}
      <Card withBorder radius="md" p="lg">
        <SectionHeader
          icon={IconWorld}
          title={t("Climate Impact Report", "موسمیاتی اثرات رپورٹ")}
          subtitle={t("Baseline vs future climate projections (RCP 4.5 & RCP 8.5)", "موجودہ بمقابلہ مستقبل کے منصوبے")}
          lang={lang}
        />

        {/* Baseline */}
        <Box p="md" mb="md" style={{ background: "#f4f9ee", borderRadius: 10, border: "1px solid #dde8d0" }}>
          <Text fw={700} fz="sm" mb="sm" c="green.9">
            {t("Current Climate (Baseline)", "موجودہ موسم (بنیاد)")}
          </Text>
          <SimpleGrid cols={{ base: 1, xs: 3 }} spacing="sm">
            {[
              { label: t("Avg Temperature", "اوسط درجہ حرارت"), value: "27.8°C", icon: IconTemperature },
              { label: t("Annual Rainfall", "سالانہ بارش"),       value: "342 mm", icon: IconCloudRain },
              { label: t("Yield Impact", "پیداوار اثر"),          value: "0%",     icon: IconLeaf },
            ].map((item) => (
              <Group key={item.label} gap="sm">
                <ThemeIcon size={32} radius="md" color="green" variant="light">
                  <item.icon size={16} />
                </ThemeIcon>
                <Box>
                  <Text fz="xs" c="dimmed">{item.label}</Text>
                  <Text fw={700} fz="md">{item.value}</Text>
                </Box>
              </Group>
            ))}
          </SimpleGrid>
        </Box>

        {/* Future projections */}
        <Text fw={700} fz="sm" mb="sm">{t("Future Projections by 2050", "2050 تک مستقبل کے منصوبے")}</Text>
        <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md" mb="lg">
          {CLIMATE_SCENARIOS_DISPLAY.slice(1).map((s) => (
            <Card key={s.label} withBorder radius="md" p="md" style={{ borderLeft: `4px solid var(--mantine-color-${s.riskColor}-5)` }}>
              <Group justify="space-between" mb="sm">
                <Text fw={700} fz="md">{s.label} {t("by 2050", "2050 تک")}</Text>
                <Badge color={s.riskColor} variant="filled" size="sm">
                  {s.risk} {t("Risk", "خطرہ")}
                </Badge>
              </Group>
              <Stack gap={6}>
                <Group justify="space-between">
                  <Text fz="xs" c="dimmed">{t("Temperature rise", "درجہ حرارت اضافہ")}</Text>
                  <Text fz="sm" fw={600} c="red">{s.temp}</Text>
                </Group>
                <Group justify="space-between">
                  <Text fz="xs" c="dimmed">{t("Rainfall change", "بارش میں تبدیلی")}</Text>
                  <Text fz="sm" fw={600} c="blue">{s.rain}</Text>
                </Group>
                <Group justify="space-between">
                  <Text fz="xs" c="dimmed">{t("Yield loss", "پیداوار کمی")}</Text>
                  <Text fz="sm" fw={700} c="red">{s.loss}</Text>
                </Group>
              </Stack>
            </Card>
          ))}
        </SimpleGrid>

        {/* Yield loss bar comparison */}
        <Text fw={700} fz="sm" mb="sm">{t("Yield Retention Comparison", "پیداوار برقرار رکھنے کا موازنہ")}</Text>
        <Stack gap="sm">
          {CLIMATE_SCENARIOS_DISPLAY.map((s) => (
            <Box key={s.label}>
              <Group justify="space-between" mb={4}>
                <Text fz="xs" fw={600}>{s.label}</Text>
                <Text fz="xs" fw={700} c={`${s.color}.7`}>{s.pct}%</Text>
              </Group>
              <Progress value={s.pct} color={s.color} size="lg" radius="sm" />
            </Box>
          ))}
        </Stack>
      </Card>

      {/* ── SECTION 6: Download Buttons ────────────────────────────────── */}
      <Card withBorder radius="md" p="lg" style={{ background: "linear-gradient(135deg, #1a2e1a 0%, #2d4a1e 100%)" }}>
        <Group gap="sm" mb="md">
          <ThemeIcon size={40} radius="md" color="green" variant="filled">
            <IconDownload size={20} />
          </ThemeIcon>
          <Box>
            <Text fw={700} fz="md" c="white">{t("Export Reports", "رپورٹس برآمد کریں")}</Text>
            <Text fz="xs" c="gray.5">{t("Download PDF versions of each analysis section", "ہر تجزیے کا PDF ڈاؤن لوڈ کریں")}</Text>
          </Box>
        </Group>
        <SimpleGrid cols={{ base: 1, xs: 2, md: 4 }} spacing="sm">
          {DOWNLOAD_REPORTS.map((r) => (
            <Button
              key={r.id}
              variant="white"
              color="green"
              leftSection={<IconDownload size={16} />}
              onClick={() => handleDownload(r.id, r.label)}
              fullWidth
            >
              {r.label}
            </Button>
          ))}
        </SimpleGrid>
      </Card>

    </Stack>
  );
}
