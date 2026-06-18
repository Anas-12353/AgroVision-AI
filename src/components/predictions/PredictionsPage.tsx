"use client";
import { useEffect, useState } from "react";
import {
  Grid, Card, Text, Group, Badge, Stack, SimpleGrid,
  ThemeIcon, Box, Progress, Button, Loader, Center, ScrollArea,
  NumberInput, Select, Alert,
} from "@mantine/core";
import {
  IconChartLine, IconTargetArrow, IconMathFunction, IconPercentage,
  IconSend, IconAlertTriangle, IconCheck,
} from "@tabler/icons-react";
import { LineChart } from "@mantine/charts";
import { loadAppData, getFeatureImportance } from "@/lib/realData";
import { backendApi, type PredictResult } from "@/lib/backendApi";
import { CANONICAL_METRICS, CROP_ACCURACY, safeNum } from "@/lib/metrics";

type Lang = "en" | "ur";

const architecture = [
  { name: "Input Layer", sub: "Climate + Soil + Yield", color: "blue"   },
  { name: "CNN Block",   sub: "Spatial feature maps",   color: "teal"   },
  { name: "LSTM Block",  sub: "Temporal sequences",     color: "green"  },
  { name: "Dense Layer", sub: "Fusion & learning",      color: "yellow" },
  { name: "Output",      sub: "Yield prediction",       color: "orange" },
];

const SEASONS = ["Kharif", "Rabi", "Annual"];

