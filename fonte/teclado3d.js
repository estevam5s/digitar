// Teclado em 3D do Teclado Vivo. Desenha só quando algo muda, para não gastar bateria.
// Depois de mexer aqui: npm run montar (gera public/teclado3d.js).
import { WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, Shape, ExtrudeGeometry, PlaneGeometry, MeshStandardMaterial, MeshBasicMaterial, ShadowMaterial, CanvasTexture, Color, DirectionalLight, HemisphereLight, Raycaster, Vector2, Vector3, PMREMGenerator, SRGBColorSpace, ACESFilmicToneMapping, PCFShadowMap } from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { TECLADOS, MAPAS, DEDO, CORES_DEDO } from "../public/teclados.js";

const VAO = 0.07; // espaço entre teclas, em unidades de tecla
const NOMES = { Escape: "esc", Tab: "tab", CapsLock: "caps", ShiftLeft: "shift", ShiftRight: "shift", ControlLeft: "ctrl", ControlRight: "ctrl", AltLeft: "alt", AltRight: "alt gr", MetaLeft: "win", MetaRight: "win", Fn: "fn", ContextMenu: "menu", Backspace: "←", Enter: "enter", Space: "", ArrowLeft: "◂", ArrowRight: "▸", ArrowUp: "▴", ArrowDown: "▾", Delete: "del", Insert: "ins", Home: "home", End: "end", PageUp: "pgup", PageDown: "pgdn", PrintScreen: "prt", ScrollLock: "scr", Pause: "pau", NumLock: "num", NumpadDivide: "/", NumpadMultiply: "*", NumpadSubtract: "-", NumpadAdd: "+", NumpadEnter: "ent", NumpadDecimal: "," };
const NOMES_MAC = { ControlLeft: "control", AltLeft: "option", AltRight: "option", MetaLeft: "command", MetaRight: "command", Backspace: "delete", Enter: "return", CapsLock: "caps lock" };
const lista = (s) => s.split(" ");
const F = Array.from({ length: 12 }, (_, i) => `F${i + 1}`);

