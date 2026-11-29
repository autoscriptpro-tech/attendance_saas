import { NextResponse } from "next/server";
import { SESSION_COOKIE_NAME } from "@/lib/auth-config";

function clearSessionAndRedirect(request: Request) {
  const url = new URL("/login", request.url);
  const response = NextResponse.redirect(url, { status: 302 });
  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return response;
}

export async function POST(request: Request) {
  return clearSessionAndRedirect(request);
}

export async function GET(request: Request) {
  return clearSessionAndRedirect(request);
}
