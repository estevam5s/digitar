// Teclado Vivo: motor do teste de digitação, rotas e telas. Sem dependências.
import { PALAVRAS, CITACOES, CODIGO, PONTUACAO } from "./dados.js";
import { TECLADOS, DISPOSICOES, LICOES, DEDO, NOMES_DEDO, CORES_DEDO, passos } from "./teclados.js";
import { tocar } from "./som.js";

/* ============================== estado e ajustes ============================== */
const PADRAO = { modo: "tempo", tempo: 30, palavras: 25, idioma: "pt", pontuacao: false, numeros: false, tema: "nanquim", cursor: "linha",
  som: false, fonte: 30, cego: false, foco: true, aoVivo: "wpm", personalizado: "digite aqui o seu próprio texto para treinar",
  licao: 1, teclado: "keychron", disposicao: "auto", teclado3d: true, luz: "reativa", dica: "proxima", fantasma: false, pararErro: false, volume: 60, meta: 10 };
const cfg = { ...PADRAO, ...JSON.parse(localStorage.getItem("tv-ajustes") || "{}") };
const salvarCfg = () => localStorage.setItem("tv-ajustes", JSON.stringify(cfg));
const TEMAS = { nanquim: ["#15171c", "#ff7a45", "#e9e6dd"], papel: ["#efe9dd", "#c2410c", "#2b2620"], musgo: ["#141a16", "#9bd36a", "#dfe8dc"], mar: ["#0f1a24", "#56c2e6", "#dbe7f0"], ameixa: ["#1a1420", "#e9a6ff", "#ece2f1"], giz: ["#262a27", "#f2d35b", "#f2f4ee"], contraste: ["#000000", "#ffd400", "#ffffff"] };
const NOMES_MODO = { tempo: "tempo", palavras: "palavras", citacao: "citação", zen: "zen", codigo: "código", treino: "pontos fracos", licao: "lição", personalizado: "personalizado" };
const COM_LISTA = ["tempo", "palavras"]; // modos que aceitam pontuação e números
let eu = null; // usuário logado
const $ = (s, r = document) => r.querySelector(s);
const h = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
function aplicarTema() { queueMicrotask(() => tec?.mudar(opcoesTec())); document.documentElement.dataset.tema = cfg.tema; document.documentElement.style.setProperty("--fonte", cfg.fonte + "px"); }
function aviso(msg) { const a = $("#aviso"); a.textContent = msg; a.classList.add("ver"); clearTimeout(aviso.t); aviso.t = setTimeout(() => a.classList.remove("ver"), 2200); }
async function api(caminho, opts = {}) {
  const r = await fetch(caminho, { method: opts.method || "GET", headers: opts.body ? { "Content-Type": "application/json" } : {}, body: opts.body ? JSON.stringify(opts.body) : undefined, credentials: "same-origin" });
  const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.erro || `erro ${r.status}`); return d;
}
aplicarTema();

/* ============================== som ============================== */
const clique = (erro, solta) => { if (cfg.som) tocar(TECLADOS[cfg.teclado]?.som || "tatil", cfg.volume / 100, erro, solta); };

/* ============================== memória das teclas ============================== */
// por letra: { n: vezes, e: erros, ms: soma do tempo, t: quantos tempos }. Fica só neste navegador.
const lerJson = (k, pad) => { try { return JSON.parse(localStorage.getItem(k)) ?? pad; } catch { return pad; } };
const memoria = lerJson("tv-teclas", {});
let ultimaTecla = 0;
function anotarTecla(ch, certo) {
  const k = ch.toLowerCase(), agora = performance.now(), m = (memoria[k] ||= { n: 0, e: 0, ms: 0, t: 0 }), d = agora - ultimaTecla; ultimaTecla = agora;
  m.n++; if (!certo) m.e++; if (certo && d > 20 && d < 1500) { m.ms += d; m.t++; }
  // o que é antigo pesa menos: assim a letra que melhorou sai da lista
  if (m.n > 400) for (const q of ["n", "e", "ms", "t"]) m[q] = Math.round(m[q] / 2);
  const x = (T.porTecla[k] ||= { n: 0, e: 0 }); x.n++; if (!certo) x.e++;
}
/** Letras em ordem de dificuldade, com o peso do erro e da lentidão. Só entra quem apareceu o bastante. */
function fracas(max = 5) {
  const l = Object.entries(memoria).filter(([k, m]) => m.n >= 8 && /[\p{L}\d]/u.test(k)); if (!l.length) return [];
  const medio = l.reduce((s, [, m]) => s + (m.t ? m.ms / m.t : 0), 0) / l.length || 1;
  return l.map(([k, m]) => ({ k, erro: m.e / m.n, ms: m.t ? m.ms / m.t : medio, peso: (m.e / m.n) * 4 + Math.max(0, (m.t ? m.ms / m.t : medio) / medio - 1) })).filter((x) => x.peso > 0.08).sort((a, b) => b.peso - a.peso).slice(0, max);
}

/* ============================== geração do texto ============================== */
const sorteia = (l) => l[Math.floor(Math.random() * l.length)];
const simples = (w) => w.normalize("NFC").toLowerCase();
function palavraTreino(anterior) {
  const alvo = gerarTexto.fracas; if (!alvo?.length) return null; let melhor = null, nota = -1;
  for (let i = 0; i < 14; i++) { const p = sorteia(PALAVRAS[cfg.idioma]); if (p === anterior) continue; const v = [...simples(p)].filter((c) => alvo.includes(c)).length / Math.sqrt(p.length) + Math.random() * 0.25; if (v > nota) { nota = v; melhor = p; } }
  return melhor;
}
function palavraLicao(anterior) {
  const l = LICOES[cfg.licao - 1] || LICOES[0], cj = new Set(l.letras);
  if (l.numeros) return Array.from({ length: 2 + Math.floor(Math.random() * 3) }, () => sorteia(l.letras)).join("");
  palavraLicao.k !== l.id && (palavraLicao.k = l.id, palavraLicao.l = PALAVRAS.pt.filter((w) => w.length > 1 && [...w].every((c) => cj.has(c)) && (!l.so || [...w].some((c) => l.so.includes(c)))));
  const reais = palavraLicao.l; if (reais.length > 12 || (reais.length > 3 && Math.random() < 0.4)) { let p; do p = sorteia(reais); while (p === anterior); return p; }
  return Array.from({ length: 3 + Math.floor(Math.random() * 3) }, () => sorteia(l.letras)).join("");
}
function palavraAleatoria(anterior) {
  if (cfg.modo === "licao") return palavraLicao(anterior);
  if (cfg.modo === "treino") { const t = palavraTreino(anterior); if (t) return t; }
  let p; do p = sorteia(PALAVRAS[cfg.idioma]); while (p === anterior);
  if (cfg.numeros && Math.random() < 0.12) return String(Math.floor(Math.random() * (Math.random() < 0.5 ? 100 : 10000)));
  if (cfg.pontuacao) {
    const r = Math.random();
    if (r < 0.1) p = p[0].toUpperCase() + p.slice(1);
    if (r > 0.86) p += sorteia(PONTUACAO);
    else if (r > 0.82) p = `"${p}"`;
    else if (r > 0.79) p = `(${p})`;
  }
  return p;
}
// cada item: { alvo, quebra?: bool, recuo?: n }
function gerarTexto() {
  const m = cfg.modo;
  if (m === "citacao") return sorteia(CITACOES[cfg.idioma]).split(" ").map((alvo) => ({ alvo }));
  if (m === "personalizado") return cfg.personalizado.trim().split(/\s+/).filter(Boolean).map((alvo) => ({ alvo }));
  if (m === "zen") return [];
  if (m === "codigo") {
    const itens = [];
    for (const linha of sorteia(CODIGO).split("\n")) {
      const recuo = linha.match(/^ */)[0].length, ps = linha.trim().split(/\s+/).filter(Boolean);
      if (!ps.length) { if (itens.length) itens[itens.length - 1].vazias = (itens[itens.length - 1].vazias || 0) + 1; continue; }
      ps.forEach((alvo, i) => itens.push({ alvo, recuo: i === 0 ? recuo : 0, quebra: i === ps.length - 1 }));
    }
    itens[itens.length - 1].quebra = false;
    return itens;
  }
  gerarTexto.fracas = m === "treino" ? fracas(5).map((x) => x.k) : null;
  const n = m === "palavras" ? cfg.palavras : m === "licao" || m === "treino" ? 30 : 80; const out = [];
  for (let i = 0; i < n; i++) out.push({ alvo: palavraAleatoria(out[i - 1]?.alvo) });
  return out;
}

/* ============================== motor do teste ============================== */
const T = { itens: [], digitado: [], atual: 0, inicio: 0, fim: 0, rodando: false, acabou: false, teclas: 0, teclasCertas: 0, amostras: [], errosSeg: [], timer: 0, ultimaLinha: 0, tabPressionado: 0, porTecla: {}, seguidas: 0, maiorSeguida: 0, fantasma: 0 };

function novoTeste(repetir = false) {
  clearInterval(T.timer);
  if (!repetir) T.itens = gerarTexto();
  Object.assign(T, { digitado: T.itens.map(() => ""), atual: 0, inicio: 0, fim: 0, rodando: false, acabou: false, teclas: 0, teclasCertas: 0, amostras: [], errosSeg: [], ultimaLinha: 0, errosNoSeg: 0, porTecla: {}, seguidas: 0, maiorSeguida: 0, fantasma: cfg.fantasma ? melhorLocal() : 0 });
  if (cfg.modo === "zen") T.digitado = [""], T.itens = [{ alvo: "" }];
  desenharTeste();
}

