// Checks the app in headless Chrome and takes the README screenshots:
//   node tests/shots.js [baseUrl] [--no-shots]
const puppeteer = require("puppeteer-core");
const fs = require("fs");
const os = require("os");
const path = require("path");
const assert = require("assert");
const base = process.argv[2] || "http://127.0.0.1:8000/";
const shots = !process.argv.includes("--no-shots");
const docs = path.resolve(__dirname, "../docs");
fs.mkdirSync(docs, { recursive: true });
const dl = fs.mkdtempSync(path.join(os.tmpdir(), "btm-"));
async function shot(p, file) {
  // size the viewport to the page instead of fullPage, so the SVG is captured as it appears on screen
  const h = await p.evaluate(() => document.documentElement.scrollHeight);
  await p.setViewport({ width: 1700, height: h, deviceScaleFactor: 1 });
  await p.screenshot({ path: file });
  await p.setViewport({ width: 1700, height: 900, deviceScaleFactor: 1 });
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const b = await puppeteer.launch({ executablePath: process.env.CHROME || "/usr/bin/google-chrome", headless: "new", args: ["--no-sandbox", "--disable-gpu", "--hide-scrollbars"] });
  const p = await b.newPage();
  const errors = [];
  p.on("pageerror", (e) => errors.push("pageerror " + e));
  p.on("console", (m) => { if (m.type() === "error") errors.push("console " + m.text()); });
  const cdp = await p.target().createCDPSession();
  await cdp.send("Browser.setDownloadBehavior", { behavior: "allow", downloadPath: dl });
  await p.evaluateOnNewDocument(() => { if (!sessionStorage.getItem("fresh")) { localStorage.clear(); sessionStorage.setItem("fresh", "1"); } window.confirm = () => true; });
  await p.setViewport({ width: 1700, height: 900, deviceScaleFactor: 1 });
  const res = await p.goto(base, { waitUntil: "networkidle0", timeout: 60000 });
  assert.strictEqual(res.status(), 200, "status");
  assert.ok(/Bot Team Map/.test(await p.title()));
  assert.ok((await p.$eval("footer", (e) => e.textContent)).includes("Unofficial fan project, not affiliated with xAI or Grok."), "footer");

  // example team renders as an org chart
  await p.click("#load-example");
  assert.strictEqual(await p.$$eval("#canvas [data-node]", (e) => e.length), 5, "5 nodes");
  assert.ok((await p.$$eval("#canvas [data-edge]", (e) => e.length)) >= 5, "edges drawn");

  // add a bot and a link
  await p.type("#bot-name", "Archivist"); await p.type("#bot-role", "Keeps finished posts organized");
  await p.click("#add-bot");
  assert.strictEqual(await p.$$eval("#canvas [data-node]", (e) => e.length), 6, "bot added");
  await p.select("#link-from", "b5"); await p.select("#link-to", await p.$eval("#link-to option:last-child", (o) => o.value));
  await p.type("#link-handoff", "Posted copy");
  await p.click("#add-link");
  assert.strictEqual(await p.evaluate(() => TeamApp.team().links.length), 6, "link added");

  // the rules panel edits a link
  await p.click('#canvas [data-edge="l2"] text');
  assert.ok((await p.$eval("#inspector", (e) => e.textContent)).includes("Always include the source links."), "rules panel shows link rules");
  await p.click('[data-idea="0"]');
  assert.strictEqual(await p.evaluate(() => TeamApp.team().links[1].rules.length), 3, "rule idea added");
  await p.click('[data-del-rule="2"]');
  assert.strictEqual(await p.evaluate(() => TeamApp.team().links[1].rules.length), 2, "rule removed");
  await sleep(200);
  if (shots) await shot(p, path.join(docs, "org.png"));

  // flow layout
  await p.click("#lay-flow");
  assert.strictEqual(await p.evaluate(() => TeamApp.team().layout), "flow");
  const flowW = await p.$eval("#canvas svg", (s) => s.viewBox.baseVal.width);
  await p.click("#lay-org");
  const orgW = await p.$eval("#canvas svg", (s) => s.viewBox.baseVal.width);
  assert.notStrictEqual(flowW, orgW, "layouts differ");
  await p.click("#lay-flow"); await sleep(200);
  await p.click('#canvas [data-node="b4"] text');
  if (shots) await shot(p, path.join(docs, "flow.png"));

  // exports: SVG, JSON, PNG
  await p.click("#ex-svg"); await p.click("#ex-json"); await p.click("#ex-png");
  for (let i = 0; i < 40 && fs.readdirSync(dl).filter((f) => !f.endsWith(".crdownload")).length < 3; i++) await sleep(250);
  const files = fs.readdirSync(dl);
  const png = files.find((f) => f.endsWith(".png")), svg = files.find((f) => f.endsWith(".svg")), js = files.find((f) => f.endsWith(".json"));
  assert.ok(png && svg && js, "three downloads: " + files.join(","));
  assert.strictEqual(fs.readFileSync(path.join(dl, png)).slice(1, 4).toString(), "PNG", "real PNG");
  assert.ok(fs.readFileSync(path.join(dl, svg), "utf8").startsWith("<svg"), "real SVG");
  const saved = JSON.parse(fs.readFileSync(path.join(dl, js), "utf8"));
  assert.strictEqual(saved.format, "bot-team-map"); assert.strictEqual(saved.team.bots.length, 6);

  // import the JSON back after clearing
  await p.click("#clear");
  assert.strictEqual(await p.$$eval("#canvas [data-node]", (e) => e.length), 0, "cleared");
  await (await p.$("#import-file")).uploadFile(path.join(dl, js));
  await sleep(400);
  assert.strictEqual(await p.$$eval("#canvas [data-node]", (e) => e.length), 6, "import restores the team");

  // persistence
  await p.reload({ waitUntil: "networkidle0" });
  assert.strictEqual(await p.$$eval("#canvas [data-node]", (e) => e.length), 6, "saved in localStorage");

  if (shots) {
    await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    await p.evaluate(() => window.scrollTo(0, 0)); await sleep(300);
    await p.screenshot({ path: path.join(docs, "mobile.png") });
  }
  await b.close();
  if (errors.length) { console.error("CONSOLE ERRORS:\n" + errors.join("\n")); process.exit(2); }
  console.log("bot-team-map browser checks ok");
})().catch((e) => { console.error(e); process.exit(1); });
