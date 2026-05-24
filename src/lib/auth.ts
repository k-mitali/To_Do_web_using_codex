import jwt from "jsonwebtoken";
import type { SignOptions } from "jsonwebtoken";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

const cookieName = "task_app_token";

type AuthToken = {
  userId: number;
  email: string;
};

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("Missing required environment variable: JWT_SECRET");
  }
  return secret;
}

export function createAuthToken(payload: AuthToken) {
  const expiresIn = (process.env.JWT_EXPIRES_IN || "7d") as SignOptions["expiresIn"];

  return jwt.sign(payload, getJwtSecret(), {
    expiresIn
  });
}

export async function setAuthCookie(response: NextResponse, token: string) {
  response.cookies.set(cookieName, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7
  });
}

export async function clearAuthCookie(response: NextResponse) {
  response.cookies.set(cookieName, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0
  });
}

export async function getCurrentUserFromCookies(): Promise<AuthToken | null> {
  const token = (await cookies()).get(cookieName)?.value;
  return verifyToken(token);
}

export function getCurrentUserFromRequest(request: NextRequest): AuthToken | null {
  const token = request.cookies.get(cookieName)?.value;
  return verifyToken(token);
}

function verifyToken(token?: string): AuthToken | null {
  if (!token) return null;

  try {
    const decoded = jwt.verify(token, getJwtSecret()) as AuthToken;
    return {
      userId: Number(decoded.userId),
      email: decoded.email
    };
  } catch {
    return null;
  }
}
