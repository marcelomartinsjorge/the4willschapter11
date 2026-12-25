/* ==========================================================================
   Motor do Capítulo XI. Lê window.CAP11_DADOS (o texto) e window.CAP11_COND
   (as condições), e as regras de capitulo11.js. Os minijogos estão em jogos11.js.
   Cada linha aparece com um toque; a escolha só abre depois de "Próxima".
   ========================================================================== */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const D = window.CAP11_DADOS, COND = window.CAP11_COND;
const P = D.paginas;
const TESTE = !!window.__TESTE11;       // ?teste=1: salvamento à parte; nada vai para os outros capítulos
const SAVE = 'livro_cap11' + (TESTE ? '_teste' : '');
let LANG = 'en'; try { LANG = localStorage.getItem('livro_lang') || 'en'; } catch (e) {}   // como nos outros capítulos: abre em inglês
const TOQUE = matchMedia('(pointer: coarse)').matches;
const TELA_PEQ = matchMedia('(max-width: 900px), (max-height: 500px)').matches;   // recebe as imagens leves
const POUPA = !!(navigator.connection && navigator.connection.saveData);          // economia de dados: sem vídeo de fundo
const U = (k) => (TOQUE ? null : (UI11.mouse || {})[LANG] && UI11.mouse[LANG][k]) || UI11[LANG][k] || UI11.pt[k] || k;
const tr = (o) => preencher(LANG === 'en' && o.en ? o.en : o.pt, LANG);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms / (window.__RAPIDO || 1)));
const idx = (id) => P.findIndex((p) => p.id === id);

// ---------------------------------------------------------------- estado
const novo = (gameOvers = 0) => {
  const c = CAP11.chamaInicial();
  return { i: 0, chama: c, chamaInicial: c, chamaMin: c, escolhas: {}, f: {}, jogos: {}, quedas: [], gameOvers, olhando: null, sessao: Date.now() + '-' + Math.random().toString(36).slice(2) };
};
const salvar = () => { try { localStorage.setItem(SAVE, JSON.stringify(st)); } catch (e) {} };
const carregar = () => { try { const j = JSON.parse(localStorage.getItem(SAVE)); return j && j.sessao && j.i < P.length ? j : null; } catch (e) { return null; } };
const vale = (c) => { if (!c) return true; const f = COND[c]; if (!f) { console.warn('condição', c); return false; } try { return !!f(); } catch (e) { console.warn(e); return false; } };
const pagVale = (p) => !p.se || (() => { try { return !!new Function('return ' + p.se)(); } catch (e) { return true; } })();

// ---------------------------------------------------------------- som
const Som = {
  vivos: new Set(), ligado: true, leito: null, leitoSrc: '', voz: null,
  tocar(src, vol = 1, alt) {
    if (!this.ligado || !src) return null;
    const a = new Audio(src); a.volume = vol; this.vivos.add(a); a.addEventListener('ended', () => this.vivos.delete(a), { once: true });
    a.addEventListener('error', () => { if (alt) { a.src = alt; a.play().catch(() => {}); } }, { once: true });
    a.play().catch(() => {}); return a;
  },
  // efeitos com variações (chamas-apagam1..4 etc.): sorteia uma
  variantes: { 'chamas-apagam': 4, 'multidao-vira': 4, 'vento-mao': 3 },
  sfx(n, vol = .8) { const k = this.variantes[n]; return this.tocar(MIDIA.sfx(k ? n + (1 + Math.floor(Math.random() * k)) : n), vol); },
  fala(id) {
    if (!id) return null;
    if (this.voz) { this.voz.pause(); }
    const a = this.tocar(MIDIA.voz(id), 1); this.voz = a;
    if (a && this.leito) { this.leito.volume = .18; a.addEventListener('ended', () => { if (this.leito) this.leito.volume = .5; }); }
    return a;
  },
  zona(z) {
    this.zonaAtual = z;
    const src = MIDIA.zona(z);
    if (src === this.leitoSrc) return;
    this.leitoSrc = src;
    const old = this.leito; this.leito = null;
    if (old) this.fade(old, 0, 1200).then(() => old.pause());
    if (!src || !this.ligado) return;
    const a = new Audio(src); a.loop = true; a.volume = 0;
    const prov = MIDIA.zonaProv[z];
    a.addEventListener('error', () => { if (prov && a.src.indexOf(prov) < 0) { a.src = 'assets/audio/' + prov; a.play().catch(() => {}); } }, { once: false });
    a.play().catch(() => {}); this.leito = a; this.fade(a, .5, 1600);
  },
  fade(a, alvo, ms) {
    return new Promise((res) => { const v0 = a.volume, t0 = performance.now(); const f = (t) => { const k = Math.min(1, (t - t0) / ms); a.volume = clamp(v0 + (alvo - v0) * k, 0, 1); k < 1 ? requestAnimationFrame(f) : res(); }; requestAnimationFrame(f); });
  },
  // sons feitos na hora, para o que ainda não tem arquivo
  ctx: null,
  tom(f = 110, d = .6, v = .05, tipo = 'sine') {
    if (!this.ligado) return;
    try {
      this.ctx = this.ctx || new (window.AudioContext || window.webkitAudioContext)();
      const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = tipo; o.frequency.value = f;
      g.gain.setValueAtTime(0, c.currentTime); g.gain.linearRampToValueAtTime(v, c.currentTime + .05); g.gain.exponentialRampToValueAtTime(.0001, c.currentTime + d);
      o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + d + .05);
    } catch (e) {}
  },
};

