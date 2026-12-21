/* ==========================================================================
   Minijogos do Capítulo XI. Todos começam com uma tela de "como jogar" e só
   rodam depois de um toque. Nenhum mostra placar: o resultado fica guardado.
   ========================================================================== */
(() => {
'use strict';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const VEL = () => window.__RAPIDO || 1;   // só para testes: acelera o tempo dos jogos
const TXT = {
  pt: {
    duas: ['Duas mãos', 'Segure as chamas com as duas mãos. O que fica debaixo da mão não apaga. A mão que anda puxa as chamas do caminho.', 'No celular, use dois dedos. No computador, o mouse é uma mão; um clique deixa a outra mão onde você clicou.'],
    vela: { 1: ['A primeira noite', 'Arraste a mão de pedra em volta da vela. Ponha a mão entre o vento e a chama.', 'As linhas de areia mostram de onde o vento vem. A chama também precisa de ar: não deixe a mão colada nela.'],
      2: ['A segunda noite', 'O vento vem dos dois lados.', ''], 3: ['A terceira noite', 'Não há vento.', ''] },
    comecar: 'Começar',
  },
  en: {
    duas: ['Two hands', 'Hold the flames with both hands. What lies under a hand does not go out. A moving hand gathers the flames in its path.', 'On a phone, use two fingers. On a computer, the mouse is one hand; a click leaves the other hand where you clicked.'],
    vela: { 1: ['The first night', 'Drag the stone hand around the candle. Put the hand between the wind and the flame.', 'Lines of sand show where the wind comes from. The flame needs air too: don’t keep the hand pressed against it.'],
      2: ['The second night', 'The wind comes from both sides.', ''], 3: ['The third night', 'There is no wind.', ''] },
    comecar: 'Begin',
  },
};
const MAO_IMG = new Image(); MAO_IMG.src = 'assets/images/mao-pedra.png';
const L = () => { try { return localStorage.getItem('livro_lang') === 'en' ? 'en' : 'pt'; } catch (e) { return 'pt'; } };

function tela(cls) {
  const o = document.createElement('div'); o.className = 'mg ' + (cls || ''); document.body.appendChild(o);
  document.body.classList.add('mg-on', 'overlay-on');
  const cv = document.createElement('canvas'); o.appendChild(cv);
  const fit = () => { const d = Math.min(devicePixelRatio || 1, 2); cv.width = innerWidth * d; cv.height = innerHeight * d; cv.style.width = innerWidth + 'px'; cv.style.height = innerHeight + 'px'; cv.getContext('2d').setTransform(d, 0, 0, d, 0, 0); };
  fit(); addEventListener('resize', fit);
  o.fechar = () => { removeEventListener('resize', fit); document.body.classList.remove('mg-on', 'overlay-on'); o.classList.add('out'); setTimeout(() => o.remove(), 600); };
  return { o, cv, cx: cv.getContext('2d') };
}
function intro(o, t) {
  return new Promise((res) => {
    const d = document.createElement('div'); d.className = 'mg-intro';
    d.innerHTML = `<h3>${t[0]}</h3><p>${t[1]}</p>${t[2] ? `<p class="fino">${t[2]}</p>` : ''}<button type="button">${TXT[L()].comecar}</button>`;
    o.appendChild(d); d.querySelector('button').onclick = () => { d.remove(); res(); };
  });
}
function chamaPeq(cx, x, y, r, a, azul) {
  const g = cx.createRadialGradient(x, y, 0, x, y, r * 2.4);
  g.addColorStop(0, azul ? `rgba(220,235,255,${a})` : `rgba(255,240,200,${a})`);
  g.addColorStop(.35, azul ? `rgba(90,140,255,${a * .7})` : `rgba(255,170,70,${a * .7})`);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  cx.fillStyle = g; cx.beginPath(); cx.arc(x, y, r * 2.4, 0, 6.283); cx.fill();
}

// ---------------------------------------------------------------- Jogo 1 · Duas mãos (a04)
async function duasMaos({ Som }) {
  const { o, cv, cx } = tela('mg-duas');
  await intro(o, TXT[L()].duas);
  const W = () => innerWidth, H = () => innerHeight;
  // o vale: cerca de trezentas chamas numa faixa central
  const ch = [];
  for (let k = 0; k < 300; k++) ch.push({ x: .12 + Math.random() * .76, y: .3 + Math.random() * .55, vivo: 1, ph: Math.random() * 6 });
  const R = () => Math.min(W(), H()) * .11;
  const maos = [{ x: .35, y: .55, ativa: false }, { x: .65, y: .55, ativa: true, fixa: true }];
  const toques = new Map();
  o.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') {
      if (e.button === 0 && e.detail) { maos[1].x = e.clientX / W(); maos[1].y = e.clientY / H(); maos[1].ativa = true; }
      return;
    }
    toques.set(e.pointerId, true);
  });
  o.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') { maos[0].x = e.clientX / W(); maos[0].y = e.clientY / H(); maos[0].ativa = true; return; }
    const ids = [...toques.keys()]; const k = ids.indexOf(e.pointerId); if (k < 0 || k > 1) return;
    maos[k].x = e.clientX / W(); maos[k].y = e.clientY / H(); maos[k].ativa = true;
  });
  const solta = (e) => { if (e.pointerType !== 'mouse') { const k = [...toques.keys()].indexOf(e.pointerId); toques.delete(e.pointerId); if (k >= 0 && k < 2) maos[k].ativa = false; } };
  o.addEventListener('pointerup', solta); o.addEventListener('pointercancel', solta);
  o.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') { const k = [...toques.keys()].indexOf(e.pointerId); if (k >= 0 && k < 2) { maos[k].x = e.clientX / W(); maos[k].y = e.clientY / H(); maos[k].ativa = true; } } });
  // três ondas de sombra: a água (da esquerda), o bronze (do poente, em passos de três), o Maior (do alto)
  const ondas = [
    { tipo: 'onda', t0: 3, dur: 9 }, { tipo: 'bronze', t0: 15, dur: 12 }, { tipo: 'maior', t0: 30, dur: 11 },
  ];
  const t0 = performance.now(); let ult = t0, juntou = 0, fim = false, avisos = {};
  const debaixo = (c) => maos.some((m) => m.ativa && Math.hypot((c.x - m.x) * W(), (c.y - m.y) * H()) < R());
  await new Promise((res) => {
    const passo = (now) => {
      const t = (now - t0) / 1000 * VEL(), dt = Math.min(.05, (now - ult) / 1000) * VEL(); ult = now;
      cx.clearRect(0, 0, W(), H());
      // sombra ativa
      for (const s of ondas) {
        const k = (t - s.t0) / s.dur;
        if (k > -.25 && k < 0 && !avisos[s.tipo]) { avisos[s.tipo] = 1; if (s.tipo === 'bronze') Som.sfx('compasso-tres', .8); else if (s.tipo === 'onda') Som.sfx('mar-recua', .7); else Som.sfx('maior-chao', .8); }
        if (k < 0 || k > 1) continue;
        let hit;
        if (s.tipo === 'onda') { const x = -.2 + 1.4 * k; hit = (c) => Math.abs(c.x - x) < .07; cx.fillStyle = 'rgba(40,80,110,.35)'; cx.fillRect((x - .07) * W(), 0, .14 * W(), H()); }
        else if (s.tipo === 'bronze') { const beat = Math.floor(t * 2) % 4 !== 3; const x = 1.15 - 1.3 * k; hit = (c) => beat && Math.abs(c.x - x) < .05 && Math.sin(c.y * 40) > -.2; cx.fillStyle = 'rgba(150,110,60,.25)'; cx.fillRect((x - .05) * W(), 0, .1 * W(), H()); }
        else { const cxm = .5 + .25 * Math.sin(k * 5), cym = .55; const r = .12 + .1 * Math.sin(k * 3.14); hit = (c) => Math.hypot(c.x - cxm, (c.y - cym) * .8) < r; cx.fillStyle = 'rgba(0,0,0,.55)'; cx.beginPath(); cx.arc(cxm * W(), cym * H(), r * W(), 0, 6.283); cx.fill(); }
        for (const c of ch) if (c.vivo > 0 && hit(c) && !debaixo(c)) { c.vivo -= dt * 3.2; if (c.vivo <= 0 && Math.random() < .15) Som.sfx('chamas-apagam', .25); }
      }
      // a mão que anda puxa as chamas do caminho; a mão parada só protege
      for (const m of maos) {
        const v = m.px == null ? 0 : Math.hypot((m.x - m.px) * W(), (m.y - m.py) * H()) / Math.max(dt, .001); m.px = m.x; m.py = m.y;
        if (!m.ativa || v < 60) continue;
        for (const c of ch) {
          if (c.vivo <= 0) continue; const dx = m.x - c.x, dy = m.y - c.y, d = Math.hypot(dx * W(), dy * H());
          if (d < R() * 1.6 && d > R() * .7) { c.x += dx * dt * 1.6; c.y += dy * dt * 1.6; }
        }
      }
      for (const c of ch) if (c.vivo > 0) chamaPeq(cx, c.x * W(), c.y * H(), 2.4, clamp(c.vivo, 0, 1) * (.7 + .3 * Math.sin(t * 6 + c.ph)), false);
      for (const m of maos) if (m.ativa) { cx.strokeStyle = 'rgba(235,225,200,.5)'; cx.lineWidth = 2; cx.beginPath(); cx.arc(m.x * W(), m.y * H(), R(), 0, 6.283); cx.stroke(); cx.fillStyle = 'rgba(235,225,200,.07)'; cx.fill(); }
      if (t > 43 && !fim) { fim = true; juntou = ch.filter((c) => c.vivo > 0).length; return res(); }
      requestAnimationFrame(passo);
    };
    requestAnimationFrame(passo);
  });
  o.fechar();
  return { juntou };
}

