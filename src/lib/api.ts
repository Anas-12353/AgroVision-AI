/**
 * Central API configuration for AgroVision AI.
 * All frontend API calls should use getApiBase() or apiUrl().
 */

export function getApiBase(): string {
  return process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
}

export function apiUrl(path: string): string {
  const base = getApiBase().replace(/\/$/, "");
  const route = path.startsWith("/") ? path : `/${path}`;
  return `${base}${route}`;
}
