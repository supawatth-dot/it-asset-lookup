import { notFound } from "next/navigation";
import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { getAssetDetail } from "@/lib/services/queries";
import { assetQrSvg } from "@/lib/qr";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

/** Print-ready device label: QR, asset tag, serial and owning department. */
export default async function AssetLabelPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const asset = await getAssetDetail(user, id);
  if (!asset) notFound();

  const qr = await assetQrSvg(asset.id, asset.assetTag);

  return (
    <div className="space-y-4">
      <div className="no-print flex items-center gap-2">
        <Button asChild variant="ghost" size="sm">
          <Link href={`/assets/${asset.id}`}>← Back to asset</Link>
        </Button>
        <p className="text-sm text-muted-foreground">Use your browser&apos;s print dialog to produce the sticker.</p>
      </div>

      <div className="mx-auto w-[320px] rounded-lg border-2 border-navy-900 bg-white p-4">
        <div className="flex items-start gap-3">
          <div className="shrink-0" dangerouslySetInnerHTML={{ __html: qr }} />
          <div className="min-w-0 space-y-1">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-navy-500">HAT IT Asset</p>
            <p className="font-mono text-lg font-bold leading-tight text-navy-900">{asset.assetTag}</p>
            <p className="truncate text-xs text-navy-700">{[asset.brand, asset.model].filter(Boolean).join(" ")}</p>
            <p className="truncate font-mono text-[11px] text-navy-600">{asset.serialNumber ?? "No serial"}</p>
            <p className="truncate text-[11px] text-navy-600">{asset.currentDepartment ?? "IT Stock"}</p>
          </div>
        </div>
        <p className="mt-3 border-t border-navy-200 pt-2 text-[10px] text-navy-500">
          Report loss or damage to the IT Service Desk before moving this device.
        </p>
      </div>
    </div>
  );
}
