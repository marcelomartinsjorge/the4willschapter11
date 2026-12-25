/* ==========================================================================
   Capítulo XI · os minijogos.
   Uma língua só nos quatro: luz é gente, a mão de pedra fica entre a luz e o que vem.
   (P3) quem dobrou a vigia do poente no Cap. VIII vê o primeiro bronze 0,6 s antes.
   1 Duas mãos  · um contra um, as duas mãos bastam. Os três juntos, não.   (a03: "Um contra um, nenhum dos três me alcança.")
   2 A vela     · 1ª noite: proteger custa ar. 2ª: nem todo vento é ruim. 3ª: tirar a mão.
   3 A praça    · a mão dele é do tamanho de quem ainda vive pelo que é dele. (codex: "Quanto mais gente vive pelo que é delas…")
   ========================================================================== */
(() => {
'use strict';
// o relógio para com a aba escondida (ligação, troca de app, tela bloqueada) e volta de onde parou
(() => {
  const real = performance.now.bind(performance), raf = window.requestAnimationFrame.bind(window); let fora = 0, desde = null;
  performance.now = () => (desde == null ? real() : desde) - fora;
  window.requestAnimationFrame = (f) => raf(() => f(performance.now()));
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (desde == null) desde = real(); } else if (desde != null) { fora += real() - desde; desde = null; } });
})();
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), VEL = () => window.__RAPIDO || 1;
const PT = () => { try { return localStorage.getItem('livro_lang') === 'pt'; } catch (e) { return false; } };
const T = (a, b) => (PT() ? a : b), TOQUE = matchMedia('(pointer: coarse)').matches, REDUZ = matchMedia('(prefers-reduced-motion: reduce)').matches;
const IMG = (n, png) => { const i = new Image(); const p = matchMedia('(max-width: 900px), (max-height: 500px)').matches; i.onerror = () => { i.onerror = null; i.src = 'assets/images/' + n + '.jpg'; }; i.src = png ? 'assets/images/' + n + '.png' : p ? 'assets/images/m/' + n + '.webp' : 'assets/images/' + n + '.jpg'; return i; };
const MAO = IMG('mao-pedra', 1), VALE = IMG('vale-velas'), VELA = IMG('c02-mao-vela'), PEDRA = IMG('visao-mesa');
const ROSTO = { mad: new Image(), maior: new Image() }; ROSTO.mad.src = 'assets/images/rosto-madrinha.webp'; ROSTO.maior.src = 'assets/images/rosto-maior.webp';
const ok = (i) => i.complete && i.naturalWidth;

// ---- a tela, o laço e o que os quatro têm em comum
function abre(cls) {
  const o = document.createElement('div'); o.className = 'mg n11 ' + cls; document.body.appendChild(o); document.body.classList.add('mg-on', 'overlay-on');
  const cv = document.createElement('canvas'); o.appendChild(cv); const g = { o, cv, cx: cv.getContext('2d'), W: 0, H: 0, vivo: true };
  const fit = () => { const d = Math.min(devicePixelRatio || 1, TOQUE ? 1.5 : 2); g.W = innerWidth; g.H = innerHeight; cv.width = g.W * d; cv.height = g.H * d; cv.style.width = g.W + 'px'; cv.style.height = g.H + 'px'; g.cx.setTransform(d, 0, 0, d, 0, 0); g.aoMudar && g.aoMudar(); };
  fit(); addEventListener('resize', fit); g.fit = fit;
  g.fecha = () => { g.vivo = false; removeEventListener('resize', fit); document.body.classList.remove('mg-on', 'overlay-on'); o.classList.add('out'); setTimeout(() => o.remove(), 600); };
  // o relógio soma pedaços curtos: se o quadro atrasa ou a aba some, o jogo espera
  g.laco = (f) => new Promise((res) => { let ult = null; const p = (n) => { if (!g.vivo) return; const dt = ult == null ? 0 : Math.min(.05, (n - ult) / 1000) * VEL(); ult = n; const r = f(dt); if (r !== undefined) return res(r); requestAnimationFrame(p); }; requestAnimationFrame(p); });
  window.__J11 = g; return g;
}
function intro(g, tit, linhas) {
  return new Promise((res) => { const d = document.createElement('div'); d.className = 'mg-intro'; d.innerHTML = `<h3>${tit}</h3>${linhas.map((l) => `<p>${l}</p>`).join('')}<button type="button">${T('Começar', 'Begin')}</button>`; g.o.appendChild(d); d.querySelector('button').onclick = () => { d.remove(); res(); }; });
}
function fundo(g, img, escuro) {
  const { cx, W, H } = g; cx.fillStyle = '#050406'; cx.fillRect(0, 0, W, H);
  if (ok(img)) { const k = Math.max(W / img.naturalWidth, H / img.naturalHeight), w = img.naturalWidth * k, h = img.naturalHeight * k; cx.globalAlpha = 1 - escuro; cx.drawImage(img, (W - w) / 2, (H - h) / 2, w, h); cx.globalAlpha = 1; }
}
// a luz é desenhada uma vez e carimbada: 150 chamas num celular simples não podem criar 150 gradientes por quadro
const CAR = {}; function carimbo(c) { if (CAR[c]) return CAR[c]; const s = document.createElement('canvas'); s.width = s.height = 64; const x = s.getContext('2d'), r = x.createRadialGradient(32, 32, 0, 32, 32, 32); const K = { ouro: ['255,244,214', '255,176,76', '220,80,20'], azul: ['230,240,255', '100,150,255', '30,60,170'], brasa: ['150,96,70', '90,50,36', '40,20,16'] }[c]; r.addColorStop(0, `rgba(${K[0]},1)`); r.addColorStop(.28, `rgba(${K[1]},.75)`); r.addColorStop(1, `rgba(${K[2]},0)`); x.fillStyle = r; x.fillRect(0, 0, 64, 64); return (CAR[c] = s); }
const luz = (cx, x, y, r, a, c = 'ouro') => { if (a <= .01) return; cx.globalAlpha = Math.min(1, a); cx.drawImage(carimbo(c), x - r, y - r, r * 2, r * 2); cx.globalAlpha = 1; };
function maoDe(cx, x, y, h, rot, a, espelha) { if (!ok(MAO)) { luz(cx, x, y, h * .4, .5); return; } const w = h * MAO.naturalWidth / MAO.naturalHeight; cx.save(); cx.globalAlpha = a; cx.translate(x, y); cx.rotate(rot); if (espelha) cx.scale(-1, 1); cx.drawImage(MAO, -w / 2, -h / 2, w, h); cx.restore(); }
function fala(g, t, a = 1, y = .1) { if (!t) return; const { cx, W, H } = g; cx.save(); cx.globalAlpha = clamp(a, 0, 1); let f = clamp(W * .026, 17, 27); cx.font = `600 ${f}px Cinzel, Georgia, serif`; while (cx.measureText(t).width > W - 36 && f > 12) { f--; cx.font = `600 ${f}px Cinzel, Georgia, serif`; } cx.textAlign = 'center'; cx.fillStyle = '#fbf3e2'; cx.shadowColor = '#000'; cx.shadowBlur = 12; cx.fillText(t, W / 2, H * y + 14); cx.restore(); }

