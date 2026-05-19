import { chromium } from "playwright";
import { mkdir } from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.join(__dirname, "../docs/screenshots");
const base = process.env.FRONTEND_URL || "http://127.0.0.1:5174";
const api = process.env.BACKEND_URL || "http://127.0.0.1:8000";
const shots = [
  { url: `${base}/`, file: "01-crm-data.png", wait: 2000 },
  { url: `${base}/chat`, file: "02-rag-chat.png", wait: 2000 },
  { url: `${base}/logs`, file: "03-orchestrator.png", wait: 2500 },
  { url: `${api}/docs`, file: "04-backend-swagger.png", wait: 2500 },
  { url: `${api}/api/health`, file: "05-backend-health.png", wait: 800 },
];

await mkdir(outDir, { recursive: true });

const browser = await chromium.launch({
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});

const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });

for (const { url, file, wait } of shots) {
  await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForTimeout(wait);
  await page.screenshot({
    path: path.join(outDir, file),
    fullPage: file.includes("health") ? false : true,
  });
  console.log("saved", file);
}

// RAG chat with a sample query
await page.goto(`${base}/chat`, { waitUntil: "domcontentloaded" });
const input = page.locator('input[placeholder*="Query"]');
if (await input.count()) {
  await input.fill("Show me 3 FinTech leads");
  await page.locator('button[type="submit"]').click();
  await page.waitForTimeout(8000);
  await page.screenshot({
    path: path.join(outDir, "02-rag-chat-query.png"),
    fullPage: true,
  });
  console.log("saved 02-rag-chat-query.png");
}

await browser.close();
