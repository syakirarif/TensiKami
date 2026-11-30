import "server-only";
import { readFileSync } from "node:fs";
import path from "node:path";

export const COMMON_PASSWORD_ERROR =
  "Password ini terlalu umum. Pilih password lain.";

// D21: SecLists' 3000 most common passwords. Read once per server instance; the "#" line is the
// source and license. next.config.ts traces the file into the serverless bundle.
const COMMON = new Set(
  readFileSync(path.join(process.cwd(), "data/common-passwords.txt"), "utf8")
    .split("\n")
    .filter((line) => line && !line.startsWith("#"))
    .map((line) => line.toLowerCase()),
);

export function isCommonPassword(password: string): boolean {
  return COMMON.has(password.toLowerCase());
}