const valorDo = () => (cfg.modo === "tempo" ? cfg.tempo : cfg.modo === "palavras" ? cfg.palavras : cfg.modo === "licao" ? cfg.licao : 0);
const historico = () => lerJson("tv-historico", []);
const melhorLocal = () => Math.max(0, ...historico().filter((r) => r.modo === cfg.modo && r.valor === valorDo() && r.idioma === cfg.idioma).map((r) => r.wpm));

function contarCaracteres(ate = T.itens.length) {
  let certos = 0, errados = 0, extras = 0, perdidos = 0, todos = 0;
  for (let i = 0; i < Math.min(ate, T.itens.length); i++) {
    const alvo = T.itens[i].alvo, dig = T.digitado[i] || "";
    if (cfg.modo === "zen") { certos += dig.length + (i < ate - 1 ? 1 : 0); todos += dig.length + 1; continue; }
    const fechada = i < T.atual || (i === T.atual && T.acabou && cfg.modo !== "tempo");
    for (let j = 0; j < Math.max(alvo.length, dig.length); j++) {
      if (j >= dig.length) { if (fechada) perdidos++; continue; }
      if (j >= alvo.length) extras++; else if (dig[j] === alvo[j]) certos++; else errados++;
    }
    todos += dig.length;
    if (fechada && dig === alvo && i < T.itens.length - 1) { certos++; todos++; } // espaço depois da palavra certa
    else if (fechada && i < T.itens.length - 1) todos++;
  }
  return { certos, errados, extras, perdidos, todos };
}
const minutos = () => ((T.fim || performance.now()) - T.inicio) / 60000;
const wpmAgora = () => { const m = minutos(); return m > 0 ? contarCaracteres(T.atual + 1).certos / 5 / m : 0; };

function comecar() {
  T.rodando = true; T.inicio = performance.now();
  document.body.classList.toggle("foco", cfg.foco);
  if (eu) api("/api/iniciado", { method: "POST" }).catch(() => {});
  if (T.fantasma) moverFantasma();
  ultimaTecla = performance.now();
  let seg = 0;
  T.timer = setInterval(() => {
    seg++;
    const c = contarCaracteres(T.atual + 1), m = (performance.now() - T.inicio) / 60000;
    T.amostras.push({ wpm: c.certos / 5 / m, bruto: c.todos / 5 / m, erros: T.errosNoSeg });
    T.errosNoSeg = 0;
    atualizarAoVivo();
    if (cfg.modo === "tempo" && seg >= cfg.tempo) terminar();
  }, 1000);
}

function terminar() {
  if (T.acabou) return;
  clearInterval(T.timer); T.fim = performance.now(); T.acabou = true; T.rodando = false;
  document.body.classList.remove("foco");
  const dur = cfg.modo === "tempo" ? cfg.tempo : (T.fim - T.inicio) / 1000;
  if (cfg.modo === "tempo") T.fim = T.inicio + cfg.tempo * 1000;
  const ate = cfg.modo === "zen" ? T.digitado.length : T.atual + 1;
  const c = contarCaracteres(ate), m = dur / 60;
  const brutos = T.amostras.map((a) => a.bruto).filter((x) => x > 0);
  const media = brutos.reduce((s, x) => s + x, 0) / (brutos.length || 1);
  const desvio = Math.sqrt(brutos.reduce((s, x) => s + (x - media) ** 2, 0) / (brutos.length || 1));
  const r = {
    modo: cfg.modo, valor: valorDo(), idioma: cfg.idioma, pontuacao: cfg.pontuacao, numeros: cfg.numeros,
    wpm: +(c.certos / 5 / m).toFixed(2), bruto: +(c.todos / 5 / m).toFixed(2), precisao: +(T.teclas ? (T.teclasCertas / T.teclas) * 100 : 100).toFixed(2),
    consistencia: +Math.max(0, Math.min(100, media ? (1 - desvio / media) * 100 : 0)).toFixed(2),
    corretos: c.certos, errados: c.errados, extras: c.extras, perdidos: c.perdidos, duracao: +dur.toFixed(2),
  };
  if (dur < 2 || (cfg.modo !== "zen" && c.certos === 0)) { aviso("Teste curto demais para contar."); novoTeste(); return; }
  const antes = melhorLocal(); guardarLocal(r); localStorage.setItem("tv-teclas", JSON.stringify(memoria));
  desenharResultado(r, antes);
}

function guardarLocal(r) {
  const h = historico(); h.unshift({ ...r, em: new Date().toISOString() });
  localStorage.setItem("tv-historico", JSON.stringify(h.slice(0, 500)));
}

/* ---------- entrada ---------- */
function letraDigitada(ch) {
  if (T.acabou) return;
  if (!T.rodando) comecar();
  const i = T.atual, alvo = T.itens[i].alvo, dig = T.digitado[i];
  if (ch === " ") {
    if (cfg.modo === "zen") { if (dig) { T.digitado.push(""); T.itens.push({ alvo: "" }); T.atual++; desenharPalavras(); } return; }
    if (!dig) return; // espaço no começo da palavra não conta
    T.teclas++; if (dig === alvo) { T.teclasCertas++; T.maiorSeguida = Math.max(T.maiorSeguida, ++T.seguidas); } else { T.errosNoSeg++; T.seguidas = 0; }
    clique(dig !== alvo); if (dig !== alvo && cfg.pararErro) return;
    return avancar();
  }
  if (cfg.modo !== "zen" && dig.length >= alvo.length + 12) return;
  T.teclas++;
  const espera = alvo[dig.length], certo = cfg.modo === "zen" || espera === ch;
  if (certo) { T.teclasCertas++; T.maiorSeguida = Math.max(T.maiorSeguida, ++T.seguidas); } else { T.errosNoSeg++; T.seguidas = 0; }
  if (cfg.modo !== "zen" && espera) anotarTecla(espera, certo);
  clique(!certo); if (!cfg.cego) marcarTecla(ch, certo);
  if (!certo && cfg.pararErro && cfg.modo !== "zen") { el.caixa.classList.remove("travou"); void el.caixa.offsetWidth; el.caixa.classList.add("travou"); return render(); }
  T.digitado[i] = dig + ch;
  // última palavra completa e certa encerra (modos com fim)
  if (["palavras", "citacao", "personalizado", "codigo", "treino", "licao"].includes(cfg.modo) && i === T.itens.length - 1 && T.digitado[i] === alvo) { render(); return terminar(); }
  render();
}
function avancar() {
  const i = T.atual;
  if (i >= T.itens.length - 1) { if (cfg.modo === "tempo") { for (let k = 0; k < 40; k++) T.itens.push({ alvo: palavraAleatoria(T.itens[T.itens.length - 1].alvo) }), T.digitado.push(""); desenharPalavras(); } else { render(); return terminar(); } }
  T.atual++;
  if (cfg.modo === "tempo" && T.itens.length - T.atual < 30) { for (let k = 0; k < 40; k++) T.itens.push({ alvo: palavraAleatoria(T.itens[T.itens.length - 1].alvo) }), T.digitado.push(""); desenharPalavras(); }
  render();
}
function apagar(palavraInteira) {
  if (T.acabou) return;
  const i = T.atual;
  if (T.digitado[i]) { T.digitado[i] = palavraInteira ? "" : T.digitado[i].slice(0, -1); return render(); }
  // volta para a palavra anterior só se ela ficou errada (como em papel: não se reescreve o que está certo)
  if (i > 0 && T.digitado[i - 1] !== T.itens[i - 1].alvo && cfg.modo !== "zen") { T.atual--; if (palavraInteira) T.digitado[T.atual] = ""; render(); }
}