// ---------------------------------------------------------------- fundo
const bg = $('#bg'); let bgChave = '', bgVideo = null;
function imagemCom(nome) {
  return new Promise((res) => {
    if (!nome) return res(null);
    const i = new Image(); i.onload = () => res(i.src); let leve = TELA_PEQ;
    i.onerror = () => { if (leve) { leve = false; i.src = MIDIA.img(nome); return; } const p = MIDIA.prov[nome]; if (!p) return res(null); const j = new Image(); j.onload = () => res(j.src); j.onerror = () => res(null); j.src = 'assets/images/prov/' + p + '.jpg'; };
    i.src = leve ? 'assets/images/m/' + nome + '.webp' : MIDIA.img(nome);
  });
}
// o foco: onde está o assunto (0 a 1). O recorte sai da conta, em qualquer tamanho de tela.
function focoDe(n, layer) {
  const a = MIDIA.assunto[n]; const c = a == null ? .5 : Array.isArray(a) ? a[0] : a, prop = Array.isArray(a) ? a[1] : 16 / 9;
  const r = layer.getBoundingClientRect(), f = Math.min(1, (r.width / Math.max(1, r.height)) / prop);
  return f > .995 ? '50%' : (clamp((c - f / 2) / (1 - f), 0, 1) * 100).toFixed(1) + '%';
}
function foca(layer) { if (layer._f) layer.style.setProperty('--foco', focoDe(layer._f, layer)); }
addEventListener('resize', () => [...bg.children].forEach(foca));
// o painel de texto fica do lado oposto ao assunto da primeira imagem da página, e não muda no meio dela
function ladoDoTexto(n) { const a = MIDIA.assunto[n], c = a == null ? .5 : Array.isArray(a) ? a[0] : a; document.body.classList.toggle('lado-e', c > .56); document.body.classList.toggle('lado-d', c <= .56); document.body.classList.toggle('meio', c > .4 && c <= .56); }
async function fundo(nome, video, opts = {}) {
  if (POUPA) video = null;
  const chave = nome + '|' + (video || '') + '|' + (opts.arrasto ? 'a' : '');
  if (chave === bgChave) return; bgChave = chave;
  const layer = document.createElement('div'); layer.className = 'bg-layer' + (document.body.classList.contains('meio') ? ' meio' : ''); layer._f = video ? 'v:' + video : nome;
  const troca = () => {
    if (layer.classList.contains('on') || bgChave !== chave) return;
    bg.appendChild(layer); foca(layer); requestAnimationFrame(() => layer.classList.add('on'));
    [...bg.children].filter((c) => c !== layer).forEach((c) => { c.classList.remove('on'); setTimeout(() => c.remove(), 1400); });
  };
  bgVideo = null;
  if (!video) {
    const src = await imagemCom(nome);
    if (src) layer.style.backgroundImage = `url("${src}")`; else layer.classList.add('vazio');
    return troca();
  }
  // com vídeo: a tela anterior fica até o primeiro quadro do vídeo existir (sem a imagem piscar antes)
  const v = document.createElement('video'); v.muted = !(opts.som && Som.ligado); v.volume = .9; v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto';
  v.loop = !opts.arrasto && !opts.umaVez; v.autoplay = !opts.arrasto;
  layer.appendChild(v); bgVideo = v;
  const reserva = async () => { layer._f = nome; const src = await imagemCom(nome); if (src) layer.style.backgroundImage = `url("${src}")`; else layer.classList.add('vazio'); troca(); };
  const espera = setTimeout(() => { if (!v.classList.contains('on')) reserva(); }, 4000);
  v.addEventListener('error', () => { clearTimeout(espera); v.remove(); if (bgVideo === v) bgVideo = null; reserva(); if (opts.semVideo) opts.semVideo(); }, { once: true });
  v.addEventListener('loadeddata', () => { clearTimeout(espera); v.classList.add('on'); troca(); }, { once: true });
  if (opts.inicio) v.addEventListener('loadedmetadata', () => { try { v.currentTime = opts.inicio * v.duration; } catch (e) {} }, { once: true });
  v.src = MIDIA.video(video);
  if (opts.depois) v.addEventListener('ended', () => { if (bgVideo !== v) return; typeof opts.depois === 'string' ? fundo(nome, opts.depois) : fundo(opts.depois.img, null); }, { once: true });
  if (opts.som) v.addEventListener('ended', () => { v.muted = true; }, { once: true });
}

// mídia que troca no meio da página, presa a uma linha (pela voz ou pelo começo do texto)
function midiaDaLinha(p, it) {
  const lista = (MIDIA.porLinha[p.id] || []);
  for (const m of lista) {
    const bate = (m.voz && it.voz === m.voz) || (m.texto && (it.pt || '').startsWith(m.texto));
    if (!bate || (m.se && !m.se())) continue;
    if (m.video) fundo(m.img || MIDIA.imgDaPagina(p), m.video, { umaVez: !!m.umaVez, som: !!m.som, depois: m.depois, semVideo: m.semVideo });
    else fundo(m.img, null);
    return true;
  }
  return false;
}

// ---------------------------------------------------------------- a vela (a chama de Laura)
function desenhaVela(efeito) {
  const n = st.chama, f = CAP11.faixaDe(n), k = n / CAP11.CHAMA_MAX;
  const ch = $('#chama'), halo = $('#halo'), cera = $('#cera'), v = $('#vela');
  const s = .35 + .75 * k; ch.style.transform = `scale(${s.toFixed(2)})`; ch.style.transformOrigin = '30px 46px';
  ch.setAttribute('fill', f === 'baixa' ? 'url(#gAzul)' : 'url(#gChama)'); halo.setAttribute('opacity', (.08 + .35 * k).toFixed(2));
  const prog = clamp(st.i / (P.length - 1), 0, 1); const h = 62 - 34 * prog; cera.setAttribute('y', (114 - h).toFixed(1)); cera.setAttribute('height', h.toFixed(1));
  v.className = 'faixa-' + f + (n <= 0 ? ' apagada' : '');
  if (efeito) { v.classList.add(efeito); setTimeout(() => v.classList.remove(efeito), 900); }
}
function mudaChama(d, teto) {
  if (!d) return;
  const antes = st.chama;
  let alvo = st.chama + d; if (teto != null && d > 0) alvo = Math.min(alvo, Math.max(antes, teto));
  st.chama = clamp(alvo, 0, CAP11.CHAMA_MAX);
  st.chamaMin = Math.min(st.chamaMin, st.chama);
  desenhaVela(st.chama > antes ? 'sobe' : st.chama < antes ? 'desce' : null);
  if (st.chama > antes) Som.sfx('chama-sobe', .6); else if (st.chama < antes) Som.sfx('chama-baixa', .6);
}
function golpe(pct) {
  const antes = st.chama; st.chama = Math.max(0, Math.round(st.chama * (1 - pct / 100)));
  if (st.chama === antes && antes > 0) st.chama = antes - 1;
  st.chamaMin = Math.min(st.chamaMin, st.chama);
  document.body.classList.add('golpe'); setTimeout(() => document.body.classList.remove('golpe'), 1400);
  Som.sfx('golpe-chama', .8); Som.tom(55, 1.4, .08, 'triangle'); desenhaVela('desce');
}
const podeMorrer = () => st.i < idx(CAP11.semGameOverDesde);

