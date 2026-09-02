import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import type { SessionUser } from "./rbac";

const COOKIE_NAME = "hat_session";
const MAX_AGE_SECONDS = 60 * 60 * 12;

export type AuthMode = "demo" | "supabase";

export function authMode(): AuthMode {
  return process.env.APP_AUTH_MODE === "supabase" ? "supabase" : "demo";
}

function secret(): string {
  const value = process.env.SESSION_SECRET;
  if (!value) {
    throw new Error("SESSION_SECRET is not set. Copy .env.example to .env and provide a value.");
  }
  return value;
}

function sign(payload: string): string {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

function verify(payload: string, signature: string): boolean {
  const expected = Buffer.from(sign(payload));
  const received = Buffer.from(signature);
  return expected.length === received.length && timingSafeEqual(expected, received);
}

export async function createSession(userId: string): Promise<void> {
  const payload = `${userId}.${Date.now()}`;
  const jar = await cookies();
  jar.set(COOKIE_NAME, `${payload}.${sign(payload)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  jar.delete(COOKIE_NAME);
}

function parseCookie(raw: string): string | null {
  const parts = raw.split(".");
  if (parts.length !== 3) return null;
  const [userId, issuedAt, signature] = parts;
  if (!verify(`${userId}.${issuedAt}`, signature)) return null;
  if (Date.now() - Number(issuedAt) > MAX_AGE_SECONDS * 1000) return null;
  return userId;
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const jar = await cookies();
  const raw = jar.get(COOKIE_NAME)?.value;
  if (!raw) return null;
  const userId = parseCookie(raw);
  if (!userId) return null;

  const account = await prisma.appUser.findFirst({
    where: { id: userId, isActive: true },
    include: { employee: { select: { id: true, fullName: true, department: true } } },
  });
  if (!account) return null;

  return {
    id: account.id,
    email: account.email,
    fullName: account.fullName,
    role: account.role,
    employeeId: account.employee?.id ?? null,
    employeeName: account.employee?.fullName ?? null,
    department: account.employee?.department ?? null,
  };
}

/** Use in every protected server component / server action. */
export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return user;
}