export default function PredictionsPage({ lang }: { lang: Lang }) {
  const [loading, setLoading]         = useState(true);
  const [loadError, setLoadError]     = useState<string | null>(null);
  const [crops, setCrops]             = useState<string[]>([]);
  const [crop, setCrop]               = useState("");
  const [predictions, setPredictions] = useState<Record<string, {
    yield: number; rmse: number; mae: number; r2: number; conf: number;
    history: { year: number; actual: number; predicted: number }[];
  }>>({});
  const [features, setFeatures]       = useState<{ label: string; value: number; color: string }[]>([]);

  const [formCrop,     setFormCrop]     = useState("Wheat");
  const [formSeason,   setFormSeason]   = useState("Rabi");
  const [formYear,     setFormYear]     = useState<number>(2024);
  const [formRain,     setFormRain]     = useState<number>(600);
  const [formTemp,     setFormTemp]     = useState<number>(26);
  const [formNdvi,     setFormNdvi]     = useState<number>(0.55);
  const [formPh,       setFormPh]       = useState<number>(7.0);
  const [formMoisture, setFormMoisture] = useState<number>(40);
  const [formIrrig,    setFormIrrig]    = useState<number>(60);
  const [predResult,   setPredResult]   = useState<PredictResult | null>(null);
  const [predLoading,  setPredLoading]  = useState(false);
  const [predError,    setPredError]    = useState<string | null>(null);
  const [backendOnline, setBackendOnline] = useState<boolean | null>(null);

  useEffect(() => {
    Promise.all([loadAppData(), getFeatureImportance(), backendApi.health()])
      .then(([data, feat, health]) => {
        const cropList = data.crops.length ? data.crops : CROP_ACCURACY.map((c) => c.crop);
        setCrops(cropList);
        setCrop(cropList[0] ?? "Wheat");
        setPredictions(data.cropPredictions);
        setFeatures(feat);
        setBackendOnline(health?.status === "ok");
        setLoading(false);
      })
      .catch(() => {
        setLoadError(lang === "en" ? "Failed to load prediction data" : "پیشگوئی ڈیٹا لوڈ نہیں ہو سکا");
        setCrops(CROP_ACCURACY.map((c) => c.crop));
        setCrop("Wheat");
        setBackendOnline(false);
        setLoading(false);
      });
  }, [lang]);

  const runPrediction = async () => {
    setPredLoading(true);
    setPredError(null);
    setPredResult(null);
    try {
      const result = await backendApi.predict({
        crop: formCrop, year: formYear, season: formSeason,
        rainfall: formRain, temperature: formTemp, ndvi: formNdvi,
        soil_ph: formPh, soil_moisture: formMoisture, irrigation: formIrrig,
      });
      if (!result) throw new Error("No response from backend");
      setPredResult(result);
      setBackendOnline(true);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Prediction failed";
      setPredError(msg);
      setBackendOnline(false);
    } finally {
      setPredLoading(false);
    }
  };

  if (loading) return <Center h={400}><Loader color="green" size="xl" /></Center>;

  const cd = crop ? predictions[crop] : null;
  const cropMeta = CROP_ACCURACY.find((c) => c.crop === crop);

  if (loadError && !cd) {
    return (
      <Center h={400}>
        <Alert color="red" title={lang === "en" ? "Error" : "خرابی"}>{loadError}</Alert>
      </Center>
    );
  }

  const displayYield = cd?.yield ?? 0;
  const displayConf  = cropMeta?.confidence ?? CANONICAL_METRICS.accuracy;
  const displayRmse  = cropMeta?.rmse ?? CANONICAL_METRICS.rmse;
  const displayR2    = cropMeta?.r2 ?? CANONICAL_METRICS.r2;

  const chartData = (cd?.history ?? []).slice(-12).map((h) => ({
    year:              String(h.year),
    "Actual Yield":    h.actual,
    "Predicted Yield": h.predicted,
  }));

  return (
    <Stack gap="md">
      <Card withBorder radius="md" p="md">
        <Text fw={700} fz="sm" mb="sm">{lang === "en" ? "Select Crop" : "فصل منتخب کریں"}</Text>
        <Group gap="xs" wrap="wrap">
          {crops.map((c) => (
            <Button
              key={c} size="xs" radius="xl"
              variant={crop === c ? "filled" : "outline"}
              color="green"
              onClick={() => setCrop(c)}
            >
              {c}
            </Button>
          ))}
        </Group>
      </Card>

      <SimpleGrid cols={{ base: 2, md: 4 }} spacing="md">
        {[
          { icon: IconChartLine,   color: "teal",   label: "Latest Yield",     value: `${displayYield} t/ha`, sub: "CNN-LSTM prediction"  },
          { icon: IconTargetArrow, color: "green",  label: "Model Confidence", value: `${displayConf}%`,      sub: "Per-crop accuracy"    },
          { icon: IconMathFunction,color: "blue",   label: "RMSE",             value: displayRmse.toFixed(2), sub: "ton/ha"               },
          { icon: IconPercentage,  color: "orange", label: "R² Score",         value: displayR2.toFixed(2),   sub: "Closer to 1"          },
        ].map(({ icon: Icon, color, label, value, sub }) => (
          <Card key={label} withBorder radius="md" p="md">
            <Group wrap="nowrap" align="flex-start">
              <ThemeIcon size={40} radius="md" color={color} variant="light" style={{ flexShrink: 0 }}>
                <Icon size={20} />
              </ThemeIcon>
              <Box style={{ minWidth: 0 }}>
                <Text fz="xs" c="dimmed">{label}</Text>
                <Text fw={800} fz="lg" lh={1} truncate>{value}</Text>
                <Text fz="xs" c={color}>{sub}</Text>
              </Box>
            </Group>
          </Card>
        ))}
      </SimpleGrid>

      <Grid>
        <Grid.Col span={{ base: 12, md: 7 }}>
          <Card withBorder radius="md" p="md">
            <Text fw={700} fz="sm" mb="md">
              {lang === "en" ? `Historical Yield — ${crop}` : `${crop} تاریخی پیداوار`}
            </Text>
            {chartData.length > 0 ? (
              <LineChart
                h={220}
                data={chartData}
                dataKey="year"
                series={[
                  { name: "Actual Yield",    color: "gray.5" },
                  { name: "Predicted Yield", color: "teal.5" },
                ]}
                curveType="monotone"
                withLegend
                withDots
              />
            ) : (
              <Text c="dimmed" fz="sm" ta="center" py="xl">No historical data available for this crop.</Text>
            )}
          </Card>
        </Grid.Col>

        <Grid.Col span={{ base: 12, md: 5 }}>
          <Card withBorder radius="md" p="md">
            <Text fw={700} fz="sm" mb="md">
              {lang === "en" ? "Feature Importance (correlation)" : "خصوصیت کی اہمیت"}
            </Text>
            <Stack gap="sm">
              {features.map((f) => (
                <Box key={f.label}>
                  <Group justify="space-between" mb={4}>
                    <Text fz="sm">{f.label}</Text>
                    <Text fz="sm" fw={700} c={f.color}>{f.value}%</Text>
                  </Group>
                  <Progress value={f.value} color={f.color} size="md" radius="xl" />
                </Box>
              ))}
            </Stack>
          </Card>
        </Grid.Col>
      </Grid>

      <Card withBorder radius="md" p="md">
        <Group justify="space-between" mb="md" wrap="wrap">
          <Box>
            <Text fw={700} fz="sm">{lang === "en" ? "Live CNN-LSTM Prediction" : "لائیو CNN-LSTM پیشگوئی"}</Text>
            <Text fz="xs" c="dimmed">
              {lang === "en" ? "Enter climate & soil inputs → get real-time yield forecast from backend" : "موسمی اور مٹی کے ڈیٹا سے فوری پیداوار کی پیشگوئی"}
            </Text>
          </Box>
          <Badge
            color={backendOnline === null ? "gray" : backendOnline ? "green" : "red"}
            variant="dot" size="sm"
          >
            {backendOnline === null ? "Checking…" : backendOnline ? "Backend Online" : "Backend Offline"}
          </Badge>
        </Group>

        <Grid gutter="sm">
          <Grid.Col span={{ base: 12, sm: 4 }}>
            <Select label="Crop" value={formCrop} onChange={(v) => setFormCrop(v ?? "Wheat")}
              data={crops} radius="md" size="sm" />
          </Grid.Col>
          <Grid.Col span={{ base: 6, sm: 4 }}>
            <Select label="Season" value={formSeason} onChange={(v) => setFormSeason(v ?? "Rabi")}
              data={SEASONS} radius="md" size="sm" />
          </Grid.Col>
          <Grid.Col span={{ base: 6, sm: 4 }}>
            <NumberInput label="Year" value={formYear}
              onChange={(v) => setFormYear(safeNum(v, 2024))}
              min={2002} max={2035} radius="md" size="sm" />
          </Grid.Col>
          <Grid.Col span={{ base: 6, sm: 4 }}>
            <NumberInput label="Rainfall (mm)" value={formRain}
              onChange={(v) => setFormRain(safeNum(v, 600))}
              min={0} max={3000} radius="md" size="sm" />
          </Grid.Col>
          <Grid.Col span={{ base: 6, sm: 4 }}>
            <NumberInput label="Temperature (°C)" value={formTemp}
              onChange={(v) => setFormTemp(safeNum(v, 26))}
              min={0} max={50} decimalScale={1} radius="md" size="sm" />
          </Grid.Col>
          <Grid.Col span={{ base: 6, sm: 4 }}>
            <NumberInput label="NDVI (0–1)" value={formNdvi}
              onChange={(v) => setFormNdvi(safeNum(v, 0.55))}
              min={0} max={1} step={0.01} decimalScale={2} radius="md" size="sm" />
          </Grid.Col>
          <Grid.Col span={{ base: 6, sm: 4 }}>
            <NumberInput label="Soil pH" value={formPh}
              onChange={(v) => setFormPh(safeNum(v, 7.0))}
              min={4} max={10} step={0.1} decimalScale={1} radius="md" size="sm" />
          </Grid.Col>
          <Grid.Col span={{ base: 6, sm: 4 }}>
            <NumberInput label="Soil Moisture (%)" value={formMoisture}
              onChange={(v) => setFormMoisture(safeNum(v, 40))}
              min={0} max={100} radius="md" size="sm" />
          </Grid.Col>
          <Grid.Col span={{ base: 6, sm: 4 }}>
            <NumberInput label="Irrigation (%)" value={formIrrig}
              onChange={(v) => setFormIrrig(safeNum(v, 60))}
              min={0} max={100} radius="md" size="sm" />
          </Grid.Col>
        </Grid>

        <Button mt="md" color="green" leftSection={<IconSend size={16} />}
          loading={predLoading} onClick={runPrediction} radius="md">
          {lang === "en" ? "Run CNN-LSTM Prediction" : "پیشگوئی چلائیں"}
        </Button>

        {predError && (
          <Alert mt="sm" color="red" icon={<IconAlertTriangle size={16} />} radius="md">
            {predError} — Make sure the backend is running on port 5000.
          </Alert>
        )}

        {predResult && (
          <Box mt="md" p="md" style={{
            borderRadius: 8,
            background: predResult.risk_level === "low" ? "var(--mantine-color-green-0)"
              : predResult.risk_level === "medium" ? "var(--mantine-color-orange-0)"
              : "var(--mantine-color-red-0)",
            border: `1px solid var(--mantine-color-${predResult.risk_level === "low" ? "green" : predResult.risk_level === "medium" ? "orange" : "red"}-3)`,
          }}>
            <Group justify="space-between" wrap="wrap" mb="xs">
              <Group gap="xs">
                <IconCheck size={18} color={predResult.risk_level === "low" ? "green" : predResult.risk_level === "medium" ? "orange" : "red"} />
                <Text fw={700} fz="sm">Prediction Result — {predResult.crop}</Text>
              </Group>
              <Badge color={predResult.risk_level === "low" ? "green" : predResult.risk_level === "medium" ? "orange" : "red"}
                variant="filled" size="md">
                {predResult.risk_level.toUpperCase()} RISK
              </Badge>
            </Group>
            <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="xs">
              {[
                { label: "Predicted Yield", value: `${predResult.predicted_yield} t/ha`, color: "teal"   },
                { label: "Confidence",      value: `${predResult.confidence}%`,           color: "green"  },
                { label: "Model RMSE",      value: `±${(predResult.model_rmse ?? CANONICAL_METRICS.rmse).toFixed(2)} t/ha`, color: "blue" },
                { label: "Stress Factor",   value: `${predResult.stress_multiplier}×`,    color: "orange" },
              ].map((s) => (
                <Box key={s.label} p="xs" style={{ borderRadius: 6, background: "rgba(255,255,255,0.6)" }}>
                  <Text fz={10} c="dimmed">{s.label}</Text>
                  <Text fw={800} fz="sm" c={s.color}>{s.value}</Text>
                </Box>
              ))}
            </SimpleGrid>
            <Text fz="xs" c="dimmed" mt="xs">{predResult.message}</Text>
          </Box>
        )}
      </Card>

      <Card withBorder radius="md" p="md">
        <Text fw={700} fz="sm" mb="md">CNN-LSTM Model Architecture</Text>
        <ScrollArea type="auto">
          <Group gap="xs" wrap="nowrap" align="center" pb={4}>
            {architecture.map((step, i) => (
              <Group key={step.name} gap="xs" wrap="nowrap">
                {i > 0 && <Text c="dimmed" fz="xl">→</Text>}
                <Card
                  withBorder radius="md" p="xs"
                  style={{ minWidth: 100, textAlign: "center", flexShrink: 0 }}
                >
                  <Badge color={step.color} variant="light" size="sm" mb={4}>{step.name}</Badge>
                  <Text fz={10} c="dimmed">{step.sub}</Text>
                </Card>
              </Group>
            ))}
          </Group>
        </ScrollArea>
      </Card>
    </Stack>
  );
}
