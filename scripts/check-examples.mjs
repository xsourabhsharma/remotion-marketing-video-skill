import {readFileSync, readdirSync, realpathSync} from "node:fs";
import {createRequire} from "node:module";
import {join, resolve} from "node:path";
import {fileURLToPath} from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const read = (file) => readFileSync(join(root, file), "utf8").replace(/\r\n/g, "\n");

function check(project) {
  const require = createRequire(join(project, "package.json"));
  const ts = require("typescript");
  const files = new Map();
  const key = (path) => resolve(path).replaceAll("\\", "/");
  const add = (name, code, origin) => {
    const path = key(join(project, name));
    if (files.has(path)) throw new Error(`Duplicate example ${name} in ${origin}`);
    files.set(path, {code, origin});
  };
  for (const name of readdirSync(join(root, "references")).filter(n => n.endsWith(".md"))) {
    const source = "references/" + name;
    const lines = read(source).split("\n");
    for (let i = 0; i < lines.length; i++) {
      if (!/^```(?:tsx?|typescript)\b/.test(lines[i])) continue;
      const match = /^```(tsx?) file=([a-zA-Z0-9_-]+\.tsx?)$/.exec(lines[i]);
      const origin = source + ":" + (i + 1);
      if (!match || !match[2].endsWith("." + match[1])) {
        throw new Error(`Use a matching file=name.ts or file=name.tsx on ${origin}`);
      }
      const end = lines.indexOf("```", i + 1);
      if (end < 0 || end === i + 1) throw new Error("Unclosed or empty sample in " + origin);
      add(match[2], lines.slice(i + 1, end).join("\n"), origin);
      i = end;
    }
  }
  const count = files.size;
  for (const name of readdirSync(join(root, "examples")).filter(n => /\.tsx?$/.test(n))) {
    const source = "examples/" + name;
    add(name, read(source), source);
  }
  if (!count || count === files.size) throw new Error("Missing guide snippets or example modules.");

  const options = {
    strict: true, noEmit: true, noUnusedLocals: true, noUnusedParameters: true,
    jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler,
    skipLibCheck: true, types: [], forceConsistentCasingInFileNames: true,
  };
  const host = ts.createCompilerHost(options);
  const {readFile, fileExists} = host;
  host.getCurrentDirectory = () => project;
  host.readFile = (path) => files.get(key(path))?.code ?? readFile(path);
  host.fileExists = (path) => files.has(key(path)) || fileExists(path);
  const program = ts.createProgram([...files.keys()], options, host);
  const diagnostics = ts.getPreEmitDiagnostics(program);
  if (diagnostics.length) {
    for (const diagnostic of diagnostics) {
      const filename = diagnostic.file?.fileName;
      const name = filename ? files.get(key(filename))?.origin || filename : "TypeScript";
      const line = diagnostic.file?.getLineAndCharacterOfPosition(diagnostic.start ?? 0).line ?? 0;
      const message = ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n");
      process.stderr.write(`${name} (example line ${line + 1}) TS${diagnostic.code}: ${message}\n`);
    }
    process.exitCode = 1;
    return;
  }
  process.stdout.write(`TypeScript ${ts.version}: ${count} guide samples and ${files.size - count} modules passed.\n`);
}

try {
  if (process.argv.length !== 3) throw new Error("Usage: node scripts/check-examples.mjs PATH_TO_TRUSTED_REMOTION_PROJECT");
  check(realpathSync(process.argv[2]));
} catch (error) {
  process.stderr.write(`Example check failed: ${error.message}\n`);
  process.exitCode = 1;
}
