import {readFileSync, readdirSync} from "node:fs";
import {join, posix} from "node:path";
import {fileURLToPath} from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const files = new Set();
const dirs = new Set();
const documents = new Map();
const decoder = new TextDecoder("utf-8", {fatal: true});
const sourceFile = /^(?:LICENSE|\.gitignore|\.gitattributes|\.editorconfig|.+\.(?:md|tsx?|mjs|py|ps1|ya?ml|txt))$/i;

function expect(condition, message) {
  if (!condition) throw new Error(message);
}

function collect(dir = "") {
  for (const entry of readdirSync(join(root, dir), {withFileTypes: true})) {
    if (entry.name === ".git") continue;
    const relative = posix.join(dir, entry.name);
    expect(!entry.isSymbolicLink(), "Unexpected symbolic link: " + relative);
    if (entry.isDirectory()) {
      expect(!/^(assets|node_modules)$/i.test(entry.name), "Unexpected directory: " + relative);
      dirs.add(relative);
      collect(relative);
      continue;
    }
    const diagram = relative === "references/word-turn.svg";
    expect(entry.isFile() && (diagram || sourceFile.test(entry.name)), "Bundled media or unsupported file: " + relative);
    expect(!/^(\.env(?:\.|$)|\.credentials\.json$|auth\.json$|oauth_creds\.json$|\.npmrc$|\.pypirc$)/i.test(entry.name),
      "Unexpected private file: " + relative);
    expect(!/^skill\.md$/i.test(entry.name) || relative === "SKILL.md", "Only one root skill is allowed: " + relative);
    files.add(relative);
    const body = decoder.decode(readFileSync(join(root, relative))).replace(/\r\n/g, "\n");
    if (diagram) {
      expect(body.length < 256000 && body.startsWith("<svg ") && body.trimEnd().endsWith("</svg>"),
        "Keep the Word Turn diagram small and self-contained.");
      expect(!/<[!?]|<(?!\/?(?:svg|title|desc|defs|linearGradient|radialGradient|stop|style|g|ellipse|path|animate)\b)|\bon\w+\s*=|href\s*=|@import|url\((?!#[a-z]+\))/i.test(body),
        "Use only local gradients and path animation in the Word Turn diagram.");
    }
    expect(body.trim() && !body.includes("\0"), "Empty or binary text file: " + relative);
    expect(!/(?:\u00e2\u20ac|\u00f0\u0178|\ufffd)/.test(body), "Check text encoding: " + relative);
    expect(!/\bTO[D]O\b/.test(body), "Unfinished sample: " + relative);
    if (relative.endsWith(".md")) documents.set(relative, body);
  }
}

function links(file, body) {
  const found = new Set();
  const prose = body.replace(/^```[^\n]*\n[\s\S]*?^```[ \t]*$/gm, "");
  for (const match of prose.matchAll(/\[[^\]\n]*\]\(([^)\n]+)\)/g)) {
    const url = match[1].trim();
    if (/^(https?:|#|mailto:)/i.test(url)) continue;
    const local = decodeURIComponent(url.split(/[?#]/)[0]);
    const target = posix.normalize(posix.join(posix.dirname(file), local)).replace(/\/$/, "");
    expect(!local.startsWith("/") && !local.includes("\\") && (files.has(target) || dirs.has(target)),
      `Broken local link in ${file}: ${local}`);
    found.add(target);
  }
  return found;
}

try {
  collect();
  const skill = documents.get("SKILL.md");
  expect(skill, "Missing root SKILL.md");
  const match = /^---\nname: remotion-marketing-video\ndescription: ("[^\n]+")\n---\n/.exec(skill);
  expect(match, "Keep the public name and one double-quoted description in the frontmatter.");
  const description = JSON.parse(match[1]);
  expect(typeof description === "string" && description.trim() && description.length <= 1024,
    "Description must be 1-1024 characters.");
  const words = skill.match(/\b[\w'-]+\b/g)?.length ?? 0;
  expect(words <= 2500 && skill.slice(match[0].length).trim(), "Provide a concise, nonempty skill body.");
  const graph = new Map([...documents].map(([path, body]) => [path, links(path, body)]));
  const reached = new Set(["SKILL.md"]);
  for (const path of reached) {
    for (const next of graph.get(path) ?? []) reached.add(next);
  }
  const guides = [...files].filter(path => /^references\/.*\.md$/i.test(path));
  expect(guides.length, "No reference guides found.");
  for (const path of guides) expect(graph.get("SKILL.md").has(path), "Guide missing from SKILL.md: " + path);
  for (const path of files) {
    if (/^examples\/.*\.(tsx?|mjs|py)$/.test(path)) expect(reached.has(path), "Unlinked example: " + path);
  }
  process.stdout.write(`Skill validation passed. ${words} words, ${guides.length} guides, ${files.size} files.\n`);
} catch (error) {
  process.stderr.write(`Skill validation failed: ${error.message}\n`);
  process.exitCode = 1;
}
