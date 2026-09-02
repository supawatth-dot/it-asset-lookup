"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { ROLE_LANDING } from "@/lib/auth/rbac";
import { authMode, createSession } from "@/lib/auth/session";
import { createSupabaseServerClient, supabaseConfigured } from "@/lib/auth/supabase";

export type LoginState = { error?: string };

export async function signInAsDemoUser(_state: LoginState, formData: FormData): Promise<LoginState> {
  if (authMode() !== "demo") return { error: "Demo sign-in is disabled. Set APP_AUTH_MODE=demo to enable it." };

  const userId = String(formData.get("userId") ?? "");
  const account = await prisma.appUser.findFirst({ where: { id: userId, isActive: true } });
  if (!account) return { error: "That account no longer exists." };

  await createSession(account.id);
  await prisma.appUser.update({ where: { id: account.id }, data: { lastLoginAt: new Date() } });
  redirect(ROLE_LANDING[account.role]);
}

export async function signInWithPassword(_state: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { error: "Enter both an email address and a password." };

  if (!supabaseConfigured()) {
    return { error: "Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY." };
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) return { error: "Email address or password is incorrect." };

  const account = await prisma.appUser.findFirst({ where: { email, isActive: true } });
  if (!account) {
    await supabase.auth.signOut();
    return { error: "This identity has no application account. Ask an IT administrator to create one." };
  }

  await prisma.appUser.update({
    where: { id: account.id },
    data: { supabaseUserId: data.user.id, lastLoginAt: new Date() },
  });
  await createSession(account.id);
  redirect(ROLE_LANDING[account.role]);
}
