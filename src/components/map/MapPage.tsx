"use client";
import { useEffect, useState } from "react";
import {
  Grid, Card, Text, Group, Stack, Badge, Box, Progress,
  Tooltip, Loader, Center, ScrollArea, SimpleGrid, RingProgress,
} from "@mantine/core";
import { loadAppData, getNdviGrid, type RegionRecord } from "@/lib/realData";

type Lang = "en" | "ur";

function ndviColor(v: number): string {
  if (v < 0.2) return "#D85A30";
  if (v < 0.4) return "#FAC775";
  if (v < 0.6) return "#97C459";
  if (v < 0.8) return "#1D9E75";
  return "#085041";
}

const RISK_CONFIG = {
  low:    { color: "green",  border: "#2f9e44", bg: "#ebfbee", label: "Low Risk",    emoji: "✅" },
  medium: { color: "orange", border: "#e8590c", bg: "#fff4e6", label: "Medium Risk", emoji: "⚠️" },
  high:   { color: "red",    border: "#c92a2a", bg: "#fff5f5", label: "High Risk",   emoji: "🔴" },
} as const;

export default function MapPage({ lang }: { lang: Lang }) {
  const [loading, setLoading]       = useState(true);
  const [regionData, setRegionData] = useState<RegionRecord[]>([]);
  const [ndviGrid, setNdviGrid]     = useState<{ val: number }[][]>([]);
  const [hovered, setHovered]       = useState<{ r: number; c: number; val: number } | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const [data, grid] = await Promise.all([
          loadAppData(),
          getNdviGrid(),
        ]);

        setNdviGrid(grid);
        setRegionData(data.regions);
      } catch {
        const [data, grid] = await Promise.all([loadAppData(), getNdviGrid()]);
        setRegionData(data.regions);
        setNdviGrid(grid);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return <Center h={400}><Loader color="green" size="xl" /></Center>;

  const cols      = ndviGrid[0]?.length ?? 18;
  const maxYield  = Math.max(...regionData.map((r) => r.actualYield), 1);
  const riskCounts = {
    low:    regionData.filter((r) => r.risk === "low").length,
    medium: regionData.filter((r) => r.risk === "medium").length,
    high:   regionData.filter((r) => r.risk === "high").length,
  };
  const total = regionData.length || 1;

  return (
    <Stack gap="md">

      {/* ── Risk Summary Cards ─────────────────────────────────── */}
      <SimpleGrid cols={{ base: 1, xs: 3 }} spacing="sm">
        {(["low", "medium", "high"] as const).map((level) => {
          const cfg   = RISK_CONFIG[level];
          const count = riskCounts[level];
          const pct   = Math.round((count / total) * 100);
          return (
            <Card key={level} withBorder radius="md" p="md"
              style={{ borderLeft: `4px solid ${cfg.border}`, background: cfg.bg }}>
              <Group justify="space-between" align="flex-start">
                <Box>
                  <Text fz="xs" c="dimmed" tt="uppercase" fw={600} mb={2}>{cfg.emoji} {cfg.label}</Text>
                  <Text fw={900} fz={28} c={cfg.color} lh={1}>{count}</Text>
                  <Text fz="xs" c="dimmed">district{count !== 1 ? "s" : ""}</Text>
                </Box>
                <RingProgress
                  size={60}
                  thickness={6}
                  roundCaps
                  sections={[{ value: pct, color: cfg.color }]}
                  label={<Text ta="center" fz={10} fw={700}>{pct}%</Text>}
                />
              </Group>
            </Card>
          );
        })}
      </SimpleGrid>

      <Grid>
        {/* ── NDVI Heatmap ─────────────────────────────────────── */}
        <Grid.Col span={{ base: 12, md: 8 }}>
          <Card withBorder radius="md" p="md">
            <Group justify="space-between" mb="md" wrap="wrap" gap="xs">
              <Text fw={700} fz="sm">
                {lang === "en" ? "Vegetation Index Map (NDVI)" : "ویجیٹیشن انڈیکس نقشہ (NDVI)"}
              </Text>
              <Badge variant="dot" color="green" size="sm">
                {lang === "en" ? "Soil moisture proxy" : "مٹی نمی"}
              </Badge>
            </Group>

            <Box
              style={{
                display: "grid",
                gridTemplateColumns: `repeat(${cols}, 1fr)`,
                gap: 2,
                borderRadius: 8,
                overflow: "hidden",
              }}
            >
              {ndviGrid.map((row, r) =>
                row.map((cell, c) => (
                  <Tooltip key={`${r}-${c}`} label={`NDVI: ${cell.val.toFixed(3)}`} withArrow>
                    <Box
                      style={{
                        aspectRatio: "1",
                        background: ndviColor(cell.val),
                        cursor: "pointer",
                        transition: "filter 0.1s",
                        filter: hovered?.r === r && hovered?.c === c ? "brightness(1.4)" : "none",
                      }}
                      onMouseEnter={() => setHovered({ r, c, val: cell.val })}
                      onMouseLeave={() => setHovered(null)}
                    />
                  </Tooltip>
                ))
              )}
            </Box>

            {/* Legend */}
            <Group gap="xs" mt="sm" wrap="wrap">
              {[
                ["#D85A30", "< 0.2  Very Low"],
                ["#FAC775", "0.2–0.4  Low"],
                ["#97C459", "0.4–0.6  Moderate"],
                ["#1D9E75", "0.6–0.8  High"],
                ["#085041", "> 0.8  Very High"],
              ].map(([col, lbl]) => (
                <Group key={lbl} gap={4}>
                  <Box w={12} h={12} style={{ borderRadius: 2, background: col as string, flexShrink: 0 }} />
                  <Text fz="xs" c="dimmed">{lbl}</Text>
                </Group>
              ))}
            </Group>

            {hovered && (
              <Box mt="xs" p="xs" style={{ background: "var(--mantine-color-default-hover)", borderRadius: 8 }}>
                <Text fz="xs">
                  Cell ({hovered.r},{hovered.c}) — NDVI: <b>{hovered.val.toFixed(3)}</b>
                </Text>
              </Box>
            )}
          </Card>
        </Grid.Col>

        {/* ── District Risk List ────────────────────────────────── */}
        <Grid.Col span={{ base: 12, md: 4 }}>
          <Card withBorder radius="md" p="sm" style={{ display: "flex", flexDirection: "column" }}>
            <Text fw={700} fz="sm" mb="sm">
              {lang === "en" ? "District Yield Risk Overview" : "ضلع کی پیداواری خطرہ"}
            </Text>
            <ScrollArea h={{ base: 320, md: 480 } as never} type="auto" offsetScrollbars>
              <Stack gap="sm" pr={4}>
                {regionData.map((row) => {
                  const cfg      = RISK_CONFIG[row.risk];
                  const yieldPct = Math.round(Math.min(100, (row.actualYield / maxYield) * 100));
                  const predPct  = Math.round(Math.min(100, (row.predictedYield / maxYield) * 100));
                  return (
                    <Box
                      key={`${row.region}-${row.crop}`}
                      p="sm"
                      style={{
                        border: `1px solid ${cfg.border}`,
                        borderLeft: `5px solid ${cfg.border}`,
                        borderRadius: 8,
                        background: cfg.bg,
                      }}
                    >
                      {/* Header row */}
                      <Group justify="space-between" mb={6} wrap="nowrap">
                        <Box style={{ minWidth: 0 }}>
                          <Text fw={700} fz="sm" truncate>{row.region}</Text>
                          <Text fz="xs" c="dimmed">{row.crop} · {row.season}</Text>
                        </Box>
                        <Box ta="right" style={{ flexShrink: 0 }}>
                          <Text fw={800} fz="sm" c={cfg.color}>{row.predictedYield} t/ha</Text>
                          <Badge size="xs" color={cfg.color} variant="filled">
                            {cfg.emoji} {row.risk.toUpperCase()}
                          </Badge>
                        </Box>
                      </Group>

                      {/* Actual yield bar */}
                      <Text fz={10} c="dimmed" mb={2}>
                        Actual yield: {row.actualYield} t/ha ({yieldPct}% of dataset max)
                      </Text>
                      <Progress
                        value={yieldPct}
                        color={cfg.color}
                        size="sm"
                        radius="xl"
                        mb={4}
                      />

                      {/* Predicted yield bar */}
                      <Text fz={10} c="dimmed" mb={2}>
                        Predicted: {row.predictedYield} t/ha ({predPct}% of max)
                      </Text>
                      <Progress
                        value={predPct}
                        color={cfg.color}
                        size="xs"
                        radius="xl"
                        mb={4}
                        opacity={0.6}
                      />

                      <Group justify="space-between" mt={2}>
                        <Text fz={10} c="dimmed">🌱 NDVI proxy: {row.ndvi.toFixed(2)}</Text>
                        <Text fz={10} c="dimmed">{row.samples} soil samples</Text>
                      </Group>
                    </Box>
                  );
                })}
              </Stack>
            </ScrollArea>
          </Card>
        </Grid.Col>
      </Grid>

      {/* ── Risk Legend ──────────────────────────────────────────── */}
      <Card withBorder radius="md" p="md">
        <Text fw={700} fz="sm" mb="sm">
          {lang === "en" ? "Risk Classification Guide" : "خطرے کی درجہ بندی"}
        </Text>
        <SimpleGrid cols={{ base: 1, xs: 3 }} spacing="sm">
          <Box p="xs" style={{ borderRadius: 8, background: "#ebfbee", border: "1px solid #2f9e44" }}>
            <Text fw={700} c="green" fz="sm">✅ Low Risk</Text>
            <Text fz="xs" c="dimmed">Yield &gt; 3 t/ha — Excellent productivity, optimal conditions</Text>
          </Box>
          <Box p="xs" style={{ borderRadius: 8, background: "#fff4e6", border: "1px solid #e8590c" }}>
            <Text fw={700} c="orange" fz="sm">⚠️ Medium Risk</Text>
            <Text fz="xs" c="dimmed">Yield 1.5–3 t/ha — Adequate, some climate or soil stress</Text>
          </Box>
          <Box p="xs" style={{ borderRadius: 8, background: "#fff5f5", border: "1px solid #c92a2a" }}>
            <Text fw={700} c="red" fz="sm">🔴 High Risk</Text>
            <Text fz="xs" c="dimmed">Yield &lt; 1.5 t/ha — Low productivity, intervention needed</Text>
          </Box>
        </SimpleGrid>
      </Card>
    </Stack>
  );
}