// ---------------------------------------------------------------- texto
const texto = $('#texto'), bProx = $('#bProx'), escolhaEl = $('#escolha'), camada = $('#camada');
function rotulo(l) {
  if (l.quem === 'reghos') return '';
  if (l.quem === 'laura') return U('laura');
  if (l.quem === 'esmer') return st.f.esmerNome ? U('esmer') : U('outraVoz');
  const n = l.nome || ''; return LANG === 'en' ? NOMES_EN[n] || n : n;
}
function linhaEl(l) {
  const el = document.createElement('div'); el.className = 'ln ln-' + l.quem; el._l = l;
  const r = rotulo(l); if (r) { const h = document.createElement('span'); h.className = 'quem'; h.textContent = r; el.appendChild(h); }
  const p = document.createElement('p'); p.textContent = tr(l); el.appendChild(p);
  return el;
}
// os efeitos presos à linha (MIDIA.somDaLinha): entram com ela e, se forem compridos, saem quando a próxima chega
let cortaveis = [];
function sonsDaLinha(l) {
  cortaveis.forEach((a) => Som.fade(a, 0, 700).then(() => a.pause())); cortaveis = [];
  const pg = document.body.dataset.pag;
  for (const [p, onde, fx, vol, atraso, corta] of MIDIA.somDaLinha) if (p === pg && (l.voz === onde || l.pt.includes(onde))) setTimeout(() => { if (document.body.dataset.pag !== pg) return; const a = Som.sfx(fx, vol); if (a && corta) cortaveis.push(a); }, atraso / (window.__RAPIDO || 1));
}
function mostraLinha(l) {
  [...texto.children].forEach((c, k, a) => { if (k < a.length - 3) c.classList.add('velho'); });
  while (texto.children.length > 7) texto.firstChild.remove();
  const el = linhaEl(l); texto.appendChild(el); requestAnimationFrame(() => el.classList.add('on'));
  noFim();
  if (l.voz && !st.pularVoz) Som.fala(l.voz); st.pularVoz = false;
  sonsDaLinha(l);
  if (l.quem === 'esmer') document.body.classList.add('esmer-fala'), setTimeout(() => document.body.classList.remove('esmer-fala'), 2400);
  if (l.voz === 'D48') st.f.esmerNome = true;
}
// a última linha está sempre à vista: ao chegar, ao abrir as opções e ao virar o celular
const noFim = () => { const u = texto.lastElementChild; if (!u) return; texto.scrollTop = u.offsetHeight > texto.clientHeight ? u.offsetTop - texto.offsetTop : texto.scrollHeight; };
new ResizeObserver(() => noFim()).observe(texto);
let esperaToque = null, rotAtual = 'cont';
function toque(rot) {
  rotAtual = rot || 'cont'; bProx.textContent = U(rotAtual); bProx.classList.remove('hide');
  return new Promise((res) => { esperaToque = () => { esperaToque = null; bProx.classList.add('hide'); res(); }; });
}
bProx.addEventListener('click', (e) => { e.stopPropagation(); esperaToque && esperaToque(); });
$('#palco').addEventListener('click', (e) => { if (e.target.closest('#escolha,#cartao button')) return; esperaToque && esperaToque(); });
// avançar: →, Espaço, Enter ou deslizar para a esquerda, na tela inteira. Quem escolheu um botão com Tab aciona o botão.
let porTab = false;
addEventListener('keydown', (e) => { if (e.key === 'Tab') porTab = true; }, true); addEventListener('pointerdown', () => { porTab = false; }, true);
const livre = () => esperaToque && !document.body.classList.contains('overlay-on') && !$('.mg') && $('#codex').classList.contains('hide') && $('#capa').classList.contains('hide') && $('#fim').classList.contains('hide');
addEventListener('keydown', (e) => {
  if (!['ArrowRight', ' ', 'Enter'].includes(e.key) || !livre()) return;
  if (porTab && e.key !== 'ArrowRight' && document.activeElement && document.activeElement.matches('button, a')) return;
  e.preventDefault(); if (!e.repeat) esperaToque();
});
let sx = null, sy = 0, deslizou = 0;
addEventListener('touchstart', (e) => { sx = null; if (e.touches.length !== 1 || !livre()) return; sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
addEventListener('touchend', (e) => { if (sx == null) return; const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy; sx = null; if (dx < -45 && Math.abs(dx) > Math.abs(dy) * 1.4 && livre()) { deslizou = performance.now(); esperaToque(); } }, { passive: true });
addEventListener('click', (e) => { if (performance.now() - deslizou < 350) { e.stopPropagation(); e.preventDefault(); } }, true);   // o deslize não vale também como toque

function aviso(t) {
  const el = document.createElement('div'); el.className = 'toast'; el.textContent = t; $('#toasts').appendChild(el);
  setTimeout(() => el.classList.add('out'), 3200); setTimeout(() => el.remove(), 4000);
}

// ---------------------------------------------------------------- overlays (gestos)
function overlay(cls) {
  const o = document.createElement('div'); o.className = 'ov ' + (cls || ''); camada.appendChild(o);
  document.body.classList.add('overlay-on'); requestAnimationFrame(() => o.classList.add('on'));
  o.fechar = () => { o.classList.remove('on'); document.body.classList.remove('overlay-on'); setTimeout(() => o.remove(), 500); };
  return o;
}
// segurar até encher: devolve uma Promise
function segurar(alvo, ms, aoProgresso) {
  return new Promise((res) => {
    let t0 = 0, raf = 0, k = 0, feito = false;
    const anda = (t) => { k = Math.min(1, (t - t0) / ms); aoProgresso(k); if (k >= 1) { feito = true; return res(); } raf = requestAnimationFrame(anda); };
    const down = (e) => { if (feito) return; e.preventDefault(); t0 = performance.now() - k * ms; cancelAnimationFrame(raf); raf = requestAnimationFrame(anda); alvo.classList.add('segura'); };
    const up = () => { if (feito) return; cancelAnimationFrame(raf); alvo.classList.remove('segura'); const k0 = k, t1 = performance.now(); const volta = (t) => { k = Math.max(0, k0 - (t - t1) / 600); aoProgresso(k); if (k > 0 && !alvo.classList.contains('segura')) requestAnimationFrame(volta); }; requestAnimationFrame(volta); };
    alvo.addEventListener('pointerdown', down); addEventListener('pointerup', up); addEventListener('pointercancel', up);
    alvo.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') down(e); }); alvo.addEventListener('keyup', up);
  });
}
// a vontade dele: a frase na pedra acende sob o dedo
// Parte II: segurar basta. Parte III: acende só a letra que está embaixo do dedo. Parte IV: a letra que ele larga esfria.
const pesoDaPedra = () => ({ c: 1, d: 2 })[(document.body.dataset.pag || '')[0]] || 0;
function percorrer(o, b, spans, esfria, aoTocar) {
  return new Promise((res) => {
    const letras = spans.filter((s) => s.textContent.trim()).map((s) => ({ s, h: 0, acesa: false })), pd = $('.pedra', o);
    let dedo = null, tecla = false, cur = 0, t = 0, ult = null, fim = false;
    // sem letra acesa para trás: a luz precisa de um instante sob o dedo, e a que ficou longe perde calor
    const cor = (h) => { const m = (a, c, k) => a.map((v, i) => Math.round(v + (c[i] - v) * k)); const q = h < .5 ? m([74, 68, 60], [192, 138, 72], h * 2) : m([192, 138, 72], [255, 233, 176], h * 2 - 1); return `rgb(${q})`; };
    const pega = (e) => { dedo = [e.clientX, e.clientY]; };
    pd.classList.add('corre');
    pd.addEventListener('pointerdown', (e) => { e.preventDefault(); pega(e); try { pd.setPointerCapture(e.pointerId); } catch (x) {} });
    pd.addEventListener('pointermove', (e) => { if (dedo) { (e.getCoalescedEvents ? e.getCoalescedEvents() : []).forEach(pega); pega(e); } });
    ['pointerup', 'pointercancel'].forEach((v) => pd.addEventListener(v, () => { dedo = null; }));
    const kd = (e) => { if ((e.key === 'Enter' || e.key === ' ') && (tecla || !e.repeat)) { e.preventDefault(); tecla = true; } }, ku = () => { tecla = false; };
    addEventListener('keydown', kd); addEventListener('keyup', ku);
    let antes = null;
    const quadro = (n) => {
      if (fim) return; const dt = ult == null ? 0 : Math.min(.05, (n - ult) / 1000) * (window.__RAPIDO || 1); ult = n; t += (dedo || tecla) ? dt : 0;
      const calmo = t > 8, sob = new Set();
      if (dedo) {
        const R = letras.map((l) => l.s.getBoundingClientRect()), linhas = [...new Set(R.map((r) => Math.round(r.top)))];
        // o dedo pode correr em cima da frase ou logo embaixo dela, para não tapar o que acende
        const topo = linhas.reduce((a, y) => (Math.abs(dedo[1] - 14 - y - R[0].height / 2) < Math.abs(dedo[1] - 14 - a - R[0].height / 2) ? y : a), linhas[0]);
        const x0 = antes ? Math.min(antes[0], dedo[0]) : dedo[0], x1 = antes ? Math.max(antes[0], dedo[0]) : dedo[0];
        if (dedo[1] > topo - 34 && dedo[1] < topo + R[0].height + 62) letras.forEach((l, i) => { if (Math.round(R[i].top) === topo) { const c = (R[i].left + R[i].right) / 2; if (c > x0 - 28 && c < x1 + 28) sob.add(l); } });
        antes = dedo.slice();
      } else antes = null;
      if (tecla) { cur = (cur + dt * 13) % letras.length; for (let j = -1; j <= 1; j++) { const l = letras[Math.floor(cur) + j]; if (l) sob.add(l); } }
      const ganho = calmo ? 14 : esfria ? 5.5 : 8, perde = calmo ? 0 : 1 / Math.max(5, letras.length * .26);
      if (sob.size) aoTocar();
      letras.forEach((l) => {
        if (sob.has(l)) { l.h = Math.min(1, l.h + dt * ganho); if (l.h >= 1) l.acesa = true; }
        else if (l.acesa) { if (esfria) { l.h -= dt * perde; if (l.h < .4) l.acesa = false; } }
        else l.h = Math.max(0, l.h - dt * .1);
        l.s.style.color = cor(l.h); l.s.style.textShadow = l.h > .45 ? `0 0 ${Math.round(14 * l.h)}px rgba(255,${Math.round(120 + 70 * l.h)},80,${(l.h * .8).toFixed(2)})` : '';
      });
      const falta = letras.find((l) => !l.acesa); letras.forEach((l) => l.s.classList.toggle('falta', l === falta && !sob.size));
      if (!falta) { fim = true; removeEventListener('keydown', kd); removeEventListener('keyup', ku); spans.forEach((s) => { s.style.color = s.style.textShadow = ''; s.classList.remove('falta'); s.classList.add('acesa'); }); return res(); }
      requestAnimationFrame(quadro);
    };
    requestAnimationFrame(quadro);
  });
}
async function querer(frase, virtude, voz, ficaNaPedra) {
  const peso = ficaNaPedra ? 0 : pesoDaPedra();
  const o = overlay('ov-pedra');
  o.innerHTML = `<div class="pedra"><p class="virtude">${virtude || ''}</p><button class="frase" type="button"></button><p class="dica">${U(peso ? 'corra' : 'segure')}</p></div>`;
  const b = $('.frase', o);
  [...frase].forEach((c) => { const s = document.createElement('span'); s.textContent = c; b.appendChild(s); });
  const spans = [...b.children];
  let tomou = false;
  const toma = () => { if (!tomou) { tomou = true; Som.sfx('palavra-acende', .7); Som.tom(70, 1.6, .05); } };
  if (peso) { await percorrer(o, b, spans, peso === 2, toma); await sleep(260); }
  else await segurar(b, 1500, (k) => { const n = Math.round(k * spans.length); spans.forEach((s, j) => s.classList.toggle('acesa', j < n)); if (k > .05) toma(); });
  Som.fala(voz);
  if (ficaNaPedra) { o.classList.add('esfria'); Som.sfx('palavra-esfria', .7); await sleep(2600); }
  else { o.classList.add('voa'); Som.sfx('vontade-chega', .7); await sleep(900); }
  o.fechar(); await sleep(300);
}
// calar: a mão de pedra sai da mesa
function retirar() {
  const o = overlay('ov-pedra');
  o.innerHTML = `<div class="pedra"><div class="trilho"><button class="mao" type="button" aria-label="${U('retirar')}">✋</button></div><p class="dica">${U('retirar')}</p></div>`;
  const m = $('.mao', o), tr0 = $('.trilho', o);
  return new Promise((res) => {
    let x0 = null, fim = false;
    const move = (e) => { if (x0 == null || fim) return; const w = tr0.clientWidth - m.clientWidth; const dx = clamp(e.clientX - x0, 0, w); m.style.transform = `translateX(${dx}px)`; if (dx >= w * .92) { fim = true; Som.sfx('mao-recua', .7); o.fechar(); setTimeout(res, 350); } };
    m.addEventListener('pointerdown', (e) => { x0 = e.clientX; m.setPointerCapture(e.pointerId); });
    m.addEventListener('pointermove', move);
    ['pointerup', 'pointercancel'].forEach((ev) => m.addEventListener(ev, () => { if (!fim) { x0 = null; m.style.transform = ''; } }));
    m.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !fim) { fim = true; o.fechar(); setTimeout(res, 350); } });
  });
}

