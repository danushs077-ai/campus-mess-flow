import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { QrCode as QrCodeIcon } from "lucide-react";

export function QrCode({ value, label, size = 220 }: { value: string; label?: string; size?: number }) {
  const [src, setSrc] = useState("");
  useEffect(() => {
    let active = true;
    void QRCode.toDataURL(value, {
      width: size * 2,
      margin: 2,
      color: { dark: "#173c32", light: "#ffffff" },
    }).then((url) => {
      if (active) setSrc(url);
    });
    return () => {
      active = false;
    };
  }, [value, size]);

  return (
    <div className="mx-auto w-fit rounded-3xl border bg-card p-4 shadow-sm">
      {src ? (
        <img src={src} alt={label ?? "SmartMess QR code"} width={size} height={size} className="h-auto w-full max-w-[220px]" />
      ) : (
        <div className="flex h-[220px] w-[220px] items-center justify-center bg-muted"><QrCodeIcon className="size-10 text-muted-foreground" /></div>
      )}
      {label && <p className="mt-3 text-center text-xs font-semibold tracking-wide text-muted-foreground">{label}</p>}
    </div>
  );
}