// ==================================================================== 1 · DUAS MÃOS (a04)
// Seis companhias e Laura no meio. A mão fica onde o jogador a deixa.
//   a água:   as chamas estremecem, param de estremecer, e só então ela bate (Kélua esconde: é preciso lembrar)
//   o bronze: três passos e um silêncio; no silêncio ele escolhe para onde vai. No fim, o silêncio não vem (Cap. VIII)
//   os três:  mais alvos do que mãos. Quem fica debaixo delas é escolha do jogador; quantos ficam, o Cap. VIII já decidiu.
async function duasMaos({ Som, sobreviventes = 40 }) {
  const g = abre('mg-duas-n'), cx = g.cx;
  await intro(g, T('Duas mãos', 'Two hands'), [
    T('Cada grupo de luzes é uma companhia sua, no vale.', 'Each cluster of lights is one of your companies, in the valley.'),
    T('O que está debaixo de uma mão não apaga. A mão fica onde você a deixa.', 'What lies under a hand does not go out. The hand stays where you leave it.'),
    TOQUE ? T('Toque num grupo, ou arraste a mão até ele.', 'Tap a cluster, or drag a hand to it.') : T('Clique num grupo, ou arraste a mão até ele.', 'Click a cluster, or drag a hand to it.')]);
  const LUG = [[.2, .3], [.2, .72], [.5, .2], [.5, .84], [.8, .3], [.8, .72], [.5, .52]], F = TOQUE ? 1.3 : 1;
  const G = LUG.map(([x, y], k) => ({ k, x, y, laura: k === 6, vivo: 1, treme: 0, ch: Array.from({ length: 20 }, (_, j) => { const a = j * 2.4, r = Math.sqrt(j / 20); return { x: Math.cos(a) * r, y: Math.sin(a) * r, v: 1, f: Math.random() * 6 }; }) }));
  G[6].ch[0].laura = true; let X, Y, R, RG; const mede = () => { const m = 70, alt = g.H - m - 30; X = (x) => g.W * (.06 + .88 * x); Y = (y) => m + alt * (.04 + .92 * y); RG = Math.min(g.W * .115, alt * .125, 78); R = RG * 1.3; }; g.aoMudar = mede; mede();
  const maos = [{ x: .36, y: .52, tx: .36, ty: .52, p: null, r: 1 }, { x: .64, y: .52, tx: .64, ty: .52, p: null, r: 1 }];
  const dist = (m, c, alvo) => Math.hypot(X(alvo ? m.tx : m.x) - X(c.x), Y(alvo ? m.ty : m.y) - Y(c.y)), sob = (c) => maos.some((m) => dist(m, c) < R * .62);
  const pos = (e) => [(e.clientX / g.W - .06) / .88, ((e.clientY - 70) / (g.H - 100) - .04) / .92];
  let mexeu = 0; const est = { fase: 'agua', alvos: [], G, maos, salvos: 0, perdidos: 0, X, Y, R: () => R };
  g.cv.addEventListener('pointerdown', (e) => {
    mexeu++; const [x, y] = pos(e), px = e.clientX, py = e.clientY;
    let m = maos.filter((q) => q.p == null && Math.hypot(X(q.tx) - px, Y(q.ty) - py) < R).sort((a, b) => Math.hypot(X(a.tx) - px, Y(a.ty) - py) - Math.hypot(X(b.tx) - px, Y(b.ty) - py))[0];
    const c = G.filter((q) => q.vivo > 0).map((q) => [Math.hypot(X(q.x) - px, Y(q.y) - py), q]).sort((a, b) => a[0] - b[0])[0];
    if (m) { m.p = e.pointerId; m.dx = m.tx - x; m.dy = m.ty - y; m.andou = 0; try { g.cv.setPointerCapture(e.pointerId); } catch (x) {} return; }
    // toque num grupo: vai a mão que não está segurando nada em perigo; no empate, a mais perto
    const livre = maos.filter((q) => q.p == null); if (!livre.length) return;
    const peso = (q) => (G.some((z) => z.vivo > 0 && z.alvo && dist(q, z, 1) < R * .62) ? 1e4 : 0) + Math.hypot(X(q.tx) - px, Y(q.ty) - py);
    m = livre.sort((a, b) => peso(a) - peso(b))[0]; if (c && c[0] < R * 1.15) { m.tx = c[1].x; m.ty = c[1].y; } else { m.tx = clamp(x, 0, 1); m.ty = clamp(y, 0, 1); }
  });
  g.cv.addEventListener('pointermove', (e) => { const m = maos.find((q) => q.p === e.pointerId); if (!m) return; const [x, y] = pos(e); m.tx = clamp(x + m.dx, 0, 1); m.ty = clamp(y + m.dy, 0, 1); });
  const solta = (e) => { const m = maos.find((q) => q.p === e.pointerId); if (!m) return; m.p = null; const c = G.filter((q) => q.vivo > 0).sort((a, b) => dist(m, a, 1) - dist(m, b, 1))[0]; if (c && dist(m, c, 1) < R * .8) { m.tx = c.x; m.ty = c.y; } };
  g.cv.addEventListener('pointerup', solta); g.cv.addEventListener('pointercancel', solta);
  let texto = '', textoA = 0, sombra = null, abalo = 0, rosto = null; const diz = (t) => { texto = t; textoA = 0; };
  const apaga = (c) => { if (c.vivo <= 0) return; c.vivo = 0; c.caiu = est.fase; est.perdidos++; Som.sfx('chamas-apagam', .7); };
  const vivos = () => G.filter((c) => c.vivo > 0 && !c.laura);
  const sorteia = (l, n) => l.slice().sort(() => Math.random() - .5).slice(0, n);
  // roteiro: cada passo diz quanto dura e o que acontece em cada quadro
  const fila = []; const passo = (d, ini, meio, fim) => fila.push({ d, ini, meio, fim, t: 0, on: false });
  const bate = (c) => { if (sob(c)) { est.salvos++; c.clarao = 1; } else apaga(c); c.alvo = false; };
  const agua = () => { let A = [];
    passo(1.5 * F, () => { A = sorteia(vivos(), 2); est.alvos = A; A.forEach((c) => { c.alvo = true; }); Som.sfx('mar-recua', .7); }, () => A.forEach((c) => { c.treme = 1; }), () => A.forEach((c) => { c.treme = 0; }));
    passo(1.5 * F);
    passo(.9, () => { sombra = { t: 'agua', A, k: 0 }; Som.sfx('onda-chamas', .6); }, (k) => { sombra.k = k; rosto = { n: 'mad', a: .55 * k, e: k * .5 }; }, () => { A.forEach(bate); est.alvos = []; });   // Kélua só aparece na onda
    passo(1.1, null, (k) => { if (sombra) sombra.k = 1 + k; rosto = { n: 'mad', a: .55 * (1 - k), e: .5 + k * .5 }; }, () => { sombra = null; rosto = null; }); };
  const PAS = .6 * F, col = [{ y: .3, x: -.12, c: null }, { y: .72, x: -.12, c: null }];
  const bronze = (n, quebra) => { for (let k = 0; k < n; k++) { const ult = quebra && k === n - 1;
    passo(ult ? .05 : 1.25 * F + (!k && c8().vigia === 'oeste' ? .6 : 0), () => { if (!k) { est.fase = 'bronze'; diz(T('O bronze. Três passos e um silêncio.', 'The bronze. Three steps and a silence.')); } if (ult) diz(T('Desta vez, o silêncio não vem.', 'This time, the silence does not come.')); const quer = [.2, .5, .8][k % 3], v = sorteia(vivos(), 9).sort((a, b) => Math.abs(a.x - quer) - Math.abs(b.x - quer)).slice(0, 2).sort((a, b) => a.y - b.y); col.forEach((q, i) => { q.c = v[i] || null; if (q.c) q.c.alvo = true; q.x0 = q.x; q.y0 = q.y; }); est.alvos = v; });
    for (let p = 1; p <= (ult ? 4 : 3); p++) passo(PAS, () => { if (p === 1) Som.sfx('compasso-tres', .8); abalo = .5; }, (z) => col.forEach((q) => { if (!q.c) return; const u = (p - 1 + Math.min(1, z * 2)) / (ult ? 4 : 3); q.x = q.x0 + (q.c.x - .13 - q.x0) * u; q.y = q.y0 + (q.c.y - q.y0) * u; }), p === (ult ? 4 : 3) ? () => { col.forEach((q) => { if (q.c) bate(q.c); q.c = null; }); est.alvos = []; } : null); } };
  const juntos = (ela) => { let A = [], f = null;
    passo(2.7 * F, () => { est.fase = 'tres'; if (est.antes == null) est.antes = vivos().length; const v = vivos().sort(() => Math.random() - .5); A = v.slice(0, 5); if (ela && G[6].vivo > 0) A.splice(0, 1, G[6]); f = A[0] || null; est.alvos = A; A.forEach((c, i) => { c.alvo = true; c.quem = i === 0 ? 'punho' : i < 3 ? 'agua' : 'bronze'; }); Som.sfx('mar-recua', .5); Som.sfx('compasso-tres', .6); Som.sfx('maior-chao', .5); }, () => A.forEach((c) => { c.treme = 1; }), () => A.forEach((c) => { c.treme = 0; }));
    passo(.7, () => { sombra = { t: 'tres', A, k: 0 }; }, (k) => { sombra.k = k; }, () => { A.forEach(bate); abalo = 1; Som.sfx('maior-chao', .8); });
    passo(.9, null, (k) => { sombra.k = 1 + k; }, () => { sombra = null; est.alvos = []; }); };
  passo(1.6, () => diz(T('A água. Ela bate onde a luz estremeceu.', 'The water. It strikes where the light trembled.'))); agua(); agua(); bronze(3, true);
  passo(2.2, () => { col.forEach((q) => { q.x0 = q.x; }); diz(T('Agora os três, na mesma hora.', 'Now the three, in the same hour.')); }, (k) => col.forEach((q) => { q.x = q.x0 + (-.2 - q.x0) * k; })); juntos(false); juntos(true);
  // o Maior aperta as mãos: sobra o que cabe debaixo delas
  const alvo = Math.max(2, Math.round(sobreviventes / 2000 * 140));
  passo(3.4, () => { est.fase = 'fim'; diz(T('O Maior cai em cima das minhas mãos.', 'The Biggest falls on my hands.')); Som.sfx('maior-chao', .9); abalo = 1.4;
    const todas = G.flatMap((c) => (c.vivo > 0 || c.laura ? c.ch.filter((h) => c.vivo > 0 || h.laura).map((h) => ({ h, c, d: Math.min(...maos.map((m) => Math.hypot(X(m.x) - X(c.x) - h.x * RG, Y(m.y) - Y(c.y) - h.y * RG))) })) : [])).sort((a, b) => b.d - a.d);
    const L0 = G[6].ch[0]; const mata = todas.filter((q) => q.h !== L0); mata.slice(0, Math.max(0, mata.length - (alvo - 1))).forEach((q, i, l) => { q.h.morre = i / l.length; }); for (let i = mata.length; i < alvo - 1; i++) G[6].ch[1 + i].fica = true; },
    (k) => { rosto = k < .72 ? { n: 'maior', a: .68 * Math.min(1, k / .1) * Math.min(1, (.72 - k) / .34), e: k } : null; maos.forEach((m) => { m.r = 1 - .45 * k; }); G.forEach((c) => c.ch.forEach((h) => { if (h.morre != null && h.v > 0 && k > h.morre) { h.v = 0; if (Math.random() < .06) Som.sfx('chamas-apagam', .35); } })); });
  passo(3, () => { est.fase = 'abre'; diz(T('Abro as mãos.', 'I open my hands.')); }, (k) => maos.forEach((m) => { m.a = 1 - k; }));
  g.est = est; let tt = 0;
  await g.laco((dt) => {
    tt += dt; const { W, H } = g; const at = fila[0]; if (!at) return true;
    if (!at.on) { at.on = true; at.ini && at.ini(); } at.t += dt; const k = Math.min(1, at.t / at.d); at.meio && at.meio(k); if (at.t >= at.d) { at.fim && at.fim(); fila.shift(); }
    maos.forEach((m) => { const v = Math.min(1, dt * (m.p != null ? 22 : 11)); m.x += (m.tx - m.x) * v; m.y += (m.ty - m.y) * v; });
    abalo = Math.max(0, abalo - dt * 2.2); cx.save(); if (abalo && !REDUZ) cx.translate(Math.sin(tt * 70) * abalo * 4, Math.cos(tt * 63) * abalo * 3);
    fundo(g, VALE, .25); if (rosto) { est.rosto = rosto.n; rostoEm(g, rosto, tt); }
    // o que vem, desenhado por baixo das luzes
    if (sombra) { const ks = sombra.k; for (const c of sombra.A) { const q = sombra.t === 'agua' ? 'agua' : c.quem, x = X(c.x), y = Y(c.y);
      if (q === 'agua') {   // a água sobe do chão em volta do grupo e fecha
        const e = Math.min(1, ks), a = ks > 1 ? 2 - ks : .35 + .65 * e, r0 = RG * (2.7 - 1.65 * e); const gr = cx.createRadialGradient(x, y, r0 * .25, x, y, r0 * 1.25); gr.addColorStop(0, `rgba(10,34,56,${(ks > 1 ? .55 : .1) * a})`); gr.addColorStop(.72, `rgba(24,78,116,${.75 * a})`); gr.addColorStop(.8, `rgba(190,228,245,${.8 * a})`); gr.addColorStop(.86, `rgba(40,104,146,${.6 * a})`); gr.addColorStop(1, 'rgba(8,24,40,0)'); cx.fillStyle = gr; cx.beginPath(); for (let z = 0; z <= 40; z++) { const an = z / 40 * 6.283, rr = r0 * 1.25 * (1 + .05 * Math.sin(an * 7 + tt * 6)); cx.lineTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr * .92); } cx.fill(); }
      else if (q === 'punho') { const e = Math.min(1, ks), a = ks > 1 ? 2 - ks : e; cx.fillStyle = `rgba(0,0,0,${.75 * a})`; cx.beginPath(); cx.ellipse(x, y, RG * (2.6 - 1.2 * e), RG * (2.2 - 1.1 * e), 0, 0, 6.283); cx.fill(); }
      else bronzeEm(cx, X(-.1 + (c.x - .06) * Math.min(1, ks)), y, RG, tt, ks > 1 ? 2 - ks : 1); } }
    if (est.fase === 'bronze' || est.fase === 'tres') col.forEach((q) => { if (q.x > -.15) bronzeEm(cx, X(q.x), Y(q.y), RG, tt, 1); if (q.c && at.d > 1) { cx.strokeStyle = `rgba(222,170,90,${.35 + .3 * Math.sin(tt * 9)})`; cx.lineWidth = 2; cx.setLineDash([3, 9]); cx.beginPath(); cx.moveTo(X(q.x) + RG * .5, Y(q.y)); cx.lineTo(X(q.c.x), Y(q.c.y)); cx.stroke(); cx.setLineDash([]); } });
    for (const c of G) { const tre = c.treme, cl = c.clarao ? (c.clarao = Math.max(0, c.clarao - dt * 1.4)) : 0;
      for (const h of c.ch) { const viva = h.v > 0 && (c.vivo > 0 || h.laura || h.fica); if (!viva) { luz(cx, X(c.x) + h.x * RG, Y(c.y) + h.y * RG, 5, .3, 'brasa'); continue; } const gr = h.laura; const o = tre ? .35 + .45 * Math.abs(Math.sin(tt * 17 + h.f)) : .78 + .22 * Math.sin(tt * 4 + h.f); luz(cx, X(c.x) + h.x * RG + (tre && !REDUZ ? Math.sin(tt * 40 + h.f) * 2.5 : 0), Y(c.y) + h.y * RG, (gr ? (est.fase === 'abre' ? 34 : 19) : 10) * (1 + cl * .5), o + cl * .3, tre ? 'azul' : 'ouro'); } }
    for (const m of maos) { const x = X(m.x), y = Y(m.y), r = R * m.r, a = m.a == null ? 1 : m.a, segura = G.some((c) => c.vivo > 0 && dist(m, c) < R * .62); cx.globalAlpha = a; const gr = cx.createRadialGradient(x, y, r * .2, x, y, r); gr.addColorStop(0, `rgba(255,226,170,${segura ? .22 : .08})`); gr.addColorStop(1, 'rgba(255,226,170,0)'); cx.fillStyle = gr; cx.beginPath(); cx.arc(x, y, r, 0, 6.283); cx.fill(); cx.strokeStyle = `rgba(255,232,190,${segura ? .75 : .35})`; cx.lineWidth = segura ? 2.5 : 1.5; cx.beginPath(); cx.arc(x, y, r, 0, 6.283); cx.stroke(); cx.globalAlpha = 1; maoDe(cx, x, y, r * 1.75, m === maos[0] ? -.12 : .12, (segura ? .5 : .62) * a, m === maos[1]); }
    cx.restore(); textoA = Math.min(1, textoA + dt * 2); fala(g, texto, textoA, .025);
  });
  g.fecha(); return { salvos: est.salvos, perdidos: est.perdidos, antes: est.antes, mexeu };   // antes = companhias de pé quando os três se juntam (de 6)
}
// o bronze visto de cima: ombro, elmo e a sombra comprida, em fila, no mesmo passo
// o rosto fica atrás das luzes, transparente: o da Madrinha ondula na água; o do Maior desce
function rostoEm(g, r, t) {
  const i = ROSTO[r.n]; if (!ok(i) || r.a <= .01) return; const { cx, W, H } = g, mad = r.n === 'mad';
  const h = Math.min(H * (mad ? .92 : .95 + .3 * r.e), W * (mad ? 1.35 : 1.4 + .3 * r.e)), w = h * i.naturalWidth / i.naturalHeight, x = (W - w) / 2, y = H * .52 - h * .48 + (mad ? (1 - r.e) * 24 : (r.e - .4) * 60);
  cx.save(); cx.globalAlpha = r.a; if (mad && !REDUZ) { const c = rostoEm.c = rostoEm.c || Object.assign(document.createElement('canvas'), { width: 340, height: 520 }), q = c.getContext('2d'), N = 52; q.clearRect(0, 0, 340, 520); for (let k = 0; k < N; k++) q.drawImage(i, 0, k * i.naturalHeight / N, i.naturalWidth, i.naturalHeight / N, 10 + Math.sin(k * .42 + t * 5) * 4, k * 10, 320, 10); cx.drawImage(c, x - w * .031, y, w * 1.0625, h); } else cx.drawImage(i, x, y, w, h); cx.restore();
}
function bronzeEm(cx, x, y, r, t, a) { cx.save(); cx.globalAlpha = a; const e = r * .13; for (let i = 3; i >= 0; i--) for (let j = -2; j <= 2; j++) { const px = x - i * r * .36, py = y + j * r * .36; cx.fillStyle = 'rgba(0,0,0,.45)'; cx.beginPath(); cx.ellipse(px - e * 1.5, py + e * .8, e * 2, e * .9, .4, 0, 6.283); cx.fill(); cx.fillStyle = i ? '#6e4f27' : '#8d6632'; cx.beginPath(); cx.ellipse(px, py, e * .85, e * 1.45, 0, 0, 6.283); cx.fill(); cx.fillStyle = i ? '#a87a3c' : '#dcae63'; cx.beginPath(); cx.arc(px + e * .15, py, e * .72, 0, 6.283); cx.fill(); cx.fillStyle = 'rgba(255,238,190,.8)'; cx.beginPath(); cx.arc(px + e * .35, py - e * .25, e * .22, 0, 6.283); cx.fill(); } cx.restore(); }

