"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Box, Grid, Stack, Title, Text, TextInput, PasswordInput,
  Button, Checkbox, Group, Anchor, Alert, Paper,
} from "@mantine/core";
import { useForm } from "@mantine/form";
import { notifications } from "@mantine/notifications";
import { IconLeaf, IconAlertCircle, IconLogin } from "@tabler/icons-react";
import { useAuth } from "@/context/AuthContext";

export default function LoginPage() {
  const { login } = useAuth();
  const router    = useRouter();
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState("");

  const form = useForm({
    initialValues: { email: "", password: "", remember: false },
    validate: {
      email:    (v) => (/^\S+@\S+\.\S+$/.test(v) ? null : "Enter a valid email"),
      password: (v) => (v.length >= 6 ? null : "Password must be at least 6 characters"),
    },
  });

  const handleSubmit = async (values: typeof form.values) => {
    setError("");
    setLoading(true);
    try {
      await login(values.email, values.password, values.remember);
      notifications.show({
        title:   "Welcome back!",
        message: "Logged in successfully.",
        color:   "green",
      });
      router.replace("/");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box style={{ minHeight: "100vh", display: "flex" }}>
      <Grid gutter={0} style={{ width: "100%", flex: 1 }}>

        {/* ── Left panel ────────────────────────────────────── */}
        <Grid.Col
          span={{ base: 12, md: 5 }}
          style={{
            background: "linear-gradient(160deg, #1a2e1a 0%, #2d4a1e 50%, #1a3a1a 100%)",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            alignItems: "center",
            padding: "48px 40px",
            position: "relative",
            overflow: "hidden",
          }}
        >
          {/* Decorative circles */}
          <Box style={{
            position: "absolute", top: -80, right: -80,
            width: 280, height: 280, borderRadius: "50%",
            background: "rgba(99,153,34,0.12)",
          }} />
          <Box style={{
            position: "absolute", bottom: -60, left: -60,
            width: 220, height: 220, borderRadius: "50%",
            background: "rgba(99,153,34,0.08)",
          }} />

          <Stack align="center" gap="xl" style={{ position: "relative", zIndex: 1, textAlign: "center" }}>
            {/* Logo */}
            <Box
              style={{
                width: 80, height: 80, borderRadius: 20,
                background: "linear-gradient(135deg, #639922, #8bc34a)",
                display: "flex", alignItems: "center", justifyContent: "center",
                boxShadow: "0 8px 32px rgba(99,153,34,0.4)",
              }}
            >
              <IconLeaf size={44} color="#fff" />
            </Box>

            <Stack gap="xs">
              <Title order={1} c="white" fw={800} fz={32}>AgroVision AI</Title>
              <Text c="green.4" fw={500} fz="lg">Smart Farming for Pakistan&apos;s Future</Text>
            </Stack>

            <Box
              style={{
                background: "rgba(255,255,255,0.06)",
                border: "1px solid rgba(255,255,255,0.1)",
                borderRadius: 16, padding: "24px 28px",
                maxWidth: 340,
              }}
            >
              <Stack gap="md">
                {[
                  { icon: "🌾", text: "AI-powered crop yield forecasting" },
                  { icon: "🌡️", text: "Real-time climate change analysis" },
                  { icon: "🗺️", text: "Province-wise NDVI satellite data" },
                  { icon: "🤖", text: "Bilingual agricultural assistant" },
                ].map((f) => (
                  <Group key={f.text} gap="sm">
                    <Text fz="lg">{f.icon}</Text>
                    <Text c="gray.3" fz="sm">{f.text}</Text>
                  </Group>
                ))}
              </Stack>
            </Box>

            <Text c="gray.6" fz="xs">
              CNN-LSTM Model · R² 0.87 · 88% Accuracy
            </Text>
          </Stack>
        </Grid.Col>

        {/* ── Right panel ─────────────────────────────────────── */}
        <Grid.Col
          span={{ base: 12, md: 7 }}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "#f8faf4",
            padding: "40px 24px",
          }}
        >
          <Paper
            shadow="sm"
            radius="xl"
            p={{ base: "xl", sm: 40 }}
            style={{ width: "100%", maxWidth: 440, background: "#fff" }}
          >
            <Stack gap="xs" mb="xl">
              <Title order={2} fw={800} c="dark.8">Welcome back</Title>
              <Text c="dimmed" fz="sm">Sign in to your AgroVision AI account</Text>
            </Stack>

            {error && (
              <Alert icon={<IconAlertCircle size={16} />} color="red" mb="md" radius="md">
                {error}
              </Alert>
            )}

            <form onSubmit={form.onSubmit(handleSubmit)}>
              <Stack gap="md">
                <TextInput
                  label="Email address"
                  placeholder="you@example.com"
                  radius="md"
                  size="md"
                  styles={{ input: { borderColor: "#dde8d0" } }}
                  {...form.getInputProps("email")}
                />

                <PasswordInput
                  label="Password"
                  placeholder="Your password"
                  radius="md"
                  size="md"
                  styles={{ input: { borderColor: "#dde8d0" } }}
                  {...form.getInputProps("password")}
                />

                <Group justify="space-between">
                  <Checkbox
                    label="Remember me"
                    color="green"
                    size="sm"
                    {...form.getInputProps("remember", { type: "checkbox" })}
                  />
                  <Anchor href="#" fz="sm" c="green.7">Forgot password?</Anchor>
                </Group>

                <Button
                  type="submit"
                  fullWidth
                  size="md"
                  radius="md"
                  loading={loading}
                  leftSection={<IconLogin size={18} />}
                  style={{
                    background: "linear-gradient(135deg, #639922, #4a7a19)",
                    marginTop: 8,
                  }}
                >
                  Sign In
                </Button>
              </Stack>
            </form>

            <Text ta="center" mt="lg" fz="sm" c="dimmed">
              Don&apos;t have an account?{" "}
              <Anchor component={Link} href="/signup" c="green.7" fw={600}>
                Create one free
              </Anchor>
            </Text>
          </Paper>
        </Grid.Col>
      </Grid>
    </Box>
  );
}