/* ============================== desenho do teste ============================== */
let el = {};
function desenharTeste() {
  const tela = $("#tela");
  const grupoModo = Object.entries(NOMES_MODO).map(([k, n]) => `<button type="button" data-modo="${k}" aria-pressed="${cfg.modo === k}">${icone(k)}${n}</button>`).join("");
  const valores = cfg.modo === "tempo" ? [15, 30, 60, 120] : cfg.modo === "palavras" ? [10, 25, 50, 100] : cfg.modo === "licao" ? LICOES.map((l) => l.id) : [];
  tela.innerHTML = `
    <section class="teste" aria-label="Teste de digitação">
      <div class="barra-config">
        <div class="grupo">
          <button type="button" data-alterna="pontuacao" aria-pressed="${cfg.pontuacao}" ${COM_LISTA.includes(cfg.modo) ? "" : "disabled"}><b>@</b> pontuação</button>
          <button type="button" data-alterna="numeros" aria-pressed="${cfg.numeros}" ${COM_LISTA.includes(cfg.modo) ? "" : "disabled"}><b>#</b> números</button>
        </div>
        <div class="grupo">${grupoModo}</div>
        ${valores.length ? `<div class="grupo">${valores.map((v) => `<button type="button" data-valor="${v}" aria-pressed="${valorDo() === v}">${v}</button>`).join("")}</div>` : ""}
      </div>
      ${cfg.modo === "personalizado" ? `<textarea class="personalizado" id="texto-proprio" spellcheck="false" aria-label="Seu texto">${h(cfg.personalizado)}</textarea>` : ""}
      <div class="status">
        <span class="ao-vivo" id="ao-vivo"></span>
        ${["tempo", "palavras", "citacao", "zen", "treino"].includes(cfg.modo) ? `<button type="button" class="idioma" id="trocar-idioma">${icone("globo")}${cfg.idioma === "pt" ? "português" : "english"}</button>` : `<span class="idioma">${cfg.modo === "codigo" ? "python" : ""}</span>`}
        <span class="ao-vivo direita" id="seguidas"></span>
      </div>
      ${recadoDoModo()}
      <div class="palavras-caixa" id="caixa" tabindex="0" aria-label="Clique aqui e comece a digitar">
        <div class="palavras ${cfg.modo === "codigo" ? "codigo" : ""} ${cfg.cego ? "cego" : ""}" id="palavras"></div>
        <div class="cursor fantasma" id="fantasma" hidden></div>
        <div class="cursor ${cfg.cursor}" id="cursor"></div>
        <div class="fora-de-foco" id="fora" hidden>clique aqui ou aperte qualquer tecla para focar</div>
      </div>
      <input class="entrada-oculta" id="entrada" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Entrada de digitação" />
      <div class="acoes">
        <button type="button" id="recomecar" title="Recomeçar (tab e enter)" aria-label="Recomeçar">${icone("recomecar")}</button>
      </div>
      ${cfg.modo === "zen" ? `<p style="text-align:center;color:var(--sub);font-size:13px;margin:0">modo zen: escreva o que quiser. <kbd>shift</kbd> <kbd>enter</kbd> termina.</p>` : ""}
      <div id="lugar-teclado"></div>
    </section>`;
  el = { caixa: $("#caixa"), palavras: $("#palavras"), cursor: $("#cursor"), entrada: $("#entrada"), fora: $("#fora"), aoVivo: $("#ao-vivo"), fantasma: $("#fantasma"), seguidas: $("#seguidas") };
  porTeclado();
  tela.querySelectorAll("[data-modo]").forEach((b) => b.onclick = () => { cfg.modo = b.dataset.modo; salvarCfg(); novoTeste(); focar(); });
  tela.querySelectorAll("[data-valor]").forEach((b) => b.onclick = () => { cfg[cfg.modo] = Number(b.dataset.valor); salvarCfg(); novoTeste(); focar(); });
  tela.querySelectorAll("[data-ir]").forEach((b) => b.onclick = () => ir(b.dataset.ir));
  tela.querySelectorAll("[data-alterna]").forEach((b) => b.onclick = () => { cfg[b.dataset.alterna] = !cfg[b.dataset.alterna]; salvarCfg(); novoTeste(); focar(); });
  $("#trocar-idioma")?.addEventListener("click", () => { cfg.idioma = cfg.idioma === "pt" ? "en" : "pt"; salvarCfg(); novoTeste(); focar(); });
  $("#texto-proprio")?.addEventListener("change", (e) => { cfg.personalizado = e.target.value.slice(0, 5000); salvarCfg(); novoTeste(); });
  $("#recomecar").onclick = () => { novoTeste(); focar(); };
  el.caixa.onclick = focar;
  el.caixa.onfocus = focar;
  el.entrada.addEventListener("blur", () => setTimeout(() => { if (document.activeElement !== el.entrada && el.fora) el.fora.hidden = false; }, 50));
  el.entrada.addEventListener("focus", () => { el.fora.hidden = true; });
  el.entrada.addEventListener("input", aoDigitar);
  el.entrada.addEventListener("keydown", teclaEspecial);
  el.entrada.addEventListener("compositionend", () => aoDigitar({}));
  desenharPalavras();
  focar();
}
function focar() { if (!el.entrada) return; el.entrada.focus({ preventScroll: true }); el.fora.hidden = true; }

function aoDigitar(e) {
  // acento com tecla morta: o navegador manda "´" e depois "á". Espera a letra pronta.
  if (e.isComposing) return;
  const v = el.entrada.value; el.entrada.value = "";
  for (const ch of v) letraDigitada(ch === "\n" ? " " : ch);
}
function teclaEspecial(e) {
  if (e.key === "Backspace") { e.preventDefault(); apagar(e.ctrlKey || e.altKey || e.metaKey); }
  else if (e.key === "Enter") {
    e.preventDefault();
    if (Date.now() - T.tabPressionado < 1500) { T.tabPressionado = 0; novoTeste(); return; }
    if (cfg.modo === "zen" && e.shiftKey) return terminar();
    if (cfg.modo === "codigo" && T.itens[T.atual]?.quebra) letraDigitada(" ");
  }
}

function desenharPalavras() {
  const frag = T.itens.map((it, i) => {
    const pre = it.recuo ? `<span class="recuo">${"&nbsp;".repeat(it.recuo)}</span>` : "";
    return `${pre}<span class="palavra" data-i="${i}"></span>${it.quebra ? `<br>${"<br>".repeat(it.vazias || 0)}` : cfg.modo === "codigo" ? " " : ""}`;
  }).join("");
  el.palavras.innerHTML = frag;
  el.palavras.style.transform = "translateY(0)"; T.ultimaLinha = 0;
  render(true);
}

function htmlPalavra(i) {
  const alvo = T.itens[i].alvo, dig = T.digitado[i] || "", atual = i === T.atual;
  let s = "";
  const n = cfg.modo === "zen" ? dig.length : Math.max(alvo.length, dig.length);
  for (let j = 0; j < n; j++) {
    if (cfg.modo === "zen") { s += `<span class="letra certa">${h(dig[j])}</span>`; continue; }
    if (j >= dig.length) s += `<span class="letra">${h(alvo[j])}</span>`;
    else if (j >= alvo.length) s += `<span class="letra extra">${h(dig[j])}</span>`;
    else s += `<span class="letra ${dig[j] === alvo[j] ? "certa" : "errada"}">${h(alvo[j])}</span>`;
  }
  return { s, erro: !atual && i < T.atual && dig !== alvo };
}

function render(tudo = false) {
  if (!el.palavras) return;
  const nodes = el.palavras.querySelectorAll(".palavra");
  const de = tudo ? 0 : Math.max(0, T.atual - 2), ate = tudo ? T.itens.length : Math.min(T.itens.length, T.atual + 2);
  for (let i = de; i < ate; i++) { const { s, erro } = htmlPalavra(i); if (nodes[i]) { nodes[i].innerHTML = s; nodes[i].classList.toggle("erro-palavra", erro); } }
  posicionarCursor(nodes[T.atual]);
  atualizarAoVivo();
  mostrarProxima();
}

function posicionarCursor(no) {
  if (!no) return;
  const dig = T.digitado[T.atual] || "", letras = no.querySelectorAll(".letra");
  // offsets são relativos a .palavras (position: relative) e não sofrem o translate
  let x, y, alt;
  if (letras.length === 0) { x = no.offsetLeft; y = no.offsetTop; alt = no.offsetHeight; }
  else if (dig.length < letras.length) { const l = letras[dig.length]; x = l.offsetLeft; y = l.offsetTop; alt = l.offsetHeight; }
  else { const l = letras[letras.length - 1]; x = l.offsetLeft + l.offsetWidth; y = l.offsetTop; alt = l.offsetHeight; }
  const linhaAlt = parseFloat(getComputedStyle(el.palavras).lineHeight) || alt * 1.6;
  const linha = Math.floor((y + alt / 2) / linhaAlt);
  if (linha !== T.ultimaLinha) { T.ultimaLinha = linha; el.palavras.style.transform = `translateY(${-Math.max(0, linha - 1) * linhaAlt}px)`; }
  const desloc = Math.max(0, linha - 1) * linhaAlt;
  el.cursor.style.left = `${x}px`;
  el.cursor.style.top = `${y - desloc + alt * 0.08}px`;
  el.cursor.style.height = cfg.cursor === "sublinhado" ? "" : `${alt * 0.84}px`;
  el.cursor.classList.toggle("digitando", T.rodando); T.desloc = desloc;
}

/** O cursor claro que anda na velocidade do seu recorde neste mesmo teste. */
function moverFantasma() {
  if (!T.rodando || !T.fantasma || !el.fantasma) { if (el.fantasma) el.fantasma.hidden = true; return; }
  let letras = T.fantasma * 5 * ((performance.now() - T.inicio) / 60000), i = 0; while (i < T.itens.length && letras > T.itens[i].alvo.length) { letras -= T.itens[i].alvo.length + 1; i++; }
  const no = el.palavras.querySelector(`.palavra[data-i="${i}"]`), l = no?.querySelectorAll(".letra")[Math.max(0, Math.floor(letras))] || no;
  if (l) { el.fantasma.hidden = false; el.fantasma.style.left = `${l.offsetLeft}px`; el.fantasma.style.top = `${l.offsetTop - (T.desloc || 0) + l.offsetHeight * 0.08}px`; el.fantasma.style.height = `${l.offsetHeight * 0.84}px`; } else el.fantasma.hidden = true;
  setTimeout(moverFantasma, 90);
}
function recadoDoModo() {
  if (cfg.modo === "licao") { const l = LICOES[cfg.licao - 1]; return `<p class="recado"><b>${l.id}. ${l.nome}</b> ${l.dica} <button type="button" data-ir="/licoes">ver todas</button></p>`; }
  if (cfg.modo !== "treino") return "";
  const f = gerarTexto.fracas || []; return `<p class="recado">${f.length ? `Palavras com as letras que mais atrapalham você: ${f.map((k) => `<kbd>${h(k)}</kbd>`).join(" ")}` : "Ainda não há letras medidas o bastante. Faça alguns testes em qualquer modo e volte: por enquanto, as palavras são sorteadas."}</p>`;
}

function atualizarAoVivo() {
  if (!el.aoVivo) return;
  if (el.seguidas) el.seguidas.textContent = T.rodando && cfg.aoVivo !== "nada" && T.seguidas >= 10 ? `${T.seguidas} seguidas` : "";
  if (!T.rodando) { el.aoVivo.textContent = ""; return; }
  const seg = Math.floor((performance.now() - T.inicio) / 1000);
  const prog = cfg.modo === "tempo" ? cfg.tempo - seg : cfg.modo === "zen" ? `${T.atual}` : `${T.atual}/${T.itens.length}`;
  el.aoVivo.innerHTML = cfg.aoVivo === "nada" ? `${prog}` : `${prog}<span style="margin-left:22px;opacity:.55">${Math.round(wpmAgora())} wpm</span>`;
}