// ---------------------------------------------------------------- os gritos e a porta (a05, e04a, e04c)
// A luz na fresta é a força de quem grita por ele. O grito passa por um filtro: quanto mais fechada a porta, mais longe e mais abafado.
const Gritos = {
  v: 0, no: null, el: null, vez: 0,
  async comeca() {
    this.para(); const vez = ++this.vez, src = MIDIA.sfx('gritos-cavaleiro'); this.v = .001;
    try {
      const C = Som.ctx = Som.ctx || new (window.AudioContext || window.webkitAudioContext)(); if (C.state === 'suspended') C.resume().catch(() => {});
      this.buf = this.buf || await C.decodeAudioData(await (await fetch(src)).arrayBuffer()); if (vez !== this.vez) return;
      const s = C.createBufferSource(), f = C.createBiquadFilter(), g = C.createGain(); s.buffer = this.buf; s.loop = true; f.type = 'lowpass'; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(C.destination); s.start(); this.no = { s, f, g };
    } catch (e) { if (vez !== this.vez) return; this.el = new Audio(src); this.el.loop = true; this.el.volume = 0; this.el.play().catch(() => {}); }
    this.nivel(.6);
  },
  // k: 1 = porta aberta, 0 = fechada
  nivel(k) {
    if (!this.vez || (!this.no && !this.el)) return; this.v = k; const v = Som.ligado ? .6 * Math.pow(k, 1.4) : 0;
    if (this.no) { const t = Som.ctx.currentTime; this.no.g.gain.setTargetAtTime(v, t, .12); this.no.f.frequency.setTargetAtTime(260 + 7500 * k * k, t, .1); } else { this.el.volume = v; if (!v) this.el.pause(); else if (this.el.paused) this.el.play().catch(() => {}); }
  },
  para() { this.vez++; const n = this.no, e = this.el; this.no = this.el = null; if (n) { n.g.gain.setTargetAtTime(0, Som.ctx.currentTime, .15); setTimeout(() => { try { n.s.stop(); } catch (x) {} }, 900); } if (e) e.pause(); },
};
// um ponto da imagem ou do vídeo de fundo (0 a 1) em pixels da tela, com o recorte que estiver valendo
function pontoDoFundo(u, v, prop = 16 / 9) {
  const l = [...bg.children].pop(); if (!l) return [innerWidth / 2, innerHeight / 2];
  const r = l.getBoundingClientRect(), h = Math.max(r.height, r.width / prop), w = h * prop, f = (parseFloat(l.style.getPropertyValue('--foco')) || 50) / 100;
  return [r.left + (r.width - w) * f + u * w, r.top + (r.height - h) * .5 + v * h, h];
}
// faíscas: sobem do vale e entram pela fresta. forca = quanta gente ainda grita (1 no vale; quase nada na última noite)
function faiscas(o, aberta, forca) {
  const cv = document.createElement('canvas'); cv.className = 'faiscas'; o.prepend(cv); const cx = cv.getContext('2d'), L = []; let ult = null, resto = .5;
  const quadro = (n) => {
    if (!cv.isConnected) return; const W = innerWidth, H = innerHeight, d = Math.min(devicePixelRatio || 1, 1.5); if (cv.width !== Math.round(W * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); }
    const dt = ult == null ? 0 : Math.min(.05, (n - ult) / 1000); ult = n; const a = aberta(); cx.setTransform(d, 0, 0, d, 0, 0); cx.clearRect(0, 0, W, H); cx.globalCompositeOperation = 'lighter';
    let px, base, alt; const dp = $('.porta', o).getBoundingClientRect(); if (dp.width) { px = dp.left + dp.width / 2; base = dp.bottom; alt = dp.height; } else { const p = pontoDoFundo(.668, .74); px = p[0]; base = p[1]; alt = p[2] * .5; }
    resto += dt * (forca >= 1 ? 85 * a : a > .02 ? .9 : 0); while (resto >= 1) { resto--; L.push({ x0: Math.random() * W, y0: H + 10, u: Math.random(), k: 0, v: .3 + Math.random() * .3, r: 1 + Math.random() * 1.7, c: (Math.random() - .5) * 120, f: Math.random() * 6 }); }
    const vao = alt * .19 * a;
    for (let i = L.length - 1; i >= 0; i--) {
      const q = L[i]; q.k += dt * q.v; if (q.k >= 1) { L.splice(i, 1); continue; }
      const e = q.k * q.k * (3 - 2 * q.k), xf = px + (q.u - .5) * vao, yf = base - alt * (.12 + .6 * q.u), x = q.x0 + (xf - q.x0) * e + Math.sin(q.k * 3.14) * q.c, y = q.y0 + (yf - q.y0) * e;
      const al = Math.min(1, q.k * 6) * Math.min(1, (1 - q.k) * 5) * (.35 + .65 * Math.min(1, a * 2.5)) * (.75 + .25 * Math.sin(n / 90 + q.f)), r = q.r * (1.6 - .8 * e);
      cx.fillStyle = `rgba(255,150,60,${al * .22})`; cx.beginPath(); cx.arc(x, y, r * 3.4, 0, 6.283); cx.fill(); cx.fillStyle = `rgba(255,222,160,${al})`; cx.beginPath(); cx.arc(x, y, r, 0, 6.283); cx.fill();
    }
    requestAnimationFrame(quadro);
  };
  requestAnimationFrame(quadro);
}

