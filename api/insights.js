// 홈페이지 내용을 검색엔진이 읽을 수 있게 내보낸다. (Vercel 서버 함수, 연결은 vercel.json의 rewrites)
//   /insights            글 목록
//   /insights/번호       글 하나. 제목, 요약, 본문을 처음부터 담아 보낸다.
//   /team, /team/이름    구성원 목록과 소개. 글을 쓴 구성원의 소개만 검색에 올린다.
//   /services, /location 업무 분야, 오시는 길
//   /sitemap.xml, /rss.xml  홈페이지 주소 목록과 글 목록(네이버용). 새 글은 자동으로 들어간다.
// 화면은 그대로 src/App.jsx가 그린다. 글을 못 읽어 오면 원래 index.html을 그대로 보낸다.
const TEAM = require("../src/data/team.json");
const SERVICES = require("../src/data/services.json").ko;
const textTables = require("../src/textTables");
// 요약 칸을 비우고 올린 글의 요약
const SUMMARIES = require("../src/data/insight-summaries.json");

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
const ADDRESS = "서울특별시 관악구 남부순환로 1922, 청동빌딩 301호";
const MEMBERS = TEAM.flatMap((g) => g.members.map((m) => ({ ...m, team: g.groupKo })));
// src/App.jsx의 memberPath와 같아야 한다.
const memberPath = (m) => `/team/${m.nameEn.toLowerCase().replace(/[^a-z]+/g, "-")}`;
const memberNamed = (name) => MEMBERS.find((m) => m.name === name);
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

