import assert from "node:assert/strict";
import { once } from "node:events";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, rmdirSync, writeFileSync } from "node:fs";
import { IncomingMessage, ServerResponse } from "node:http";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { Duplex } from "node:stream";
import { categories, products } from "../src/data/mock-catalog.ts";

const root = resolve(process.argv[2] ?? ".");
const output = resolve(process.argv[3] ?? "docs/index.html");
const origin = "http://localhost:3000";
const config = JSON.parse(readFileSync(join(root, ".next/required-server-files.json"), "utf8")).config;
if (config.output === "standalone") process.env.__NEXT_PRIVATE_STANDALONE_CONFIG = JSON.stringify(config);
const requireNext = createRequire(join(root, "package.json"));
const next = requireNext("next");
const temporaryDirectory = mkdtempSync(join(tmpdir(), "chashni-portfolio-"));
process.env.CHASHNI_PAYMENT_MODE = "demo";
process.env.CHASHNI_DB_PATH = join(temporaryDirectory, "preview.sqlite");
process.env.CHASHNI_ADMIN_PASSWORD = "";
process.env.NEXT_TELEMETRY_DISABLED = "1";
const app = next({ dev: false, dir: root, hostname: "localhost", port: 3000, conf: config });
const handle = app.getRequestHandler();
const pages = [
  { route: "/", id: "home", label: "خانه" },
  { route: "/products", id: "catalog", label: "همهٔ محصولات" },
  { route: "/products?page=2", id: "catalog-2", label: "ادامهٔ محصولات" },
  { route: "/products?onSale=1", id: "offers", label: "پیشنهادهای فروشگاه" },
  ...categories.map(({ id, title }) => ({ route: "/products?category=" + id, id: "category-" + id, label: title })),
  ...products.map(({ slug, title }) => ({ route: "/products/" + slug, id: "product-" + slug, label: title })),
  { route: "/help", id: "help", label: "راهنمای خرید" },
  { route: "/policies", id: "policies", label: "شرایط فروشگاه" },
];
const routes = new Map(pages.map((page) => [page.route, page.id]));
const images = new Map();
const views = new Set(pages.map(({ id }) => id));
views.add("search");

async function request(path) {
  const socket = new Duplex({ writableHighWaterMark: 1048576, read() {}, write(_, __, done) { done(); } });
  const responseBody = [];
  const request = new IncomingMessage(socket);
  Object.assign(request, {
    url: path, headers: { host: "localhost:3000" }, method: "GET",
    httpVersion: "1.1", httpVersionMajor: 1, httpVersionMinor: 1,
  });
  request.complete = true;
  request.push(null);
  const response = new ServerResponse(request);
  response.assignSocket(socket);
  const write = response.write.bind(response);
  const end = response.end.bind(response);
  response.write = (chunk, ...args) => { responseBody.push(Buffer.from(chunk)); write(chunk, ...args); return true; };
  response.end = (chunk, ...args) => {
    if (chunk && typeof chunk !== "function") responseBody.push(Buffer.from(chunk));
    return end(chunk, ...args);
  };
  try {
    await Promise.all([once(response, "finish", { signal: AbortSignal.timeout(8000) }), handle(request, response)]);
    assert.equal(response.statusCode, 200, path);
    return Buffer.concat(responseBody).toString("utf8");
  } finally { socket.destroy(); }
}

function extract(html, element) {
  const match = html.match(new RegExp("<" + element + "\\b[^>]*>[\\s\\S]*?<\\/" + element + ">", "i"));
  assert.ok(match, "Missing " + element);
  return match[0];
}

function encodeImage(src) {
  const url = new URL(src.replaceAll("&amp;", "&"), origin);
  const original = url.pathname === "/_next/image" ? url.searchParams.get("url") : url.pathname;
  assert.ok(original && /^\/images\/(?:editorial|products)\/[a-z0-9-]+\.webp$/.test(original), "Unexpected demo image");
  if (!images.has(original)) {
    images.set(original, "data:image/webp;base64," + readFileSync(join(root, "public", original.slice(1))).toString("base64"));
  }
  return original;
}

