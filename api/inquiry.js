// 문의하기: 방문자가 쓴 내용을 사무소 메일로 보낸다. (Vercel 서버 함수, 주소는 /api/inquiry)
// 메일 계정은 코드에 적지 않고 Vercel 환경 변수에서 읽는다.
//   INQUIRY_SMTP_USER  보내는 메일 주소
//   INQUIRY_SMTP_PASS  그 메일의 비밀번호
//   INQUIRY_SMTP_HOST, INQUIRY_SMTP_PORT  생략하면 하이웍스
// 하이웍스에서 그 계정의 메일 > 환경설정 > 기본 설정의 POP3/SMTP가 "사용함"이어야 한다.
// 환경 변수를 바꾸면 다시 배포해야 적용된다. 메일은 서울(icn1)에서 보낸다 (vercel.json).
const nodemailer = require("nodemailer");

const TO = ["zenith@ipzenith.com", "bwkong@ipzenith.com"];
const LIMITS = { from: 200, subject: 200, message: 10000 };
const EMAIL = /^[^\s@<>(),;:"\\[\]]+@[^\s@<>(),;:"\\[\]]+\.[^\s@<>(),;:"\\[\]]+$/;

// Best effort only: each warm instance keeps its own counter.
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const recent = new Map();
function tooMany(ip) {
  const now = Date.now();
  for (const [key, times] of recent) {
    if (now - times[times.length - 1] > WINDOW_MS) recent.delete(key);
  }
  const times = (recent.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  if (times.length >= MAX_PER_WINDOW) return true;
  recent.set(ip, [...times, now]);
  return false;
}

function sameSite(req) {
  try {
    return new URL(req.headers.origin).host === req.headers.host;
  } catch {
    return false;
  }
}

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false, error: "method" });
  }
  if (!sameSite(req)) return res.status(403).json({ ok: false, error: "origin" });

  let data;
  try {
    data = req.body;
  } catch {
    data = null;
  }
  if (!data || typeof data !== "object") return res.status(400).json({ ok: false, error: "invalid" });

  // Hidden field that people never see; only automated senders fill it in.
  if (data.website) return res.status(200).json({ ok: true });

  const text = (key) => (typeof data[key] === "string" ? data[key].trim() : "");
  const from = text("from");
  const subject = text("subject").replace(/\s+/g, " ");
  const message = text("message");
  const tooLong = from.length > LIMITS.from || subject.length > LIMITS.subject || message.length > LIMITS.message;
  if (!EMAIL.test(from) || !subject || !message || tooLong) {
    return res.status(400).json({ ok: false, error: "invalid" });
  }

  const user = process.env.INQUIRY_SMTP_USER;
  const pass = process.env.INQUIRY_SMTP_PASS;
  if (!user || !pass) return res.status(503).json({ ok: false, error: "not_configured" });

  const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "unknown";
  if (tooMany(ip)) return res.status(429).json({ ok: false, error: "too_many" });

  const port = Number(process.env.INQUIRY_SMTP_PORT) || 465;
  const transport = nodemailer.createTransport({
    host: process.env.INQUIRY_SMTP_HOST || "smtps.hiworks.com",
    port,
    secure: port === 465,
    requireTLS: port !== 465,
    auth: { user, pass },
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 8000,
  });
  try {
    await transport.sendMail({
      from: { name: "제니스 홈페이지 문의", address: user },
      to: TO,
      replyTo: from,
      subject: `[홈페이지 문의] ${subject}`,
      text: `보낸 분: ${from}\n제목: ${subject}\n\n${message}\n\n---\n홈페이지 문의하기에서 보낸 메일입니다. 답장하면 위의 보낸 분에게 전달됩니다.`,
    });
    return res.status(200).json({ ok: true });
  } catch (e) {
    // Never log the visitor's message or address.
    const code = [e.code, e.responseCode].filter(Boolean).join("-") || "UNKNOWN";
    console.error("inquiry mail failed", code, e.command || "", process.env.VERCEL_REGION || "");
    return res.status(502).json({ ok: false, error: "send_failed", code });
  }
};
