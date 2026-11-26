import { cpSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");

for (const name of readdirSync(dist)) {
  cpSync(join(dist, name), join(root, name), { recursive: true, force: true });
}

console.log("Published dist/ into /treem/ so URLs like /treem/sandbox/formulas/ exist as files.");
