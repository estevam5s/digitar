import test from "node:test"; import assert from "node:assert/strict";
import { passos, LICOES, MAPAS, TECLADOS } from "../public/teclados.js"; import { PALAVRAS, CITACOES } from "../public/dados.js";
test("letra com acento pede a tecla morta e depois a vogal", () => {
  assert.deepEqual(passos("ã"), [{ code: "Quote", shift: false }, { code: "KeyA", shift: false }]);
  assert.deepEqual(passos("Ê"), [{ code: "Quote", shift: true }, { code: "KeyE", shift: true }]);
  assert.deepEqual(passos("ç"), [{ code: "Semicolon", shift: false }]); assert.deepEqual(passos("ç", "us").map((p) => p.code), ["Quote", "KeyC"]);
});
test("toda letra das palavras e citações tem tecla nas duas disposições", () => {
  const letras = new Set([...PALAVRAS.pt, ...PALAVRAS.en].join("") + JSON.stringify(CITACOES)); for (const d of Object.keys(MAPAS)) assert.deepEqual([...letras].filter((c) => /[\p{L}\d]/u.test(c) && !passos(c, d).length), [], d);
});
test("cada lição tem letras de verdade e cada teclado, um som", () => { for (const l of LICOES) for (const c of l.letras) assert.ok(passos(c).length, `${l.nome}: ${c}`); for (const t of Object.values(TECLADOS)) assert.ok(t.som); });