const noindex = (html) => html.replace(/(<meta name="robots" content=")[^"]*(")/, "$1noindex$2");

// Keep only plain text tags. The stored bodies hold unbalanced <div>s that would otherwise break the page around them.
const KEEP = new Set("p br h2 h3 h4 ul ol li strong b em i u sup sub blockquote table thead tbody tr th td a".split(" "));
function plainHtml(content) {
  return textTables(content)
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

// "[분류] 제목" -> 검색 결과에서 핵심어가 먼저 보이도록 분류를 뒤로 보낸다
function splitTitle(title) {
  const m = title.match(/^\s*\[([^\]]+)\]\s*(.+)$/s);
  return m ? { tag: m[1], text: m[2] } : { tag: "", text: title };
}

const oneLine = (s) => s.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
function describe(post) {
  const s = post.summary.trim();
  if (s && s !== "Uploaded" && s !== post.title.trim()) return s;
  if (SUMMARIES[post.id]) return SUMMARIES[post.id];
  let text = oneLine(plainHtml(post.content)).replace(/^#+\s*/, "");
  // Some bodies repeat the title and open with a "1. 들어가며" heading: neither says what the post is about
  const title = oneLine(esc(post.title));
  if (text.startsWith(title)) text = text.slice(title.length).trim();
  text = text.replace(/^#*\s*1\.\s*들어가며\s*/, "");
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

function person(m) {
  return {
    "@type": "Person",
    "@id": `${SITE}${memberPath(m)}#person`,
    name: m.name,
    alternateName: m.nameEn,
    jobTitle: m.role,
    url: SITE + memberPath(m),
    worksFor: { "@type": "LegalService", name: FIRM, alternateName: "제니스특허", url: `${SITE}/` },
  };
}

function postPage(html, post) {
  const url = urlOf(post);
  const desc = describe(post);
  const { tag, text } = splitTitle(post.title);
  const writer = memberNamed(post.author);
  const byline = writer ? `<a href="${memberPath(writer)}">${esc(post.author)}</a>` : esc(post.author);
  const ld = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    ...(tag && { articleSection: tag }),
    description: desc,
    url,
    mainEntityOfPage: url,
    inLanguage: "ko",
    ...(isDate(post.date) && { datePublished: `${post.date}T00:00:00+09:00` }),
    ...(post.author && { author: writer ? person(writer) : { "@type": "Person", name: post.author } }),
    publisher: { "@type": "Organization", name: FIRM, alternateName: ["제니스특허", "Zenith Patent & Law Firm"], url: `${SITE}/` },
  };
  const body = `<div class="z-site"><main><article class="z-article"><a href="/insights">인사이트</a><h1>${esc(post.title)}</h1>`
    + `<div class="z-article-meta"><span>${byline}</span><span>${esc(post.date)}</span></div>`
    + `<div class="z-prose" lang="ko">${plainHtml(post.content)}</div><p><a href="/">${FIRM}</a></p></article></main></div>`;
  const head = `<script type="application/ld+json">${json(ld)}</script><script type="application/json" id="zenith-post">${json(post)}</script>`;
  return fill(html, { title: `${text}${tag && ` | ${tag}`} | ${FIRM}`, desc, url, type: "article", body, head });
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

const list = (rows) => `<ul>${rows.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`;
const pageBody = (h1, inner) => `<div class="z-site"><main><article class="z-article"><h1>${esc(h1)}</h1><div class="z-prose">${inner}</div><p><a href="/">${FIRM}</a></p></article></main></div>`;

function memberPage(html, m, posts) {
  const mine = (posts || []).filter((p) => p.author === m.name);
  // "대표변리사 / 기술거래사" -> "공병욱 변리사", the way people search for a patent attorney
  const called = m.role.includes("변리사") ? `${m.name} 변리사` : m.name;
  const url = SITE + memberPath(m);
  const desc = `${FIRM} ${m.role.replace(/ \/ /g, ", ")} ${m.name}의 학력과 경력${mine.length ? ", 직접 쓴 특허 인사이트" : ""}입니다. ${m.edu[0]}, ${m.career[0]}.`;
  const ld = { "@context": "https://schema.org", "@type": "ProfilePage", url, inLanguage: "ko", mainEntity: { ...person(m), description: desc } };
  const body = pageBody(called, `<p>${FIRM} ${esc(m.role)}<br>${esc(m.nameEn)}</p><h2>학력</h2>${list(m.edu)}<h2>경력</h2>${list(m.career)}`
    + (mine.length ? `<h2>작성한 인사이트</h2><ul>${mine.map((p) => `<li><a href="${esc(new URL(urlOf(p)).pathname)}">${esc(p.title)}</a></li>`).join("")}</ul>` : "")
    + `<p><a href="/team">구성원 전체 보기</a></p>`);
  const page = fill(html, { title: `${called} | ${FIRM}`, desc, url, type: "profile", body, head: `<script type="application/ld+json">${json(ld)}</script>` });
  return mine.length || !posts ? page : noindex(page);
}

function tabPage(html, tab, posts) {
  const writers = new Set((posts || []).map((p) => p.author));
  const page = {
    team: {
      title: "구성원",
      desc: `${FIRM}의 변리사와 연구원을 소개합니다. ${MEMBERS.filter((m) => m.role.includes("변리사")).map((m) => m.name).join(", ")} 변리사가 함께합니다.`,
      inner: () => TEAM.map((g) => `<h2>${esc(g.groupKo)}</h2>` + g.members.map((m) =>
        `<h3>${writers.has(m.name) ? `<a href="${memberPath(m)}">${esc(m.name)}</a>` : esc(m.name)}</h3><p>${esc(m.role)}</p>${list(m.edu)}`).join("")).join(""),
    },
    services: {
      title: "업무 분야",
      desc: "특허, 상표, 디자인의 출원부터 분쟁과 기술이전까지 맡습니다. 선행기술 조사, FTO 분석, 무효심판, PCT 해외 출원, 기술이전 계약을 진행합니다.",
      inner: () => SERVICES.map((s) => `<h2>${esc(s.name)}</h2><p>${esc(s.lead)}</p>` + s.items.map(([name, text]) => `<h3>${esc(name)}</h3><p>${esc(text)}</p>`).join("")).join(""),
    },
    location: {
      title: "오시는 길",
      desc: `${FIRM}, ${ADDRESS}, 02-888-3066`,
      inner: () => `<p>${ADDRESS}</p><p>전화 02-888-3066<br>이메일 zenith@ipzenith.com</p>`,
    },
  }[tab];
  return fill(html, { title: `${page.title} | ${FIRM}`, desc: page.desc, url: `${SITE}/${tab}`, type: "website", body: pageBody(page.title, page.inner()) });
}

// 네이버 서치어드바이저에 제출하는 RSS. 최근 글의 본문을 담는다.
function rss(posts) {
  const item = (p) => `<item><title>${esc(p.title)}</title><link>${esc(urlOf(p))}</link><guid>${esc(urlOf(p))}</guid>`
    + `<description>${esc(plainHtml(p.content))}</description><dc:creator>${esc(p.author)}</dc:creator>`
    + `${isDate(p.date) ? `<pubDate>${new Date(`${p.date}T00:00:00+09:00`).toUTCString()}</pubDate>` : ""}</item>`;
  // XML 1.0 allows no control characters
  return `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/"><channel><title>${FIRM} 인사이트</title><link>${SITE}/insights</link>`
    + `<description>${FIRM} 변리사들이 쓴 특허와 상표 실무 글</description><language>ko</language>${posts.slice(0, 30).map(item).join("")}</channel></rss>\n`.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "");
}

function sitemap(posts) {
  const newest = posts.map((p) => p.date).filter(isDate).sort().pop();
  const row = (loc, date) => `  <url><loc>${esc(loc)}</loc>${isDate(date) ? `<lastmod>${date}</lastmod>` : ""}</url>`;
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[
    ...TABS.map((t) => row(SITE + t, t === "/insights" ? newest : "")),
    ...MEMBERS.map((m) => [m, posts.filter((p) => p.author === m.name).map((p) => p.date).filter(isDate).sort().pop()])
      .filter(([m]) => posts.some((p) => p.author === m.name)).map(([m, date]) => row(SITE + memberPath(m), date)),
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
  const page = param("page");
  if (page === "sitemap" || page === "rss") {
    // A list without the posts would tell search engines that they are gone
    return posts ? send(200, "application/xml", FRESH, page === "rss" ? rss(posts) : sitemap(posts)) : send(503, "text/plain", "no-store", "Try again later");
  }

  let html;
  try { html = await loadShell(req); } catch (e) {
    console.error("insights:", e.message);
    res.setHeader("Retry-After", "60");
    return send(503, HTML, "no-store", `<!doctype html><html lang="ko"><meta charset="utf-8"><title>${FIRM}</title><p>잠시 후 다시 열어 주세요. <a href="/">${FIRM} 홈페이지</a></p></html>`);
  }
  const slug = param("slug");
  const notFound = () => send(404, HTML, "no-store", noindex(html));
  if (page === "member") {
    const m = MEMBERS.find((x) => memberPath(x) === `/team/${slug}`);
    return m ? send(200, HTML, posts ? FRESH : "no-store", memberPage(html, m, posts)) : notFound();
  }
  if (["team", "services", "location"].includes(page)) return send(200, HTML, posts ? FRESH : "no-store", tabPage(html, page, posts));
  if (!posts) return send(200, HTML, "no-store", html);

  if (!slug) return send(200, HTML, FRESH, listPage(html, posts));
  const post = posts.find((p) => slugOf(p) === slug || p.id === slug);
  if (!post) return notFound();
  return send(200, HTML, FRESH, postPage(html, post));
};
module.exports.plainHtml = plainHtml;
