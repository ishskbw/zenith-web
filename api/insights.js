// 인사이트 글을 검색엔진이 읽을 수 있게 내보낸다. (Vercel 서버 함수, 연결은 vercel.json의 rewrites)
//   /insights        글 목록
//   /insights/번호   글 하나. 제목, 요약, 본문을 처음부터 담아 보낸다.
//   /sitemap.xml     홈페이지 주소 목록. 새 글은 자동으로 들어간다.
// 화면은 그대로 src/App.jsx가 그린다. 글을 못 읽어 오면 원래 index.html을 그대로 보낸다.
const SITE = "https://www.ipzenith.com";
const FIRM = "제니스특허법률사무소";
const FIRESTORE = "https://firestore.googleapis.com/v1/projects/zenith-web-e048f/databases/(default)/documents/newsletters";
// 번호가 없던 시절의 글. src/App.jsx의 LEGACY_INSIGHT_NO와 같아야 한다.
const LEGACY_NO = {
  NBDOPuFQ5WTaVvDUhVU2: 1,
  "1A2YmjOeFmWYp8EV00FJ": 2,
  XVmVUPaIyuo8YTEAabmC: 3,
  UHlfUiXjbeXMj2Rk7s4c: 4,
  BkOBnPthafHOlhhqsRzE: 5,
  ml7HThFRvdnT78ZGnPVq: 6,
};
const TABS = ["/", "/team", "/services", "/insights", "/location"];

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
// JSON inside a <script> must not be able to close it
const json = (v) => JSON.stringify(v).replace(/</g, "\\u003c");
const slugOf = (p) => String(p.no || LEGACY_NO[p.id] || p.id);
const urlOf = (p) => `${SITE}/insights/${encodeURIComponent(slugOf(p))}`;
const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || "");

function readDoc(doc) {
  const f = doc.fields || {};
  const text = (k) => (f[k] && f[k].stringValue) || "";
  const num = (k) => (f[k] ? Number(f[k].integerValue ?? f[k].doubleValue ?? f[k].stringValue) || 0 : 0);
  return {
    id: doc.name.split("/").pop(),
    no: num("no") || undefined,
    title: text("title"),
    summary: text("summary"),
    content: text("content"),
    author: text("author"),
    authorEmail: text("authorEmail"),
    date: text("date"),
    views: num("views"),
    createdAt: (f.createdAt && f.createdAt.timestampValue) || "",
  };
}

async function loadPosts() {
  const posts = [];
  let token = "";
  do {
    const r = await fetch(`${FIRESTORE}?pageSize=100${token && `&pageToken=${encodeURIComponent(token)}`}`, { signal: AbortSignal.timeout(6000) });
    if (!r.ok) throw new Error(`Firestore ${r.status}`);
    const data = await r.json();
    posts.push(...(data.documents || []).map(readDoc));
    token = data.nextPageToken || "";
  } while (token);
  return posts.filter((p) => p.title).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

// index.html belongs to the deployment that is answering, so it never changes while this instance lives
let shell;
async function loadShell(req) {
  if (shell) return shell;
  const headers = {};
  // Preview deployments are behind a login: pass the visitor's own access along
  if (req.headers.cookie) headers.cookie = req.headers.cookie;
  const r = await fetch(`https://${req.headers.host}/index.html`, { headers, redirect: "manual", signal: AbortSignal.timeout(6000) });
  const html = r.ok ? await r.text() : "";
  if (!html.includes('<div id="root"></div>')) throw new Error(`index.html ${r.status}`);
  shell = html;
  return shell;
}

// Keep only plain text tags. The stored bodies hold unbalanced <div>s that would otherwise break the page around them.
const KEEP = new Set("p br h2 h3 h4 ul ol li strong b em i u sup sub blockquote table thead tbody tr th td a".split(" "));
function plainHtml(content) {
  return content
    .replace(/^\s*<h2>[\s\S]*?<\/h2>/, "")
    .replace(/<(script|style|title|textarea|iframe|svg)\b[\s\S]*?<\/\1\s*>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<(\/?)([a-z][a-z0-9]*)\b((?:"[^"]*"|'[^']*'|[^'">])*)>/gi, (m, close, name, attrs) => {
      const tag = name.toLowerCase();
      if (!KEEP.has(tag)) return " ";
      if (tag === "a" && !close) {
        const href = attrs.match(/\bhref\s*=\s*(?:"(https?:[^"]*)"|'(https?:[^']*)')/i);
        return href ? `<a href="${(href[1] || href[2]).replace(/"/g, "&quot;")}">` : "<a>";
      }
      return `<${close}${tag}>`;
    });
}

function describe(post) {
  const s = post.summary.trim();
  if (s && s !== "Uploaded" && s !== post.title.trim()) return s;
  const text = plainHtml(post.content).replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
  return text.length > 150 ? `${text.slice(0, 150).trim()}…` : text || post.title;
}

