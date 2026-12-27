import { useLayoutEffect, useRef } from "react";
import { lockSince, tapOpen } from "./tapLock.js";

/* Knopf mit Doppeltipp-Sperre (tapLock.js): reagiert erst LOCK_MS nach dem
   Erscheinen und nach jedem Sprung von `lockKey` auf einen neuen Wert
   (z. B. „Wirklich?“). Gemeinsamer Baustein für V3-Spielbildschirm und Menü. */
export default function LockButton({ lockKey = "", onClick, ...rest }) {
  const since = useRef(0);
  const prev = useRef(undefined);
  useLayoutEffect(() => {
    since.current = lockSince(since.current, prev.current, lockKey, performance.now());
    prev.current = lockKey;
  }, [lockKey]);
  return <button type="button" {...rest} onClick={(e) => { if (tapOpen(since.current, performance.now())) onClick?.(e); }} />;
}
