import path from "node:path";
import { appEnv } from "@/lib/env";
import { FileStore } from "./file-store";
import { SupabaseStore } from "./supabase-store";
import type { Store } from "./types";

let instance: Store | null = null;

export function getStore(): Store {
  if (instance) return instance;
  const driver = process.env.STORAGE_DRIVER || "file";
  if (driver === "supabase") {
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) throw new Error("SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY manquants.");
    instance = new SupabaseStore(url, key);
  } else {
    if (appEnv() === "production") {
      throw new Error("Le stockage fichier est interdit en production : configurer STORAGE_DRIVER=supabase.");
    }
    instance = new FileStore(path.resolve(/*turbopackIgnore: true*/ process.env.DATA_DIR || ".data/dev"));
  }
  return instance;
}

/** Pour les tests unitaires. */
export function setStore(store: Store | null) {
  instance = store;
}
