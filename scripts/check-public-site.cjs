const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");

const source = path.resolve(__dirname, "..");
const entryPages = ["index.html", "en.html", "platform.html"];
const publicFiles = [
  ...entryPages, "LICENSE.md", "THIRD_PARTY_NOTICES.md", "favicon.png", "robots.txt", "sitemap.xml",
  "media/landing-social.png", "assets/css/brand.css", "assets/css/launch.css", "assets/css/workspace.css", "assets/learning/kapsalon.png",
  "assets/js/diagnostics.js", "assets/js/formularium.js", "assets/js/i18n.js", "assets/js/launch.js",
  "assets/js/motion.js", "assets/js/pdf-export.js",
  "assets/js/preview.js", "assets/js/progress.js", "assets/js/submission.js", "assets/js/workspace.js",
  "assets/vendor/codemirror/codemirror.min.css", "assets/vendor/codemirror/codemirror.min.js",
  "assets/vendor/codemirror/htmlmixed.min.js", "assets/vendor/codemirror/xml.min.js",
  "assets/vendor/htmlhint/htmlhint.min.js", "assets/vendor/jspdf/jspdf.umd.min.js",
  "assets/vendor/marked/marked.min.js", "content/catalog.json", "content/exercises.js",
  "content/formularium/topics.js"
];
const allowed = new Set(publicFiles);
const publicDirectories = new Set(publicFiles.flatMap(file => {
  const dirs = [];
  for (let dir = path.posix.dirname(file); dir !== "."; dir = path.posix.dirname(dir)) dirs.push(dir);
  return dirs;
}));
const site = new URL("https://robbew.github.io/htmlindeklas/");

async function checkTree(directory, prefix, found) {
  for (const entry of await fs.readdir(directory, { withFileTypes:true })) {
    const relative = prefix + entry.name;
    if (entry.isDirectory()) {
      assert(publicDirectories.has(relative), "Unexpected public directory: " + relative);
      await checkTree(path.join(directory, entry.name), relative + "/", found);
    } else {
      assert(entry.isFile() && allowed.has(relative), "Unexpected public entry: " + relative);
      found.add(relative);
    }
  }
}

function checkReference(file, ref) {
  if (!ref || ref.startsWith("#")) return;
  const url = new URL(ref, new URL(file, site));
  if (url.origin !== site.origin) return;
  if (!url.pathname.startsWith(site.pathname) && /^(?:https?:)?\/\//i.test(ref)) return;
  assert(url.pathname.startsWith(site.pathname), "Local reference outside the learner site: " + file + " -> " + ref);
  const target = decodeURIComponent(url.pathname.slice(site.pathname.length)) || "index.html";
  assert(allowed.has(target), "Local reference outside the public file list: " + file + " -> " + ref);
}

async function checkReferences(directory) {
  for (const file of entryPages) {
    const html = await fs.readFile(path.join(directory, file), "utf8");
    const tags = html.replace(/<!--[\s\S]*?-->/g, "").replace(/<(script|style)\b([^>]*)>[\s\S]*?<\/\1\s*>/gi, "<$1$2>");
    for (const [tag] of tags.matchAll(/<[a-z][\w-]*\b[^>]*>/gi)) {
      for (const [, ref] of tag.matchAll(/\s(?:src|href|poster)\s*=\s*["']([^"']+)["']/gi)) checkReference(file, ref);
      if (/\s(?:name|property)\s*=\s*["'](?:og:image|twitter:image)["']/i.test(tag)) {
        const image = tag.match(/\scontent\s*=\s*["']([^"']+)["']/i);
        if (image) checkReference(file, image[1]);
      }
    }
  }
  for (const file of ["content/exercises.js", "content/formularium/topics.js"]) {
    const data = await fs.readFile(path.join(directory, file), "utf8");
    for (const [asset] of data.matchAll(/assets\/learning\/[\w./-]+\.\w+/g)) checkReference("platform.html", asset);
  }
  for (const file of ["assets/css/brand.css", "assets/css/workspace.css", "assets/css/launch.css"]) {
    const css = await fs.readFile(path.join(directory, file), "utf8");
    for (const [, ref] of css.matchAll(/url\(\s*["']?([^"')\s]+)/gi)) checkReference(file, ref);
  }
}

async function verifyPublic(directory) {
  directory = path.resolve(directory);
  assert.equal(path.relative(await fs.realpath(directory), directory), "", "Use a public directory without a link or junction.");
  const found = new Set();
  await checkTree(directory, "", found);
  for (const file of allowed) assert(found.has(file), "Missing public file: " + file);
  await checkReferences(directory);
  for (const file of allowed) {
    const [bundled, expected] = await Promise.all([
      fs.readFile(path.join(directory, file)), fs.readFile(path.join(source, file))
    ]);
    assert(bundled.equals(expected), "Public file differs from the checked source: " + file);
    assert(bundled.length > 0, "Empty public file: " + file);
  }
  return found.size;
}

async function packPublic(destination) {
  const directory = path.resolve(destination);
  const canonicalSource = await fs.realpath(source);
  await fs.mkdir(directory);
  assert.equal(path.relative(await fs.realpath(directory), directory), "", "Use a public directory without a link or junction.");
  for (const file of publicFiles) {
    const from = path.join(canonicalSource, file);
    const to = path.join(directory, file);
    assert.equal(path.relative(await fs.realpath(from), from), "", "Linked source file: " + file);
    await fs.mkdir(path.dirname(to), { recursive:true });
    await fs.copyFile(from, to);
  }
  return verifyPublic(directory);
}

async function main() {
  const [command, directory] = process.argv.slice(2);
  assert(process.argv.length === 4 && ["pack", "check"].includes(command),
    "Usage: node scripts/check-public-site.cjs pack|check <directory>");
  const count = await (command === "pack" ? packPublic(directory) : verifyPublic(directory));
  console.log("PASS REL-01: " + count + " explicitly scoped public files and learner references");
}

if (require.main === module) {
  main().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}

module.exports = { packPublic, verifyPublic };