// ==================================================================== 2 · A MÃO E A VELA (c02, c06, c09)
// A mão corta o vento e corta o ar. Parada na frente da chama, ela sufoca. O vento frio é reto e denso; o morno é dourado,
// lento e ondulado: é lembrança boa, e a chama sobe com ele se a mão deixar passar.
async function vela({ noite = 1, Som }) {
  const g = abre('mg-vela-n'), cx = g.cx;
  await intro(g, [T('A primeira noite', 'The first night'), T('A segunda noite', 'The second night'), T('A terceira noite', 'The third night')][noite - 1], noite === 1 ? [
    T('Arraste a mão de pedra. Ponha a mão entre o vento e a chama.', 'Drag the stone hand. Put it between the wind and the flame.'),
    T('A mão também tira o ar. Quando a chama ficar azul, afaste a mão.', 'The hand takes the air too. When the flame turns blue, move the hand away.')]
    : noite === 2 ? [T('O vento vem dos dois lados. O vento frio apaga.', 'The wind comes from both sides. The cold wind puts out.'), T('O vento dourado é uma lembrança boa. Deixe passar.', 'The golden wind is a good memory. Let it through.')]
    : [T('Não há vento.', 'There is no wind.')]);
  let VX, VY, HM; const mede = () => { VX = g.W / 2; VY = topoVela(g) - 26; HM = Math.min(190, g.H * .3, g.W * .42); }; g.aoMudar = mede; mede();
  const mao = { x: VX - (noite === 3 ? 84 : g.W * .36), y: VY + 8, on: true, p: null }; mao.tx = mao.x; mao.ty = mao.y;
  // no toque, a mão de pedra fica acima do dedo, para o dedo não cobrir a chama
  const leva = (e) => { mao.tx = e.clientX; mao.ty = e.clientY - (e.pointerType === 'mouse' ? 0 : 54); mao.on = noite !== 3 || (e.clientX > g.W * .06 && e.clientX < g.W * .94 && e.clientY > g.H * .06 && e.clientY < g.H * .94); if (!mao.on) return; mao.tx = clamp(mao.tx, 30, g.W - 30); mao.ty = clamp(mao.ty, 60, g.H - 40); };
  let preso = false; g.o.addEventListener('pointerdown', (e) => { if (!preso) leva(e); mao.p = e.pointerId; }); g.o.addEventListener('pointermove', (e) => { if (!preso && (e.pointerType === 'mouse' || mao.p === e.pointerId)) leva(e); });
  const larga = (e) => { if (mao.p === e.pointerId) mao.p = null; if (noite === 3 && e.pointerType !== 'mouse') mao.on = false; }; g.o.addEventListener('pointerup', larga); g.o.addEventListener('pointercancel', larga); g.o.addEventListener('pointerleave', (e) => { if (noite === 3 && e.pointerType === 'mouse') mao.on = false; });
  // as rajadas: s = lado de onde vêm (-1 poente, 1 nascente), q = quente
  const NOMES = PT() ? { f: ['Simon', 'Kassian', 'o cabo da Terceira'], q: ['Simon parte o pão', 'o laranjal, à noite', 'a voz da mãe, na escada'] } : { f: ['Simon', 'Kassian', 'the corporal of the Third'], q: ['Simon breaks the bread', 'the orangery, at night', 'her mother’s voice, on the stairs'] };
  // na segunda noite (depois da noite da culpa, c05), o vento traz um morto desta partida; Markus vem só como lembrança boa: Laura ainda não sabe
  if (noite === 2) { const w = inocentesHumanos()[0] || inocentes()[0], m = w ? (PT() ? w.pt : w.en || w.pt).replace(/^A Nymae$/, 'a Nymae').replace(/^The Nymae$/, 'the Nymae') : josephMorreu() ? 'Joseph' : ''; if (m) NOMES.f[2] = m; if (consorte() === 'markus') NOMES.q[1] = T('Markus ri pelo nariz', 'Markus laughs through his nose'); }
  const F = TOQUE ? 1.3 : 1, R = []; let t = 1.6, i = 0, qi = 0; const DUR = noite === 1 ? 25 : 31;
  if (noite < 3) { const pad = noite === 1 ? ['f', 'f', 'ff', 'f', 'ff', 'f'] : ['f', 'q', 'f', 'q', 'fF', 'q', 'f', 'fF']; let lado = -1;
    for (const p of pad) { if (t > DUR - 3) break; if (noite === 2) lado = Math.random() < .5 ? -1 : 1; for (let j = 0; j < p.length; j++) { const q = p[j] === 'q', s = p[j] === 'F' ? -lado : noite === 1 ? -1 : lado, d = q ? 2.6 : 1.7 + Math.random() * .5; R.push({ t, s, d, q, n: q ? NOMES.q[qi++ % 3] : NOMES.f[i++ % 3], h: (Math.random() - .5) * 34 }); t += d + (j < p.length - 1 ? .9 * F : 0); } t += (1.7 + Math.random() * .7) * F; } }
  const FIM = noite < 3 ? t : 0; const AV = .95 * F;
  const est = g.est = { mao, saude: 1, ar: 1, R, t: 0, noite, V: () => [VX, VY], dentro: () => perto(), AV };
  let apagou = 0, fraco = 1, fora = 0, insiste = 0, bebeu = 0, tt = 0, pisca = 0;
  const perto = () => mao.on && Math.abs(mao.x - VX) < HM * .95 && Math.abs(mao.y - VY) < HM * .7;
  const res = await g.laco((dt) => {
    const { W, H } = g; tt += dt; mao.x += (mao.tx - mao.x) * Math.min(1, dt * 16); mao.y += (mao.ty - mao.y) * Math.min(1, dt * 16);
    if (!pisca) est.t += dt; let S = est.saude; const P = perto(), lado = Math.sign(mao.x - VX) || 1; let frio = 0, morno = 0, vira = 0;
    cx.fillStyle = '#040304'; cx.fillRect(0, 0, W, H); if (ok(VELA)) { const c = caixaVela(g); cx.drawImage(VELA, c.x, c.y, c.w, c.h); const some = (x0, y0, x1, y1, rx, ry, rw, rh) => { const q = cx.createLinearGradient(x0, y0, x1, y1); q.addColorStop(0, '#040304'); q.addColorStop(1, 'rgba(4,3,4,0)'); cx.fillStyle = q; cx.fillRect(rx, ry, rw, rh); }; if (c.x > 0) { some(c.x, 0, c.x + 140, 0, c.x - 1, 0, 141, H); some(W - c.x, 0, W - c.x - 140, 0, W - c.x - 140, 0, 141, H); } if (c.y > 0) some(0, c.y, 0, c.y + 90, 0, c.y - 1, W, 91); } const bri = cx.createRadialGradient(VX, VY, 10, VX, VY, Math.max(W, H) * .55); bri.addColorStop(0, `rgba(255,180,95,${.1 + .22 * S})`); bri.addColorStop(1, 'rgba(0,0,0,0)'); cx.fillStyle = bri; cx.fillRect(0, 0, W, H);
    for (const r of R) { const k = est.t - r.t; if (k < -AV || k > r.d + .5) continue; const a = k < 0 ? (k + AV) / AV : k > r.d ? 1 - (k - r.d) / .5 : 1, tapa = P && lado === r.s; const n = r.q ? 8 : 17;
      cx.lineWidth = r.q ? 3.2 : 1.7; cx.strokeStyle = r.q ? `rgba(255,196,96,${.8 * a})` : `rgba(205,220,235,${.55 * a})`;
      for (let j = 0; j < n; j++) { const y0 = VY + r.h * .5 + (j - (n - 1) / 2) * (r.q ? 15 : 9) + Math.sin(j * 7.3) * 4, v = r.q ? 210 : 620, L = r.q ? 130 : 90; const cor = W * .5 + 120, d0 = cor - (((k + AV) * v + j * 137 + (j % 3) * 61) % cor); let a0 = d0, a1 = d0 + L; const lim = tapa ? Math.abs(mao.x - VX) + 8 : -90; if (a0 < lim) a0 = lim; if (a1 <= a0) continue; cx.beginPath(); for (let z = 0; z <= 6; z++) { const u = a0 + (a1 - a0) * z / 6, yy = y0 + (r.q ? Math.sin(u / 28 + j + tt * 2) * 7 : 0); z ? cx.lineTo(VX + r.s * u, yy) : cx.moveTo(VX + r.s * u, yy); } cx.stroke(); }
      cx.save(); cx.globalAlpha = .85 * a; cx.font = `italic ${clamp(W * .03, 17, 22)}px "Cormorant Garamond", Georgia, serif`; cx.fillStyle = r.q ? '#ffdc9a' : '#d5dfea'; cx.textAlign = r.s < 0 ? 'left' : 'right'; cx.shadowColor = '#000'; cx.shadowBlur = 8; cx.fillText(r.n, r.s < 0 ? 18 : W - 18, Math.max(74, VY - 96 + r.h * .4)); cx.restore();
      if (k > 0 && k < r.d) { if (!r.som) { r.som = 1; Som.sfx('vento-mao', r.q ? .2 : .6); } if (!tapa) { r.q ? morno++ : (frio++); vira -= r.s; } else if (r.q) r.tapado = 1; if (r.q && !tapa) r.passou = (r.passou || 0) + dt; } }
    if (noite < 3) {
      est.ar = clamp(est.ar + (P ? -dt / (4.6 * F) : dt / 2.2), 0, 1);
      let d = 0; if (frio) d += .46 * fraco / Math.sqrt(F); if (est.ar < .3) d += .3 * fraco; if (morno) d -= .2; if (!frio && est.ar >= .3) d += noite === 1 ? -.05 : .032; S = est.saude = clamp(S - d * dt, 0, 1); if (morno) bebeu += dt;
      if (S <= 0 && !pisca) { apagou++; pisca = 1.7; Som.sfx('vela-sufoca', .7); fraco = Math.max(.45, fraco - .22); }
      if (pisca) { pisca -= dt; if (pisca <= 0) { pisca = 0; est.saude = .75; est.ar = 1; const at = R.find((r) => est.t > r.t - AV && est.t < r.t + r.d); if (at) est.t = at.t - AV - .2; Som.sfx('chama-sobe', .5); } }
      if (est.t > FIM && !pisca) return { noite, apagou, bebeu: Math.round(bebeu * 10) / 10, chama: apagou ? 0 : 1 };
    } else {   // a mão é o que deita a chama
      if (mao.on) { fora = 0; insiste += dt; S = est.saude = Math.max(.08, S - (P ? .2 : .1) * dt); est.ar = clamp(est.ar - dt / 5, 0, 1); vira = P ? -lado * 1.2 : -.6 * lado; } else { fora += dt; est.ar = clamp(est.ar + dt / 2, 0, 1); if (fora > 1.2) S = est.saude = Math.min(1, S + dt * .42); if (fora > 2.6 && S >= .98) return { noite, tirouMao: !preso, insistiu: Math.round(insiste) }; }
      if (insiste > 20 && !preso) { preso = true; mao.ty = H + HM; } if (preso && mao.y > H + HM * .4) mao.on = false;
    }
    // a chama
    const S2 = pisca ? 0 : est.saude, azul = est.ar < .42, y0 = VY - 2, alt = 18 + 46 * S2; cx.save(); cx.translate(VX, topoVela(g) + 2); cx.strokeStyle = '#1d140d'; cx.lineWidth = 3; cx.beginPath(); cx.moveTo(0, 2); cx.lineTo(0, -10); cx.stroke();
    if (S2 > 0) { cx.translate(0, -8); cx.rotate(clamp(vira * (.35 + (1 - S2) * .5) + (frio ? Math.sin(tt * 26) * .16 : Math.sin(tt * 5) * .03), -1.25, 1.25)); const c1 = azul ? 'rgba(90,150,255,' : 'rgba(255,170,70,'; const gr = cx.createRadialGradient(0, -alt * .4, 0, 0, -alt * .4, alt * 1.7); gr.addColorStop(0, c1 + '.55)'); gr.addColorStop(1, c1 + '0)'); cx.fillStyle = gr; cx.beginPath(); cx.arc(0, -alt * .4, alt * 1.7, 0, 6.283); cx.fill(); const f = cx.createLinearGradient(0, 0, 0, -alt); f.addColorStop(0, azul ? '#3f6fe0' : '#ff9a3c'); f.addColorStop(.4, azul ? '#a9c8ff' : '#ffd98a'); f.addColorStop(1, '#fffdf2'); cx.fillStyle = f; cx.beginPath(); cx.moveTo(0, -alt); cx.quadraticCurveTo(alt * .3, -alt * .4, alt * .17, -3); cx.quadraticCurveTo(0, 5, -alt * .17, -3); cx.quadraticCurveTo(-alt * .3, -alt * .4, 0, -alt); cx.fill(); }
    else { cx.strokeStyle = 'rgba(200,205,215,.4)'; cx.lineWidth = 2; cx.beginPath(); for (let z = 0; z < 12; z++) cx.lineTo(Math.sin(z * .7 + tt * 3) * z * 1.4, -12 - z * 9); cx.stroke(); } cx.restore();
    if (mao.on || preso) maoDe(cx, mao.x, mao.y, HM, 0, .97, lado > 0);
    if (noite === 3) { cx.strokeStyle = 'rgba(200,210,230,.12)'; cx.lineWidth = 1; cx.strokeRect(W * .06, H * .06, W * .88, H * .88); }
  });
  g.fecha(); return res;
}
// a vela é a imagem c02-mao-vela; a boca dela fica a 34,5% da altura, no meio
function caixaVela(g) { const p = 16 / 9, h = Math.max(g.H * .86, Math.min(g.H, g.W / p)), k = g.H > g.W ? .74 * g.H : h; return { w: k * p, h: k, x: (g.W - k * p) / 2, y: g.H - k }; }
function topoVela(g) { const c = caixaVela(g); return c.y + c.h * .345; }

