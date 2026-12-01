import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const root = path.dirname(fileURLToPath(import.meta.url));
const outDir = "/opt/cursor/artifacts";
const memberId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

const markup = `
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <style>
    :root {
      --background: #ffffff;
      --foreground: #111827;
      --muted: #f3f4f6;
      --border: #e5e7eb;
      --primary: #2563eb;
    }
  body { margin: 0; font-family: Inter, system-ui, sans-serif; background: var(--background); color: var(--foreground); }
  .shell { border: 1px solid var(--border); border-radius: 16px; margin: 24px; padding: 16px; box-sizing: border-box; background: #fff; }
  .composer { position: relative; display: flex; gap: 8px; align-items: end; border-top: 1px solid var(--border); padding-top: 12px; }
  textarea { flex: 1; min-height: 40px; border: 1px solid var(--border); border-radius: 8px; padding: 8px; }
  .picker-desktop { position: absolute; bottom: 100%; left: 0; width: 260px; border: 1px solid var(--border); border-radius: 10px; background: #fff; box-shadow: 0 8px 24px rgba(0,0,0,.08); margin-bottom: 8px; }
  .picker-item { display: block; width: 100%; padding: 10px 12px; text-align: left; border: 0; background: var(--muted); font-size: 14px; }
  .picker-mobile { position: fixed; left: 0; right: 0; bottom: 0; border-top: 1px solid var(--border); background: #fff; padding: 12px 16px 24px; }
  .mention { background: rgba(37,99,235,.15); color: var(--primary); font-weight: 600; border-radius: 4px; padding: 0 2px; }
  .bubble { max-width: 70%; background: var(--muted); border-radius: 16px; padding: 10px 12px; font-size: 14px; }
  </style>
</head>
<body>
  <motion></motion>
</body>
</html>`;

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();

await page.setContent(markup.replace("<motion></motion>", `
  <div class="shell" id="desktop" style="width:1232px">
    <h3 style="margin:0 0 12px;font-size:18px">Mention screenshot chat</h3>
    <div class="composer">
      <div class="picker-desktop" data-testid="message-mention-picker-desktop">
        <button class="picker-item">Blair Bean</button>
      </div>
      <textarea aria-label="composer">Please check @Bla</textarea>
    </div>
  </div>
`));
await page.setViewportSize({ width: 1280, height: 900 });
await page.screenshot({
  path: path.join(outDir, "messages-mention-picker-desktop-1280.png"),
});

await page.setContent(markup.replace("<motion></motion>", `
  <div class="shell" id="mobile" style="width:342px;margin:0;padding:0 12px">
    <h3 style="margin:12px 0 8px;font-size:16px">Mention screenshot chat</h3>
    <textarea style="width:100%;box-sizing:border-box" aria-label="composer">Please check @Bla</textarea>
    <div class="picker-mobile" data-testid="message-mention-picker-mobile">
      <p style="font-size:11px;text-transform:uppercase;opacity:.6;margin:0 0 6px">Mention someone</p>
      <button class="picker-item">Blair Bean</button>
    </div>
  </div>
`));
await page.setViewportSize({ width: 390, height: 844 });
await page.screenshot({
  path: path.join(outDir, "messages-mention-picker-mobile-390.png"),
});

await page.setContent(markup.replace("<motion></motion>", `
  <div class="shell" style="width:1232px">
    <div class="bubble">
      Please check <span class="mention" data-testid="message-mention">@Blair Bean</span>
    </div>
  </div>
`));
await page.setViewportSize({ width: 1280, height: 900 });
await page.screenshot({
  path: path.join(outDir, "messages-mention-highlight-bubble-1280.png"),
});

await page.setContent(`
  <html><body style="font-family:Inter,system-ui;margin:24px;background:#eef2ff">
    <div style="max-width:360px;border:1px solid #d1d5db;background:#fff;border-radius:14px;box-shadow:0 10px 30px rgba(0,0,0,.12);overflow:hidden">
      <div style="padding:10px 12px;border-bottom:1px solid #e5e7eb;font-weight:600">Mention screenshot chat</div>
      <div style="padding:12px;font-size:14px">Casey mentioned you: Please confirm prep list</div>
    </div>
    <p style="font-size:12px;color:#6b7280;margin-top:12px">Push notification preview (requires FCM/APNs credentials + migration).</p>
  </body></html>
`);
await page.screenshot({
  path: path.join(outDir, "messages-push-notification-preview.png"),
});

await browser.close();
console.log(`mention artifacts saved under ${outDir}`);