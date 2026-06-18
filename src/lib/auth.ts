import { getApiBase } from "./api";

const API_BASE = getApiBase();

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: "user" | "admin";
  lastLogin?: string;
  createdAt?: string;
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
}

// ── Token helpers ─────────────────────────────────────────────────────────────
export function saveToken(token: string, remember = false): void {
  if (typeof window === "undefined") return;
  localStorage.setItem("agrovision_token", token);
  const maxAge = remember ? 30 * 24 * 60 * 60 : 7 * 24 * 60 * 60;
  document.cookie = `agrovision_token=${token}; path=/; max-age=${maxAge}; SameSite=Lax`;
}

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("agrovision_token");
}

export function saveUser(user: AuthUser): void {
  if (typeof window === "undefined") return;
  localStorage.setItem("agrovision_user", JSON.stringify(user));
}

export function getUser(): AuthUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem("agrovision_user");
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
}

export function isLoggedIn(): boolean {
  const token = getToken();
  if (!token) return false;
  try {
    // Decode payload (no verify — that's the server's job)
    const payload = JSON.parse(atob(token.split(".")[1]));
    return payload.exp * 1000 > Date.now();
  } catch {
    return false;
  }
}

export function clearAuth(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem("agrovision_token");
  localStorage.removeItem("agrovision_user");
  document.cookie = "agrovision_token=; path=/; max-age=0";
}

// ── API calls ─────────────────────────────────────────────────────────────────
export async function login(email: string, password: string, remember = false): Promise<AuthResponse> {
  const res = await fetch(`${API_BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Login failed");
  saveToken(data.token, remember);
  saveUser(data.user);
  return data as AuthResponse;
}

export async function register(
  name: string,
  email: string,
  password: string
): Promise<AuthResponse> {
  const res = await fetch(`${API_BASE}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, email, password }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Registration failed");
  saveToken(data.token);
  saveUser(data.user);
  return data as AuthResponse;
}

export async function fetchMe(): Promise<AuthUser> {
  const token = getToken();
  if (!token) throw new Error("No token");
  const res = await fetch(`${API_BASE}/api/auth/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Failed to fetch user");
  saveUser(data.user);
  return data.user as AuthUser;
}

export function logout(): void {
  clearAuth();
  if (typeof window !== "undefined") {
    window.location.href = "/login";
  }
}
