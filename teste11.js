/* Cap. XI · MODO DE TESTE (só com ?teste=1): uma gaveta que leva direto a cada tela. O capítulo é o mesmo dos leitores.
   Salvamento à parte; nada vai para os outros capítulos. ?teste=1&pagina=c06 abre numa página · &debug=1 mostra quadros por segundo. */
(() => {
'use strict';
// ---- a gaveta
const J = [['a04', 'Jogo 1 · Duas mãos'], ['c02', 'Jogo 2 · A vela, 1ª noite'], ['c06', '… 2ª noite'], ['c09', '… 3ª noite'], ['e01', 'Jogo 3 · A praça'], ['a02', 'a02 · as cadeiras'], ['b03', 'b03 · a lista'], ['d02b', 'd02b · o conselho'], ['d05', 'd05 · a escada'], ['d06b', 'd06b · a carta'], ['e03', 'e03 · o templo']];
addEventListener('load', () => {
  const S = document.createElement('div'); S.id = 't11'; S.innerHTML = `<button id="t11b" type="button">teste</button><div id="t11m" hidden>${J.map(([i, t]) => `<button type="button" data-ir="${i}">${t}</button>`).join('')}</div>`; document.body.appendChild(S);
  const m = S.querySelector('#t11m'); S.querySelector('#t11b').onclick = () => { m.hidden = !m.hidden; }; S.querySelectorAll('[data-ir]').forEach((b) => { b.onclick = () => location.assign('?teste=1&pagina=' + b.dataset.ir); });
  if (/[?&]debug=1/.test(location.search)) { const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:6px;bottom:6px;z-index:301;font:12px monospace;color:#9f9;background:#000a;padding:3px 6px'; document.body.appendChild(d); let q = 0, t = performance.now(), pior = 0, u = t; const f = (x) => { q++; pior = Math.max(pior, x - u); u = x; if (x - t > 1000) { d.textContent = Math.round(q * 1000 / (x - t)) + ' q/s · pior ' + Math.round(pior) + ' ms'; q = 0; t = x; pior = 0; } requestAnimationFrame(f); }; requestAnimationFrame(f); }
});
})();