// ---------------------------------------------------------------- Jogo 2 · A mão e a vela (c02, c06, c09)
async function vela({ noite = 1, Som }) {
  const { o, cv, cx } = tela('mg-vela');
  await intro(o, TXT[L()].vela[noite]);
  const W = () => innerWidth, H = () => innerHeight;
  const C = () => [W() / 2, H() * .58];
  let mao = { x: W() * .2, y: H() * .6, dentro: true }, saude = 1, colado = 0, fora = 0, tent = 0, fraco = 1;
  let cansou = false;   // terceira noite: depois de vinte segundos de insistência, a mão de pedra pesa e desce
  // a mesa é a área de jogo; a faixa de 6% nas bordas é fora dela (no celular, tirar o dedo também tira a mão)
  const naMesa = (x, y) => x > W() * .06 && x < W() * .94 && y > H() * .06 && y < H() * .94;
  o.addEventListener('pointermove', (e) => { if (cansou) return; mao.x = e.clientX; mao.y = e.clientY; mao.dentro = naMesa(e.clientX, e.clientY); });
  o.addEventListener('pointerleave', () => { mao.dentro = false; });
  o.addEventListener('pointerdown', (e) => { if (cansou) return; mao.x = e.clientX; mao.y = e.clientY; mao.dentro = naMesa(e.clientX, e.clientY); });
  o.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') mao.dentro = false; });
  const dur = 30; let t0 = performance.now(), ult = t0, insistiu = 0;
  // rajadas: ângulo de onde vem, início, duração, falsa
  const plano = () => {
    if (noite === 3) return [];
    const r = []; let t = 3;
    while (t < dur - 2) {
      const lado = noite === 1 ? Math.PI : (Math.random() < .5 ? Math.PI : 0);
      r.push({ a: lado + (Math.random() - .5) * .5, t, d: 2 + Math.random() * 1.5, falsa: noite === 2 && Math.random() < .3 });
      t += 3.5 + Math.random() * 2;
    }
    return r;
  };
  let rajadas = plano();
  const resultado = await new Promise((res) => {
    const passo = (now) => {
      const t = (now - t0) / 1000 * VEL(), dt = Math.min(.05, (now - ult) / 1000) * VEL(); ult = now;
      const [vx, vy] = C(); const dx = mao.x - vx, dy = mao.y - vy, dist = Math.hypot(dx, dy), ang = Math.atan2(dy, dx);
      cx.fillStyle = noite === 3 ? '#05060a' : '#0a0806'; cx.fillRect(0, 0, W(), H());
      const chao = cx.createRadialGradient(vx, vy + 120, 10, vx, vy + 120, Math.max(W(), H()) * .6);
      chao.addColorStop(0, noite === 3 ? 'rgba(60,70,90,.35)' : 'rgba(120,90,55,.35)'); chao.addColorStop(1, 'rgba(0,0,0,0)');
      cx.fillStyle = chao; cx.fillRect(0, 0, W(), H());
      cx.fillStyle = 'rgba(255,190,110,' + (.05 + .12 * saude) + ')'; cx.beginPath(); cx.arc(vx, vy - 10, 90 * saude + 20, 0, 6.283); cx.fill();
      // vento
      let vento = 0, deVento = false;
      for (const r of rajadas) {
        const k = t - r.t;
        if (k > -.6 && k < r.d) { // linhas de areia meio segundo antes
          cx.strokeStyle = r.falsa ? 'rgba(210,190,150,.22)' : 'rgba(225,200,155,.55)'; cx.lineWidth = 1.4;
          for (let j = 0; j < 12; j++) {
            const yy = vy - 60 + (j - 6) * 14 + Math.sin(j * 7.1) * 6, d0 = (W() * .42) - ((k + .6) * 320 + j * 23) % (W() * .4);
            const x0 = vx + Math.cos(r.a) * d0; cx.beginPath(); cx.moveTo(x0, yy); cx.lineTo(x0 - Math.cos(r.a) * 46, yy); cx.stroke();
          }
        }
        if (k > 0 && k < r.d && !r.falsa) {
          deVento = true; if (!r.som) { r.som = 1; Som.sfx('vento-mao', .5); }
          const naFrente = dist > 22 && dist < 140 && Math.cos(ang - r.a) > .82;
          vento += naFrente ? 0 : .55 * fraco;
        }
      }
      // ar: a mão colada sufoca
      if (mao.dentro && dist < 34) colado += dt; else colado = Math.max(0, colado - dt * 2);
      let dano = vento * dt + (colado > 2 ? .35 * dt : 0);
      if (noite === 3) {
        // a chama se deita sozinha enquanto a mão estiver na mesa, em qualquer lugar (perto, pior);
        // só a mão fora da mesa por três segundos a levanta
        if (mao.dentro) { dano += (dist < 220 ? .16 : .08) * dt; fora = 0; insistiu += dt; } else { fora += dt; }
        if (!mao.dentro && fora > 3) { saude = Math.min(1, saude + dt * .5); if (saude >= .98) return res({ noite, tentativas: tent, tirouMao: true }); }
        else if (!mao.dentro) dano += .02 * dt;
        // a borda da mesa, bem fraca, para o jogador ver onde ela acaba
        cx.strokeStyle = 'rgba(200,210,230,.10)'; cx.lineWidth = 1; cx.strokeRect(W() * .06, H() * .06, W() * .88, H() * .88);
        if (insistiu > 20 && !cansou) { cansou = true; mao.dentro = false; }
        if (cansou && mao.y < H() + 60) { mao.y += 90 * dt; mao.dentro = true; if (mao.y > H()) mao.dentro = false; }
      } else if (!deVento && colado < 1) saude = Math.min(1, saude + .06 * dt);
      saude -= dano;
      if (noite === 3 && saude < .08) saude = .08;   // na terceira noite a chama não morre: fica deitada até a mão sair (ou pesar e descer)
      if (saude <= 0) { tent++; Som.sfx('vela-sufoca', .6); if (tent >= 3) return res({ noite, tentativas: tent, passou: true }); fraco = Math.max(.5, fraco - .2); saude = .8; t0 = performance.now(); rajadas = plano(); }
      if (noite !== 3 && t > dur) return res({ noite, tentativas: tent });
      // a vela
      cx.fillStyle = '#e8dcc0'; cx.fillRect(vx - 14, vy, 28, 120);
      const azul = colado > 1.2 || (noite === 3 && saude < .6);
      const deita = noite === 3 ? (1 - saude) * 1.3 : 0;
      cx.save(); cx.translate(vx, vy - 4); cx.rotate(deita + (deVento ? Math.sin(t * 20) * .12 : 0));
      chamaPeq(cx, 0, -16 * saude, 7 + 12 * saude, .9, azul); cx.restore();
      // a mão de pedra
      if (mao.dentro && MAO_IMG.complete && MAO_IMG.naturalWidth) {   // a mão de pedra (imagem): a palma virada para a vela
        const hh = Math.min(170, H() * .26), ww = hh * MAO_IMG.naturalWidth / MAO_IMG.naturalHeight;
        cx.save(); cx.translate(mao.x, mao.y); cx.rotate(ang); if (Math.cos(ang) < 0) cx.scale(1, -1);
        cx.drawImage(MAO_IMG, -ww / 2, -hh / 2, ww, hh); cx.restore();
      } else if (mao.dentro) {   // reserva: a mão de pedra desenhada
        const g = cx.createRadialGradient(mao.x - 8, mao.y - 10, 4, mao.x, mao.y, 40); g.addColorStop(0, '#f1ece2'); g.addColorStop(1, '#8c8478');
        cx.save(); cx.translate(mao.x, mao.y); cx.rotate(ang + Math.PI / 2); cx.fillStyle = g; cx.beginPath(); cx.ellipse(0, 0, 28, 36, 0, 0, 6.283); cx.fill();
        cx.strokeStyle = 'rgba(60,55,50,.5)'; cx.lineWidth = 1; for (let f = -2; f <= 2; f++) { cx.beginPath(); cx.moveTo(f * 9, -30); cx.lineTo(f * 8, -8); cx.stroke(); } cx.restore();
      }
      requestAnimationFrame(passo);
    };
    requestAnimationFrame(passo);
  });
  o.fechar();
  return resultado;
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

// ---------------------------------------------------------------- e01 · segurar a cidade
function cidade(cv, Som) {
  const d = Math.min(devicePixelRatio || 1, 2); cv.width = innerWidth * d; cv.height = innerHeight * d; cv.style.width = '100%'; cv.style.height = '100%';
  const cx = cv.getContext('2d'); cx.setTransform(d, 0, 0, d, 0, 0);
  const W = innerWidth, H = innerHeight, gente = [];
  for (let k = 0; k < 140; k++) { const lado = k % 2 ? 1 : -1; gente.push({ x: W / 2 + lado * (40 + Math.random() * W * .38), y: H * .25 + Math.random() * H * .6, virado: 0 }); }
  let dedo = null; const t0 = performance.now(), DUR = 10000;
  cv.addEventListener('pointerdown', (e) => { dedo = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', (e) => { if (dedo) dedo = [e.clientX, e.clientY]; });
  cv.addEventListener('pointerup', () => { dedo = null; });
  return new Promise((res) => {
    let viradas = 0;
    const f = (now) => {
      const t = (now - t0) * VEL(), fim = t > DUR;
      cx.fillStyle = '#0c0b0d'; cx.fillRect(0, 0, W, H);
      cx.fillStyle = 'rgba(200,180,140,.15)'; cx.fillRect(W / 2 - 24, 0, 48, H);
      for (const g of gente) {
        const perto = dedo && Math.hypot(g.x - dedo[0], g.y - dedo[1]) < 110;
        const deveVirar = fim || (!perto && t > 1500 + (Math.abs(g.x - W / 2) / W) * 4000);
        if (deveVirar && g.virado < 1) { g.virado = Math.min(1, g.virado + .03); if (g.virado >= 1) { viradas++; if (viradas % 12 === 0) Som.sfx('multidao-vira', .5); } }
        cx.fillStyle = g.virado >= 1 ? 'rgba(90,90,95,.9)' : perto ? 'rgba(240,200,120,.95)' : 'rgba(200,190,170,.8)';
        cx.beginPath(); cx.arc(g.x, g.y - 9, 5, 0, 6.283); cx.fill(); cx.fillRect(g.x - 5, g.y - 4, 10, 16);
        if (g.virado < 1) { cx.fillStyle = 'rgba(30,20,10,.9)'; cx.fillRect(g.x + (g.x < W / 2 ? 1 : -3), g.y - 11, 2, 2); }
      }
      if (fim && gente.every((g) => g.virado >= 1)) return setTimeout(res, 700);
      requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  });
}

window.JOGOS11 = { duasMaos, vela, campo, cidade };
})();
