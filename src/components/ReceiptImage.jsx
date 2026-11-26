import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Image } from "@/components/ui/image";

export function ReceiptImage({ fileUri, className = "", alt = "Receipt" }) {
  const [url, setUrl] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    setUrl(null);
    setFailed(false);
    if (!fileUri) return;
    base44.integrations.Core.CreateFileSignedUrl({ file_uri: fileUri })
      .then((res) => {
        if (alive) setUrl(res?.signed_url || null);
      })
      .catch(() => {
        if (alive) setFailed(true);
      });
    return () => {
      alive = false;
    };
  }, [fileUri]);

  if (!fileUri) return null;
  if (failed) {
    return (
      <div className={`grid place-items-center text-[11px] text-muted-foreground ${className}`}>
        Receipt unavailable
      </div>
    );
  }
  if (!url) return <div className={`animate-pulse rounded-xl bg-secondary ${className}`} />;
  return <Image src={url} alt={alt} className={className} fittingType="fit" />;
}