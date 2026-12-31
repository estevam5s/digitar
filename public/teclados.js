// Teclados que a pessoa pode escolher e o mapa de cada disposição (ABNT2 e US internacional).
// Os desenhos são nossos, inspirados no formato e nas cores de cada modelo. Sem logotipo e sem vínculo com as marcas.
export const TECLADOS = {
  keychron: { marca: "Keychron", nome: "K2", forma: "75", corpo: "#33363b", metal: 0.35, liso: 0.55, tecla: "#4a4e55", mod: "#2b2d31", letra: "#f3f3f0", destaque: { Escape: "#e2632b", Enter: "#4a4e55" }, alt: 0.42, afina: 0.13, raio: 0.1, curso: 0.2, prato: 0.5, luz: "rgb", som: "tatil" },
  apple: { marca: "Apple", nome: "Magic Keyboard", forma: "magic", corpo: "#c9ccd1", metal: 0.85, liso: 0.38, tecla: "#fbfbfb", mod: "#fbfbfb", letra: "#4c4c50", alt: 0.1, afina: 0.01, raio: 0.13, curso: 0.06, prato: 0, luz: "", som: "baixo" },
  applepreto: { marca: "Apple", nome: "Magic preto", forma: "magic", corpo: "#3a3b3f", metal: 0.85, liso: 0.4, tecla: "#1b1c1f", mod: "#1b1c1f", letra: "#f2f2f4", alt: 0.1, afina: 0.01, raio: 0.13, curso: 0.06, prato: 0, luz: "", som: "baixo" },
  mxkeys: { marca: "Logitech", nome: "MX Keys", forma: "100", corpo: "#3b3d41", metal: 0.6, liso: 0.45, tecla: "#25272a", mod: "#25272a", letra: "#e9ecef", alt: 0.13, afina: 0.02, raio: 0.15, curso: 0.08, prato: 1, redondo: true, luz: "#ffffff", som: "baixo" },
  g915: { marca: "Logitech", nome: "G915 TKL", forma: "tkl", corpo: "#1c1d20", metal: 0.7, liso: 0.35, tecla: "#232427", mod: "#232427", letra: "#ffffff", alt: 0.18, afina: 0.05, raio: 0.09, curso: 0.12, prato: 0.4, luz: "rgb", som: "linear" },
  kumara: { marca: "Redragon", nome: "Kumara", forma: "tkl", corpo: "#17171a", metal: 0.15, liso: 0.7, tecla: "#1f1f23", mod: "#1f1f23", letra: "#ff5548", alt: 0.46, afina: 0.14, raio: 0.08, curso: 0.22, prato: 0.5, luz: "#ff2d20", som: "clique" },
  huntsman: { marca: "Razer", nome: "Huntsman TE", forma: "tkl", corpo: "#111214", metal: 0.5, liso: 0.5, tecla: "#1a1b1e", mod: "#1a1b1e", letra: "#58f06a", alt: 0.42, afina: 0.13, raio: 0.09, curso: 0.18, prato: 0.5, luz: "#44e05a", som: "linear" },
  hhkb: { marca: "HHKB", nome: "Professional", forma: "60", corpo: "#e4dfd2", metal: 0, liso: 0.8, tecla: "#efebe0", mod: "#bdb8ac", letra: "#4a4740", alt: 0.44, afina: 0.14, raio: 0.09, curso: 0.2, prato: 0.6, luz: "", som: "topre" },
  modelm: { marca: "IBM", nome: "Model M", forma: "100", corpo: "#cfc8b6", metal: 0, liso: 0.85, tecla: "#ece7da", mod: "#b4aea0", letra: "#33312c", alt: 0.52, afina: 0.16, raio: 0.07, curso: 0.24, prato: 0.7, luz: "", som: "mola" },
};
export const DISPOSICOES = { abnt2: "ABNT2", us: "US internacional" };

