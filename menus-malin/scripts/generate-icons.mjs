// Génère les icônes PNG de la PWA à partir de public/icons/icon.svg (nécessite Playwright).
import { readFileSync } from "node:fs";
import { chromium } from "playwright";

const svg = readFileSync(new URL("../public/icons/icon.svg", import.meta.url), "utf8");
const targets = [
  { file: "icon-192.png", size: 192, padding: 0 },
  { file: "icon-512.png", size: 512, padding: 0 },
  { file: "icon-maskable-512.png", size: 512, padding: 0.12, bg: "#b94e27" },
  { file: "apple-touch-icon.png", size: 180, padding: 0 },
];

const browser = await chromium.launch();
const page = await browser.newPage();
for (const t of targets) {
  await page.setViewportSize({ width: t.size, height: t.size });
  const inner = Math.round(t.size * (1 - t.padding * 2));
  await page.setContent(
    `<html><body style="margin:0;display:flex;align-items:center;justify-content:center;width:${t.size}px;height:${t.size}px;background:${t.bg ?? "transparent"}">
      <div style="width:${inner}px;height:${inner}px">${svg.replace("<svg ", `<svg width="${inner}" height="${inner}" `)}</div></body></html>`,
  );
  await page.screenshot({ path: new URL(`../public/icons/${t.file}`, import.meta.url).pathname, omitBackground: !t.bg });
  console.log("✓", t.file);
}
await browser.close();