/* ============================== resultado ============================== */
async function desenharResultado(r, antes = 0) {
  const ruins = Object.entries(T.porTecla).filter(([, x]) => x.e).sort((a, b) => b[1].e - a[1].e || b[1].e / b[1].n - a[1].e / a[1].n).slice(0, 6), erradas = [...new Set(T.itens.slice(0, T.atual + (cfg.modo === "tempo" ? 0 : 1)).filter((it, i) => cfg.modo !== "zen" && T.digitado[i] !== it.alvo).map((it) => it.alvo))];
  const nomeModo = `${NOMES_MODO[r.modo]}${r.valor ? " " + r.valor : ""}`;
  $("#tela").innerHTML = `
    <section class="pagina centro" aria-label="Resultado">
      <div class="resultado">
        <div class="res-principal">
          <div><div class="rotulo">wpm</div><div class="numero-grande">${Math.round(r.wpm)}</div></div>
          <div><div class="rotulo">precisão</div><div class="numero-grande">${Math.round(r.precisao)}%</div></div>
          <span class="recorde" id="recorde"></span>
        </div>
        <div class="grafico"><canvas id="grafico" aria-label="Gráfico de WPM por segundo"></canvas></div>
        <div class="res-secundario">
          <div><span class="rotulo">tipo de teste</span><b style="font-size:15px;color:var(--texto)">${h(nomeModo)}<br>${r.idioma === "pt" ? "português" : "english"}${r.pontuacao ? " · pontuação" : ""}${r.numeros ? " · números" : ""}</b></div>
          <div><span class="rotulo">bruto</span><b>${Math.round(r.bruto)}</b></div>
          <div><span class="rotulo">caracteres</span><b title="certos / errados / extras / perdidos">${r.corretos}/${r.errados}/${r.extras}/${r.perdidos}</b></div>
          <div><span class="rotulo">consistência</span><b>${Math.round(r.consistencia)}%</b></div>
          <div><span class="rotulo">tempo</span><b>${Math.round(r.duracao)}s</b></div>
          <div><span class="rotulo">sem errar</span><b title="maior sequência de teclas certas">${T.maiorSeguida}</b></div>
          ${antes ? `<div><span class="rotulo">recorde anterior</span><b>${Math.round(antes)}${r.wpm > antes ? ` <small>+${(r.wpm - antes).toFixed(1).replace(".", ",")}</small>` : ""}</b></div>` : ""}
        </div>
      </div>
      <div class="acoes">
        <button type="button" id="proximo" title="Próximo teste" aria-label="Próximo teste">${icone("seta")}</button>
        <button type="button" id="repetir" title="Repetir o mesmo texto" aria-label="Repetir o mesmo texto">${icone("recomecar")}</button>
        <button type="button" id="copiar" title="Copiar o resultado" aria-label="Copiar o resultado">${icone("copiar")}</button>
      </div>
      ${cfg.modo === "zen" ? "" : `<p class="recado centro-texto">${ruins.length ? `Onde você errou: ${ruins.map(([k, x]) => `<kbd>${h(k)}</kbd> ${x.e} de ${x.n}`).join(", ")}.` : "Nenhuma tecla errada."}${erradas.length ? ` <button type="button" id="so-erradas">treinar ${erradas.length === 1 ? "a palavra errada" : `as ${erradas.length} palavras erradas`}</button>` : ""}${cfg.modo === "licao" && r.precisao >= 95 && cfg.licao < LICOES.length ? ` <button type="button" id="outra-licao">ir para a lição ${cfg.licao + 1}</button>` : ""}</p>`}
      <p class="dica-salvar" id="dica" style="text-align:center"></p>
      <div id="lugar-teclado"></div>
    </section>`;
  desenharGrafico($("#grafico"), T.amostras);
  $("#proximo").onclick = () => { novoTeste(); };
  $("#repetir").onclick = () => { novoTeste(true); };
  $("#copiar").onclick = async () => { try { await navigator.clipboard.writeText(`Teclado Vivo: ${Math.round(r.wpm)} wpm, ${Math.round(r.precisao)}% de precisão (${nomeModo}, ${r.idioma === "pt" ? "português" : "inglês"})\n${location.origin}`); aviso("resultado copiado"); } catch { aviso("não consegui copiar"); } };
  $("#so-erradas")?.addEventListener("click", () => { const l = []; for (let k = 0; k < 3; k++) l.push(...[...erradas].sort(() => Math.random() - 0.5)); cfg.modo = "personalizado"; cfg.personalizado = l.slice(0, 60).join(" "); salvarCfg(); novoTeste(); });
  $("#outra-licao")?.addEventListener("click", () => { cfg.licao++; salvarCfg(); novoTeste(); });
  porTeclado(calorDe(T.porTecla)); $("#proximo").focus({ preventScroll: true });
  if (!eu) { $("#dica").innerHTML = `<a href="/entrar" data-rota="/entrar">Entre</a> para guardar seus resultados, recordes e aparecer no ranking.`; return; }
  try { const s = await api("/api/resultados", { method: "POST", body: r }); if (s.recorde) $("#recorde").textContent = "novo recorde pessoal"; $("#dica").textContent = "resultado salvo no seu perfil"; }
  catch (e) { $("#dica").textContent = `não salvo: ${e.message}`; }
}

function desenharGrafico(cv, am) {
  const dpr = window.devicePixelRatio || 1, w = cv.clientWidth, alt = cv.clientHeight;
  cv.width = w * dpr; cv.height = alt * dpr; const c = cv.getContext("2d"); c.scale(dpr, dpr);
  const css = getComputedStyle(document.documentElement), cor = (v) => css.getPropertyValue(v).trim();
  if (!am.length) return;
  const max = Math.max(10, ...am.map((a) => Math.max(a.wpm, a.bruto))) * 1.15, pe = 28, pb = 22, larg = w - pe - 8, altu = alt - pb - 8;
  const X = (i) => pe + (am.length === 1 ? larg / 2 : (i / (am.length - 1)) * larg), Y = (v) => 8 + altu - (v / max) * altu;
  c.font = "11px IBM Plex Mono, monospace"; c.fillStyle = cor("--sub"); c.strokeStyle = cor("--sub2"); c.lineWidth = 1;
  for (let k = 0; k <= 4; k++) { const v = (max / 4) * k, y = Y(v); c.beginPath(); c.moveTo(pe, y); c.lineTo(w - 8, y); c.stroke(); c.fillText(String(Math.round(v)), 0, y + 4); }
  am.forEach((_, i) => { if (am.length < 20 || i % Math.ceil(am.length / 12) === 0) c.fillText(String(i + 1), X(i) - 4, alt - 4); });
  const linha = (k, corL, larg2) => { c.beginPath(); c.strokeStyle = corL; c.lineWidth = larg2; am.forEach((a, i) => (i ? c.lineTo(X(i), Y(a[k])) : c.moveTo(X(i), Y(a[k])))); c.stroke(); };
  linha("bruto", cor("--sub"), 1.5); linha("wpm", cor("--acento"), 2.5);
  c.fillStyle = cor("--erro"); c.font = "bold 11px IBM Plex Mono, monospace";
  am.forEach((a, i) => { if (a.erros) c.fillText("x", X(i) - 3, Y(a.wpm) - 8); });
}

