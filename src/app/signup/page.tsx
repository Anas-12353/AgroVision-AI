"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Box, Grid, Stack, Title, Text, TextInput, PasswordInput,
  Button, Anchor, Alert, Paper, Progress, Group,
} from "@mantine/core";
import { useForm } from "@mantine/form";
import { notifications } from "@mantine/notifications";
import { IconLeaf, IconAlertCircle, IconUserPlus } from "@tabler/icons-react";
import { useAuth } from "@/context/AuthContext";

function getPasswordStrength(password: string): { score: number; label: string; color: string } {
  if (!password) return { score: 0, label: "", color: "gray" };
  let score = 0;
  if (password.length >= 6)  score += 25;
  if (password.length >= 10) score += 15;
  if (/[A-Z]/.test(password))  score += 20;
  if (/[0-9]/.test(password))  score += 20;
  if (/[^A-Za-z0-9]/.test(password)) score += 20;

  if (score < 40)  return { score, label: "Weak",   color: "red"    };
  if (score < 70)  return { score, label: "Medium",  color: "yellow" };
  return           { score, label: "Strong",  color: "green"  };
}

export default function SignupPage() {
  const { register } = useAuth();
  const router       = useRouter();
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState("");

  const form = useForm({
    initialValues: { name: "", email: "", password: "", confirm: "" },
    validate: {
      name:     (v) => (v.trim().length >= 2 ? null : "Name must be at least 2 characters"),
      email:    (v) => (/^\S+@\S+\.\S+$/.test(v) ? null : "Enter a valid email"),
      password: (v) => (v.length >= 6 ? null : "Password must be at least 6 characters"),
      confirm:  (v, values) => (v === values.password ? null : "Passwords do not match"),
    },
  });

  const strength = getPasswordStrength(form.values.password);

  const handleSubmit = async (values: typeof form.values) => {
    setError("");
    setLoading(true);
    try {
      await register(values.name, values.email, values.password);
      notifications.show({
        title:   "Account created!",
        message: `Welcome to AgroVision AI, ${values.name}!`,
        color:   "green",
      });
      router.replace("/");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Registration failed");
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
              <Text c="green.4" fw={500} fz="lg">Join Pakistan&apos;s Smartest Farming Platform</Text>
            </Stack>

            <Box
              style={{
                background: "rgba(255,255,255,0.06)",
                border: "1px solid rgba(255,255,255,0.1)",
                borderRadius: 16, padding: "24px 28px", maxWidth: 340,
              }}
            >
              <Stack gap="sm">
                <Text c="green.3" fw={600} fz="sm" ta="center">What you get for free</Text>
                {[
                  "Access to 9 crop yield predictions",
                  "Province-wise NDVI satellite maps",
                  "Climate change impact analysis",
                  "AI chatbot in English & Urdu",
                  "CNN-LSTM model insights",
                ].map((f) => (
                  <Group key={f} gap="xs">
                    <Text c="green.4" fz="sm">✓</Text>
                    <Text c="gray.3" fz="sm">{f}</Text>
                  </Group>
                ))}
              </Stack>
            </Box>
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
              <Title order={2} fw={800} c="dark.8">Create your account</Title>
              <Text c="dimmed" fz="sm">Start using AgroVision AI for free</Text>
            </Stack>

            {error && (
              <Alert icon={<IconAlertCircle size={16} />} color="red" mb="md" radius="md">
                {error}
              </Alert>
            )}

            <form onSubmit={form.onSubmit(handleSubmit)}>
              <Stack gap="md">
                <TextInput
                  label="Full name"
                  placeholder="Ahmad Ali"
                  radius="md"
                  size="md"
                  styles={{ input: { borderColor: "#dde8d0" } }}
                  {...form.getInputProps("name")}
                />

                <TextInput
                  label="Email address"
                  placeholder="you@example.com"
                  radius="md"
                  size="md"
                  styles={{ input: { borderColor: "#dde8d0" } }}
                  {...form.getInputProps("email")}
                />

                <Box>
                  <PasswordInput
                    label="Password"
                    placeholder="Min. 6 characters"
                    radius="md"
                    size="md"
                    styles={{ input: { borderColor: "#dde8d0" } }}
                    {...form.getInputProps("password")}
                  />
                  {form.values.password && (
                    <Box mt={6}>
                      <Group justify="space-between" mb={4}>
                        <Text fz="xs" c="dimmed">Password strength</Text>
                        <Text fz="xs" c={strength.color} fw={600}>{strength.label}</Text>
                      </Group>
                      <Progress value={strength.score} color={strength.color} size="xs" radius="xl" />
                    </Box>
                  )}
                </Box>

                <PasswordInput
                  label="Confirm password"
                  placeholder="Re-enter password"
                  radius="md"
                  size="md"
                  styles={{ input: { borderColor: "#dde8d0" } }}
                  {...form.getInputProps("confirm")}
                />

                <Button
                  type="submit"
                  fullWidth
                  size="md"
                  radius="md"
                  loading={loading}
                  leftSection={<IconUserPlus size={18} />}
                  style={{
                    background: "linear-gradient(135deg, #639922, #4a7a19)",
                    marginTop: 8,
                  }}
                >
                  Create Account
                </Button>
              </Stack>
            </form>

            <Text ta="center" mt="lg" fz="sm" c="dimmed">
              Already have an account?{" "}
              <Anchor component={Link} href="/login" c="green.7" fw={600}>
                Sign in
              </Anchor>
            </Text>
          </Paper>
        </Grid.Col>
      </Grid>
    </Box>
  );
}
