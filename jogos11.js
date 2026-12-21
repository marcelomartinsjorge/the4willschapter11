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
    duas: ['Duas mãos', 'Cada luz é um dos seus soldados no vale. Três sombras vão passar, uma de cada vez, e apagam o que tocam. O que estiver debaixo das suas mãos não apaga.', 'No computador, as duas mãos seguem o mouse: segure o botão para pousá-las. No celular, cada dedo é uma mão. Antes de cada sombra, o lado de onde ela vem pisca em vermelho.'],
    vela: { 1: ['A primeira noite', 'Arraste a mão de pedra em volta da vela. Ponha a mão entre o vento e a chama.', 'As linhas de areia mostram de onde o vento vem. A chama também precisa de ar: não deixe a mão colada nela.'],
      2: ['A segunda noite', 'O vento vem dos dois lados.', ''], 3: ['A terceira noite', 'Não há vento.', ''] },
    comecar: 'Começar',
  },
  en: {
    duas: ['Two hands', 'Each light is one of your soldiers in the valley. Three shadows will pass, one at a time, and put out what they touch. What lies under your hands does not go out.', 'On a computer, both hands follow the mouse: hold the button to lay them down. On a phone, each finger is a hand. Before each shadow, the side it comes from flashes red.'],
    vela: { 1: ['The first night', 'Drag the stone hand around the candle. Put the hand between the wind and the flame.', 'Lines of sand show where the wind comes from. The flame needs air too: don’t keep the hand pressed against it.'],
      2: ['The second night', 'The wind comes from both sides.', ''], 3: ['The third night', 'There is no wind.', ''] },
    comecar: 'Begin',
  },
};
const MAO_IMG = new Image(); MAO_IMG.src = 'assets/images/mao-pedra.png';
const MAO_H = () => Math.min(170, innerHeight * .26);   // altura da mão de pedra na tela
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
// Três sombras atravessam o vale, uma de cada vez, sempre avisadas antes. O que está debaixo das mãos
// não apaga. O resultado NÃO muda a história: no fim sobram as chamas que o Cap. VIII deixou vivas.
async function duasMaos({ Som, sobreviventes = 40 }) {
  const { o, cx } = tela('mg-duas');
  await intro(o, TXT[L()].duas);
  const W = () => innerWidth, H = () => innerHeight, pt = L() === 'pt';
  const ch = [];
  for (let k = 0; k < 300; k++) ch.push({ x: .1 + Math.random() * .8, y: .3 + Math.random() * .58, vivo: 1, ph: Math.random() * 6 });
  ch[0].x = .5; ch[0].y = .62; ch[0].laura = true;
  const R = () => Math.min(W(), H()) * .12;
  // mãos: no computador, as duas andam juntas com o mouse e protegem com o botão apertado;
  // no celular, cada dedo é uma mão
  const maos = [{ x: .42, y: .6, desce: false }, { x: .58, y: .6, desce: false }];
  const toques = new Map(); let mouseX = .5, mouseY = .6, apertado = false, jaApertou = false;
  const poeMouse = () => { const g = R() * 1.15 / W(); maos[0].x = mouseX - g; maos[1].x = mouseX + g; maos[0].y = maos[1].y = mouseY; maos[0].desce = maos[1].desce = apertado; };
  o.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') { apertado = jaApertou = true; mouseX = e.clientX / W(); mouseY = e.clientY / H(); poeMouse(); return; }
    toques.set(e.pointerId, [e.clientX / W(), e.clientY / H()]); jaApertou = true; atualizaToques();
  });
  o.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') { mouseX = e.clientX / W(); mouseY = e.clientY / H(); poeMouse(); return; }
    if (toques.has(e.pointerId)) { toques.set(e.pointerId, [e.clientX / W(), e.clientY / H()]); atualizaToques(); }
  });
  const solta = (e) => { if (e.pointerType === 'mouse') { apertado = false; poeMouse(); } else { toques.delete(e.pointerId); atualizaToques(); } };
  o.addEventListener('pointerup', solta); o.addEventListener('pointercancel', solta);
  function atualizaToques() { const v = [...toques.values()]; maos.forEach((m, k) => { if (v[k]) { m.x = v[k][0]; m.y = v[k][1]; m.desce = true; } else m.desce = false; }); }
  // as sombras: aviso de 2,5 s, depois a passagem
  const AV = 2.5;
  const ondas = [
    { tipo: 'onda', t0: 5, dur: 7, txt: pt ? 'A água vem da esquerda.' : 'The water comes from the left.' },
    { tipo: 'bronze', t0: 15.5, dur: 8, txt: pt ? 'O bronze vem da direita.' : 'The bronze comes from the right.' },
    { tipo: 'maior', t0: 27, dur: 6, txt: pt ? 'O Maior cai no meio do vale.' : 'The Biggest falls in the middle of the valley.' },
  ];
  const FIM = 35;
  const debaixo = (c) => maos.some((m) => m.desce && Math.hypot((c.x - m.x) * W(), (c.y - m.y) * H()) < R());
  const legenda = (t, a) => { cx.save(); cx.globalAlpha = a; cx.font = `600 ${Math.max(18, Math.min(30, W() * .024))}px Cinzel, Georgia, serif`; cx.textAlign = 'center'; cx.fillStyle = '#f3ead6'; cx.shadowColor = '#000'; cx.shadowBlur = 10; cx.fillText(t, W() / 2, H() * .14); cx.restore(); };
  await new Promise((res) => {
    const t0 = performance.now(); let ult = t0, avisos = {};
    const passo = (now) => {
      const t = (now - t0) / 1000 * VEL(), dt = Math.min(.05, (now - ult) / 1000) * VEL(); ult = now;
      cx.clearRect(0, 0, W(), H());
      let texto = '', alfa = 1;
      if (!jaApertou) texto = pt ? 'Segure o botão do mouse (ou os dedos) sobre as chamas.' : 'Hold the mouse button (or your fingers) over the flames.';
      for (const s of ondas) {
        const k = (t - s.t0) / s.dur;
        if (t > s.t0 - AV && t < s.t0 + s.dur) { texto = s.txt; }
        if (t > s.t0 - AV && t < s.t0 && !avisos[s.tipo]) { avisos[s.tipo] = 1; Som.sfx(s.tipo === 'bronze' ? 'compasso-tres' : s.tipo === 'onda' ? 'mar-recua' : 'maior-chao', .8); }
        // o aviso: a faixa por onde a sombra vai passar pisca, fraca
        if (t > s.t0 - AV && t < s.t0) {
          const pis = .12 + .1 * Math.sin(now / 120);
          cx.fillStyle = `rgba(200,60,40,${pis})`;
          if (s.tipo === 'onda') cx.fillRect(0, 0, W() * .12, H());
          else if (s.tipo === 'bronze') cx.fillRect(W() * .88, 0, W() * .12, H());
          else { cx.beginPath(); cx.arc(W() * .5, H() * .58, W() * .2, 0, 6.283); cx.fill(); }
        }
        if (k < 0 || k > 1) continue;
        let hit;
        if (s.tipo === 'onda') { const x = -.15 + 1.3 * k; hit = (c) => Math.abs(c.x - x) < .08; cx.fillStyle = 'rgba(40,90,130,.45)'; cx.fillRect((x - .08) * W(), 0, .16 * W(), H()); }
        else if (s.tipo === 'bronze') { const x = 1.15 - 1.3 * k; hit = (c) => Math.abs(c.x - x) < .07; cx.fillStyle = 'rgba(160,115,55,.4)'; cx.fillRect((x - .07) * W(), 0, .14 * W(), H()); }
        else { const r = .2 * Math.min(1, k * 2.5); hit = (c) => Math.hypot(c.x - .5, (c.y - .58) * H() / W()) < r; cx.fillStyle = 'rgba(0,0,0,.6)'; cx.beginPath(); cx.arc(W() * .5, H() * .58, r * W(), 0, 6.283); cx.fill(); }
        for (const c of ch) if (c.vivo > 0 && hit(c) && !debaixo(c)) { c.vivo -= dt * 3; if (c.vivo <= 0 && Math.random() < .12) Som.sfx('chamas-apagam', .3); }
      }
      // o fim: sobram as que o Cap. VIII deixou vivas, nem mais nem menos
      if (t > FIM) {
        const alvo = Math.max(1, Math.round(sobreviventes / 2000 * 300));
        const vivas = ch.filter((c) => c.vivo > 0 && !c.laura);
        if (vivas.length > alvo - 1 && Math.random() < .5) { const c = vivas[Math.floor(Math.random() * vivas.length)]; c.vivo = 0; }
        if (vivas.length < alvo - 1) { const c = ch.find((c) => c.vivo <= 0 && !c.laura); if (c) c.vivo = 1; }
        texto = pt ? 'Abro as mãos.' : 'I open my hands.'; alfa = Math.min(1, (t - FIM) / .8);
        if (t > FIM + 4) return res();
      }
      ch[0].vivo = 1;   // Laura não apaga
      for (const c of ch) if (c.vivo > 0) chamaPeq(cx, c.x * W(), c.y * H(), c.laura ? (t > FIM ? 7 : 4) : 2.6, clamp(c.vivo, 0, 1) * (.7 + .3 * Math.sin(t * 6 + c.ph)), false);
      for (const m of maos) {
        const rr = R(); cx.save();
        cx.strokeStyle = m.desce ? 'rgba(255,235,190,.85)' : 'rgba(235,225,200,.35)'; cx.lineWidth = m.desce ? 3 : 1.5; cx.setLineDash(m.desce ? [] : [6, 6]);
        cx.beginPath(); cx.arc(m.x * W(), m.y * H(), rr, 0, 6.283); cx.stroke(); cx.fillStyle = m.desce ? 'rgba(255,235,190,.16)' : 'rgba(235,225,200,.04)'; cx.fill();
        if (MAO_IMG.complete && MAO_IMG.naturalWidth) { cx.globalAlpha = m.desce ? .55 : .25; const hh = rr * 1.3, ww = hh * MAO_IMG.naturalWidth / MAO_IMG.naturalHeight; cx.drawImage(MAO_IMG, m.x * W() - ww / 2, m.y * H() - hh / 2, ww, hh); }
        cx.restore();
      }
      if (texto) legenda(texto, alfa);
      requestAnimationFrame(passo);
    };
    requestAnimationFrame(passo);
  });
  o.fechar();
  return { juntou: ch.filter((c) => c.vivo > 0).length };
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
            const x0 = vx + Math.cos(r.a) * d0;
            // a mão segura o vento: a linha que chega nela some ali, e não atravessa
            const bloq = mao.dentro && !r.falsa && Math.sign(mao.x - vx) === Math.sign(Math.cos(r.a)) && Math.abs(yy - mao.y) < MAO_H() * .5 && Math.abs(mao.x - vx) > 22;
            const xm = mao.x - Math.cos(r.a) * 6;   // a borda da mão que fica de frente para o vento
            if (bloq && Math.abs(x0 - vx) < Math.abs(xm - vx)) continue;
            let xb = x0 - Math.cos(r.a) * 46; if (bloq && Math.abs(xb - vx) < Math.abs(xm - vx)) xb = xm;
            cx.beginPath(); cx.moveTo(x0, yy); cx.lineTo(xb, yy); cx.stroke();
          }
        }
        if (k > 0 && k < r.d && !r.falsa) {
          deVento = true; if (!r.som) { r.som = 1; Som.sfx('vento-mao', .5); }
          const naFrente = mao.dentro && dist > 22 && dist < 140 && (Math.cos(ang - r.a) > .82 || (Math.sign(mao.x - vx) === Math.sign(Math.cos(r.a)) && Math.abs(mao.y - vy + 60) < MAO_H() * .5));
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
        const hh = MAO_H(), ww = hh * MAO_IMG.naturalWidth / MAO_IMG.naturalHeight;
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
// Laura atravessa a praça de baixo para cima. Quem ela passa vira as costas. Quem está debaixo da mão
// do jogador continua de frente. No fim, viram-se também esses.
async function cidade({ Som }) {
  const { o, cx } = tela('mg-cidade');
  const pt = L() === 'pt';
  await intro(o, pt ? ['A praça', 'Laura atravessa a praça, de baixo para cima. Quem ela passa vira as costas para ela.', 'Segure o botão do mouse (ou o dedo) sobre as pessoas: quem estiver debaixo da sua mão continua de frente para Laura. Você pode levar a mão para outro grupo.']
    : ['The square', 'Laura crosses the square, from bottom to top. Whoever she passes turns their back on her.', 'Hold the mouse button (or your finger) over the people: whoever is under your hand keeps facing Laura. You can move your hand to another group.']);
  const W = innerWidth, H = innerHeight, gente = [], RM = Math.min(W, H) * .13;
  for (let k = 0; k < 120; k++) { const lado = k % 2 ? 1 : -1; gente.push({ x: W / 2 + lado * (70 + Math.random() * W * .3), y: H * .14 + Math.random() * H * .76, virado: 0 }); }
  let dedo = null, mx = -999, my = -999;
  o.addEventListener('pointerdown', (e) => { dedo = true; mx = e.clientX; my = e.clientY; });
  o.addEventListener('pointermove', (e) => { mx = e.clientX; my = e.clientY; });
  const solta = () => { dedo = false; }; o.addEventListener('pointerup', solta); o.addEventListener('pointercancel', solta);
  const DUR = 12;
  await new Promise((res) => {
    const t0 = performance.now(); let viradas = 0, fimT = null;
    const f = (now) => {
      const t = (now - t0) / 1000 * VEL();
      const ly = H * (.95 - .9 * Math.min(1, t / DUR));   // onde Laura está
      cx.fillStyle = '#0c0b0d'; cx.fillRect(0, 0, W, H);
      cx.fillStyle = 'rgba(200,180,140,.12)'; cx.fillRect(W / 2 - 34, 0, 68, H);
      const fim = t > DUR;
      for (const g of gente) {
        const debaixo = dedo && Math.hypot(g.x - mx, g.y - my) < RM;
        const passou = g.y > ly - 10;
        if ((fim ? true : passou && !debaixo) && g.virado < 1) { g.virado = Math.min(1, g.virado + .04); if (g.virado >= 1) { viradas++; if (viradas % 10 === 0) Som.sfx('multidao-vira', .5); } }
        // de frente: rosto claro virado para o caminho; de costas: cabeça escura
        const frente = g.virado < .5, dir = g.x < W / 2 ? 1 : -1;
        cx.fillStyle = frente ? (debaixo ? 'rgba(250,215,140,1)' : 'rgba(215,200,175,.95)') : 'rgba(70,68,72,.95)';
        cx.beginPath(); cx.arc(g.x, g.y - 12, 7, 0, 6.283); cx.fill(); cx.fillRect(g.x - 7, g.y - 5, 14, 20);
        if (frente) { cx.fillStyle = 'rgba(30,20,10,.95)'; cx.fillRect(g.x + dir * 2, g.y - 14, 2, 2); cx.fillRect(g.x + dir * 5, g.y - 14, 2, 2); }
        else { cx.fillStyle = 'rgba(25,22,25,1)'; cx.beginPath(); cx.arc(g.x, g.y - 13, 7, Math.PI, 2 * Math.PI); cx.fill(); }
      }
      // Laura
      cx.fillStyle = '#d9b46a'; cx.shadowColor = '#d9b46a'; cx.shadowBlur = 14; cx.beginPath(); cx.arc(W / 2, Math.max(H * .05, ly), 8, 0, 6.283); cx.fill(); cx.shadowBlur = 0;
      cx.font = '12px Jost, sans-serif'; cx.textAlign = 'center'; cx.fillStyle = '#d9b46a'; cx.fillText('Laura', W / 2, Math.max(H * .05, ly) + 24);
      // a mão
      if (mx > -999) { cx.strokeStyle = dedo ? 'rgba(255,235,190,.85)' : 'rgba(235,225,200,.35)'; cx.lineWidth = dedo ? 3 : 1.5; cx.setLineDash(dedo ? [] : [6, 6]); cx.beginPath(); cx.arc(mx, my, RM, 0, 6.283); cx.stroke(); cx.setLineDash([]); if (dedo) { cx.fillStyle = 'rgba(255,235,190,.12)'; cx.fill(); } }
      if (fim && gente.every((g) => g.virado >= 1)) { if (!fimT) fimT = now; if (now - fimT > 900) return res(); }
      requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  });
  o.fechar();
}

window.JOGOS11 = { duasMaos, vela, campo, cidade };
})();
