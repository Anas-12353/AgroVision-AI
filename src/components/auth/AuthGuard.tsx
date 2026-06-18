"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Center, Loader, Text, Stack } from "@mantine/core";
import { useAuth } from "@/context/AuthContext";

export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace("/login");
    }
  }, [isAuthenticated, isLoading, router]);

  if (isLoading) {
    return (
      <Center h="100vh" style={{ background: "#f4f6f0" }}>
        <Stack align="center" gap="sm">
          <Loader color="green" size="lg" />
          <Text c="dimmed" fz="sm">Loading AgroVision AI…</Text>
        </Stack>
      </Center>
    );
  }

  if (!isAuthenticated) return null;

  return <>{children}</>;
}
