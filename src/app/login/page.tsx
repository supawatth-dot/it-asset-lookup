import { redirect } from "next/navigation";
import { Boxes } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { ROLE_LANDING } from "@/lib/auth/rbac";
import { authMode, getSessionUser } from "@/lib/auth/session";
import { DemoLoginForm, PasswordLoginForm } from "./login-form";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const session = await getSessionUser();
  if (session) redirect(ROLE_LANDING[session.role]);

  const mode = authMode();
  const accounts =
    mode === "demo"
      ? await prisma.appUser.findMany({
          where: { isActive: true },
          select: { id: true, email: true, fullName: true, role: true },
          orderBy: { role: "asc" },
        })
      : [];

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="hidden flex-col justify-between bg-navy-900 p-10 text-white lg:flex">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-lg bg-white/10">
            <Boxes className="h-5 w-5" />
          </span>
          <span className="text-lg font-semibold">HAT Asset Lifecycle Hub</span>
        </div>
        <div className="space-y-5">
          <h1 className="max-w-md text-3xl font-semibold leading-tight">
            Every device, every holder, every handover — on one record.
          </h1>
          <ul className="space-y-2.5 text-sm text-navy-200">
            <li>• Import the TOPdesk export and map columns yourself — nothing is guessed.</li>
            <li>• Handover and return write assignment, asset state and audit trail in one transaction.</li>
            <li>• Offboarding builds the return checklist from what the employee actually holds.</li>
            <li>• Finance sees value, cost centre and open returns before the exit is signed off.</li>
          </ul>
        </div>
        <p className="text-xs text-navy-400">HAT IT Operations · Asset Lifecycle Management</p>
      </div>

      <div className="flex items-center justify-center px-5 py-12">
        <div className="w-full max-w-sm space-y-6">
          <div className="space-y-1.5 lg:hidden">
            <div className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-md bg-navy-900 text-white">
                <Boxes className="h-4.5 w-4.5" />
              </span>
              <span className="text-base font-semibold text-navy-900">HAT Asset Lifecycle Hub</span>
            </div>
          </div>

          <div className="space-y-1">
            <h2 className="text-xl font-semibold text-navy-900">Sign in</h2>
            <p className="text-sm text-muted-foreground">
              {mode === "demo"
                ? "Demo mode is active. Choose an account to explore the role-based views."
                : "Use the credentials issued by your Supabase project."}
            </p>
          </div>

          {mode === "demo" ? <DemoLoginForm accounts={accounts} /> : <PasswordLoginForm />}

          <p className="text-xs text-muted-foreground">
            {mode === "demo"
              ? "Set APP_AUTH_MODE=supabase in .env to switch to Supabase Auth."
              : "Set APP_AUTH_MODE=demo in .env to browse without an identity provider."}
          </p>
        </div>
      </div>
    </div>
  );
}