// ---------------------------------------------------------------- gestos do capítulo
const GESTO = {
  async maos() {
    const o = overlay('ov-gesto');
    o.innerHTML = `<button class="g-maos" type="button"><span>✋</span><span>✋</span></button><p class="dica">${U('maos')}</p><div class="barra"><i></i></div>`;
    const b = $('.g-maos', o), i = $('.barra i', o);
    await segurar(b, 1300, (k) => { i.style.width = (k * 100) + '%'; });
    Som.sfx('maos-pousam', .8); Som.tom(65, 1.8, .06); document.body.classList.add('fios'); o.fechar(); await sleep(500);
  },
  async porta(abrir) {
    abrir = abrir === true;   // o laço da página chama com a linha do roteiro: sem isto, fechar (a05, e04c) corria ao contrário
    const o = overlay('ov-gesto ov-porta');
    o.innerHTML = `<div class="porta"><i class="f1"></i><i class="f2"></i><b class="luz"></b></div><div class="trilho"><button class="pux" type="button" aria-label="${U('porta')}"></button></div><p class="dica">${U('porta')}</p>`;
    const tri = $('.trilho', o), pux = $('.pux', o), porta = $('.porta', o);
    if (bgVideo) { o.classList.add('com-video'); document.body.classList.add('porta-video'); const f0 = o.fechar; o.fechar = () => { document.body.classList.remove('porta-video'); f0(); }; }   // com o vídeo da porta, a porta desenhada some: o próprio vídeo é a porta
    let k = 0, meio = false, rangeu = false; const vid = bgVideo, noVale = document.body.dataset.pag === 'a05', ini = abrir ? 0 : PORTA_INI[document.body.dataset.pag] || 0;
    faiscas(o, () => (abrir ? k : (1 - ini) * (1 - k)), noVale ? 1 : 0);
    let alvoV = 0, rafV = 0;
    const segue = (alvo) => {
      alvoV = alvo; if (rafV) return;
      const passo = () => {
        const falta = alvoV - vid.currentTime;
        if (falta <= .03) { vid.pause(); rafV = 0; return; }
        vid.playbackRate = clamp(falta / .35, .6, 2.5); if (vid.paused) vid.play().catch(() => {});
        rafV = requestAnimationFrame(passo);
      };
      rafV = requestAnimationFrame(passo);
    };
    if (vid && !abrir) { vid.muted = !Som.ligado; vid.preservesPitch = false; }
    if (vid && abrir) vid.muted = true;
    const aplica = () => {
      const fechada = abrir ? 1 - k : ini + (1 - ini) * k;              // 0 = aberta, 1 = fechada
      porta.style.setProperty('--f', fechada.toFixed(3)); if (noVale) { Gritos.nivel(k ? 1 - k : .75); if (k >= .98) Gritos.para(); }
      if (vid && vid.duration) {
        const alvo = fechada * (vid.duration - .05);
        if (abrir || vid.muted) { try { vid.currentTime = alvo; } catch (e) {} }
        else segue(alvo);   // fechar: o vídeo anda atrás do dedo, tocando, para o rangido da porta soar junto
      }
      if (abrir && k > .02 && !rangeu) { rangeu = true; Som.sfx('porta-luz', .7); }
      if (!meio && k > .5) { meio = true; Som.sfx('dobradica', .8); }
    };
    aplica();
    return new Promise((res) => {
      let x0 = null, fim = false;
      pux.addEventListener('pointerdown', (e) => { x0 = e.clientX - k * (tri.clientWidth - pux.clientWidth); pux.setPointerCapture(e.pointerId); });
      pux.addEventListener('pointermove', (e) => { if (x0 == null || fim) return; const w = tri.clientWidth - pux.clientWidth; k = clamp((e.clientX - x0) / w, 0, 1); pux.style.transform = `translateX(${k * w}px)`; aplica(); if (k >= .98) { fim = true; if (vid && !abrir) { alvoV = vid.duration; } Som.sfx(abrir ? 'porta-luz' : 'porta-fecha', .8); setTimeout(() => { o.fechar(); res(); }, 600); } });
      pux.addEventListener('pointerup', () => { x0 = null; }); pux.addEventListener('pointercancel', () => { x0 = null; });
      pux.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' || e.key === 'Enter') { k = Math.min(1, k + .1); const w = tri.clientWidth - pux.clientWidth; pux.style.transform = `translateX(${k * w}px)`; aplica(); if (k >= .98 && !fim) { fim = true; setTimeout(() => { o.fechar(); res(); }, 600); } } });
    });
  },
  async abrir() { return GESTO.porta(true); },
  async querer(_, fila) {
    // a primeira vontade (a07): a linha seguinte é a própria palavra, com a voz
    const prox = fila[0];
    await querer(prox ? tr(prox) : 'Levantarás.', '', prox && prox.voz, false);
    st.pularVoz = true;
  },
  async subir(_, fila) {
    const passos = fila.splice(0, 4);
    const o = overlay('ov-gesto ov-subir');
    o.innerHTML = `<div class="degraus">${'<i></i>'.repeat(4)}</div><button class="g-sobe" type="button">↑</button><p class="dica">${U('subir')}</p>`;
    const b = $('.g-sobe', o), ds = [...o.querySelectorAll('.degraus i')];
    for (let k = 0; k < passos.length; k++) {
      await new Promise((r) => b.addEventListener('click', r, { once: true }));
      ds[k].classList.add('pisado'); document.body.dataset.degrau = k + 1; document.body.style.setProperty('--deg', k + 1); Som.sfx('degrau', .8); Som.tom(90 - k * 6, .5, .05, 'triangle');
      mostraLinha(passos[k]);
    }
    Som.sfx('dobradica', .8); await sleep(700); o.fechar();
  },
  async carta(_, fila) {
    const it = fila.find((x) => x.t === 'carta'); if (it) fila.splice(fila.indexOf(it), 1);
    const trechos = it ? it.trechos.filter((x) => vale(x.se)) : [];
    await fundo('carta-papel', null);
    const o = overlay('ov-carta');
    o.innerHTML = `<div class="papel"><div class="letras"></div></div><p class="dica">${U('carta')}</p><button class="ok hide" type="button">${U('cont')}</button>`;
    const papel = $('.papel', o), let_ = $('.letras', o), ok = $('.ok', o);
    let n = 0, dist = 0, last = null;
    const revela = () => {
      if (n >= trechos.length) return;
      const p = document.createElement('p'); p.textContent = tr(trechos[n]); let_.appendChild(p); requestAnimationFrame(() => p.classList.add('on'));
      n++; Som.sfx('pena-papel', .5); papel.scrollTop = papel.scrollHeight;
      if (n >= trechos.length) ok.classList.remove('hide');
    };
    papel.addEventListener('pointermove', (e) => { if (e.buttons !== 1 && e.pointerType === 'mouse') { last = null; return; } if (last) { dist += Math.hypot(e.clientX - last[0], e.clientY - last[1]); if (dist > 160) { dist = 0; revela(); } } last = [e.clientX, e.clientY]; });
    papel.addEventListener('pointerup', () => { last = null; });
    papel.addEventListener('click', revela);
    await new Promise((r) => ok.addEventListener('click', r, { once: true }));
    o.fechar(); await sleep(400);
  },
  async cidade() { fundoPara(true); const luz = await acesa(); await window.JOGOS11.cidade({ Som }); if (luz) luz.release().catch(() => {}); fundoPara(false); await sleep(400); },
};

