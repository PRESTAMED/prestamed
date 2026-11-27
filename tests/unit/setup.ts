import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { FileStore } from "@/server/store/file-store";
import { setStore } from "@/server/store";

process.env.APP_ENV = "development";
process.env.APP_SIGNING_SECRET = "unit-test-secret-0123456789abcdef0123456789";
process.env.BREVO_MODE = "mock";
process.env.EMAIL_SENDING_ENABLED = "false";
process.env.ANALYTICS_MODE = "aggregate";

export function freshStore() {
  const dir = mkdtempSync(path.join(tmpdir(), "pm-wbn-"));
  process.env.DATA_DIR = dir;
  const store = new FileStore(dir);
  setStore(store);
  return { store, dir };
}
