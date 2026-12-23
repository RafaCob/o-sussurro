// Copia o jogo web (fonte única na raiz) para www/, que é o que o
// Capacitor (Android/iOS) e o Electron empacotam. Rode antes de buildar:
//   npm run sync-web
// www/ é gerado — não edite à mão e não commite (está no .gitignore).
import { cpSync, rmSync, mkdirSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const www = join(root, "www");

rmSync(www, { recursive: true, force: true });
mkdirSync(www, { recursive: true });

for (const item of ["index.html", "style.css", "manifest.webmanifest", "sw.js", "js", "assets"]) {
  const src = join(root, item);
  if (!existsSync(src)) { console.warn("ausente, pulando:", item); continue; }
  cpSync(src, join(www, item), { recursive: true });
}
// Ícone também dentro do pacote web (PWA / tela inicial).
mkdirSync(join(www, "packaging/resources"), { recursive: true });
cpSync(join(root, "packaging/resources/icon.png"), join(www, "packaging/resources/icon.png"));
console.log("www/ sincronizado a partir da raiz do jogo.");