function linkFor(href, panel) {
  if (href.startsWith("#")) return "#" + panel + "~" + href.slice(1);
  const url = new URL(href.replaceAll("&amp;", "&"), origin);
  if (url.origin !== origin) return undefined;
  for (const [key, value] of [...url.searchParams]) {
    if (!value || key === "availability" && value === "all" || key === "sort" && value === "newest" || key === "page" && value === "1") {
      url.searchParams.delete(key);
    }
  }
  const id = routes.get(url.pathname + url.search);
  return id ? "#" + id + (url.hash ? "~" + url.hash.slice(1) : "") : undefined;
}

function sanitize(html, panel) {
  return html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<form\b[^>]*>[\s\S]*?<\/form>/gi, (form) =>
      form.includes('class="site-search"')
        ? form.replace(/<form\b[^>]*>/i, '<form id="preview-search" class="site-search" role="search">')
        : "",
    )
    .replace(/<a\b([^>]*?)href="([^"]*)"([^>]*)>([\s\S]*?)<\/a>/gi, (_, before, href, after, content) => {
      const link = linkFor(href, panel);
      return link ? '<a' + before + 'href="' + link + '"' + after + '>' + content + '</a>' : "";
    })
    .replace(/<button\b[^>]*>[\s\S]*?<\/button>/gi, (button) =>
      button.includes('aria-label="جست‌وجو"') ? button : "",
    )
    .replace(/\s(?:srcSet|fetchPriority|formAction|action)="[^"]*"/gi, "")
    .replace(/(<img\b[^>]*?)\s(src)="([^"]*)"/gi, (_, start, _name, src) =>
      start + ' data-preview-image="' + encodeImage(src) + '"',
    )
    .replace(/\b(id|for|aria-labelledby|aria-describedby)="([^"]+)"/g, (_, name, ids) =>
      name + '="' + ids.split(/\s+/).map((id) => panel + "-" + id).join(" ") + '"',
    );
}

