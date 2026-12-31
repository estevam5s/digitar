// Som das teclas, feito na hora pelo navegador (nenhum arquivo de áudio). Cada tipo imita um mecanismo.
// ruido: [duração, frequência do filtro, abertura, força]; corpo: [frequência, duração, força]
const TIPOS = {
  tatil: { ruido: [0.022, 2600, 1.1, 0.5], corpo: [185, 0.06, 0.32], solta: 0.3 },
  linear: { ruido: [0.016, 1900, 0.9, 0.34], corpo: [150, 0.055, 0.34], solta: 0.24 },
  clique: { ruido: [0.012, 4300, 2.4, 0.75], corpo: [210, 0.045, 0.22], solta: 0.55, estalo: 3400 },
  topre: { ruido: [0.024, 1250, 0.9, 0.36], corpo: [118, 0.085, 0.5], solta: 0.22 },
  mola: { ruido: [0.02, 3500, 1.8, 0.7], corpo: [240, 0.1, 0.25], solta: 0.5, estalo: 2700, toque: 1650 },
  baixo: { ruido: [0.011, 2100, 0.8, 0.26], corpo: [230, 0.028, 0.14], solta: 0.12 },
};
let ctx, chiado;
export function tocar(tipo, volume, erro, solta) {
  try {
    ctx ||= new AudioContext(); if (ctx.state === "suspended") ctx.resume();
    if (!chiado) { chiado = ctx.createBuffer(1, ctx.sampleRate * 0.2, ctx.sampleRate); const d = chiado.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const s = TIPOS[tipo] || TIPOS.tatil, t = ctx.currentTime, varia = 0.94 + Math.random() * 0.12, forca = volume * (solta ? s.solta : 1) * 0.5, tom = (erro ? 0.62 : 1) * varia * (solta ? 1.25 : 1);
    const sai = ctx.createGain(); sai.gain.value = forca; sai.connect(ctx.destination);
    const [rd, rf, rq, rg] = s.ruido, n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), ng = ctx.createGain(); n.buffer = chiado; f.type = "bandpass"; f.frequency.value = rf * tom; f.Q.value = rq; ng.gain.setValueAtTime(rg, t); ng.gain.exponentialRampToValueAtTime(0.0001, t + rd * 2.2); n.connect(f).connect(ng).connect(sai); n.start(t, Math.random() * 0.1); n.stop(t + 0.08);
    const nota = (freq, dur, g, onda = "sine") => { const o = ctx.createOscillator(), og = ctx.createGain(); o.type = onda; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(freq * 0.7, t + dur); og.gain.setValueAtTime(g, t); og.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(og).connect(sai); o.start(t); o.stop(t + dur + 0.01); };
    if (!solta) nota(s.corpo[0] * tom, s.corpo[1], s.corpo[2]); if (s.estalo) nota(s.estalo * varia, 0.008, 0.22, "square"); if (s.toque && !solta) nota(s.toque * varia, 0.14, 0.03);
    setTimeout(() => sai.disconnect(), 260);
  } catch { /* sem áudio neste navegador */ }
}