/* ============================== teclado em 3D ============================== */
let tec = null, tecPromessa = null, calorAgora = null, dispReal = "abnt2";
const corTema = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
const opcoesTec = () => ({ modelo: cfg.teclado, disposicao: dispReal, luz: cfg.luz, dica: cfg.dica, acento: corTema("--acento"), erro: corTema("--erro"), parado: matchMedia("(prefers-reduced-motion: reduce)").matches });
/** "auto" pergunta ao navegador o que a tecla ao lado do L escreve. Sem resposta, fica o ABNT2. */
async function descobrirDisposicao() {
  if (cfg.disposicao !== "auto") { dispReal = cfg.disposicao; return; }
  try { const m = await navigator.keyboard.getLayoutMap(); dispReal = m.get("Semicolon") === ";" ? "us" : "abnt2"; } catch { dispReal = "abnt2"; }
}
/** Erros por letra viram calor por tecla. No acento, a conta vai para as duas teclas. */
function calorDe(porLetra, minimo = 1) {
  const s = {}; for (const [k, m] of Object.entries(porLetra)) if (m.n >= minimo) for (const p of passos(k, dispReal)) { const x = (s[p.code] ||= { n: 0, e: 0 }); x.n += m.n; x.e += m.e; }
  return Object.fromEntries(Object.entries(s).map(([c, x]) => [c, Math.min(1, (x.e / x.n) / 0.2)]));
}
function barraTeclado() {
  const t = TECLADOS[cfg.teclado], b = (chave, v, n, titulo) => `<button type="button" data-tec="${chave}" data-v="${v}" title="${titulo}" aria-pressed="${String(cfg[chave]) === String(v)}">${n}</button>`;
  return `<div class="tec-barra"><button type="button" class="tec-seta" data-passo="-1" aria-label="Teclado anterior">${icone("volta")}</button><label class="tec-nome"><span class="so-leitor">Teclado</span><select id="tec-modelo">${Object.entries(TECLADOS).map(([k, x]) => `<option value="${k}" ${k === cfg.teclado ? "selected" : ""}>${x.marca} ${x.nome}</option>`).join("")}</select></label><button type="button" class="tec-seta" data-passo="1" aria-label="Próximo teclado">${icone("seta")}</button>
    <span class="tec-grupo" role="group" aria-label="Ajuda no teclado">${b("dica", "proxima", "próxima tecla", "Acende a tecla que vem agora")}${b("dica", "dedos", "dedos", "Uma cor para cada dedo")}${b("dica", "nada", "sem ajuda", "Só mostra o que você aperta")}</span>
    ${t.luz ? `<span class="tec-grupo" role="group" aria-label="Luz">${b("luz", "reativa", "onda", "A luz sai da tecla apertada")}${b("luz", "arco", "acesa", "Luz sempre ligada")}${b("luz", "apagada", "apagada", "Sem luz")}</span>` : ""}
    <span class="tec-grupo">${b("som", !cfg.som, cfg.som ? "com som" : "sem som", "Liga ou desliga o som deste teclado")}<button type="button" id="tec-disp" title="Troca a disposição das teclas">${DISPOSICOES[dispReal]}</button><button type="button" id="tec-some">esconder</button></span></div>
    ${cfg.dica === "dedos" && !calorAgora ? `<p class="tec-dedos">${NOMES_DEDO.map((n, i) => `<span><i style="background:${CORES_DEDO[i]}"></i>${n}</span>`).join("")}</p>` : ""}`;
}
async function porTeclado(calor = null) {
  const lugar = $("#lugar-teclado"); if (!lugar) return; calorAgora = calor;
  if (!cfg.teclado3d) { lugar.innerHTML = `<div class="tec-barra"><button type="button" id="tec-volta" class="tec-mostrar">mostrar o teclado</button></div>`; $("#tec-volta").onclick = () => { cfg.teclado3d = true; salvarCfg(); porTeclado(calor); focar(); }; return; }
  await descobrirDisposicao(); if (!lugar.isConnected) return;
  lugar.innerHTML = `<div class="tec-caixa" id="tec-caixa"></div>${calor ? `<p class="tec-legenda"><span><i style="background:#3f9b6a"></i>sem erro</span><span><i style="background:#e9b63f"></i>alguns</span><span><i style="background:#e0383e"></i>um em cada cinco, ou mais</span></p>` : ""}<div id="tec-controles">${barraTeclado()}</div>`;
  ligarBarra(); const caixa = $("#tec-caixa");
  if (!tec) { tecPromessa ||= import("./teclado3d.js"); let m; try { m = await tecPromessa; } catch { tecPromessa = null; } if (tec === null && m) { const dentro = $("#tec-caixa"); if (!dentro) return; tec = m.criarTeclado(dentro, opcoesTec()); tec?.aoClicar(clicouNaTecla); } }
  else tec.mover(caixa);
  if (!tec) { $("#tec-caixa")?.classList.add("tec-sem"); $("#tec-caixa") && ($("#tec-caixa").textContent = "Este navegador não conseguiu abrir o teclado em 3D. O treino funciona do mesmo jeito."); return; }
  if (!tec.tela.isConnected && $("#tec-caixa")) tec.mover($("#tec-caixa"));
  tec.mudar(opcoesTec()); tec.calor(calorAgora); tec.soltarTudo(); mostrarProxima();
}
function ligarBarra() {
  const troca = (k, v) => { cfg[k] = v; salvarCfg(); tec?.mudar(opcoesTec()); $("#tec-controles").innerHTML = barraTeclado(); ligarBarra(); mostrarProxima(); if (el.entrada?.isConnected) focar(); }, nomes = Object.keys(TECLADOS);
  $("#tec-modelo").onchange = (e) => { troca("teclado", e.target.value); clique(false); }; document.querySelectorAll("[data-passo]").forEach((b) => b.onclick = () => { troca("teclado", nomes[(nomes.indexOf(cfg.teclado) + Number(b.dataset.passo) + nomes.length) % nomes.length]); clique(false); });
  document.querySelectorAll("[data-tec]").forEach((b) => b.onclick = () => { troca(b.dataset.tec, b.dataset.tec === "som" ? !cfg.som : b.dataset.v); clique(false); });
  $("#tec-disp").onclick = () => { dispReal = dispReal === "abnt2" ? "us" : "abnt2"; troca("disposicao", dispReal); }; $("#tec-some").onclick = () => { cfg.teclado3d = false; salvarCfg(); porTeclado(calorAgora); if (el.entrada?.isConnected) focar(); };
}
/** Acende a próxima tecla. Letra com acento pede duas: mostra o acento e, depois dele, a vogal. */
let mortaApertada = false;
function mostrarProxima() {
  if (!tec) return; if (calorAgora || cfg.modo === "zen" || cfg.dica === "nada" || T.acabou || !el.palavras?.isConnected) return tec.proximas([]);
  const it = T.itens[T.atual], dig = T.digitado[T.atual] || ""; if (!it) return tec.proximas([]); const ch = dig.length < it.alvo.length ? it.alvo[dig.length] : it.quebra ? "\n" : " ";
  if (ch === "\n") return tec.proximas(["Enter"]); const p = passos(ch, dispReal), s = p.length > 1 && !mortaApertada ? p[0] : p[p.length - 1]; if (!s) return tec.proximas([]);
  tec.proximas(s.shift ? [s.code, DEDO[s.code] <= 3 ? "ShiftRight" : "ShiftLeft"] : [s.code]);
}
// teclado de celular não diz qual tecla física foi: descobre pela letra
let ultimoCodigo = "";
function marcarTecla(ch, certo) { mortaApertada = false; if (!tec) return; const p = passos(ch, dispReal).at(-1); tec.marcar(ultimoCodigo && ultimoCodigo !== "Unidentified" ? ultimoCodigo : p?.code, certo); }
function clicouNaTecla(code) {
  if (!el.entrada?.isConnected || T.acabou) return; ultimoCodigo = code;
  if (code === "Backspace") return apagar(false); if (code === "Space") return letraDigitada(" "); if (code === "Enter") return cfg.modo === "codigo" && T.itens[T.atual]?.quebra ? letraDigitada(" ") : undefined;
  // com o mouse não dá para segurar shift: se a tecla é a da letra pedida, vale a letra pedida
  const it = T.itens[T.atual], ch = it?.alvo[(T.digitado[T.atual] || "").length], p = ch ? passos(ch, dispReal) : []; if (p.length > 1 && p[0].code === code && !mortaApertada) { mortaApertada = true; return mostrarProxima(); }
  if (p.at(-1)?.code === code) return letraDigitada(ch); const l = Object.entries(MAPA_CLIQUE()).find(([, c]) => c === code)?.[0]; if (l) letraDigitada(l); focar();
}
const MAPA_CLIQUE = () => Object.fromEntries([..."abcdefghijklmnopqrstuvwxyzç0123456789-=,.;/[]"].map((c) => [c, passos(c, dispReal)[0]?.code]));
document.addEventListener("keydown", (e) => { if (e.metaKey) return; ultimoCodigo = e.code; if (e.key === "Dead") { mortaApertada = true; mostrarProxima(); } if (!$("#paleta").hidden || !tec?.tela.isConnected) return; if (!e.repeat) tec.apertar(e.code); }, true);
document.addEventListener("keyup", (e) => { tec?.soltar(e.code); if (cfg.som && !e.metaKey && document.activeElement === el.entrada) clique(false, true); if (e.key === "Meta") tec?.soltarTudo(); }, true);
window.addEventListener("blur", () => tec?.soltarTudo());

