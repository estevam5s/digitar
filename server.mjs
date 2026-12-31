// Teclado Vivo: treino de digitação. Servidor sem dependências (Node 24 + node:sqlite).
// Serve o app estático de /public e uma API pequena para contas, resultados, perfil e ranking.
import http from "node:http";
import { readFileSync, existsSync, statSync, mkdirSync } from "node:fs";
import { join, extname, normalize } from "node:path";
import { gzipSync } from "node:zlib";
import { randomBytes, scryptSync, timingSafeEqual, createHash } from "node:crypto";
import { DatabaseSync } from "node:sqlite";

const PORT = Number(process.env.PORT || 3000);
const DATA = process.env.DATA_DIR || "/data";
const PUB = join(import.meta.dirname, "public");
mkdirSync(DATA, { recursive: true });

const db = new DatabaseSync(join(DATA, "digitar.db"));
db.exec(`
  pragma journal_mode = wal;
  pragma foreign_keys = on;
  create table if not exists usuarios (
    id integer primary key, usuario text unique not null collate nocase, senha text not null,
    bio text default '', teclado text default '', criado_em text not null default (datetime('now')),
    testes_iniciados integer not null default 0, segundos_digitando real not null default 0
  );
  create table if not exists sessoes (
    hash text primary key, usuario_id integer not null references usuarios(id) on delete cascade,
    criado_em text not null default (datetime('now')), expira_em text not null
  );
  create table if not exists resultados (
    id integer primary key, usuario_id integer not null references usuarios(id) on delete cascade,
    modo text not null, valor integer not null, idioma text not null, pontuacao integer not null, numeros integer not null,
    wpm real not null, bruto real not null, precisao real not null, consistencia real not null,
    corretos integer not null, errados integer not null, extras integer not null, perdidos integer not null,
    duracao real not null, criado_em text not null default (datetime('now'))
  );
  create index if not exists resultados_rank on resultados (modo, valor, idioma, wpm desc);
  create index if not exists resultados_user on resultados (usuario_id, criado_em desc);
`);

/* ------------------------------ utilidades ------------------------------ */
const sha = (s) => createHash("sha256").update(s).digest("hex");
function hashSenha(senha) { const sal = randomBytes(16); return `${sal.toString("hex")}:${scryptSync(senha, sal, 64).toString("hex")}`; }
function confereSenha(senha, guardada) {
  const [sal, h] = String(guardada).split(":"); if (!sal || !h) return false;
  const calc = scryptSync(senha, Buffer.from(sal, "hex"), 64); const ref = Buffer.from(h, "hex");
  return calc.length === ref.length && timingSafeEqual(calc, ref);
}
const cookies = (req) => Object.fromEntries((req.headers.cookie || "").split(/;\s*/).filter(Boolean).map((c) => { const i = c.indexOf("="); return [c.slice(0, i), decodeURIComponent(c.slice(i + 1))]; }));
function usuarioDa(req) {
  const t = cookies(req).tv_sessao; if (!t || t.length < 20) return null;
  return db.prepare(`select u.id, u.usuario from sessoes s join usuarios u on u.id = s.usuario_id where s.hash = ? and s.expira_em > datetime('now')`).get(sha(t)) || null;
}
function novaSessao(res, uid) {
  const t = randomBytes(32).toString("base64url");
  db.prepare(`insert into sessoes (hash, usuario_id, expira_em) values (?, ?, datetime('now', '+60 days'))`).run(sha(t), uid);
  res.setHeader("Set-Cookie", `tv_sessao=${t}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${60 * 86400}`);
}

// limite por IP (janela deslizante simples em memória)
const janelas = new Map();
function limite(ip, chave, max, ms) {
  const k = `${chave}:${ip}`, agora = Date.now(); const l = (janelas.get(k) || []).filter((t) => agora - t < ms);
  if (l.length >= max) return false; l.push(agora); janelas.set(k, l); return true;
}
setInterval(() => { const a = Date.now(); for (const [k, l] of janelas) if (!l.some((t) => a - t < 3600_000)) janelas.delete(k); }, 600_000).unref();