/** Teclas de um formato: { code, x, z, l (largura), p (profundidade), pts? }, com a origem no canto de cima à esquerda. */
function disporTeclas(forma, disp) {
  const t = [], iso = disp === "abnt2", W = forma === "magic" ? 14.5 : 15;
  const fila = (z, l, x = 0) => { for (const it of l) { if (typeof it === "number") { x += it; continue; } const [code, larg = 1, p = 1] = Array.isArray(it) ? it : [it]; t.push({ code, x, z, l: larg, p }); x += larg; } return x; };
  const comF = forma !== "60", z0 = !comF ? 0 : forma === "tkl" || forma === "100" ? 1.35 : 1;
  if (forma === "magic") fila(0, [["Escape", 1.5], ...F, ["Power", 1]]);
  else if (forma === "75") fila(0, ["Escape", ...F, "PrintScreen", "Delete", "Insert"]);
  else if (comF) fila(0, ["Escape", 1, ...F.slice(0, 4), 0.5, ...F.slice(4, 8), 0.5, ...F.slice(8)]);
  const numeros = lista("Digit1 Digit2 Digit3 Digit4 Digit5 Digit6 Digit7 Digit8 Digit9 Digit0 Minus Equal");
  if (forma === "60" && !iso) fila(z0, ["Escape", ...numeros, "Backslash", "Backquote"]); else fila(z0, [forma === "60" ? "Escape" : "Backquote", ...numeros, ["Backspace", W - 13]]);
  const r1 = lista("KeyQ KeyW KeyE KeyR KeyT KeyY KeyU KeyI KeyO KeyP BracketLeft BracketRight"), r2 = lista("KeyA KeyS KeyD KeyF KeyG KeyH KeyJ KeyK KeyL Semicolon Quote"), r3 = lista("KeyZ KeyX KeyC KeyV KeyB KeyN KeyM Comma Period Slash");
  fila(z0 + 1, [["Tab", 1.5], ...r1, ...(iso ? [] : [[forma === "60" ? "Backspace" : "Backslash", W - 13.5]])]);
  fila(z0 + 2, [["CapsLock", 1.75], ...r2, ...(iso ? ["Backslash"] : [["Enter", W - 12.75]])]);
  if (iso) t.push({ code: "Enter", x: 13.5, z: z0 + 1, l: W - 13.5, p: 2, pts: [[0, 0], [W - 13.5, 0], [W - 13.5, 2], [0.25, 2], [0.25, 1], [0, 1]] });
  const miolo = iso ? 12 : 10, esq = iso ? 1.25 : 2.25, sobra = W - esq - miolo;
  const cima = forma === "75" || forma === "60";
  fila(z0 + 3, [["ShiftLeft", esq], ...(iso ? ["IntlBackslash"] : []), ...r3, ...(iso ? ["IntlRo"] : []), ["ShiftRight", sobra - (cima && !(iso && forma === "60") ? (forma === "75" ? 0 : 1) : 0)], ...(forma === "75" ? ["ArrowUp"] : forma === "60" && !iso ? ["Fn"] : [])]);
  const zb = z0 + 4;
  if (forma === "magic") { fila(zb, ["Fn", "ControlLeft", "AltLeft", ["MetaLeft", 1.25], ["Space", 5], ["MetaRight", 1.25], "AltRight", 0.0, ["ArrowLeft", 1]]); const x = 11.5 + 0; const i = t.findIndex((k) => k.code === "ArrowLeft"); t[i] = { code: "ArrowLeft", x, z: zb + 0.5, l: 1, p: 0.5 }; t.push({ code: "ArrowUp", x: x + 1, z: zb, l: 1, p: 0.5 }, { code: "ArrowDown", x: x + 1, z: zb + 0.5, l: 1, p: 0.5 }, { code: "ArrowRight", x: x + 2, z: zb + 0.5, l: 1, p: 0.5 }); }
  else if (forma === "75") fila(zb, [["ControlLeft", 1.25], ["MetaLeft", 1.25], ["AltLeft", 1.25], ["Space", 6.25], "AltRight", "Fn", "ControlRight", ...[]]), fila(zb, ["ArrowLeft", "ArrowDown", "ArrowRight"], 13);
  else if (forma === "60") fila(zb, [1.5, "AltLeft", ["MetaLeft", 1.5], ["Space", 6], ["MetaRight", 1.5], "AltRight"]);
  else fila(zb, [["ControlLeft", 1.25], ["MetaLeft", 1.25], ["AltLeft", 1.25], ["Space", 6.25], ["AltRight", 1.25], ["Fn", 1.25], ["ContextMenu", 1.25], ["ControlRight", 1.25]]);
  if (forma === "75") ["Home", "PageUp", "PageDown"].forEach((c, i) => t.push({ code: c, x: 15, z: z0 + i, l: 1, p: 1 })), t.push({ code: "End", x: 15, z: z0 + 3, l: 1, p: 1 });
  if (forma === "tkl" || forma === "100") {
    const x = 15.25; fila(0, ["PrintScreen", "ScrollLock", "Pause"], x); fila(z0, ["Insert", "Home", "PageUp"], x); fila(z0 + 1, ["Delete", "End", "PageDown"], x); fila(z0 + 3, ["ArrowUp"], x + 1); fila(zb, ["ArrowLeft", "ArrowDown", "ArrowRight"], x);
    if (forma === "100") { const n = 18.5; fila(z0, ["NumLock", "NumpadDivide", "NumpadMultiply", "NumpadSubtract"], n); fila(z0 + 1, ["Numpad7", "Numpad8", "Numpad9"], n); fila(z0 + 2, ["Numpad4", "Numpad5", "Numpad6"], n); fila(z0 + 3, ["Numpad1", "Numpad2", "Numpad3"], n); fila(zb, [["Numpad0", 2], "NumpadDecimal"], n); t.push({ code: "NumpadAdd", x: n + 3, z: z0 + 1, l: 1, p: 2 }, { code: "NumpadEnter", x: n + 3, z: z0 + 3, l: 1, p: 2 }); }
  }
  // no 75% o shift direito cede uma unidade para a seta de cima
  if (forma === "75") { const s = t.find((k) => k.code === "ShiftRight"), a = t.find((k) => k.code === "ArrowUp"); s.l = 14 - s.x; a.x = 14; }
  const larg = Math.max(...t.map((k) => k.x + k.l)), prof = Math.max(...t.map((k) => k.z + k.p));
  return { teclas: t, larg, prof };
}

