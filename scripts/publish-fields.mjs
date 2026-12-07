// Adds publish-only fields before `pnpm pack/publish` and removes them after.
// "sideEffects" lets apps tree-shake unused components from the built ESM. It must NOT
// be present in the workspace: there, source files import CSS from JS, and the hint
// makes bundlers drop those imports (we hit exactly that bug in batch 3a).
import { readFileSync, writeFileSync } from "node:fs";
const mode = process.argv[2];
const file = "package.json";
const pkg = JSON.parse(readFileSync(file, "utf8"));
if (mode === "add") pkg.sideEffects = ["*.css", "**/*.css"];
else delete pkg.sideEffects;
writeFileSync(file, JSON.stringify(pkg, null, 2) + "\n");