// durante um jogo, o vídeo de fundo para e a tela do celular não apaga
function fundoPara(sim) { if (!bgVideo) return; if (sim) bgVideo.pause(); else if (bgVideo.loop) bgVideo.play().catch(() => {}); }
async function acesa() { try { return await navigator.wakeLock.request('screen'); } catch (e) { return null; } }

// ---------------------------------------------------------------- a Visão da Mesa
const EM_PE = { 'Goelas': [72, 60], 'A coluna, no vale': [68, 44], 'A coluna': [74, 44], 'Redom': [36, 26], 'Alvena': [14, 44], 'A estrada': [70, 48] };
const LUGAR = { 'Goelas': [64, 50], 'A coluna, no vale': [76, 56], 'A coluna': [72, 46], 'Redom': [40, 28], 'Alvena': [16, 34], 'A estrada': [56, 40] };
async function visao(it, pagId) {
  const o = overlay('ov-visao');
  const campo = pagId === 'v1' ? 900 : pagId === 'v2' ? 650 : 400;
  o.innerHTML = `<canvas class="campo"></canvas><div class="chamas"></div><div class="cartao-chama hide"></div><p class="dica">${U('visao')}</p><button class="ok" type="button">${U('prox')}</button>`;
  window.JOGOS11.campo($('.campo', o), campo);
  const box = $('.chamas', o), card = $('.cartao-chama', o);
  const vis = it.chamas.filter((c) => vale(c.se));
  const porLugar = {};
  vis.forEach((c, k) => {
    const n = (porLugar[c.g] = (porLugar[c.g] || 0) + 1) - 1; const pe = innerHeight > innerWidth, base = (pe ? EM_PE : LUGAR)[c.g] || [50, 50];
    const b = document.createElement('button'); b.type = 'button'; b.className = 'flama' + (c.apagada ? ' apagada' : '');
    const pX = Math.max(6, (pe ? 4400 : 5700) / innerWidth), pY = pe ? Math.max(3, 3600 / innerHeight) : 3;   // no mínimo 57 px entre duas chamas
    b.style.left = clamp(base[0] + (n % 2 ? pX : -pX) * Math.ceil(n / 2), 3300 / innerWidth, 100 - 3300 / innerWidth) + '%'; b.style.top = (base[1] + (n % 2 ? -pY : pY) * Math.ceil(n / 2)) + '%';
    b.setAttribute('aria-label', tr(c.quem));
    b.addEventListener('click', () => {
      b.classList.add('tocada'); Som.tom(c.apagada ? 70 : 220, .5, .04);
      card.innerHTML = ''; card.appendChild(linhaEl(c.quem)); if (c.pensa) card.appendChild(linhaEl(c.pensa));
      card.querySelectorAll('.ln').forEach((x) => x.classList.add('on')); card.classList.remove('hide');
    });
    box.appendChild(b);
  });
  await new Promise((r) => $('.ok', o).addEventListener('click', r, { once: true }));
  o.fechar(); await sleep(400);
}

// ---------------------------------------------------------------- escolhas
async function escolha(it, fila, pag) {
  await toque('prox');
  const feitas = []; const multi = it.multi || 1;
  for (let rodada = 0; rodada < multi; rodada++) {
    const ops = it.opcoes.filter((o) => vale(o.se) && !feitas.includes(o.k));
    if (!ops.length) break;
    escolhaEl.innerHTML = `<p class="esc-tit">${LANG === 'en' ? it.en : it.pt}</p>`; escolhaEl._it = it; escolhaEl.classList.toggle('curtas', ops.length > 3 && !ops.some((o) => o.virtude));
    const escolhida = await new Promise((res) => {
      ops.forEach((op) => {
        const b = document.createElement('button'); b.type = 'button'; b._op = op; b.className = 'op' + (op.virtude ? ' op-v' : '') + (op.k === 'calar' ? ' op-calar' : '');
        if (op.virtude) { const v = document.createElement('span'); v.className = 'vir'; v.textContent = LANG === 'en' ? op.virtudeEn || op.virtude : op.virtude; b.appendChild(v); }
        const t = document.createElement('span'); t.className = 'frase'; t.textContent = tr(op); b.appendChild(t);
        b.addEventListener('click', () => res(op)); escolhaEl.appendChild(b);
      });
      escolhaEl.classList.remove('hide'); document.body.classList.add('escolhendo'); noFim(); escolhaEl.scrollTop = 0;
    });
    escolhaEl.classList.add('hide'); escolhaEl.innerHTML = ''; document.body.classList.remove('escolhendo');
    feitas.push(escolhida.k);
    if (multi > 1) { st.escolhas[it.id] = feitas.slice(); if (it.id === 'olhares') { st.olhando = escolhida.k; fundo(MIDIA.imgDaPagina(pag), null); } }
    else st.escolhas[it.id] = escolhida.k;
    // a vontade dele, ou a mão que sai
    if (escolhida.k === 'calar') await retirar();
    else if (escolhida.virtude && escolhida.k !== 'descer') await querer(LANG === 'en' ? escolhida.en : escolhida.pt, LANG === 'en' ? escolhida.virtudeEn : escolhida.virtude, escolhida.voz, escolhida.k === 'ordenar');
    else Som.tom(180, .4, .03);
    const d = escolhida.chama || 0;
    if (d) { mudaChama(d); aviso(d > 0 ? U('ouve') : U('vacila')); }
    if (d < 0) {
      (st.quedas = st.quedas || []).push({ pt: escolhida.pt, en: escolhida.en });
      if (!st.f.primeiraQueda) { st.f.primeiraQueda = true; mostraLinha(CAP11.primeiraQueda); await toque(); }
    }
    for (const r of escolhida.resp.filter((x) => vale(x.se) && (!x.chama || x.chama === faixa()))) { mostraLinha(r); await toque(); }
    if (st.chama <= 0 && podeMorrer()) return 'morreu';
  }
  return null;
}

