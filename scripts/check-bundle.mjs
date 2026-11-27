// Fails the build check when a server secret, or a known secret key prefix, ends up in client files.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { parseEnv } from "node:util";

const SECRET_NAMES = [
  "SUPABASE_SECRET_KEY",
  "GEMINI_API_KEY",
  "VAPID_PRIVATE_KEY",
  "CRON_SECRET",
];
const PREFIXES = ["sb_secret_", "AIza"];
const STATIC_DIR = ".next/static";

// .env.prod holds the production keys; Next never loads it, but they must not leak either.
const envs = [".env.local", ".env.prod"]
  .filter((file) => existsSync(file))
  .map((file) => parseEnv(readFileSync(file, "utf8")));
envs.push(process.env);

const needles = [
  ...SECRET_NAMES.flatMap((name) =>
    [...new Set(envs.map((env) => env[name]).filter(Boolean))].map((value) => ({
      label: name,
      value,
    })),
  ),
  ...PREFIXES.map((prefix) => ({ label: `prefix ${prefix}`, value: prefix })),
];

if (!existsSync(STATIC_DIR)) {
  console.error(
    `check-bundle: ${STATIC_DIR} not found. Run npm run build first.`,
  );
  process.exit(1);
}

const findings = [];
for (const rel of readdirSync(STATIC_DIR, { recursive: true })) {
  const file = join(STATIC_DIR, rel);
  if (!statSync(file).isFile()) continue;
  const content = readFileSync(file, "latin1");
  for (const { label, value } of needles) {
    // Only the secret's name is printed, never its value.
    if (content.includes(value)) findings.push(`${file}: ${label}`);
  }
}

if (findings.length > 0) {
  console.error(
    `check-bundle: secret found in client bundle:\n${findings.join("\n")}`,
  );
  process.exit(1);
}
console.log(
  `check-bundle: OK, ${needles.length} patterns checked (${needles.length - PREFIXES.length} secret values set).`,
);
