// Copia in www/ solo gli asset web dell'app (allow-list): niente test, supabase/, docs o file di sviluppo.
const fs = require("fs"), path = require("path");
const root = path.resolve(__dirname, ".."), out = path.join(root, "www");
const files = ["index.html","style.css","manifest.webmanifest","icon.svg","sw.js","appearance.js","merge.js","cloud-config.js","cloud.js","guide-data.js","features.js","views.js","iccard.js","app.js"];
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out);
for (const f of files) {
  const src = path.join(root, f);
  if (!fs.existsSync(src)) throw new Error("File web mancante: " + f);
  fs.copyFileSync(src, path.join(out, f));
}
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
for (const m of html.matchAll(/(?:src|href)="\.\/([^"]+)"/g)) {
  if (!fs.existsSync(path.join(out, m[1]))) throw new Error("index.html referenzia un file non incluso: " + m[1]);
}
const secret = /sb_secret_[A-Za-z0-9_-]{10,}|eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\./;
for (const f of files) if (secret.test(fs.readFileSync(path.join(out, f), "utf8"))) throw new Error("Possibile segreto in " + f);
console.log("www/ pronto: " + files.length + " file");

