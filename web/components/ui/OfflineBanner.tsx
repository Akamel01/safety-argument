"use client";
import { useSyncExternalStore } from "react";
import { copy } from "@/copy";
import { LivingMarkStatus } from "./LivingMarkStatus";

const subscribe = (cb: () => void) => {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
};

// Sticky top bar; clears itself on reconnect. `show` forces it on (gallery, tests).
export function OfflineBanner({ show }: { show?: boolean }) {
  const online = useSyncExternalStore(subscribe, () => navigator.onLine, () => true);
  if (online && !show) return null;
  return (
    <div className="offline" role="status">
      <LivingMarkStatus state="waiting" label={copy["common.offline"].text} live={false} />
    </div>
  );
}