/* ============================== páginas ============================== */
const diaLocal = (d) => new Date(d).toLocaleDateString("en-CA");
function resumo() {
  const l = historico(), dias = new Map(); for (const r of l) { const d = diaLocal(r.em), x = dias.get(d) || { s: 0, n: 0, w: 0 }; x.s += r.duracao; x.n++; x.w = Math.max(x.w, r.wpm); dias.set(d, x); }
  let seq = 0; const d = new Date(); if (!dias.has(diaLocal(d))) d.setDate(d.getDate() - 1); while (dias.has(diaLocal(d))) { seq++; d.setDate(d.getDate() - 1); }
  return { l, dias, seq, hoje: (dias.get(diaLocal(new Date()))?.s || 0) / 60 };
}
function paginaLicoes() {
  const l = historico(); $("#tela").innerHTML = `<section class="pagina" aria-label="Lições"><div><h1 class="titulo">lições</h1><p class="sub">Oito passos, da fileira do meio até os acentos e os números. Passe para a próxima quando chegar a 95% de precisão.</p></div>
    <ol class="licoes">${LICOES.map((x) => { const f = l.filter((r) => r.modo === "licao" && r.valor === x.id), p = Math.max(0, ...f.map((r) => r.precisao)), w = Math.max(0, ...f.map((r) => r.wpm)); return `<li><button type="button" data-licao="${x.id}"><span class="licao-n">${x.id}</span><span class="licao-t"><b>${x.nome}</b><small>${x.dica}</small></span><span class="licao-p">${f.length ? `<b class="${p >= 95 ? "feita" : ""}">${Math.floor(p)}%</b><small>${Math.round(w)} wpm</small>` : "<small>por fazer</small>"}</span></button></li>`; }).join("")}</ol></section>`;
  document.querySelectorAll("[data-licao]").forEach((b) => b.onclick = () => { cfg.modo = "licao"; cfg.licao = Number(b.dataset.licao); salvarCfg(); ir("/"); });
}
function paginaEvolucao() {
  const { l, dias, seq, hoje } = resumo(), f = fracas(8), ult = l.slice(0, 60).reverse(), med = (a, k) => (a.length ? a.reduce((s, r) => s + r[k], 0) / a.length : 0), dez = l.slice(0, 10), velhos = l.slice(10, 20), muda = velhos.length >= 5 ? med(dez, "wpm") - med(velhos, "wpm") : null;
  const quadro = Array.from({ length: 84 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 83 + i); const k = diaLocal(d), x = dias.get(k); return `<i data-n="${x ? Math.min(4, Math.ceil((x.s / 60 / cfg.meta) * 4)) : 0}" title="${d.toLocaleDateString("pt-BR")}: ${x ? `${Math.max(1, Math.round(x.s / 60))} min em ${x.n} ${x.n === 1 ? "teste" : "testes"}` : "sem treino"}"></i>`; }).join("");
  $("#tela").innerHTML = `<section class="pagina" aria-label="Evolução"><div><h1 class="titulo">evolução</h1><p class="sub">Feita com os testes guardados neste navegador. Nada daqui sai do seu aparelho.</p></div>
    ${l.length ? `<div class="numeros"><div class="cartao"><span class="rotulo">hoje</span><b>${hoje < 1 && hoje > 0 ? "menos de 1" : Math.round(hoje)} min</b><span class="nivel-barra"><i style="width:${Math.min(100, (hoje / cfg.meta) * 100)}%"></i></span><small>meta de ${cfg.meta} min</small></div><div class="cartao"><span class="rotulo">dias seguidos</span><b>${seq}</b><small>${seq ? "não quebre a sequência" : "comece hoje"}</small></div><div class="cartao"><span class="rotulo">média dos últimos 10</span><b>${Math.round(med(dez, "wpm"))} wpm</b><small>${muda === null ? "faça mais testes para comparar" : `${muda >= 0 ? "+" : ""}${muda.toFixed(1).replace(".", ",")} sobre os 10 anteriores`}</small></div><div class="cartao"><span class="rotulo">melhor marca</span><b>${Math.round(Math.max(...l.map((r) => r.wpm)))} wpm</b><small>em ${l.length} ${l.length === 1 ? "teste" : "testes"}</small></div></div>
    <div class="cartao"><h2 class="h2">${ult.length === 1 ? "velocidade no primeiro teste" : `velocidade nos últimos ${ult.length} testes`}</h2><div class="grafico"><canvas id="linha" role="img" aria-label="Velocidade de cada teste"></canvas></div></div>
    <div class="cartao"><h2 class="h2">12 semanas</h2><div class="quadro">${quadro}</div></div>
    <div class="cartao"><h2 class="h2">letras que mais pesam</h2>${f.length ? `<table><thead><tr><th>letra</th><th>dedo</th><th>erros</th><th>tempo por tecla</th></tr></thead><tbody>${f.map((x) => `<tr><td><kbd>${h(x.k)}</kbd></td><td>${NOMES_DEDO[DEDO[passos(x.k, dispReal).at(-1)?.code]] || ""}</td><td>${Math.round(x.erro * 100)}%</td><td>${Math.round(x.ms)} ms</td></tr>`).join("")}</tbody></table><button type="button" class="botao" id="ir-treino" style="margin-top:18px">treinar estas letras</button>` : `<p class="sub">Ainda não há letras medidas o bastante.</p>`}</div>
    <div id="lugar-teclado"></div>` : `<div class="cartao"><p style="margin:0 0 16px">Nenhum teste guardado ainda. Faça o primeiro e volte aqui.</p><a class="botao" style="display:inline-grid;place-items:center" href="/" data-rota="/">começar</a></div>`}</section>`;
  if (!l.length) return; desenharGrafico($("#linha"), ult.map((r) => ({ wpm: r.wpm, bruto: r.bruto, erros: 0 }))); porTeclado(calorDe(memoria, 8));
  $("#ir-treino")?.addEventListener("click", () => { cfg.modo = "treino"; salvarCfg(); ir("/"); });
}
function fmtTempo(s) { const hh = Math.floor(s / 3600), mm = Math.floor((s % 3600) / 60), ss = Math.floor(s % 60); return [hh, mm, ss].map((x) => String(x).padStart(2, "0")).join(":"); }
const dataBR = (d) => new Date(d.replace(" ", "T") + (d.includes("Z") || d.includes("+") ? "" : "Z")).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });

async function paginaPerfil(usuario) {
  const tela = $("#tela"); tela.innerHTML = `<section class="pagina"><p style="color:var(--sub)">carregando perfil</p></section>`;
  let p; try { p = await api(`/api/perfil/${encodeURIComponent(usuario)}`); } catch (e) { tela.innerHTML = `<section class="pagina"><p>${h(e.message)}</p></section>`; return; }
  const nivel = Math.floor(Math.sqrt(p.xp / 50)) + 1, base = 50 * (nivel - 1) ** 2, prox = 50 * nivel ** 2, pct = Math.min(100, ((p.xp - base) / (prox - base)) * 100);
  const cel = (k, v) => { const m = p.melhores[`${k}-${v}`]; return `<div><span>${k === "tempo" ? `${v} segundos` : `${v} palavras`}</span><b>${m ? Math.round(m.wpm) : "-"}</b><em>${m ? Math.round(m.precisao) + "%" : "-"}</em></div>`; };
  const meu = eu === p.usuario;
  tela.innerHTML = `
    <section class="pagina" aria-label="Perfil">
      <div class="cartao perfil-topo">
        <div>
          <div class="perfil-nome"><span class="avatar">${h(p.usuario[0].toUpperCase())}</span><div><h1>${h(p.usuario)}</h1><small>desde ${dataBR(p.criado_em)}</small></div></div>
          <div class="nivel"><span>${nivel}</span><span class="nivel-barra"><i style="width:${pct}%"></i></span><span>${p.xp - base}/${prox - base}</span></div>
        </div>
        <div>
          <div class="estat"><span>testes iniciados</span><b>${p.testes_iniciados}</b></div>
          <div class="estat"><span>testes completos</span><b>${p.testes_completos}</b></div>
          <div class="estat"><span>tempo digitando</span><b>${fmtTempo(p.segundos_digitando)}</b></div>
        </div>
        <div>
          <div class="estat"><span>bio</span><b style="font-size:16px">${h(p.bio) || "<span style='color:var(--sub)'>sem bio</span>"}</b></div>
          <div class="estat"><span>teclado</span><b style="font-size:16px">${h(p.teclado) || "<span style='color:var(--sub)'>não informado</span>"}</b></div>
          <div class="estat"><span>média dos últimos 10</span><b style="font-size:20px">${p.media10.wpm ?? "-"} wpm · ${p.media10.precisao ?? "-"}%</b></div>
          ${meu ? `<button type="button" class="botao secundario" id="editar-perfil">editar perfil</button>` : ""}
        </div>
      </div>
      <div class="recordes">
        <div class="cartao">${[15, 30, 60, 120].map((v) => cel("tempo", v)).join("")}</div>
        <div class="cartao">${[10, 25, 50, 100].map((v) => cel("palavras", v)).join("")}</div>
      </div>
      <div class="cartao">
        <h2 style="margin:0 0 12px;font-size:16px;font-weight:500">histórico</h2>
        ${p.recentes.length ? `<table><thead><tr><th>wpm</th><th>bruto</th><th>precisão</th><th>consistência</th><th>teste</th><th>data</th></tr></thead><tbody>
          ${p.recentes.map((r) => `<tr><td>${Math.round(r.wpm)}</td><td>${Math.round(r.bruto)}</td><td>${Math.round(r.precisao)}%</td><td>${Math.round(r.consistencia)}%</td><td>${NOMES_MODO[r.modo]}${r.valor ? " " + r.valor : ""} · ${r.idioma}</td><td>${dataBR(r.criado_em)}</td></tr>`).join("")}</tbody></table>` : `<p style="color:var(--sub)">nenhum teste completo ainda</p>`}
      </div>
    </section>`;
  $("#editar-perfil")?.addEventListener("click", async () => {
    const bio = prompt("Bio (até 200 caracteres)", p.bio || ""); if (bio === null) return;
    const teclado = prompt("Seu teclado", p.teclado || ""); if (teclado === null) return;
    try { await api("/api/conta", { method: "PATCH", body: { bio, teclado } }); paginaPerfil(usuario); } catch (e) { aviso(e.message); }
  });
}

async function paginaRanking() {
  const q = new URLSearchParams(location.search), modo = q.get("modo") || "tempo", valor = Number(q.get("valor") || (modo === "tempo" ? 60 : 25)), idioma = q.get("idioma") || cfg.idioma, periodo = q.get("periodo") || "sempre";
  const tela = $("#tela");
  const link = (o) => { const n = new URLSearchParams({ modo, valor, idioma, periodo, ...o }); if (o.modo && !o.valor) n.set("valor", o.modo === "tempo" ? 60 : 25); return `/ranking?${n}`; };
  const opc = (lista, atual, chave, rot = (x) => x) => lista.map((x) => `<a href="${link({ [chave]: x })}" data-rota="${link({ [chave]: x })}" class="${String(atual) === String(x) ? "ativo" : ""}" style="padding:6px 10px;border-radius:6px;font-size:13px;color:${String(atual) === String(x) ? "var(--acento)" : "var(--sub)"}">${rot(x)}</a>`).join("");
  tela.innerHTML = `<section class="pagina" aria-label="Ranking"><h1 style="margin:0;font-size:24px;font-weight:500">ranking</h1>
    <div class="filtros"><div class="grupo">${opc(["tempo", "palavras"], modo, "modo")}</div><div class="grupo">${opc(modo === "tempo" ? [15, 30, 60, 120] : [10, 25, 50, 100], valor, "valor")}</div>
    <div class="grupo">${opc(["pt", "en"], idioma, "idioma", (x) => (x === "pt" ? "português" : "english"))}</div><div class="grupo">${opc(["sempre", "semana", "dia"], periodo, "periodo", (x) => ({ sempre: "de todos os tempos", semana: "semana", dia: "hoje" }[x]))}</div></div>
    <div class="cartao" id="tabela-ranking"><p style="color:var(--sub)">carregando</p></div></section>`;
  try {
    const d = await api(`/api/ranking?modo=${modo}&valor=${valor}&idioma=${idioma}&periodo=${periodo}`);
    $("#tabela-ranking").innerHTML = d.linhas.length ? `<table><thead><tr><th>#</th><th>nome</th><th>wpm</th><th>precisão</th><th>bruto</th><th>data</th></tr></thead><tbody>
      ${d.linhas.map((l, i) => `<tr><td>${i + 1}</td><td><a href="/perfil/${encodeURIComponent(l.usuario)}" data-rota="/perfil/${encodeURIComponent(l.usuario)}">${h(l.usuario)}</a>${l.usuario === eu ? " (você)" : ""}</td><td><b style="font-weight:500;color:var(--acento)">${l.wpm.toFixed(1)}</b></td><td>${Math.round(l.precisao)}%</td><td>${Math.round(l.bruto)}</td><td>${dataBR(l.criado_em)}</td></tr>`).join("")}</tbody></table>`
      : `<p style="color:var(--sub)">ninguém ainda neste ranking. Faça um teste de ${modo} ${valor} e seja o primeiro.</p>`;
  } catch (e) { $("#tabela-ranking").textContent = e.message; }
}

