import { readFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { LevelSpecSchema, ServiceSchema } from "../shared/level-spec";
import { z } from "zod";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const services = z.array(ServiceSchema).parse(JSON.parse(readFileSync(join(root, "content/services.json"), "utf8")));
const known = new Set(services.map((s) => s.id));

let failed = 0;
const dir = join(root, "content/levels");
for (const file of readdirSync(dir).filter((f) => f.endsWith(".json")).sort()) {
  const parsed = LevelSpecSchema.safeParse(JSON.parse(readFileSync(join(dir, file), "utf8")));
  if (!parsed.success) {
    failed++;
    console.error(`✖ ${file}`);
    for (const i of parsed.error.issues) console.error(`   - ${i.path.join(".") || "(raíz)"}: ${i.message}`);
    continue;
  }
  const unknown = parsed.data.cards.map((c) => c.serviceId).filter((s) => !known.has(s));
  if (unknown.length) {
    failed++;
    console.error(`✖ ${file}\n   - servicios fuera del catálogo: ${unknown.join(", ")}`);
    continue;
  }
  console.log(`✔ ${file} (${parsed.data.slots.length} slots, ${parsed.data.cards.length} tarjetas)`);
}
process.exit(failed ? 1 : 0);
