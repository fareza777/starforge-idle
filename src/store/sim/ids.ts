let uidCounter = 0;

/** Process-unique id for transient entities (popups, drops, parts, VFX). */
export function uid(prefix: string): string {
  uidCounter += 1;
  return `${prefix}_${Date.now()}_${uidCounter}`;
}