/* tecla física (KeyboardEvent.code) -> [normal, com shift] */
const LINHA = { KeyQ: "q", KeyW: "w", KeyE: "e", KeyR: "r", KeyT: "t", KeyY: "y", KeyU: "u", KeyI: "i", KeyO: "o", KeyP: "p", KeyA: "a", KeyS: "s", KeyD: "d", KeyF: "f", KeyG: "g", KeyH: "h", KeyJ: "j", KeyK: "k", KeyL: "l", KeyZ: "z", KeyX: "x", KeyC: "c", KeyV: "v", KeyB: "b", KeyN: "n", KeyM: "m" };
const letras = Object.fromEntries(Object.entries(LINHA).map(([c, l]) => [c, [l, l.toUpperCase()]]));
const num = (s) => Object.fromEntries([..."1234567890"].map((d, i) => [`Digit${d}`, [d, s[i]]]));
export const MAPAS = {
  abnt2: { ...letras, ...num("!@#$%¨&*()"), Backquote: ["'", '"'], Minus: ["-", "_"], Equal: ["=", "+"], BracketLeft: ["´", "`"], BracketRight: ["[", "{"], Semicolon: ["ç", "Ç"], Quote: ["~", "^"], Backslash: ["]", "}"], IntlBackslash: ["\\", "|"], Comma: [",", "<"], Period: [".", ">"], Slash: [";", ":"], IntlRo: ["/", "?"] },
  us: { ...letras, ...num("!@#$%^&*()"), Backquote: ["`", "~"], Minus: ["-", "_"], Equal: ["=", "+"], BracketLeft: ["[", "{"], BracketRight: ["]", "}"], Backslash: ["\\", "|"], Semicolon: [";", ":"], Quote: ["'", '"'], Comma: [",", "<"], Period: [".", ">"], Slash: ["/", "?"] },
};
const MORTAS = { abnt2: { "\u0301": ["BracketLeft", 0], "\u0300": ["BracketLeft", 1], "\u0303": ["Quote", 0], "\u0302": ["Quote", 1], "\u0308": ["Digit6", 1] }, us: { "\u0301": ["Quote", 0], "\u0300": ["Backquote", 0], "\u0303": ["Backquote", 1], "\u0302": ["Digit6", 1], "\u0308": ["Quote", 1], "\u0327": ["Quote", 0] } };
const inverso = {};
for (const d of Object.keys(MAPAS)) { inverso[d] = { " ": ["Space", 0] }; for (const [c, par] of Object.entries(MAPAS[d])) par.forEach((ch, i) => (inverso[d][ch] ??= [c, i])); }
/** Sequência de teclas para escrever uma letra: "ã" no ABNT2 é til e depois A. Cada passo: { code, shift }. */
export function passos(ch, disp = "abnt2") {
  const direto = inverso[disp][ch]; if (direto) return [{ code: direto[0], shift: !!direto[1] }];
  const [base, marca] = ch.normalize("NFD"), m = MORTAS[disp][marca], b = inverso[disp][base];
  return m && b ? [{ code: m[0], shift: !!m[1] }, { code: b[0], shift: !!b[1] }] : [];
}
/** Dedo de cada tecla, da mínima esquerda (0) à mínima direita (7). Polegar é 8. */
export const DEDO = Object.fromEntries([["Backquote Digit1 KeyQ KeyA KeyZ Tab CapsLock ShiftLeft ControlLeft IntlBackslash", 0], ["Digit2 KeyW KeyS KeyX", 1], ["Digit3 KeyE KeyD KeyC", 2], ["Digit4 Digit5 KeyR KeyT KeyF KeyG KeyV KeyB", 3], ["Digit6 Digit7 KeyY KeyU KeyH KeyJ KeyN KeyM", 4], ["Digit8 KeyI KeyK Comma", 5], ["Digit9 KeyO KeyL Period", 6], ["Digit0 Minus Equal Backspace KeyP BracketLeft BracketRight Backslash Semicolon Quote Enter Slash IntlRo ShiftRight", 7], ["Space", 8]].flatMap(([l, n]) => l.split(" ").map((c) => [c, n])));
export const NOMES_DEDO = ["mínimo esquerdo", "anelar esquerdo", "médio esquerdo", "indicador esquerdo", "indicador direito", "médio direito", "anelar direito", "mínimo direito", "polegar"];
export const CORES_DEDO = ["#e25c7a", "#e8954a", "#e6c84b", "#74c365", "#4fbfb0", "#5b9ee6", "#8a7be8", "#cf74d6", "#9aa0ab"];

/* lições: cada uma acrescenta teclas, da fileira do meio para fora */
export const LICOES = [
  { id: 1, nome: "Fileira do meio", letras: "asdfjklç", dica: "Indicadores no F e no J, que têm a marquinha. É daqui que os dedos saem e para cá que voltam." },
  { id: 2, nome: "Indicadores", letras: "asdfghjklç", dica: "G e H são dos indicadores. Estique o dedo, sem tirar a mão do lugar." },
  { id: 3, nome: "E, I, R, U", letras: "asdfghjklçeiru", dica: "As vogais que mais aparecem em português entram agora." },
  { id: 4, nome: "Fileira de cima", letras: "asdfghjklçqwertyuiop", dica: "Suba um dedo de cada vez e volte para a fileira do meio." },
  { id: 5, nome: "V, B, N, M", letras: "asdfghjklçqwertyuiopvbnm", dica: "Todos do indicador e desce para a direita: o caminho é menor do que parece." },
  { id: 6, nome: "Alfabeto inteiro", letras: "abcdefghijklmnopqrstuvwxyzç", dica: "Z, X e C são da mão esquerda. Agora são todas as letras." },
  { id: 7, nome: "Acentos", letras: "abcdefghijlmnopqrstuvxzçáéíóúâêôãõà", so: "áéíóúâêôãõàç", dica: "Aperte o acento, solte, e só então a vogal. O teclado mostra as duas teclas na ordem." },
  { id: 8, nome: "Números", letras: "0123456789", numeros: true, dica: "Cada número é do dedo que cuida da coluna logo abaixo." },
];
