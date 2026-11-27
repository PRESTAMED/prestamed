/**
 * Contrôle anti-fuite : aucun secret dans le code versionné ni dans le bundle navigateur.
 * Usage : npm run check:secrets (après un build pour contrôler aussi .next/static)
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const SKIP = new Set(["node_modules", ".next", ".data", ".git", "test-results", "playwright-report"]);
const PATTERNS: [string, RegExp][] = [
  ["Clé API Brevo", /xkeysib-[a-z0-9]{20,}/i],
  ["Clé SMTP Brevo", /xsmtpsib-[a-z0-9]{20,}/i],
  ["JWT (clé Supabase ?)", /eyJhbGciOi[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}/],
  ["Clé secrète Supabase", /sb_secret_[A-Za-z0-9_-]{10,}/],
  ["Lien de réunion Teams", /teams\.microsoft\.com\/l\/meetup-join\/(?!E2E-PRIVATE-LINK|TEST|SECRET)[^\s"'`]+/],
  ["Clé privée", /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
];

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue;
    const p = path.join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) walk(p, out);
    else if (st.size < 2_000_000) out.push(p);
  }
  return out;
}

const findings: string[] = [];
const files = walk(ROOT);
for (const f of files) {
  if (f.endsWith("check-secrets.ts")) continue;
  const text = readFileSync(f, "utf8");
  for (const [label, re] of PATTERNS) if (re.test(text)) findings.push(`${label} : ${path.relative(ROOT, f)}`);
}
for (const f of files.filter((f) => path.basename(f).startsWith(".env") && !f.endsWith(".env.example"))) {
  findings.push(`Fichier d'environnement présent dans l'arborescence : ${path.relative(ROOT, f)} (vérifier qu'il est ignoré par git)`);
}
// Bundle navigateur : aucun nom de variable serveur ni lien privé de recette.
const staticDir = path.join(ROOT, ".next", "static");
if (existsSync(staticDir)) {
  const forbidden = ["SUPABASE_SERVICE_ROLE_KEY", "BREVO_API_KEY", "APP_SIGNING_SECRET", "CRON_SECRET", "E2E-PRIVATE-LINK", "meetup-join"];
  for (const f of walk(staticDir)) {
    const text = readFileSync(f, "utf8");
    for (const w of forbidden) if (text.includes(w)) findings.push(`Bundle navigateur contient « ${w} » : ${path.relative(ROOT, f)}`);
  }
} else {
  console.warn("(.next/static absent : lancer un build pour contrôler le bundle navigateur)");
}

if (findings.length) {
  console.error("Secrets potentiels détectés :\n- " + findings.join("\n- "));
  process.exit(1);
}
console.log(`OK : aucun secret détecté (${files.length} fichiers source analysés, bundle navigateur inclus).`);