// ---------------------------------------------------------------- uma página
const DO_JOGO = /^no jogo, /;   // linha que depende do jogo desta página: só se decide na hora de mostrar
function filaDa(p) {
  const f = (p.itens || []).filter((x) => x.t !== 'linha' || DO_JOGO.test(x.se || '') || (vale(x.se) && (!x.chama || x.chama === faixa())));
  if (p.id !== 'e06' && f.some((x) => x.quem === 'esmer')) st.f.esmerVista = true;   // Esmér antes do templo (o Livro 2 lê)
  return f;
}
async function cartao(p) {
  const c = $('#cartao');
  const insc = (LANG === 'en' ? p.inscricaoEn : p.inscricao) || '';
  c.innerHTML = `<p class="parte">${LANG === 'en' ? p.en : p.pt}</p><p class="insc">${[...insc].map((ch) => `<span>${ch}</span>`).join('')}</p>`;
  c.classList.remove('hide'); texto.innerHTML = '';
  await fundo(p.img, p.id === 'parte3' ? 'coluna-volta' : null);
  const sp = [...c.querySelectorAll('.insc span')];
  Som.fala(p.voz);
  for (let k = 0; k < sp.length; k++) { sp[k].classList.add('on'); await sleep(70); }
  await toque('cont');
  c.classList.add('hide');
}
// quanto da porta já está fechado quando a página abre: a e04a começa fechada; na e04c ela só abre um palmo
const PORTA_INI = { e04a: .985, e04c: .8 };
async function pagina(p) {
  Gritos.para();
  texto.innerHTML = ''; escolhaEl.classList.add('hide'); document.body.dataset.pag = p.id; delete document.body.dataset.degrau;
  if (p.cartao) return cartao(p);
  const gestoPorta = (p.itens || []).some((x) => x.t === 'gesto' && (x.g === 'porta' || x.g === 'abrir'));
  const umaVez = p.id === 'e05';
  let semSopro = false;   // e05: o som do sopro vem do próprio vídeo; se o vídeo faltar, toca o efeito
  // o vídeo do começo da página (alguns entram só numa linha: ver MIDIA.porLinha)
  const vid0 = MIDIA.videoInicial ? MIDIA.videoInicial(p) : p.video;
  ladoDoTexto(vid0 && !POUPA ? 'v:' + vid0 : MIDIA.imgDaPagina(p));
  const seg = P[st.i + 1]; if (seg && seg.img && !seg.se) setTimeout(() => imagemCom(MIDIA.imgDaPagina(seg)), 1200);   // só a próxima
  await fundo(MIDIA.imgDaPagina(p), vid0, { arrasto: gestoPorta, inicio: PORTA_INI[p.id] || 0, umaVez, depois: umaVez ? { img: MIDIA.imgDaPagina(p) } : null, som: umaVez || gestoPorta, semVideo: () => { semSopro = true; } });
  if (p.id === 'e06') st.f.e06Esmer = 0;
  if (p.zona) Som.zona(p.zona); else if (['d06', 'e05', 'e07'].includes(p.id)) Som.zona(null);
  if (p.id === 'parte4' || p.id === 'd01') st.chamaChegada = st.chamaChegada == null ? st.chama : st.chamaChegada;
  if (p.id === 'e05') st.faixaAntesDoFim = faixa();
  const g = CAP11.golpe(p); if (g) { await sleep(400); golpe(g); if (st.chama <= 0 && podeMorrer()) return 'morreu'; }
  if (p.id === 'e07') return fim07(p);
  const fila = filaDa(p);
  if (p.id === 'c03') {   // cena viva: o jogador procura, com o dedo, a chama que não balança; ela vira a vela ao lado do berço
    const l = fila.shift(); document.body.classList.add('na-cena');
    st.jogos.reta = await window.JOGOS11.reta({ Som, linha: () => tr(l), cont: U('cont'), vela: () => pontoDoFundo(.7125, .168) }); document.body.classList.remove('na-cena');
  }
  while (fila.length) {
    const it = fila.shift();
    if (it.t === 'linha') {
      if (DO_JOGO.test(it.se || '') && !vale(it.se)) continue;
      mostraLinha(it);
      if (p.id === 'a05' && it.pt === 'A porta está aberta.') Gritos.comeca();
      const ef = CAP11.efeitoLinha(p.id, it); if (ef) mudaChama(ef.d, ef.teto);
      if (p.id === 'e05' && it.voz === 'D43') { st.chama = 0; desenhaVela('desce'); if (semSopro || !bgVideo) Som.sfx('sopro', .9); }
      midiaDaLinha(p, it);
      if (p.id === 'e06' && it.quem === 'esmer') {
        // a primeira fala de Esmér leva ao laranjal (Cap. II); a segunda, às mãos de Dolores (Cap. IV)
        st.f.e06Esmer = (st.f.e06Esmer || 0) + 1;
        if (st.f.e06Esmer === 1) fundo('laranjal-lua', null); else if (st.f.e06Esmer === 2) fundo('dolores-maos', 'dolores-maos');
      }
      await toque();
    } else if (it.t === 'escolha') {
      if (!vale(it.se)) continue;
      const r = await escolha(it, fila, p); if (r === 'morreu') return r;
      if (it.id === 'ultima') return 'ultima';
    } else if (it.t === 'gesto') { await GESTO[it.g](it, fila);
    } else if (it.t === 'jogo') {
      fundoPara(true); const luz = await acesa();
      const r = await window.JOGOS11[it.j]({ noite: it.noite, U, Som, LANG, sobreviventes: sobreviventes() }); st.jogos[it.j + (it.noite || '')] = r; if (luz) luz.release().catch(() => {}); fundoPara(false);
      if (r && r.chama) mudaChama(r.chama);
    } else if (it.t === 'visao') { await visao(it, p.id); }
  }
  return null;
}
async function fim07() {
  texto.innerHTML = ''; await fundo(null, null); document.body.classList.add('e07');
  const n = $('#nomeLaura'); const letras = [...'Laura'];
  n.innerHTML = letras.map((c) => `<span>${c}</span>`).join(''); n.classList.add('centro');
  await sleep(1500);
  const sp = [...n.children].reverse();
  for (const s of sp) { s.classList.add('apaga'); Som.sfx('letra-apaga', .6); Som.tom(880, .4, .02); await sleep(900); }
  await sleep(600); Som.fala('D49');
  const q = document.createElement('p'); q.className = 'ultima-palavra'; q.textContent = 'Laura?'; $('#palco').appendChild(q);
  await sleep(3600); q.remove(); return 'fim';
}

// ---------------------------------------------------------------- game over, fim, recomeço
async function gameOver() {
  st.gameOvers = (st.gameOvers || 0) + 1; desenhaVela();
  const o = overlay('ov-go');
  o.innerHTML = `<p class="go-t">${LANG === 'en' ? 'The flame goes out. I will it, and she wills nothing. I listen, and there is no thought. I no longer feel Laura.' : 'A chama apaga. Quero, e ela não quer nada. Escuto, e não há pensamento. Não sinto mais Laura.'}</p>`;
  Som.zona(null); Som.fala('G1'); await sleep(6500);
  // as últimas vontades dele que baixaram a chama, gravadas na pedra: acendem e esfriam, sem comentário
  const quedas = (st.quedas || []).slice(-4);
  if (quedas.length) { o.insertAdjacentHTML('beforeend', `<div class="go-pedra">${quedas.map((q, k) => `<p style="animation-delay:${k * .9}s">${tr(q)}</p>`).join('')}</div>`); await sleep(quedas.length * 900 + 1600); }
  o.insertAdjacentHTML('beforeend', `<p class="go-r">${U('recomeca')}</p><button class="ok" type="button">${U('cont')}</button>` + (st.gameOvers >= 2 ? `<button class="pular" type="button">${U('pular')}</button>` : ''));
  const escolheu = await new Promise((r) => { $('.ok', o).onclick = () => r('a01'); const pj = $('.pular', o); if (pj) pj.onclick = () => r('a07'); });
  o.fechar(); document.body.classList.remove('fios');
  const go = st.gameOvers; st = novo(go); window.st = st;
  if (escolheu === 'a07') { st.i = idx('a07'); document.body.classList.add('fios'); } else st.i = 0;
}
function gravaEstado() {
  if (TESTE) return;
  try { const e = JSON.parse(localStorage.getItem('aqv_estado') || '{}'); e.cap11 = estadoFinal(); localStorage.setItem('aqv_estado', JSON.stringify(e)); } catch (x) {}
}
function telaFim() {
  gravaEstado(); try { localStorage.removeItem(SAVE); } catch (e) {}
  const r = telaFinal(LANG), f = $('#fim');
  f.innerHTML = `<div class="fim-in"><p class="fim-frase">${r.frase}</p><div class="revela"><p class="eyebrow">${LANG === 'en' ? 'Revealed' : 'Revela'}</p><h2>Esmér</h2><p>${U('revela')}</p></div><h3>${U('notas')}</h3><ul>${r.notas.map((n) => `<li>${n}</li>`).join('')}</ul><div class="livro2"><div class="velinha"></div><p>${U('fimLivro')}</p></div><button id="bDeNovo" type="button">${U('voltar')}</button></div>`;
  f.classList.remove('hide'); $('#bDeNovo').onclick = () => { st = novo(); window.st = st; f.classList.add('hide'); document.body.className = ''; loop(); };
}

