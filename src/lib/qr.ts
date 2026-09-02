import "server-only";
import QRCode from "qrcode";

/** Inline SVG QR code for the asset's detail page — printed onto the device label. */
export async function assetQrSvg(assetId: string, assetTag: string): Promise<string> {
  const base = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const payload = `${base.replace(/\/$/, "")}/assets/${assetId}`;
  return QRCode.toString(payload, {
    type: "svg",
    margin: 0,
    width: 160,
    errorCorrectionLevel: "M",
    color: { dark: "#131d2c", light: "#ffffff" },
  }).then((svg) => svg.replace("<svg", `<svg role="img" aria-label="QR code for ${assetTag}"`));
}
