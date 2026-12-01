"use client";

import { useMemo, useSyncExternalStore } from "react";

const storageKey = "chashni.saved-products.v1";
const changeEvent = "chashni:saved-products";
const empty = "[]";
let memory = empty;
let persistent = true;

function snapshot() {
  if (persistent) {
    try { memory = window.localStorage.getItem(storageKey) ?? empty; }
    catch { persistent = false; }
  }
  return memory;
}

function readSlugs(raw: string): string[] {
  try {
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    return [...new Set(data.filter((value): value is string =>
      typeof value === "string" && value.length <= 100 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value),
    ))].slice(0, 100);
  } catch { return []; }
}

function subscribe(onChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === storageKey || event.key === null) onChange();
  };
  window.addEventListener(changeEvent, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(changeEvent, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

export function toggleSavedProduct(slug: string) {
  const current = readSlugs(snapshot());
  memory = JSON.stringify(current.includes(slug) ? current.filter((value) => value !== slug) : [slug, ...current].slice(0, 100));
  if (persistent) {
    try { window.localStorage.setItem(storageKey, memory); }
    catch { persistent = false; }
  }
  window.dispatchEvent(new Event(changeEvent));
}

export function useSavedProducts() {
  const value = useSyncExternalStore(subscribe, snapshot, () => empty);
  return useMemo(() => readSlugs(value), [value]);
}