// ==================================================================== 3 · A PRAÇA (e01)
// Cada luz é alguém de frente para Laura. Quem vira as costas apaga, e quem está perto de quem virou vira também.
// A mão dele é do tamanho de quem ainda está de frente: encolhe com a praça.
async function cidade({ Som }) {
  const g = abre('mg-praca-n'), cx = g.cx;
  await intro(g, T('A praça', 'The square'), [
    T('Laura atravessa a praça. Cada luz é alguém de frente para ela. Quem vira as costas apaga.', 'Laura crosses the square. Each light is someone facing her. Whoever turns away goes dark.'),
    TOQUE ? T('Segure o dedo sobre as luzes para que fiquem.', 'Hold your finger over the lights to keep them.') : T('Segure o botão do mouse sobre as luzes para que fiquem.', 'Hold the mouse button over the lights to keep them.')]);
  const N = 96, gente = []; for (let k = 0; k < N; k++) { const s = k % 2 ? 1 : -1, f = Math.floor(k / 2) % 6; gente.push({ u: s * (.13 + .36 * (f + .5 + (Math.random() - .5) * .5) / 6), y: .1 + .8 * (Math.floor(k / 12) + .5 + (Math.random() - .5) * .6) / 8, de: 1, f: Math.random() * 6 }); }
  let px = -999, py = -999, seg = false, tt = 0, fimT = 0; const X = (p) => g.W / 2 + p.u * Math.min(g.W, g.H * 1.5), Y = (p) => p.y * g.H;
  const mexe = (e) => { px = e.clientX; py = e.clientY - (e.pointerType === 'mouse' ? 0 : 30); }; g.o.addEventListener('pointerdown', (e) => { seg = true; mexe(e); }); g.o.addEventListener('pointermove', mexe); ['pointerup', 'pointercancel'].forEach((v) => g.o.addEventListener(v, () => { seg = false; }));
  const DUR = 15; let n = N, ultSom = 0; const est = g.est = { gente, X, Y, t: 0, raio: () => raio(), n: () => n }; const raio = () => Math.min(g.W, g.H) * (.055 + .15 * n / N);
  await g.laco((dt) => {
    tt += dt; est.t = tt; const { W, H } = g, k = Math.min(1, tt / DUR), ly = .97 - .9 * k, r = raio(); n = 0;
    fundo(g, PEDRA, .45); const ca = cx.createLinearGradient(W / 2 - 60, 0, W / 2 + 60, 0); ca.addColorStop(0, 'rgba(230,205,160,0)'); ca.addColorStop(.5, 'rgba(230,205,160,.10)'); ca.addColorStop(1, 'rgba(230,205,160,0)'); cx.fillStyle = ca; cx.fillRect(W / 2 - 60, 0, 120, H);
    for (const p of gente) { const x = X(p), y = Y(p), preso = seg && Math.hypot(x - px, y - py) < r; if (p.de > 0) {
        let v = 0; if (p.y > ly - .02) v += 1.1; let viz = 0; for (const q of gente) if (q.de <= 0 && Math.abs(q.y - p.y) < .13 && Math.sign(q.u) === Math.sign(p.u) && Math.hypot(X(q) - x, Y(q) - y) < Math.min(W, H) * .13) viz++; v += Math.min(.8, viz * .16); if (preso) v *= k >= 1 ? .5 : .04; if (k >= 1) v = preso ? .27 : v + 1.4;
        p.de = Math.max(0, p.de - v * dt); if (p.de <= 0 && tt - ultSom > .5) { ultSom = tt; Som.sfx('multidao-vira', .45); } }
      if (p.de > 0) { n++; luz(cx, x, y, (preso ? 15 : 11) * (.8 + .2 * p.de), (.45 + .5 * p.de) * (.85 + .15 * Math.sin(tt * 4 + p.f)) + (preso ? .2 : 0)); } else luz(cx, x, y, 7, .45, 'brasa'); }
    luz(cx, W / 2, ly * H, 34, .95); fala(g, 'Laura', .9, ly - .06 < .03 ? .1 : ly - .06);
    if (px > -900) { cx.strokeStyle = `rgba(255,232,190,${seg ? .75 : .3})`; cx.lineWidth = seg ? 2.5 : 1.5; cx.beginPath(); cx.arc(px, py, r, 0, 6.283); cx.stroke(); maoDe(cx, px, py, r * 1.7, 0, seg ? .5 : .35, px > W / 2); }
    if (k >= 1 && est.nc == null) est.nc = n;
    if (k >= 1 && !n) { fimT += dt; if (fimT > 1.4) return true; }
  });
  g.fecha(); return { t: Math.round(tt * 10) / 10, naChegada: est.nc || 0 };
}
// ---------------------------------------------------------------- o campo de Redom na Visão da Mesa (só luzes, feitas no código)
function campo(cv, n) {
  const d = Math.min(devicePixelRatio || 1, 2); cv.width = innerWidth * d; cv.height = innerHeight * d;
  const cx = cv.getContext('2d'); cx.setTransform(d, 0, 0, d, 0, 0);
  const pts = []; for (let k = 0; k < n; k++) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * .22; pts.push([.4 + Math.cos(a) * r * .9, .38 + Math.sin(a) * r * .55, Math.random() * 6]); }
  let vivo = true; const t0 = performance.now();
  const f = (now) => {
    if (!cv.isConnected) { vivo = false; return; }
    const t = (now - t0) / 1000; cx.clearRect(0, 0, innerWidth, innerHeight);
    for (const p of pts) { cx.fillStyle = `rgba(255,${190 + 40 * Math.sin(t + p[2])},120,${.35 + .25 * Math.sin(t * 1.7 + p[2])})`; cx.fillRect(p[0] * innerWidth, p[1] * innerHeight, 1.6, 1.6); }
    if (vivo) requestAnimationFrame(f);
  };
  requestAnimationFrame(f);
}