const HEADERS = {
  "X-Content-Type-Options": "nosniff", "Referrer-Policy": "strict-origin-when-cross-origin", "X-Frame-Options": "DENY",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  "Content-Security-Policy": "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
};
const json = (res, code, body) => { res.writeHead(code, { ...HEADERS, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }); res.end(JSON.stringify(body)); };
async function corpo(req, max = 20_000) { let s = ""; for await (const c of req) { s += c; if (s.length > max) throw new Error("grande"); } return s ? JSON.parse(s) : {}; }
const ipDe = (req) => String(req.headers["x-forwarded-for"] || req.socket.remoteAddress || "").split(",")[0].trim();

const MODOS = { tempo: [15, 30, 60, 120], palavras: [10, 25, 50, 100], citacao: [0], codigo: [0], zen: [0], treino: [0], licao: [1, 2, 3, 4, 5, 6, 7, 8], personalizado: [0] };
const IDIOMAS = new Set(["pt", "en"]);
const num = (v, min, max) => { const n = Number(v); if (!Number.isFinite(n) || n < min || n > max) throw new Error("valor fora do intervalo"); return n; };

function perfil(usuario) {
  const u = db.prepare(`select id, usuario, bio, teclado, criado_em, testes_iniciados, segundos_digitando from usuarios where usuario = ?`).get(usuario);
  if (!u) return null;
  const completos = db.prepare(`select count(*) n, coalesce(sum(corretos), 0) c from resultados where usuario_id = ?`).get(u.id);
  const melhores = {};
  for (const [modo, vals] of [["tempo", MODOS.tempo], ["palavras", MODOS.palavras]]) for (const v of vals) {
    melhores[`${modo}-${v}`] = db.prepare(`select wpm, precisao, idioma, criado_em from resultados where usuario_id = ? and modo = ? and valor = ? order by wpm desc limit 1`).get(u.id, modo, v) || null;
  }
  const recentes = db.prepare(`select modo, valor, idioma, wpm, bruto, precisao, consistencia, duracao, pontuacao, numeros, criado_em from resultados where usuario_id = ? order by id desc limit 30`).all(u.id);
  const media10 = db.prepare(`select avg(wpm) w, avg(precisao) p from (select wpm, precisao from resultados where usuario_id = ? order by id desc limit 10)`).get(u.id);
  const xp = Math.round(completos.c / 5 + completos.n * 10);
  return { usuario: u.usuario, bio: u.bio, teclado: u.teclado, criado_em: u.criado_em, testes_iniciados: u.testes_iniciados, testes_completos: completos.n,
    segundos_digitando: Math.round(u.segundos_digitando), xp, melhores, recentes, media10: { wpm: media10.w ? +media10.w.toFixed(1) : null, precisao: media10.p ? +media10.p.toFixed(1) : null } };
}