function paginaEntrar() {
  $("#tela").innerHTML = `<section class="pagina duas-colunas" aria-label="Conta">
    <form class="formulario" id="f-criar"><h2 style="margin:0;font-weight:500;font-size:18px">criar conta</h2>
      <input name="usuario" placeholder="nome de usuário" autocomplete="username" required minlength="3" maxlength="24" pattern="[a-zA-Z0-9_.\\-]+" />
      <input name="senha" type="password" placeholder="senha (mínimo 8)" autocomplete="new-password" required minlength="8" />
      <input name="senha2" type="password" placeholder="repita a senha" autocomplete="new-password" required minlength="8" />
      <button class="botao" type="submit">criar conta</button><span class="erro-form" id="e-criar"></span></form>
    <form class="formulario" id="f-entrar"><h2 style="margin:0;font-weight:500;font-size:18px">entrar</h2>
      <input name="usuario" placeholder="nome de usuário" autocomplete="username" required />
      <input name="senha" type="password" placeholder="senha" autocomplete="current-password" required />
      <button class="botao" type="submit">entrar</button><span class="erro-form" id="e-entrar"></span></form></section>`;
  const enviar = (id, rota, check) => $(id).addEventListener("submit", async (ev) => {
    ev.preventDefault(); const f = Object.fromEntries(new FormData(ev.target)); const erro = $(id.replace("#f-", "#e-"));
    if (check && f.senha !== f.senha2) { erro.textContent = "As senhas não conferem."; return; }
    try { const d = await api(rota, { method: "POST", body: { usuario: f.usuario, senha: f.senha } }); eu = d.usuario; desenharConta(); ir(`/perfil/${encodeURIComponent(eu)}`); aviso(`olá, ${eu}`); }
    catch (e) { erro.textContent = e.message; }
  });
  enviar("#f-criar", "/api/conta/criar", true); enviar("#f-entrar", "/api/conta/entrar");
}

function paginaAjustes() {
  const linha = (titulo, desc, chave, opcoes) => `<div class="ajuste"><h3>${titulo}</h3><p>${desc}</p><div class="opcoes">${opcoes.map(([v, n]) => `<button type="button" data-cfg="${chave}" data-v='${JSON.stringify(v)}' aria-pressed="${JSON.stringify(cfg[chave]) === JSON.stringify(v)}">${n}</button>`).join("")}</div></div>`;
  $("#tela").innerHTML = `<section class="pagina" aria-label="Ajustes"><h1 style="margin:0;font-size:24px;font-weight:500">ajustes</h1>
    <div>
      ${linha("cursor", "Formato do cursor de digitação.", "cursor", [["linha", "linha"], ["bloco", "bloco"], ["sublinhado", "sublinhado"]])}
      ${linha("tamanho do texto", "Tamanho das palavras do teste.", "fonte", [[22, "pequeno"], [30, "médio"], [38, "grande"]])}
      ${linha("som das teclas", "Cada teclado tem o seu som. Fica mais grave quando você erra.", "som", [[false, "desligado"], [true, "ligado"]])}
      ${linha("volume", "Altura do som das teclas.", "volume", [[25, "baixo"], [60, "médio"], [100, "alto"]])}
      ${linha("teclado em 3D", "O teclado animado abaixo do texto.", "teclado3d", [[true, "mostrar"], [false, "esconder"]])}
      ${linha("modelo do teclado", "Muda o desenho e o som.", "teclado", Object.entries(TECLADOS).map(([k, x]) => [k, `${x.marca} ${x.nome}`]))}
      ${linha("disposição das teclas", "Automática pergunta ao navegador. Se vier errada, escolha aqui.", "disposicao", [["auto", "automática"], ["abnt2", "ABNT2"], ["us", "US internacional"]])}
      ${linha("ajuda no teclado", "O que o teclado mostra enquanto você digita.", "dica", [["proxima", "próxima tecla"], ["dedos", "cor dos dedos"], ["nada", "nada"]])}
      ${linha("fantasma do recorde", "Um segundo cursor anda na velocidade do seu melhor resultado naquele teste.", "fantasma", [[false, "desligado"], [true, "ligado"]])}
      ${linha("parar no erro", "Só avança com a tecla certa. Bom para corrigir vícios.", "pararErro", [[false, "desligado"], [true, "ligado"]])}
      ${linha("meta do dia", "Minutos de treino que você quer fazer por dia.", "meta", [[5, "5"], [10, "10"], [20, "20"], [30, "30"]])}
      ${linha("modo cego", "Não mostra os erros enquanto você digita. Bom para treinar ritmo.", "cego", [[false, "desligado"], [true, "ligado"]])}
      ${linha("modo foco", "Esconde menus e rodapé durante o teste.", "foco", [[true, "ligado"], [false, "desligado"]])}
      ${linha("contador ao vivo", "O que aparece acima do texto durante o teste.", "aoVivo", [["wpm", "tempo e wpm"], ["nada", "só o tempo"]])}
      ${linha("idioma das palavras", "Lista de palavras usada nos modos tempo, palavras e citação.", "idioma", [["pt", "português"], ["en", "english"]])}
    </div>
    <h2 style="margin:10px 0 0;font-size:16px;font-weight:500">tema</h2>
    <div class="temas">${Object.entries(TEMAS).map(([n, [f, a, t]]) => `<button type="button" class="tema-amostra" data-tema="${n}" aria-pressed="${cfg.tema === n}" style="background:${f};color:${t}">${n}<i><b style="background:${a}"></b><b style="background:${t}"></b></i></button>`).join("")}</div>
    <div class="ajuste" style="border:0"><h3>histórico neste navegador</h3><p>${historico().length} ${historico().length === 1 ? "teste guardado" : "testes guardados"}, e as medidas de cada tecla.</p><div class="opcoes"><button type="button" id="limpar-hist">apagar histórico local</button></div></div>
  </section>`;
  document.querySelectorAll("[data-cfg]").forEach((b) => b.onclick = () => { cfg[b.dataset.cfg] = JSON.parse(b.dataset.v); salvarCfg(); aplicarTema(); const y = scrollY; paginaAjustes(); scrollTo(0, y); if (["som", "volume", "teclado"].includes(b.dataset.cfg)) clique(false); });
  document.querySelectorAll("[data-tema]").forEach((b) => b.onclick = () => { cfg.tema = b.dataset.tema; salvarCfg(); aplicarTema(); paginaAjustes(); });
  $("#limpar-hist").onclick = () => { if (confirm("Apagar o histórico guardado neste navegador?")) { localStorage.removeItem("tv-historico"); localStorage.removeItem("tv-teclas"); for (const k of Object.keys(memoria)) delete memoria[k]; paginaAjustes(); } };
}

function paginaSobre() {
  $("#tela").innerHTML = `<section class="pagina texto" aria-label="Sobre"><h1 style="margin:0;font-size:24px;font-weight:500">sobre</h1>
    <p>O Teclado Vivo é um treino de digitação direto ao ponto: você escolhe o tipo de teste, digita e vê na hora a velocidade, a precisão e onde errou.</p>
    <h2>como medimos</h2>
    <p><b>wpm</b> é a quantidade de caracteres certos (incluindo os espaços entre palavras certas) dividida por 5, por minuto. <b>bruto</b> conta tudo o que foi digitado, certo ou errado. <b>precisão</b> é a fração de teclas certas sobre todas as teclas apertadas, inclusive as que você apagou depois. <b>consistência</b> mostra o quanto a sua velocidade variou ao longo do teste: quanto mais perto de 100%, mais regular.</p>
    <h2>modos</h2>
    <p><b>tempo</b>: digite o máximo que conseguir em 15, 30, 60 ou 120 segundos. <b>palavras</b>: complete 10, 25, 50 ou 100 palavras. <b>citação</b>: um provérbio inteiro, com pontuação. <b>zen</b>: escreva livremente, sem texto de referência. <b>código</b>: trechos de Python com recuo automático. <b>pontos fracos</b>: palavras escolhidas pelas letras que você mais erra ou demora. <b>lição</b>: oito passos para aprender onde fica cada dedo. <b>personalizado</b>: cole o seu próprio texto.</p>
    <h2>o teclado em 3D</h2>
    <p>Mostra cada tecla que você aperta, a próxima da fila e, no fim do teste, onde você errou. Arraste para girar e clique numa tecla para digitar com o mouse. Os nove desenhos são nossos, inspirados no formato e nas cores de cada modelo. Os nomes pertencem aos seus donos, e o Teclado Vivo não tem vínculo com as marcas.</p>
    <h2>atalhos</h2>
    <p><kbd>tab</kbd> e depois <kbd>enter</kbd> recomeça. <kbd>esc</kbd> abre os comandos. <kbd>ctrl</kbd> <kbd>backspace</kbd> apaga a palavra inteira.</p>
    <h2>conta e privacidade</h2>
    <p>Sem conta, os resultados ficam só neste navegador. Com conta, guardamos o nome de usuário, a senha protegida com scrypt e os resultados dos testes. Nada de e-mail, nada de rastreador.</p></section>`;
}

