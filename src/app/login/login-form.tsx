"use client";

import { useActionState } from "react";
import { AlertCircle } from "lucide-react";
import type { UserRole } from "@prisma/client";
import { USER_ROLE } from "@/lib/constants";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/submit-button";
import { signInAsDemoUser, signInWithPassword, type LoginState } from "./actions";

type DemoAccount = { id: string; email: string; fullName: string; role: UserRole };

export function DemoLoginForm({ accounts }: { accounts: DemoAccount[] }) {
  const [state, formAction] = useActionState<LoginState, FormData>(signInAsDemoUser, {});

  if (accounts.length === 0) {
    return (
      <p className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
        No accounts exist yet. Run <code className="font-mono">npm run db:seed</code> to create the demo accounts.
      </p>
    );
  }

  return (
    <form action={formAction} className="space-y-2">
      {state.error ? <ErrorNote message={state.error} /> : null}
      {accounts.map((account) => (
        <button
          key={account.id}
          type="submit"
          name="userId"
          value={account.id}
          className="flex w-full items-center justify-between gap-3 rounded-md border border-border bg-card px-3 py-2.5 text-left transition-colors hover:border-navy-400 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="min-w-0">
            <span className="block truncate text-sm font-medium text-navy-900">{account.fullName}</span>
            <span className="block truncate text-xs text-muted-foreground">{account.email}</span>
          </span>
          <span className="shrink-0 rounded-full bg-navy-100 px-2.5 py-1 text-xs font-medium text-navy-700">
            {USER_ROLE[account.role].label}
          </span>
        </button>
      ))}
    </form>
  );
}

export function PasswordLoginForm() {
  const [state, formAction] = useActionState<LoginState, FormData>(signInWithPassword, {});

  return (
    <form action={formAction} className="space-y-4">
      {state.error ? <ErrorNote message={state.error} /> : null}
      <div className="space-y-1.5">
        <Label htmlFor="email">Email address</Label>
        <Input id="email" name="email" type="email" autoComplete="email" required placeholder="you@company.com" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="password">Password</Label>
        <Input id="password" name="password" type="password" autoComplete="current-password" required />
      </div>
      <SubmitButton className="w-full">Sign in</SubmitButton>
    </form>
  );
}

function ErrorNote({ message }: { message: string }) {
  return (
    <p className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
      {message}
    </p>
  );
}