/* ------------------------------ API ------------------------------ */
async function api(req, res, p) {
  const ip = ipDe(req);
  if (p === "/api/eu" && req.method === "GET") { const u = usuarioDa(req); return json(res, 200, { usuario: u?.usuario || null }); }

  if ((p === "/api/conta/criar" || p === "/api/conta/entrar") && req.method === "POST") {
    if (!limite(ip, "conta", 10, 15 * 60_000)) return json(res, 429, { erro: "Muitas tentativas. Espere alguns minutos." });
    const b = await corpo(req); const usuario = String(b.usuario || "").trim(), senha = String(b.senha || "");
    if (p.endsWith("criar")) {
      if (!/^[a-zA-Z0-9_.-]{3,24}$/.test(usuario)) return json(res, 400, { erro: "Use de 3 a 24 letras, números, ponto, traço ou sublinhado." });
      if (senha.length < 8 || senha.length > 128) return json(res, 400, { erro: "A senha precisa ter pelo menos 8 caracteres." });
      if (db.prepare(`select 1 from usuarios where usuario = ?`).get(usuario)) return json(res, 409, { erro: "Esse nome já está em uso." });
      const r = db.prepare(`insert into usuarios (usuario, senha) values (?, ?)`).run(usuario, hashSenha(senha));
      novaSessao(res, Number(r.lastInsertRowid)); return json(res, 201, { usuario });
    }
    const u = db.prepare(`select id, usuario, senha from usuarios where usuario = ?`).get(usuario);
    if (!u || !confereSenha(senha, u.senha)) return json(res, 401, { erro: "Usuário ou senha incorretos." });
    novaSessao(res, u.id); return json(res, 200, { usuario: u.usuario });
  }
  if (p === "/api/conta/sair" && req.method === "POST") {
    const t = cookies(req).tv_sessao; if (t) db.prepare(`delete from sessoes where hash = ?`).run(sha(t));
    res.setHeader("Set-Cookie", "tv_sessao=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0"); return json(res, 200, { ok: true });
  }
  if (p === "/api/conta" && req.method === "PATCH") {
    const u = usuarioDa(req); if (!u) return json(res, 401, { erro: "Entre na sua conta." });
    const b = await corpo(req);
    db.prepare(`update usuarios set bio = ?, teclado = ? where id = ?`).run(String(b.bio || "").slice(0, 200), String(b.teclado || "").slice(0, 200), u.id);
    return json(res, 200, { ok: true });
  }

  // conta um teste iniciado (para "testes iniciados" do perfil)
  if (p === "/api/iniciado" && req.method === "POST") {
    const u = usuarioDa(req); if (u && limite(ip, "ini", 120, 60_000)) db.prepare(`update usuarios set testes_iniciados = testes_iniciados + 1 where id = ?`).run(u.id);
    return json(res, 200, { ok: true });
  }

  if (p === "/api/resultados" && req.method === "POST") {
    const u = usuarioDa(req); if (!u) return json(res, 401, { erro: "Entre na sua conta para salvar o resultado." });
    if (!limite(ip, "res", 40, 60_000)) return json(res, 429, { erro: "Devagar." });
    const b = await corpo(req);
    try {
      const modo = String(b.modo); if (!(modo in MODOS)) throw new Error("modo inválido");
      const valor = num(b.valor, 0, 1000); if (!MODOS[modo].includes(valor) && !["zen", "personalizado", "citacao", "codigo"].includes(modo)) throw new Error("valor inválido");
      const idioma = String(b.idioma); if (!IDIOMAS.has(idioma)) throw new Error("idioma inválido");
      const wpm = num(b.wpm, 0, 320), bruto = num(b.bruto, 0, 400), precisao = num(b.precisao, 0, 100), consistencia = num(b.consistencia, 0, 100);
      const corretos = num(b.corretos, 0, 20000), errados = num(b.errados, 0, 20000), extras = num(b.extras, 0, 20000), perdidos = num(b.perdidos, 0, 20000);
      const duracao = num(b.duracao, 1, 7200);
      // coerência: wpm informado tem de bater com caracteres corretos e duração
      const calc = (corretos / 5) / (duracao / 60); if (Math.abs(calc - wpm) > Math.max(3, wpm * 0.08)) throw new Error("resultado incoerente");
      if (modo === "tempo" && Math.abs(duracao - valor) > 1.5) throw new Error("duração incoerente");
      db.prepare(`insert into resultados (usuario_id, modo, valor, idioma, pontuacao, numeros, wpm, bruto, precisao, consistencia, corretos, errados, extras, perdidos, duracao) values (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
        .run(u.id, modo, valor, idioma, b.pontuacao ? 1 : 0, b.numeros ? 1 : 0, wpm, bruto, precisao, consistencia, corretos, errados, extras, perdidos, duracao);
      db.prepare(`update usuarios set segundos_digitando = segundos_digitando + ? where id = ?`).run(duracao, u.id);
      const melhor = db.prepare(`select max(wpm) m from resultados where usuario_id = ? and modo = ? and valor = ? and idioma = ?`).get(u.id, modo, valor, idioma).m;
      return json(res, 201, { ok: true, recorde: melhor === wpm });
    } catch (e) { return json(res, 400, { erro: e.message }); }
  }

  let m = /^\/api\/perfil\/([a-zA-Z0-9_.-]{3,24})$/.exec(p);
  if (m && req.method === "GET") { const pf = perfil(m[1]); return pf ? json(res, 200, pf) : json(res, 404, { erro: "Perfil não encontrado." }); }

  if (p === "/api/ranking" && req.method === "GET") {
    const q = new URL(req.url, "http://x").searchParams;
    const modo = q.get("modo") === "palavras" ? "palavras" : "tempo", valor = Number(q.get("valor") || (modo === "tempo" ? 60 : 25)), idioma = IDIOMAS.has(q.get("idioma")) ? q.get("idioma") : "pt";
    const periodo = q.get("periodo") === "dia" ? "and r.criado_em >= datetime('now', '-1 day')" : q.get("periodo") === "semana" ? "and r.criado_em >= datetime('now', '-7 days')" : "";
    const linhas = db.prepare(`select u.usuario, max(r.wpm) wpm, r.precisao, r.bruto, r.criado_em from resultados r join usuarios u on u.id = r.usuario_id
      where r.modo = ? and r.valor = ? and r.idioma = ? ${periodo} group by r.usuario_id order by wpm desc limit 50`).all(modo, valor, idioma);
    return json(res, 200, { modo, valor, idioma, linhas });
  }
  return json(res, 404, { erro: "não encontrado" });
}

/* ------------------------------ estáticos ------------------------------ */
const TIPOS = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".ico": "image/x-icon", ".json": "application/json", ".webmanifest": "application/manifest+json", ".txt": "text/plain; charset=utf-8" };
const cache = new Map();
function estatico(req, res, p) {
  let f = normalize(join(PUB, p === "/" ? "index.html" : p)); if (!f.startsWith(PUB)) f = join(PUB, "index.html");
  if (!existsSync(f) || statSync(f).isDirectory()) f = join(PUB, "index.html"); // rotas do app (/perfil/x, /ranking) caem no index
  const ext = extname(f); let buf = cache.get(f); if (!buf) { buf = readFileSync(f); if (process.env.NODE_ENV === "production") cache.set(f, buf); }
  // texto vai comprimido: o teclado em 3D cai de 593 KB para 157 KB
  const zip = /\bgzip\b/.test(req.headers["accept-encoding"] || "") && [".html", ".js", ".css", ".svg"].includes(ext); let corpoFinal = buf;
  if (zip) { corpoFinal = cache.get(f + "|gz") || gzipSync(buf); if (process.env.NODE_ENV === "production") cache.set(f + "|gz", corpoFinal); }
  const marca = `"${createHash("sha1").update(buf).digest("base64url").slice(0, 16)}"`; if (req.headers["if-none-match"] === marca) { res.writeHead(304, { ETag: marca }); return res.end(); }
  res.writeHead(200, { ...HEADERS, ETag: marca, Vary: "Accept-Encoding", ...(zip ? { "Content-Encoding": "gzip" } : {}), "Content-Type": TIPOS[ext] || "application/octet-stream", "Cache-Control": [".html", ".js", ".css"].includes(ext) ? "no-cache" : "public, max-age=86400" });
  res.end(req.method === "HEAD" ? undefined : corpoFinal);
}

http.createServer(async (req, res) => {
  // endereço malformado ("/%") lançava fora do try e derrubava o processo inteiro
  let p; try { p = decodeURIComponent(new URL(req.url, "http://x").pathname); } catch { return json(res, 400, { erro: "endereço inválido" }); }
  try {
    if (p === "/healthz") return json(res, 200, { ok: true });
    if (p.startsWith("/api/")) {
      if (req.method !== "GET" && req.headers.origin && new URL(req.headers.origin).host !== req.headers.host) return json(res, 403, { erro: "origem não permitida" });
      return await api(req, res, p);
    }
    if (req.method !== "GET" && req.method !== "HEAD") return json(res, 405, { erro: "método" });
    return estatico(req, res, p);
  } catch (e) { console.error(e); if (!res.headersSent) json(res, 500, { erro: "erro interno" }); }
}).listen(PORT, "0.0.0.0", () => console.log(`teclado vivo em :${PORT}`));
setInterval(() => db.prepare(`delete from sessoes where expira_em < datetime('now')`).run(), 3600_000).unref();