/** Polígono com os cantos arredondados, de dentro para fora em X e Z. */
function forma2d(pts, raio) {
  const s = new Shape(), n = pts.length;
  pts.forEach((p, i) => {
    const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], ate = (q) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]), r = Math.min(raio, d / 2.05); return [p[0] + ((q[0] - p[0]) / d) * r, p[1] + ((q[1] - p[1]) / d) * r]; };
    const [x1, y1] = ate(a), [x2, y2] = ate(b); i ? s.lineTo(x1, y1) : s.moveTo(x1, y1); s.quadraticCurveTo(p[0], p[1], x2, y2);
  });
  s.closePath(); return s;
}
function bloco(pts, alt, raio, borda, afina = 0) {
  const g0 = new ExtrudeGeometry(forma2d(pts, raio), { depth: Math.max(0.01, alt - borda * 2), bevelEnabled: true, bevelSize: borda, bevelOffset: -borda, bevelThickness: borda, bevelSegments: 3, curveSegments: 5 });
  g0.rotateX(-Math.PI / 2); g0.translate(0, borda, 0);
  if (afina) { const p = g0.attributes.position; g0.computeBoundingBox(); const { min, max } = g0.boundingBox, mx = max.x, mz = max.z; for (let i = 0; i < p.count; i++) { const k = Math.max(0, p.getY(i)) / alt; p.setX(i, p.getX(i) - (p.getX(i) / mx) * afina * k); p.setZ(i, p.getZ(i) - (p.getZ(i) / mz) * afina * 0.85 * k - afina * 0.12 * k); } min; }
  const g = toCreasedNormals(g0, 0.7); g0.dispose(); return g;
}
const ret = (l, p) => [[-l / 2, -p / 2], [l / 2, -p / 2], [l / 2, p / 2], [-l / 2, p / 2]];