// ==================================================================== A QUE NASCE RETA (c03) · cena, não jogo
// Todas as chamas balançam; uma não. O dedo clareia o que está perto. Não há erro, e Continuar está sempre lá.
async function reta({ Som, linha, cont, vela }) {
  const g = abre('mg-reta'), cx = g.cx, N = TOQUE ? 170 : 250;
  const p = document.createElement('div'); p.className = 'reta-pe'; p.innerHTML = '<p class="reta-dica"></p><p class="reta-ln"></p><button class="ok" type="button"></button>'; g.o.appendChild(p);
  p.querySelector('.reta-ln').textContent = linha(); const bt = p.querySelector('button'), dica = p.querySelector('.reta-dica'); bt.textContent = cont; dica.textContent = TOQUE ? T('Passe o dedo pelas chamas.', 'Run your finger over the flames.') : T('Passe o mouse pelas chamas.', 'Run the mouse over the flames.');
  // a chama desenhada uma vez, com a base no centro do carimbo
  const S = document.createElement('canvas'); S.width = 60; S.height = 120; { const x = S.getContext('2d'); const f = (h, w, c) => { x.fillStyle = c; x.beginPath(); x.moveTo(30, 118); x.bezierCurveTo(30 - w * 1.3, 118 - h * .16, 30 - w, 118 - h * .55, 30, 118 - h); x.bezierCurveTo(30 + w, 118 - h * .55, 30 + w * 1.3, 118 - h * .16, 30, 118); x.fill(); }; f(112, 22, '#ff9a35'); f(74, 13, '#ffe3a0'); }
  const R0 = { u: .22 + Math.random() * .56, v: .24 + Math.random() * .4 }, topo = .1;
  // grade com sobra: o campo fica cheio por igual em qualquer tela, sem nenhuma chama em cima da reta
  let L = []; const X = (q) => q.u * g.W, Y = (q) => topo * g.H + q.v * ((p.offsetTop || g.H * .8) + 4 - topo * g.H);
  const monta = () => { const cols = Math.max(6, Math.round(Math.sqrt(N * g.W / (g.H * .74)))), lin = Math.ceil(N / cols); L = []; for (let j = 0; j < lin; j++) for (let i = 0; i < cols; i++) { const q = { u: (i + .5 + (Math.random() - .5) * .8) / cols, v: (j + .5 + (Math.random() - .5) * .8) / lin, w: 1.5 + Math.random() * 1.3, f: Math.random() * 6.283, a: .38 + Math.random() * .3 }; if (Math.hypot(X(q) - X(R0), Y(q) - Y(R0)) > 26) L.push(q); } }; monta(); g.aoMudar = monta;
  let dedo = null, mexeu = false, sobre = 0, achou = 0, tt = 0, perto = 0, fechou = false; const est = g.est = { R: () => [X(R0), Y(R0)], achou: () => achou };
  const pega = (e) => { if (e.target === bt) return; dedo = [e.clientX, e.clientY]; mexeu = true; };
  g.o.addEventListener('pointerdown', pega); g.o.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' || dedo) pega(e); }); ['pointerup', 'pointercancel'].forEach((v) => g.o.addEventListener(v, (e) => { if (e.pointerType !== 'mouse') dedo = null; }));
  const segue = () => { if (!achou) achou = -1; }; bt.onclick = segue; const tecla = (e) => { if (['ArrowRight', 'Enter', ' '].includes(e.key) && !e.repeat) { e.preventDefault(); segue(); } }; addEventListener('keydown', tecla);
  const fogo = Som.tocar('assets/audio/vale-chamas-loop.mp3', .12); if (fogo) fogo.loop = true;
  let zoom = 0, naVela = null;
  const chama = (x, y, h, ang, a) => { if (a <= .01) return; cx.globalAlpha = a; cx.translate(x, y); cx.rotate(ang); cx.drawImage(S, -h * .25, -h * .985, h * .5, h); cx.rotate(-ang); cx.translate(-x, -y); cx.globalAlpha = 1; };
  await g.laco((dt) => {
    tt += dt; const { W, H } = g, rx = X(R0), ry = Y(R0), HB = Math.max(15, Math.min(24, W * .03 + 8));
    if (!achou) { const d = dedo ? Math.hypot(dedo[0] - rx, dedo[1] - ry + HB * .5) : 999; sobre = d < 30 ? sobre + dt : Math.max(0, sobre - dt * 2); if (sobre > .7) achou = 1; }
    if (achou && !zoom) { zoom = .0001; p.classList.add('some'); Som.sfx('chama-sobe', .7); removeEventListener('keydown', tecla); }
    if (zoom) zoom = Math.min(1, zoom + dt / 2.3);
    perto += (((dedo && !achou) ? 1 : 0) - perto) * Math.min(1, dt * 5); if (fogo && !fechou) fogo.volume = Som.ligado ? clamp((.12 + .3 * perto) * (1 - zoom), 0, 1) : 0;
    dica.classList.toggle('on', !mexeu && tt > 4 && !achou);
    const z = zoom * zoom * (3 - 2 * zoom), k = 1 + 1.9 * z; if (zoom && !naVela) naVela = vela();
    // a mesa chega mais perto, e a reta vai para o lugar onde a vela está na imagem do berço
    const fx = zoom ? rx + (naVela[0] - rx) * z : rx, fy = zoom ? ry + (naVela[1] - ry) * z : ry;
    cx.save(); if (zoom) { cx.translate(fx, fy); cx.scale(k, k); cx.translate(-rx, -ry); } fundo(g, PEDRA, .42 + .58 * z);
    const some = 1 - Math.min(1, zoom * 1.7);
    for (const q of L) { const x = X(q), y = Y(q), d = dedo ? Math.hypot(x - dedo[0], y - dedo[1]) : 999, pt = clamp(1.25 - d / 120, 0, 1) * perto, luzinha = 1 - perto * .66 + .8 * pt, h = HB * (.72 + .5 * q.v) * (1 + .18 * pt), s = REDUZ ? Math.sin(q.f) : Math.sin(tt * q.w + q.f), a = .88 * luzinha * some * (1 - .55 * clamp(sobre / .7, 0, 1));
      luz(cx, x, y - h * .5, h * 1.25, a * .34); chama(x, y, h, (REDUZ ? Math.sign(s || 1) * (.3 + .3 * Math.abs(s)) : s * q.a + Math.sin(tt * 3.1 + q.f * 2) * .07), a); }
    const ajuda = REDUZ ? 1 : clamp((tt - 12) / 6, 0, 1), dR = dedo ? Math.hypot(rx - dedo[0], ry - dedo[1]) : 999, aR = achou ? 1 : Math.max(.88 * (1 - perto * .62 * (1 - clamp(1.25 - dR / 120, 0, 1))), ajuda * .95), hR = HB * (.72 + .5 * R0.v);
    if (!zoom) { luz(cx, rx, ry - hR * .5, hR * (1.25 + ajuda * (1.2 + .25 * Math.sin(tt * 2.4)) + sobre), aR * (.34 + .4 * ajuda + .4 * sobre)); chama(rx, ry, hR * (1 + .12 * ajuda + .25 * sobre), 0, aR); }
    cx.restore();
    if (zoom) { const h = hR * 1.17 + (Math.max(30, naVela[2] * .085) - hR * 1.17) * z; luz(cx, fx, fy - h * .5, h * 2, .75); chama(fx, fy, h, 0, 1); }
    if (!zoom) { const yp = p.offsetTop - 6, b = cx.createLinearGradient(0, yp, 0, yp + 46); b.addColorStop(0, 'rgba(5,4,5,0)'); b.addColorStop(1, 'rgba(5,4,5,.96)'); cx.fillStyle = b; cx.fillRect(0, yp, W, H - yp); }
    if (zoom >= 1) return true;
  });
  fechou = true; if (fogo) { fogo.pause(); Som.vivos.delete(fogo); } g.fecha(); return { achou: achou > 0, t: Math.round(tt * 10) / 10 };
}

window.JOGOS11 = { duasMaos, vela, campo, cidade, reta };
})();