function escapeHtml(text) {
  const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
  return text.replace(/[&<>"]/g, (char) => entities[char]);
}

function browser() {
  const images = JSON.parse(document.getElementById("preview-images").textContent);
  const panels = [...document.querySelectorAll("[data-preview-page]")];
  const search = document.querySelector(".site-search");
  const input = search.querySelector("input");
  const results = [...document.querySelectorAll("[data-preview-result]")];
  const resultLabel = document.getElementById("preview-result-label");
  const normalize = (text) => text.toLowerCase().replace(/[يى]/g, "ی").replace(/ك/g, "ک")
    .replace(/[\u064B-\u065F]/g, "").replace(/[\s\u200C-]+/g, " ").trim();
  for (const image of document.querySelectorAll("[data-preview-image]")) {
    image.src = images[image.dataset.previewImage];
  }
  function show() {
    const [id, section] = location.hash.slice(1).split("~");
    const active = panels.find((panel) => panel.dataset.previewPage === id) ?? panels[0];
    for (const panel of panels) panel.hidden = panel !== active;
    if (id === "search") {
      let phrase = "";
      try { phrase = decodeURIComponent(section ?? ""); } catch { /* Treat malformed input as an empty search. */ }
      input.value = phrase;
      const tokens = normalize(phrase).split(" ");
      for (const result of results) {
        const label = normalize(result.dataset.previewResult);
        result.hidden = !tokens.every((token) => label.includes(token));
      }
      resultLabel.textContent = results.some((result) => !result.hidden) ? "" : "محصولی پیدا نشد.";
    }
    const destination = section && id !== "search" ? document.getElementById(id + "-" + section) : null;
    if (destination) destination.scrollIntoView();
    else window.scrollTo(0, 0);
    document.title = active.dataset.title + " | چاشنی";
  }
  search.addEventListener("submit", (event) => {
    event.preventDefault();
    location.hash = "search~" + encodeURIComponent(input.value.trim().slice(0, 100)).replaceAll("~", "%7E");
  });
  window.addEventListener("hashchange", show);
  show();
}

const guard = setInterval(() => {}, 1000);
try {
  await app.prepare();
  const source = [];
  for (const page of pages) source.push(await request(page.route));
  const stylePath = join(root, ".next/static/css");
  const styles = readdirSync(stylePath).filter((name) => name.endsWith(".css"))
    .map((name) => readFileSync(join(stylePath, name), "utf8")).join("\n");
  assert.ok(styles.includes(".product-detail"), "Missing compiled storefront styles. Build with webpack first.");
  const header = sanitize(extract(source[0], "header"), "header");
  const footer = sanitize(extract(source[0], "footer"), "footer");
  const panels = pages.map(({ id, label }, i) => '<section data-preview-page="' + id + '" data-title="' + escapeHtml(label) +
    '"' + (i ? " hidden" : "") + ">" + sanitize(extract(source[i], "main"), id) + "</section>");
  const resultItems = products.map(({ slug, title, englishTitle, category }) =>
    '<li data-preview-result="' + escapeHtml([title, englishTitle, category].join(" ")) + '"><a class="text-link" href="#product-' +
    slug + '">' + escapeHtml(title) + "</a></li>",
  ).join("");
  panels.push('<section data-preview-page="search" data-title="نتایج جست‌وجو" hidden><main class="container content-page"><div class="catalog-heading"><h1>نتایج جست‌وجو</h1></div><p id="preview-result-label" role="status"></p><ul>' + resultItems + '</ul></main></section>');
  const portfolioStyle = "\n[hidden]{display:none!important}.preview-banner{background:#233529;color:#fffdfa;text-align:center;padding:.5rem 1rem;font-size:.85rem}.header-main{grid-template-columns:minmax(120px,1fr) minmax(0,2fr)}body>section[data-preview-page]{flex:1}.preview-skip{z-index:10}@media(max-width:760px){.header-main .site-search{grid-column:2;grid-row:1}.header-main{gap:.65rem}}";
  const page = '<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>چاشنی | پیش‌نمایش فروشگاه</title><style>' +
    styles + portfolioStyle + '</style></head><body><aside class="preview-banner">پیش‌نمایش کاتالوگ چاشنی · برای سفارش آزمایشی و پنل مدیریت، نسخهٔ محلی را اجرا کن.</aside>' +
    header + panels.join("\n") + footer + '<script type="application/json" id="preview-images">' +
    JSON.stringify(Object.fromEntries(images)) + '</script><script>(' + browser.toString() + ')();</script></body></html>';
  assert.equal(images.size, 14, "The preview should include all sample images.");
  const ids = [...page.matchAll(/(?:\s)id="([^"]+)"/g)].map((match) => match[1]);
  assert.equal(new Set(ids).size, ids.length, "Duplicate DOM IDs");
  for (const [, id, section] of page.matchAll(/href="#([^"~]+)(?:~([^"]+))?"/g)) {
    assert.ok(views.has(id), "Missing preview page: " + id);
    if (section) assert.ok(ids.includes(id + "-" + section), "Missing preview anchor: " + id + "~" + section);
  }
  mkdirSync(resolve(output, ".."), { recursive: true });
  writeFileSync(output, page);
  console.log("Exported " + pages.length + " storefront views and " + images.size + " embedded images.");
} finally {
  clearInterval(guard);
  await app.close();
  globalThis.chashniCommerce?.store.close();
  for (const suffix of ["", "-wal", "-shm"]) rmSync(join(temporaryDirectory, "preview.sqlite" + suffix), { force: true });
  rmdirSync(temporaryDirectory);
}
