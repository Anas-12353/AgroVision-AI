import { NextRequest, NextResponse } from "next/server";

const PUBLIC_PATHS = ["/login", "/signup"];

function isTokenValid(token: string): boolean {
  try {
    const payload = JSON.parse(atob(token.split(".")[1]));
    return typeof payload.exp === "number" && payload.exp * 1000 > Date.now();
  } catch {
    return false;
  }
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get("agrovision_token")?.value;
  const valid = token ? isTokenValid(token) : false;
  const isPublic = PUBLIC_PATHS.some((p) => pathname.startsWith(p));

  // Invalid or missing token → redirect to login
  if (!valid && !isPublic) {
    const res = NextResponse.redirect(new URL("/login", request.url));
    if (token) res.cookies.delete("agrovision_token");
    return res;
  }

  // Valid token on public auth pages → redirect to dashboard
  if (valid && isPublic) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|api).*)"],
};