// ---------------------------------------------------------------- o laço do capítulo
async function loop() {
  document.body.classList.add('jogando'); desenhaVela();
  while (st.i < P.length) {
    const p = P[st.i];
    if (!pagVale(p)) { st.i++; continue; }
    salvar(); desenhaVela();
    const r = await pagina(p);
    if (r === 'morreu') { await gameOver(); continue; }
    if (r === 'fim') break;
    if (r === 'ultima') { st.i++; continue; }
    if (p.cartao || !(p.itens || []).length) { st.i++; continue; }
    await toque('prox');
    Som.sfx('pagina', .4); st.i++;
  }
  telaFim();
}

// ---------------------------------------------------------------- codex
function abrirCodex() {
  const m = $('#codex'), lista = $('#cxLista'); lista.innerHTML = '';
  D.codex.filter((c) => !c.depois || st.f.esmerNome).forEach((c, k) => {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = LANG === 'en' ? c.en : c.pt; b.onclick = () => mostraVerbete(c); lista.appendChild(b); if (!k) mostraVerbete(c);
  });
  m.classList.remove('hide');
}
async function mostraVerbete(c) {
  $('#cxEye').textContent = LANG === 'en' ? c.eyebrowEn : c.eyebrow; $('#cxTitulo').textContent = LANG === 'en' ? c.en : c.pt;
  $('#cxTexto').innerHTML = (LANG === 'en' ? c.pagsEn : c.pags).map((t) => `<p>${t.replace(/</g, '&lt;')}</p>`).join('');
  const src = await imagemCom(c.img); $('#cxImg').style.backgroundImage = src ? `url("${src}")` : 'none';
}
$('#bCodex').onclick = abrirCodex; $('#cxFechar').onclick = () => $('#codex').classList.add('hide');

// ---------------------------------------------------------------- idioma, som, capa
function aplicaIdioma() {
  document.documentElement.lang = LANG === 'en' ? 'en' : 'pt-BR'; $('#bLang').textContent = LANG === 'en' ? 'PT' : 'EN';
  document.querySelectorAll('[data-i]').forEach((el) => { el.textContent = U(el.dataset.i); });
  $('#capaDica').textContent = U(TOQUE ? 'capaDicaToque' : 'capaDica'); $('#capaLang').textContent = $('#bLang').textContent; $('#capaLang').lang = LANG === 'en' ? 'pt' : 'en';
  if (salvo && salvo.i > 0) $('#bComecar').textContent = U('doInicio');
  document.title = U('titDoc'); $('#bSom').setAttribute('aria-label', U('som')); $('#cxFechar').setAttribute('aria-label', U('fechar'));
}
$('#bLang').onclick = () => { LANG = LANG === 'en' ? 'pt' : 'en'; try { localStorage.setItem('livro_lang', LANG); } catch (e) {} aplicaIdioma(); refazTexto(); };
$('#capaLang').onclick = () => $('#bLang').click();
// trocar de língua no meio da tela troca também o que já está escrito nela
function refazTexto() {
  if (!st) return;
  if (!$('#cartao').classList.contains('hide') && P[st.i].cartao) { const p = P[st.i]; $('#cartao .parte').textContent = LANG === 'en' ? p.en : p.pt; $('#cartao .insc').innerHTML = [...((LANG === 'en' ? p.inscricaoEn : p.inscricao) || '')].map((ch) => `<span class="on">${ch}</span>`).join(''); }
  [...texto.children].forEach((el) => { const n = linhaEl(el._l); el.innerHTML = n.innerHTML; });
  if (escolhaEl._it) { const t = $('.esc-tit', escolhaEl); if (t) t.textContent = LANG === 'en' ? escolhaEl._it.en : escolhaEl._it.pt; }
  escolhaEl.querySelectorAll('.op').forEach((b) => { const o = b._op, v = $('.vir', b); if (v) v.textContent = LANG === 'en' ? o.virtudeEn || o.virtude : o.virtude; $('.frase', b).textContent = tr(o); });
  bProx.textContent = U(rotAtual); noFim();
}
// aba escondida, ligação, tela bloqueada: som e vídeo param e voltam de onde pararam (o relógio dos jogos para em jogos11.js)
let parados = [];
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    parados = [...Som.vivos, Som.leito, bgVideo].filter((m) => m && !m.paused && !m.ended); parados.forEach((m) => m.pause());
    if (Som.ctx && Som.ctx.state === 'running') Som.ctx.suspend().catch(() => {});
  } else { parados.forEach((m) => m.play().catch(() => {})); parados = []; if (Som.ctx && Som.ctx.state === 'suspended') Som.ctx.resume().catch(() => {}); }
});
$('#bSom').onclick = () => { Som.ligado = !Som.ligado; $('#bSom').classList.toggle('off', !Som.ligado); Gritos.nivel(Gritos.v); if (!Som.ligado) { [...Som.vivos].forEach((a) => a.pause()); if (Som.leito) Som.leito.pause(); } else if (Som.leito) Som.leito.play().catch(() => {}); else { Som.leitoSrc = ''; Som.zona(Som.zonaAtual || null); } };   // ligar de novo traz o som da tela em que se está
const salvo = carregar();
aplicaIdioma();
if (salvo && salvo.i > 0) $('#bContinuar').classList.remove('hide');
async function abertura() {
  const t = document.createElement('div'); t.className = 'abertura'; document.body.appendChild(t);
  for (const l of D.abertura) { const p = document.createElement('p'); p.textContent = tr(l); t.appendChild(p); requestAnimationFrame(() => p.classList.add('on')); await sleep(2600); }
  await sleep(900); t.classList.add('out'); await sleep(1200); t.remove();
}
$('#bComecar').onclick = async () => { st = novo(); window.st = st; $('#capa').classList.add('hide'); document.body.classList.remove('carregando'); await abertura(); loop(); };
$('#bContinuar').onclick = () => { st = salvo; window.st = st; $('#capa').classList.add('hide'); document.body.classList.remove('carregando'); if (st.i > idx('a01')) document.body.classList.add('fios'); loop(); };
// para testes: ?pagina=d06b começa ali, com o estado padrão
const q = new URLSearchParams(location.search).get('pagina');
if (q && idx(q) >= 0) { st = novo(); st.i = idx(q); window.st = st; $('#capa').classList.add('hide'); document.body.classList.remove('carregando'); loop(); }
window.__cap11 = { Gritos, Som, get st() { return st; }, P, idx };
})();