/* ============================== conta no topo ============================== */
function desenharConta() {
  const c = $("#conta");
  c.innerHTML = eu ? `<a href="/perfil/${encodeURIComponent(eu)}" data-rota="/perfil/${encodeURIComponent(eu)}">${icone("pessoa")} ${h(eu)}</a><button type="button" id="sair" title="Sair">sair</button>`
    : `<a href="/entrar" data-rota="/entrar">${icone("pessoa")} entrar</a>`;
  $("#sair")?.addEventListener("click", async () => { await api("/api/conta/sair", { method: "POST" }).catch(() => {}); eu = null; desenharConta(); ir("/"); });
}

/* ============================== rotas ============================== */
function ir(caminho) { history.pushState(null, "", caminho); rotear(); }
function rotear() {
  clearInterval(T.timer); document.body.classList.remove("foco");
  const p = location.pathname;
  document.querySelectorAll(".topo-nav a").forEach((a) => a.toggleAttribute("aria-current", a.getAttribute("href") === p) && a.setAttribute("aria-current", "page"));
  if (p === "/ranking") return paginaRanking();
  if (p === "/ajustes") return paginaAjustes();
  if (p === "/licoes") return paginaLicoes();
  if (p === "/evolucao") return paginaEvolucao();
  if (p === "/sobre") return paginaSobre();
  if (p === "/entrar") return eu ? ir(`/perfil/${encodeURIComponent(eu)}`) : paginaEntrar();
  const m = /^\/perfil\/([^/]+)$/.exec(p); if (m) return paginaPerfil(decodeURIComponent(m[1]));
  novoTeste();
}
document.addEventListener("click", (e) => {
  const a = e.target.closest("a[data-rota]"); if (!a || e.metaKey || e.ctrlKey) return;
  e.preventDefault(); ir(a.getAttribute("href"));
});
window.addEventListener("popstate", rotear);
window.addEventListener("resize", () => { if (el.palavras && document.contains(el.palavras)) render(true); });

/* ============================== paleta de comandos ============================== */
function comandos() {
  const l = [];
  for (const [k, n] of Object.entries(NOMES_MODO)) l.push([`modo: ${n}`, () => { cfg.modo = k; salvarCfg(); ir("/"); }]);
  for (const v of [15, 30, 60, 120]) l.push([`tempo: ${v} segundos`, () => { cfg.modo = "tempo"; cfg.tempo = v; salvarCfg(); ir("/"); }]);
  for (const v of [10, 25, 50, 100]) l.push([`palavras: ${v}`, () => { cfg.modo = "palavras"; cfg.palavras = v; salvarCfg(); ir("/"); }]);
  for (const [k, x] of Object.entries(TECLADOS)) l.push([`teclado: ${x.marca.toLowerCase()} ${x.nome.toLowerCase()}`, () => { cfg.teclado = k; cfg.teclado3d = true; salvarCfg(); location.pathname === "/" ? porTeclado(calorAgora) : ir("/"); }]);
  for (const x of LICOES) l.push([`lição ${x.id}: ${x.nome.toLowerCase()}`, () => { cfg.modo = "licao"; cfg.licao = x.id; salvarCfg(); ir("/"); }]);
  l.push([`fantasma do recorde: ${cfg.fantasma ? "desligar" : "ligar"}`, () => { cfg.fantasma = !cfg.fantasma; salvarCfg(); ir("/"); }], [`parar no erro: ${cfg.pararErro ? "desligar" : "ligar"}`, () => { cfg.pararErro = !cfg.pararErro; salvarCfg(); ir("/"); }], ["ir para: lições", () => ir("/licoes")], ["ir para: evolução", () => ir("/evolucao")]);
  for (const t of Object.keys(TEMAS)) l.push([`tema: ${t}`, () => { cfg.tema = t; salvarCfg(); aplicarTema(); }]);
  l.push(["idioma: português", () => { cfg.idioma = "pt"; salvarCfg(); ir("/"); }], ["idioma: english", () => { cfg.idioma = "en"; salvarCfg(); ir("/"); }]);
  l.push([`pontuação: ${cfg.pontuacao ? "desligar" : "ligar"}`, () => { cfg.pontuacao = !cfg.pontuacao; salvarCfg(); ir("/"); }], [`números: ${cfg.numeros ? "desligar" : "ligar"}`, () => { cfg.numeros = !cfg.numeros; salvarCfg(); ir("/"); }]);
  l.push([`som das teclas: ${cfg.som ? "desligar" : "ligar"}`, () => { cfg.som = !cfg.som; salvarCfg(); }], [`modo cego: ${cfg.cego ? "desligar" : "ligar"}`, () => { cfg.cego = !cfg.cego; salvarCfg(); ir("/"); }]);
  l.push(["ir para: ranking", () => ir("/ranking")], ["ir para: ajustes", () => ir("/ajustes")], ["ir para: sobre", () => ir("/sobre")]);
  if (eu) l.push(["ir para: meu perfil", () => ir(`/perfil/${encodeURIComponent(eu)}`)]); else l.push(["entrar ou criar conta", () => ir("/entrar")]);
  return l;
}
let sel = 0, filtrados = [];
function abrirPaleta() {
  const p = $("#paleta"), b = $("#paleta-busca"); p.hidden = false; b.value = ""; sel = 0; listarPaleta(); b.focus();
}
function fecharPaleta() { $("#paleta").hidden = true; focar(); }
function listarPaleta() {
  const q = $("#paleta-busca").value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  filtrados = comandos().filter(([n]) => n.normalize("NFD").replace(/[\u0300-\u036f]/g, "").includes(q));
  sel = Math.min(sel, Math.max(0, filtrados.length - 1));
  $("#paleta-lista").innerHTML = filtrados.map(([n], i) => `<li role="option" data-i="${i}" aria-selected="${i === sel}">${h(n)}</li>`).join("") || `<li>nenhum comando</li>`;
  $("#paleta-lista").querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
}
$("#paleta-busca").addEventListener("input", () => { sel = 0; listarPaleta(); });
$("#paleta-busca").addEventListener("keydown", (e) => {
  if (e.key === "ArrowDown") { e.preventDefault(); sel = Math.min(sel + 1, filtrados.length - 1); listarPaleta(); }
  else if (e.key === "ArrowUp") { e.preventDefault(); sel = Math.max(sel - 1, 0); listarPaleta(); }
  else if (e.key === "Enter") { e.preventDefault(); const c = filtrados[sel]; fecharPaleta(); c?.[1](); }
  else if (e.key === "Escape") { e.preventDefault(); fecharPaleta(); }
});
$("#paleta-lista").addEventListener("click", (e) => { const li = e.target.closest("li[data-i]"); if (!li) return; const c = filtrados[Number(li.dataset.i)]; fecharPaleta(); c?.[1](); });
$("#paleta").addEventListener("click", (e) => { if (e.target.id === "paleta") fecharPaleta(); });

document.addEventListener("keydown", (e) => {
  if (!$("#paleta").hidden) return;
  if (e.key === "Escape" || (e.key.toLowerCase() === "p" && e.shiftKey && (e.ctrlKey || e.metaKey))) { e.preventDefault(); return abrirPaleta(); }
  if (e.key === "Tab") { e.preventDefault(); T.tabPressionado = Date.now(); if (location.pathname !== "/") return; $("#recomecar")?.focus() || $("#proximo")?.focus(); return; }
  if (e.key === "Enter" && Date.now() - T.tabPressionado < 1500 && location.pathname === "/") { e.preventDefault(); T.tabPressionado = 0; novoTeste(); return; }
  // qualquer tecla na tela do teste devolve o foco para a digitação
  const naTelaDeTeste = location.pathname === "/" && el.entrada && document.contains(el.entrada);
  if (naTelaDeTeste && document.activeElement !== el.entrada && !["INPUT", "TEXTAREA"].includes(document.activeElement?.tagName) && e.key.length === 1 && !e.metaKey && !e.ctrlKey) focar();
});
$("#rodape-tema").addEventListener("click", () => { const n = Object.keys(TEMAS); cfg.tema = n[(n.indexOf(cfg.tema) + 1) % n.length]; salvarCfg(); aplicarTema(); $("#rodape-tema").textContent = `tema: ${cfg.tema}`; });
$("#rodape-tema").textContent = `tema: ${cfg.tema}`;

/* ============================== ícones ============================== */
function icone(n) {
  const p = {
    tempo: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2h6"/>', palavras: '<path d="M4 20 10 4h4l6 16M7 14h10"/>', citacao: '<path d="M7 17a3 3 0 0 1-3-3V9a3 3 0 0 1 3-3h1v4H6M17 17a3 3 0 0 1-3-3V9a3 3 0 0 1 3-3h1v4h-2"/>',
    zen: '<path d="M3 20 12 5l9 15z"/>', codigo: '<path d="m8 8-4 4 4 4M16 8l4 4-4 4"/>', personalizado: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
    globo: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>', recomecar: '<path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5"/>', seta: '<path d="m9 5 7 7-7 7"/>',
    volta: '<path d="m15 5-7 7 7 7"/>', copiar: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>', treino: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>', licao: '<path d="M4 5h6a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H4zM20 5h-6a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h6z"/>',
    pessoa: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  }[n] || "";
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
}

/* ============================== início ============================== */
document.fonts?.ready.then(() => { if (el.palavras && document.contains(el.palavras)) render(true); });
api("/api/eu").then((d) => { eu = d.usuario; }).catch(() => {}).finally(() => { desenharConta(); rotear(); });
