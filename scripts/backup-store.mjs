import { backup, DatabaseSync } from "node:sqlite";
import { mkdirSync, existsSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { resolve, join } from "node:path";

const mode = process.env.CHASHNI_PAYMENT_MODE ?? "demo";
const source = resolve(process.env.CHASHNI_DB_PATH ?? (mode === "demo" ? ".data/chashni-demo.sqlite" : ".data/chashni-live.sqlite"));
if (!existsSync(source)) throw new Error("Database has not been created at: " + source);
const outputDir = resolve(process.argv[2] ?? ".backups");
mkdirSync(outputDir, { recursive: true });
const file = join(outputDir, "chashni-" + new Date().toISOString().replaceAll(":", "-") + "-" + randomBytes(4).toString("hex") + ".sqlite");
const store = new DatabaseSync(source, { readOnly: true, timeout: 5000 });
try {
  await backup(store, file);
  const snapshot = new DatabaseSync(file, { readOnly: true });
  try {
    const row = snapshot.prepare("PRAGMA quick_check").get();
    if (row?.quick_check !== "ok") throw new Error("Backup integrity check failed.");
  } finally { snapshot.close(); }
  console.log(file);
} finally { store.close(); }
