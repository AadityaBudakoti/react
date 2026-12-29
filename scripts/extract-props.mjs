// Reads every package's public exports with the TypeScript compiler and writes
// apps/preview/src/gallery/props.json: for each exported React component, its
// props (name, type, required, default, description). Used by the gallery's
// Props tab. Run: node scripts/extract-props.mjs
import ts from "typescript";
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const pkgs = ["react", "react-three", "editor", "social", "commerce", "dating", "media", "icons", "shaders", "civic", "landing", "health", "ai"];
const files = pkgs.map((p) => resolve(root, `packages/${p}/src/index.ts`));

const cfgPath = resolve(root, "tsconfig.json");
const cfg = ts.parseJsonConfigFileContent(ts.readConfigFile(cfgPath, ts.sys.readFile).config, ts.sys, root);
const program = ts.createProgram(files, { ...cfg.options, noEmit: true });
const checker = program.getTypeChecker();

const fmt = ts.TypeFormatFlags.NoTruncation | ts.TypeFormatFlags.UseAliasDefinedOutsideCurrentScope;
const short = (s) => (s.length > 140 ? s.slice(0, 137) + "…" : s);

// Defaults written as destructuring initialisers: function X({ size = "md" }) {}
function defaultsOf(decl) {
  const out = {};
  let fn = decl;
  if (ts.isVariableDeclaration(fn) && fn.initializer) {
    fn = fn.initializer;
    // forwardRef(function X(...)) / memo(...)
    while (fn && ts.isCallExpression(fn)) fn = fn.arguments[0];
  }
  if (!fn || !(ts.isFunctionDeclaration(fn) || ts.isArrowFunction(fn) || ts.isFunctionExpression(fn))) return out;
  const p = fn.parameters[0];
  if (p && ts.isObjectBindingPattern(p.name)) {
    for (const el of p.name.elements) {
      if (el.initializer && ts.isIdentifier(el.propertyName ?? el.name)) {
        const key = (el.propertyName ?? el.name).getText();
        out[key] = short(el.initializer.getText());
      }
    }
  }
  return out;
}

const result = {};
for (const [i, file] of files.entries()) {
  const sf = program.getSourceFile(file);
  const mod = checker.getSymbolAtLocation(sf);
  if (!mod) continue;
  for (let sym of checker.getExportsOfModule(mod)) {
    const name = sym.getName();
    if (!/^[A-Z]/.test(name)) continue;
    // One entry for the icon set, not one per glyph.
    if (pkgs[i] === "icons" && !["Icon", "AnimatedIcon"].includes(name)) continue;
    if (sym.flags & ts.SymbolFlags.Alias) sym = checker.getAliasedSymbol(sym);
    if (!(sym.flags & (ts.SymbolFlags.Function | ts.SymbolFlags.Variable))) continue;
    const decl = sym.valueDeclaration;
    if (!decl) continue;
    const type = checker.getTypeOfSymbolAtLocation(sym, decl);
    const sig = type.getCallSignatures()[0];
    if (!sig) continue;
    const ret = checker.typeToString(sig.getReturnType());
    if (!/Element|ReactNode|null/.test(ret)) continue;
    const param = sig.getParameters()[0];
    const props = [];
    if (param) {
      const pt = checker.getTypeOfSymbolAtLocation(param, decl);
      const defs = defaultsOf(decl);
      for (const p of checker.getPropertiesOfType(pt)) {
        const pd = p.valueDeclaration ?? p.declarations?.[0];
        // Skip inherited DOM / React attributes: only props declared in our packages.
        const from = pd?.getSourceFile().fileName ?? "";
        if (!from.includes("/packages/")) continue;
        const optional = (p.flags & ts.SymbolFlags.Optional) !== 0;
        let t = checker.typeToString(checker.getTypeOfSymbolAtLocation(p, decl), undefined, fmt);
        if (optional) t = t.replace(/ \| undefined$/, "");
        props.push({
          name: p.getName(),
          type: short(t),
          required: !optional,
          default: defs[p.getName()] ?? null,
          description: ts.displayPartsToString(p.getDocumentationComment(checker)) || null,
        });
      }
      const inheritsDom = checker.getPropertiesOfType(pt).some((p) => {
        const f = (p.valueDeclaration ?? p.declarations?.[0])?.getSourceFile().fileName ?? "";
        return f.includes("@types/react");
      });
      result[`${pkgs[i]}/${name}`] = { name, pkg: `@aadi-ui/${pkgs[i]}`, props, inheritsDom };
      continue;
    }
    result[`${pkgs[i]}/${name}`] = { name, pkg: `@aadi-ui/${pkgs[i]}`, props, inheritsDom: false };
  }
}

const out = resolve(root, "apps/preview/src/gallery/props.json");
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify(result, null, 1));
console.log(`${Object.keys(result).length} components → ${out}`);