function fill(html, { title, desc, url, type, body, head = "" }) {
  const set = (out, re, value) => out.replace(re, (m, before, after) => before + esc(value) + after);
  let out = html.replace(/<title>[\s\S]*?<\/title>/, () => `<title>${esc(title)}</title>`);
  out = set(out, /(<meta name="description" content=")[^"]*(")/, desc);
  out = set(out, /(<meta property="og:title" content=")[^"]*(")/, title);
  out = set(out, /(<meta property="og:description" content=")[^"]*(")/, desc);
  out = set(out, /(<meta property="og:type" content=")[^"]*(")/, type);
  out = set(out, /(<meta property="og:url" content=")[^"]*(")/, url);
  out = set(out, /(<meta name="twitter:title" content=")[^"]*(")/, title);
  out = set(out, /(<meta name="twitter:description" content=")[^"]*(")/, desc);
  out = out.replace("</head>", () => `<link rel="canonical" href="${esc(url)}"/>${head}</head>`);
  // React replaces what is inside #root as soon as it starts
  return out.replace('<div id="root"></div>', () => `<div id="root">${body}</div>`);
}

function postPage(html, post) {
  const url = urlOf(post);
  const desc = describe(post);
  const ld = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: desc,
    url,
    mainEntityOfPage: url,
    inLanguage: "ko",
    ...(isDate(post.date) && { datePublished: `${post.date}T00:00:00+09:00` }),
    ...(post.author && { author: { "@type": "Person", name: post.author, jobTitle: "변리사", worksFor: { "@type": "LegalService", name: FIRM }, url: `${SITE}/team` } }),
    publisher: { "@type": "Organization", name: FIRM, alternateName: "Zenith Patent & Law Firm", url: `${SITE}/` },
  };
  const body = `<div class="z-site"><main><article class="z-article"><a href="/insights">인사이트</a><h1>${esc(post.title)}</h1>`
    + `<div class="z-article-meta"><span>${esc(post.author)}</span><span>${esc(post.date)}</span></div>`
    + `<div class="z-prose" lang="ko">${plainHtml(post.content)}</div><p><a href="/">${FIRM}</a></p></article></main></div>`;
  const head = `<script type="application/ld+json">${json(ld)}</script><script type="application/json" id="zenith-post">${json(post)}</script>`;
  return fill(html, { title: `${post.title} | ${FIRM}`, desc, url, type: "article", body, head });
}

function listPage(html, posts) {
  const rows = posts.map((p) => `<a class="z-post" href="${esc(new URL(urlOf(p)).pathname)}"><time>${esc(p.date)}</time><div><h3>${esc(p.title)}</h3><p>${esc(describe(p))}</p></div><span class="z-post-by">${esc(p.author)}</span></a>`).join("");
  return fill(html, {
    title: `인사이트 | ${FIRM} | Zenith Patent & Law Firm`,
    desc: `${FIRM} 변리사들이 특허와 상표 실무에 필요한 국내외 판례와 제도 소식을 전합니다.`,
    url: `${SITE}/insights`,
    type: "website",
    body: `<div class="z-site"><main><section class="z-page"><div class="z-wrap"><h1>인사이트</h1><div class="z-posts large">${rows}</div></div></section></main></div>`,
  });
}

function sitemap(posts) {
  const newest = posts.map((p) => p.date).filter(isDate).sort().pop();
  const row = (loc, date) => `  <url><loc>${esc(loc)}</loc>${isDate(date) ? `<lastmod>${date}</lastmod>` : ""}</url>`;
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[
    ...TABS.map((t) => row(SITE + t, t === "/insights" ? newest : "")),
    ...posts.map((p) => row(urlOf(p), p.date)),
  ].join("\n")}\n</urlset>\n`;
}

module.exports = async function handler(req, res) {
  const query = new URL(req.url, SITE).searchParams;
  const param = (k) => String((req.query && req.query[k]) || query.get(k) || "");
  const send = (status, type, cache, body) => {
    res.statusCode = status;
    res.setHeader("Content-Type", `${type}; charset=utf-8`);
    res.setHeader("Cache-Control", cache);
    res.end(body);
  };
  const FRESH = "public, max-age=0, s-maxage=300, stale-while-revalidate=86400";
  const HTML = "text/html";

  const posts = await loadPosts().catch((e) => { console.error("insights:", e.message); return null; });
  if (param("page") === "sitemap") {
    // A sitemap without the posts would tell search engines that they are gone
    return posts ? send(200, "application/xml", FRESH, sitemap(posts)) : send(503, "text/plain", "no-store", "Try again later");
  }

  let html;
  try { html = await loadShell(req); } catch (e) {
    console.error("insights:", e.message);
    res.setHeader("Retry-After", "60");
    return send(503, HTML, "no-store", `<!doctype html><html lang="ko"><meta charset="utf-8"><title>${FIRM}</title><p>잠시 후 다시 열어 주세요. <a href="/">${FIRM} 홈페이지</a></p></html>`);
  }
  if (!posts) return send(200, HTML, "no-store", html);

  const slug = param("slug");
  if (!slug) return send(200, HTML, FRESH, listPage(html, posts));
  const post = posts.find((p) => slugOf(p) === slug || p.id === slug);
  if (!post) return send(404, HTML, "no-store", html.replace(/(<meta name="robots" content=")[^"]*(")/, "$1noindex$2"));
  return send(200, HTML, FRESH, postPage(html, post));
};
module.exports.plainHtml = plainHtml;
