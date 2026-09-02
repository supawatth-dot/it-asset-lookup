import { redirect } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireUser } from "@/lib/auth/session";
import { can } from "@/lib/auth/rbac";
import { prisma } from "@/lib/prisma";
import { KitForm, ToggleKitForm } from "./kit-forms";

export const dynamic = "force-dynamic";

export default async function AssetKitsPage() {
  const user = await requireUser();
  if (!can(user, "kit:write")) redirect("/dashboard");

  const kits = await prisma.assetKit.findMany({ include: { items: true }, orderBy: { name: "asc" } });

  return (
    <>
      <PageHeader
        title="Asset kit templates"
        description="Standard equipment sets per role. HR picks a kit when raising an onboarding request; IT can still change the list before handover."
      />

      <div className="grid gap-4 lg:grid-cols-[400px_1fr]">
        <Card className="h-fit">
          <CardHeader>
            <CardTitle>New kit</CardTitle>
          </CardHeader>
          <CardContent>
            <KitForm />
          </CardContent>
        </Card>

        <div className="space-y-4">
          {kits.map((kit) => (
            <Card key={kit.id} className={kit.isActive ? undefined : "opacity-70"}>
              <CardHeader>
                <CardTitle className="flex flex-wrap items-center justify-between gap-3">
                  <span>{kit.name}</span>
                  <div className="flex items-center gap-2">
                    <StatusBadge label={kit.isActive ? "Active" : "Retired"} tone={kit.isActive ? "available" : "disposed"} />
                    <ToggleKitForm id={kit.id} isActive={kit.isActive} />
                  </div>
                </CardTitle>
                {kit.description ? <p className="text-sm text-muted-foreground">{kit.description}</p> : null}
              </CardHeader>
              <CardContent>
                <KitForm
                  kit={{
                    id: kit.id,
                    name: kit.name,
                    description: kit.description,
                    jobTitle: kit.jobTitle,
                    itemsText: kit.items
                      .map((item) => `${item.quantity} x ${item.category}${item.isMandatory ? "" : " [optional]"}`)
                      .join("\n"),
                  }}
                />
              </CardContent>
            </Card>
          ))}
          {kits.length === 0 ? (
            <Card>
              <CardContent className="p-6 text-sm text-muted-foreground">
                No kits defined yet. Create one on the left — for example a laptop, two monitors, a mouse and a keyboard for office staff.
              </CardContent>
            </Card>
          ) : null}
        </div>
      </div>
    </>
  );
}