export function criarTeclado(caixa, inicial = {}) {
  let r; try { r = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" }); } catch { return null; }
  const op = { modelo: "keychron", disposicao: "abnt2", luz: "reativa", dica: "proxima", acento: "#ff7a45", erro: "#ff4f6d", parado: false, ...inicial };
  r.outputColorSpace = SRGBColorSpace; r.toneMapping = ACESFilmicToneMapping; r.toneMappingExposure = 0.82; r.shadowMap.enabled = true; r.shadowMap.type = PCFShadowMap; r.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  r.domElement.setAttribute("aria-hidden", "true"); caixa.append(r.domElement);
  const cena = new Scene(), cam = new PerspectiveCamera(26, 2, 0.1, 200), pm = new PMREMGenerator(r), amb = pm.fromScene(new RoomEnvironment(), 0.04); cena.environment = amb.texture; cena.environmentIntensity = 0.42; pm.dispose();
  const sol = new DirectionalLight("#fff4e6", 1.75); sol.position.set(-7, 15, 6); sol.castShadow = true; sol.shadow.mapSize.set(1536, 1536); sol.shadow.radius = 5; sol.shadow.bias = -0.0006; sol.shadow.normalBias = 0.02; Object.assign(sol.shadow.camera, { left: -14, right: 14, top: 8, bottom: -8, near: 1, far: 40 });
  cena.add(sol, new HemisphereLight("#dfe8ff", "#30281f", 0.4));
  const chao = new Mesh(new PlaneGeometry(80, 40), new ShadowMaterial({ opacity: 0.32 })); chao.rotation.x = -Math.PI / 2; chao.receiveShadow = true; cena.add(chao);

  let grupo = null, teclas = new Map(), info = null, m = null, lixo = [], ondas = [], mapaCalor = null, dicas = [], quadro = 0, antes = 0, vivo = true, visivel = true;
  const olho = { x: 0, y: 0, ax: 0, ay: 0, giro: 0, agiro: 0 }, c1 = new Color(), c2 = new Color(), branco = new Color("#ffffff");
  const guarda = (x) => (lixo.push(x), x);

  /** Um só desenho com todas as legendas: cada tecla usa o seu pedaço. */
  function legendas(l) {
    const U = 118, C = guardaCanvas(2048, 2048), g = C.getContext("2d"), lugar = new Map(); let x = 4, y = 4; g.textBaseline = "middle";
    const mac = m.forma === "magic", par = MAPAS[op.disposicao];
    for (const k of l) {
      const w = Math.round(k.l * U), h = Math.round(Math.min(k.p, 1) * U); if (x + w + 4 > 2048) { x = 4; y += U + 6; }
      const p = par[k.code], cx = x + w / 2, cy = y + h / 2; g.fillStyle = "#fff"; g.textAlign = "center";
      const fonte = (t, peso = 500) => (g.font = `${peso} ${t}px "IBM Plex Sans", "Helvetica Neue", Arial, sans-serif`);
      if (k.code === "Power") { g.strokeStyle = "#fff"; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, 24, 0, 7); g.stroke(); }
      else if (p && /^Key|^Semicolon$/.test(k.code) && /\p{L}/u.test(p[0])) { fonte(mac || m.redondo ? 50 : 56, 600); if (mac || m.redondo) g.fillText(p[1], cx, cy + 2); else { g.textAlign = "left"; g.fillText(p[1], x + w * 0.24, y + h * 0.34); } if (k.code === "KeyF" || k.code === "KeyJ") g.fillRect(cx - 13, y + h * 0.8, 26, 4); }
      else if (p) { fonte(42, 600); g.fillText(p[1], cx, y + h * 0.3); g.fillText(p[0], cx, y + h * 0.68); }
      else { const n = (mac && NOMES_MAC[k.code]) || (k.code in NOMES ? NOMES[k.code] : k.code.replace(/^Numpad/, "")); fonte(n.length > 1 ? (n.length > 5 ? 26 : 33) : 46, 600); if (k.l > 1.4 && n.length > 1 && !m.redondo) { g.textAlign = k.x > 11 ? "right" : "left"; g.fillText(n, k.x > 11 ? x + w - 22 : x + 22, k.p < 1 ? cy : y + h * 0.66); } else g.fillText(n, cx, cy); }
      lugar.set(k, [x / 2048, 1 - (y + h) / 2048, (x + w) / 2048, 1 - y / 2048]); x += w + 4;
    }
    const t = guarda(new CanvasTexture(C)); t.colorSpace = SRGBColorSpace; t.anisotropy = 8; return { t, lugar };
  }
  const guardaCanvas = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });
  function pratoTextura() { const C = guardaCanvas(128, 128), g = C.getContext("2d"), f = m.redondo ? g.createRadialGradient(64, 74, 8, 64, 64, 60) : g.createLinearGradient(0, 0, 128, 0); if (m.redondo) { f.addColorStop(0, "rgba(0,0,0,.42)"); f.addColorStop(0.86, "rgba(0,0,0,.2)"); f.addColorStop(0.95, "rgba(255,255,255,.16)"); f.addColorStop(1, "rgba(0,0,0,0)"); } else { f.addColorStop(0, "rgba(255,255,255,.14)"); f.addColorStop(0.5, "rgba(0,0,0,.2)"); f.addColorStop(1, "rgba(255,255,255,.14)"); } g.fillStyle = f; if (m.redondo) { g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill(); } else { g.beginPath(); g.roundRect(3, 3, 122, 122, 18); g.fill(); } const t = guarda(new CanvasTexture(C)); t.colorSpace = SRGBColorSpace; return t; }

  function montar() {
    if (grupo) { cena.remove(grupo); for (const x of lixo) x.dispose(); } lixo = []; teclas = new Map(); m = TECLADOS[op.modelo] || TECLADOS.keychron;
    grupo = new Group(); const d = disporTeclas(m.forma, op.disposicao); info = d; const borda = m.forma === "magic" ? 0.16 : m.alt < 0.2 ? 0.3 : 0.38, L = d.larg + borda * 2, P = d.prof + borda * 2, baixo = m.alt < 0.2, altCorpo = baixo ? 0.26 : 0.7;
    const matCorpo = guarda(new MeshStandardMaterial({ color: m.corpo, metalness: m.metal, roughness: m.liso })), corpo = new Mesh(guarda(bloco(ret(L, P), altCorpo, baixo ? 0.34 : 0.42, 0.07)), matCorpo); corpo.castShadow = corpo.receiveShadow = true; grupo.add(corpo);
    // o fundo onde as teclas encaixam: é por onde a luz escapa
    const matPlaca = guarda(new MeshStandardMaterial({ color: c1.set(m.corpo).multiplyScalar(m.luz ? 0.25 : baixo ? 0.8 : 0.5).clone(), roughness: 0.8, emissive: m.luz && m.luz !== "rgb" ? m.luz : "#000000", emissiveIntensity: m.luz ? 0.018 : 0 })), placa = new Mesh(guarda(new PlaneGeometry(d.larg + 0.1, d.prof + 0.1)), matPlaca); placa.rotation.x = -Math.PI / 2; placa.position.y = altCorpo + 0.004; placa.receiveShadow = true; grupo.add(placa);
    const { t: tex, lugar } = legendas(d.teclas), pratoTex = m.prato ? pratoTextura() : null, matPrato = pratoTex && guarda(new MeshBasicMaterial({ map: pratoTex, transparent: true, opacity: m.prato, depthWrite: false })), geos = new Map(), y0 = altCorpo + (baixo ? 0.01 : 0.1);
    for (const k of d.teclas) {
      const chave = k.pts ? "L" : `${k.l}x${k.p}`; let g = geos.get(chave);
      if (!g) { const v = VAO / 2, pts = k.pts ? k.pts.map(([a, b]) => { const cx = k.l / 2, cz = k.p / 2; let X = a - cx, Z = b - cz; const enc = (q, lim) => q; X += a === 0 ? v : a === k.l ? -v : v; Z += b === 0 ? v : b === k.p ? -v : -v; return [enc(X), -enc(Z)]; }).reverse() : ret(k.l - VAO, k.p - VAO); g = guarda(bloco(pts, m.alt, Math.min(m.raio, k.p * 0.3), Math.min(0.05, m.alt * 0.3), m.afina)); geos.set(chave, g); }
      const mod = !(MAPAS.us[k.code] || MAPAS.abnt2[k.code] || k.code === "Space" || /^Numpad\d/.test(k.code) || /^F([5-8])$/.test(k.code)), cor = m.destaque?.[k.code] || (mod ? m.mod : m.tecla), mat = guarda(new MeshStandardMaterial({ color: cor, roughness: m.metal > 0.5 ? 0.5 : 0.62, metalness: 0.02 })), corpoT = new Mesh(g, mat); corpoT.castShadow = corpoT.receiveShadow = true;
      const no = new Group(); no.add(corpoT); no.position.set(k.x + k.l / 2 - d.larg / 2, y0, k.z + k.p / 2 - d.prof / 2);
      const lt = k.l - VAO - m.afina * 2 - 0.04, pt = Math.min(k.p, 1) - VAO - m.afina * 2 - 0.04, dz = (k.pts ? -0.5 : 0) - m.afina * 0.12;
      if (matPrato && k.code !== "Space") { const q = m.redondo ? Math.min(lt, pt) : 0, pr = new Mesh(guarda(new PlaneGeometry(m.redondo ? (k.l > 1.4 ? lt * 0.94 : q) : lt, m.redondo ? q : pt)), matPrato); pr.rotation.x = -Math.PI / 2; pr.position.set(0, m.alt + 0.002, dz); no.add(pr); }
      const gl = guarda(new PlaneGeometry(k.l, Math.min(k.p, 1))), [u0, v0, u1, v1] = lugar.get(k), uv = gl.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, uv.getX(i) ? u1 : u0, uv.getY(i) ? v1 : v0); gl.scale(lt / k.l, pt / Math.min(k.p, 1), 1);
      const matL = guarda(new MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, color: m.letra, toneMapped: false })), leg = new Mesh(gl, matL); leg.rotation.x = -Math.PI / 2; leg.position.set(0, m.alt + 0.005, dz); no.add(leg);
      grupo.add(no); corpoT.userData.code = k.code;
      teclas.set(k.code, { k, no, corpoT, mat, matL, y0, y: 0, v: 0, alvo: 0, brilho: 0, corBrilho: new Color(op.acento), base: new Color(cor), letra: new Color(m.letra), px: no.position.x, pz: no.position.z });
    }
    if (m.forma === "magic" || baixo) grupo.rotation.x = 0.035; else grupo.rotation.x = 0.07;
    cena.add(grupo); ajustar(); pintar(); acordar();
  }
  function ajustar() {
    const w = Math.max(1, caixa.clientWidth), h = Math.max(1, caixa.clientHeight); r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    if (!info) return; const meia = Math.tan((cam.fov * Math.PI) / 360), L = info.larg + 1.5, P = info.prof + 1.6; info.dist = Math.max(L / 2 / (meia * cam.aspect), (P * 0.84) / 2 / meia) + P * 0.32; acordar();
  }
  const rgb = (x) => c2.setHSL((((x / (info.larg || 1) + 0.5) * 0.85 + olho.t * 0.05) % 1 + 1) % 1, 0.85, 0.6);
  /** Cor parada de cada tecla: calor dos erros, zona dos dedos, dica da próxima ou a cor do teclado. */
  function pintar() {
    for (const [code, t] of teclas) {
      let cor = t.base, letra = t.letra, forte = 0;
      if (mapaCalor) { const v = mapaCalor[code]; cor = v === undefined ? c1.copy(t.base).lerp(c2.set("#6d7280"), 0.45).clone() : c1.set("#3f9b6a").lerp(c2.set(v > 0.5 ? "#e0383e" : "#e9b63f"), v > 0.5 ? 1 : v * 2).clone(); if (v !== undefined && v > 0.5) cor = c1.set("#e9b63f").lerp(c2.set("#e0383e"), (v - 0.5) * 2).clone(); if (v !== undefined) letra = branco; }
      else if (op.dica === "dedos" && code in DEDO) { cor = c1.copy(t.base).lerp(c2.set(CORES_DEDO[DEDO[code]]), 0.72).clone(); letra = branco; }
      if (!mapaCalor && op.dica !== "nada" && dicas.includes(code)) { cor = c1.set(op.acento).clone(); letra = branco; forte = 0.12; }
      t.corAtual = cor; t.letraAtual = letra; t.forte = forte;
    }
    acordar();
  }
  function acordar() { if (!quadro && vivo && visivel) { antes = 0; quadro = requestAnimationFrame(passo); } }
  function passo(agora) {
    quadro = 0; if (!vivo || !visivel) return; const dt = Math.min(0.04, antes ? (agora - antes) / 1000 : 0.016); antes = agora; olho.t = agora / 1000; let mexe = false;
    ondas = ondas.filter((o) => agora - o.t0 < 1100); if (ondas.length) mexe = true;
    for (const t of teclas.values()) {
      const forca = (t.alvo - t.y) * 1500 - t.v * 58; t.v += forca * dt; t.y += t.v * dt; if (Math.abs(t.v) > 0.004 || Math.abs(t.alvo - t.y) > 0.0008) mexe = true; else { t.y = t.alvo; t.v = 0; } if (t.y < -m.curso * 1.08) { t.y = -m.curso * 1.08; t.v = 0; } if (op.parado) { t.y = t.alvo; t.v = 0; }
      t.no.position.y = t.y0 + t.y; t.brilho = t.alvo < 0 ? 1 : Math.max(0, t.brilho - dt * 3.4); if (t.brilho > 0) mexe = true;
      let onda = 0; for (const o of ondas) { const d = Math.hypot(t.px - o.x, t.pz - o.z), s = (agora - o.t0) / 1000, q = d - s * 13; onda += Math.exp(-q * q * 0.9) * Math.max(0, 1 - s / 1.05) * 0.85; }
      const luzOn = m.luz && op.luz !== "apagada", corLuz = m.luz === "rgb" ? rgb(t.px) : c2.set(m.luz || op.acento);
      t.mat.color.copy(t.corAtual); t.matL.color.copy(t.letraAtual); if (luzOn && !mapaCalor && t.letraAtual === t.letra) t.matL.color.lerp(corLuz, op.luz === "arco" ? 1 : m.luz === "rgb" ? Math.min(1, onda + 0.15) : 0.35 + Math.min(0.6, onda));
      t.mat.emissive.copy(corLuz).multiplyScalar(luzOn ? (op.luz === "arco" ? 0.07 : 0) + onda * 0.16 : 0); if (t.forte) t.mat.emissive.copy(c1.set(op.acento)).multiplyScalar(t.forte); if (t.brilho) { t.mat.emissive.lerp(t.corBrilho, t.brilho * 0.3); t.mat.color.lerp(t.corBrilho, t.brilho * 0.75); }
    }
    const k = op.parado ? 1 : Math.min(1, dt * 6); olho.x += (olho.ax - olho.x) * k; olho.y += (olho.ay - olho.y) * k; olho.giro += (olho.agiro - olho.giro) * k; if (Math.abs(olho.ax - olho.x) + Math.abs(olho.ay - olho.y) + Math.abs(olho.agiro - olho.giro) > 0.0012) mexe = true;
    const az = olho.x * 0.16 + olho.giro, el = Math.min(1.45, Math.max(0.5, 0.98 - olho.y * 0.1)); cam.position.set(Math.sin(az) * Math.cos(el) * info.dist, Math.sin(el) * info.dist, Math.cos(az) * Math.cos(el) * info.dist); cam.lookAt(0, 0.2, 0.1); r.render(cena, cam); if (mexe) quadro = requestAnimationFrame(passo);
  }
  /* mouse: a câmera acompanha de leve; arrastar gira; clicar numa tecla digita */
  const raio = new Raycaster(), pt = new Vector2(); let arrasto = null, apontada = null, clicar = null;
  const acha = (e) => { const b = r.domElement.getBoundingClientRect(); pt.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1); raio.setFromCamera(pt, cam); return raio.intersectObjects([...teclas.values()].map((t) => t.corpoT), false)[0]?.object.userData.code || null; };
  const ev = {
    pointermove: (e) => { const b = caixa.getBoundingClientRect(); if (arrasto) { olho.agiro = Math.max(-0.9, Math.min(0.9, arrasto.g + (arrasto.x - e.clientX) * 0.004)); if (Math.abs(arrasto.x - e.clientX) > 5) arrasto.mexeu = true; } else if (!op.parado && e.pointerType === "mouse") { olho.ax = ((e.clientX - b.left) / b.width) * 2 - 1; olho.ay = ((e.clientY - b.top) / b.height) * 2 - 1; } if (!arrasto) r.domElement.style.cursor = acha(e) ? "pointer" : "grab"; acordar(); },
    pointerleave: () => { olho.ax = olho.ay = 0; acordar(); },
    pointerdown: (e) => { const c = acha(e); arrasto = { x: e.clientX, g: olho.agiro, mexeu: false }; apontada = c; if (c) api.apertar(c); else r.domElement.setPointerCapture(e.pointerId); e.preventDefault(); },
    pointerup: () => { if (apontada) { api.soltar(apontada); if (!arrasto?.mexeu) clicar?.(apontada); } arrasto = apontada = null; }, pointercancel: () => { if (apontada) api.soltar(apontada); arrasto = apontada = null; }, dblclick: () => { olho.agiro = 0; acordar(); },
  };
  for (const [n, f] of Object.entries(ev)) r.domElement.addEventListener(n, f); r.domElement.style.touchAction = "pan-y";
  const ro = new ResizeObserver(ajustar); ro.observe(caixa); const io = new IntersectionObserver(([x]) => { visivel = x.isIntersecting && !document.hidden; if (visivel) acordar(); }); io.observe(caixa); const oculta = () => { visivel = !document.hidden; if (visivel) acordar(); }; document.addEventListener("visibilitychange", oculta);
  const api = {
    apertar(code, certo = true) { const t = teclas.get(code); if (!t) return; if (!t.alvo && m.luz && op.luz === "reativa" && !op.parado) { ondas.push({ x: t.px, z: t.pz, t0: performance.now() }); if (ondas.length > 6) ondas.shift(); } t.alvo = -m.curso; t.corBrilho.set(certo ? op.acento : op.erro); acordar(); },
    soltar(code) { const t = teclas.get(code); if (t) { t.alvo = 0; acordar(); } },
    soltarTudo() { for (const t of teclas.values()) t.alvo = 0; acordar(); },
    marcar(code, certo) { const t = teclas.get(code); if (t) { t.corBrilho.set(certo ? op.acento : op.erro); t.brilho = 1; acordar(); } },
    proximas(codes) { if (codes.join() === dicas.join()) return; dicas = codes; if (info) pintar(); },
    calor(mapa) { mapaCalor = mapa; pintar(); },
    mudar(n) { const remonta = (n.modelo && n.modelo !== op.modelo) || (n.disposicao && n.disposicao !== op.disposicao); Object.assign(op, n); remonta ? montar() : pintar(); },
    aoClicar(f) { clicar = f; }, tela: r.domElement, estado: () => ({ modelo: op.modelo, teclas: teclas.size, quadros: r.info.render.frame, desenhos: r.info.render.calls, baixas: [...teclas].filter(([, t]) => t.alvo < 0).map(([c]) => c), dicas, pos: (c) => { const t = teclas.get(c); if (!t) return null; const v = new Vector3(0, m.alt, 0); t.no.updateWorldMatrix(true, false); v.applyMatrix4(t.no.matrixWorld).project(cam); const b = r.domElement.getBoundingClientRect(); return [b.left + ((v.x + 1) / 2) * b.width, b.top + ((1 - v.y) / 2) * b.height]; } }),
    mover(novo) { novo.append(r.domElement); ro.disconnect(); io.disconnect(); caixa = novo; ro.observe(caixa); io.observe(caixa); ajustar(); },
    destruir() { vivo = false; cancelAnimationFrame(quadro); ro.disconnect(); io.disconnect(); document.removeEventListener("visibilitychange", oculta); for (const x of lixo) x.dispose(); amb.dispose(); r.dispose(); r.domElement.remove(); },
  };
  montar(); return api;
}
