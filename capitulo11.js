/* ==========================================================================
   AS QUATRO VONTADES · CAPÍTULO XI · RÊGHOS, A VONTADE DA ORDEM
   --------------------------------------------------------------------------
   O texto (PT e EN), as escolhas e as condições vêm de dados11.js, gerado do
   documento CAP11_REGHOS_TEXTO_COMPLETO_v11.md. Este arquivo tem só as regras:
   o que o capítulo lê dos anteriores, a chama, as mídias e a tela final.
   Toda variável tem valor padrão: o capítulo funciona sem os anteriores.
   ========================================================================== */
var st = null;                       // o estado; o motor cria e guarda
var ANTES = {};
try { ANTES = JSON.parse(localStorage.getItem('aqv_estado') || '{}') || {}; } catch (e) { ANTES = {}; }

// ---------------------------------------------------------------- o que veio dos capítulos anteriores
function c8() { return ANTES.cap8 || {}; }
function c4() { return ANTES.cap4 || {}; }
function c3() { return ANTES.cap3 || {}; }
function c7() { return ANTES.cap7 || {}; }
function consorte() {
  const v = c8().consorte !== undefined ? c8().consorte : (c7().consorte || (c4().noite === 'markus' ? 'markus' : c4().beijoJustine ? 'justine' : null));
  return v === 'markus' || v === 'justine' ? v : null;
}
function comJustine() { return consorte() === 'justine'; }
function josephMorreu() { return c8().joseph === 'morreu'; }
function prece() { return c8().prece || 'mae'; }
function inocentes() { return Array.isArray(c8().inocentesNomes) ? c8().inocentesNomes : []; }
function inocentesHumanos() { return inocentes().filter((x) => x && x.id !== 'lavadeira'); }
function correcoes() { return Number(c3().correcoes) || 0; }
function sobreviventes() { const n = Number(c8().sobreviventes); return Number.isFinite(n) && n > 0 ? n : 40; }

// ---------------------------------------------------------------- a chama de Laura (0 a 12)
const CAP11 = {
  CHAMA_MAX: 12,
  chamaInicial() { return { alta: 9, media: 7, baixa: 5 }[c8().faixa] || 7; },
  faixaDe(n) { return n >= 9 ? 'alta' : n >= 5 ? 'media' : 'baixa'; },
  // efeitos que não são escolha (aplicados quando a linha aparece)
  efeitoLinha(pid, linha) {
    if (pid === 'b01' && /põe uma tigela cheia na mão de Laura/.test(linha.pt)) return { d: 1 };
    if (pid === 'b01' && /bebem do mesmo gargalo/.test(linha.pt)) return { d: 1 };
    if (pid === 'd07' && linha.voz === 'D38') return { d: 2, teto: 8 };
    return null;
  },
  // golpes (d03, d04, d06): a chama perde uma parte do que tem
  golpe(p) { const g = p.golpe; if (!g) return 0; return consorte() === 'markus' ? g[1] : g[0]; },
  // na primeira vez que uma escolha baixa a chama
  primeiraQueda: { t: 'linha', quem: 'reghos', pt: 'Quero, e a chama dela desce.', en: 'I will it, and her flame sinks.' },
  // a partir da praça, a chama não desce de 1 até o sopro
  semGameOverDesde: 'e01',
};
function faixa() { return CAP11.faixaDe(st ? st.chama : 7); }

// ---------------------------------------------------------------- textos com lacunas
function preencher(t, lang) {
  const nomes = inocentes().map((x) => (lang === 'en' ? x.en || x.pt : x.pt) || '').filter(Boolean).map((n) => n.replace(/^A Nymae$/, 'a Nymae').replace(/^The Nymae$/, 'the Nymae'));
  const humanos = inocentesHumanos().map((x) => (lang === 'en' ? x.en || x.pt : x.pt));
  const junta = (a) => (a.length <= 1 ? a.join('') : a.slice(0, -1).join(', ') + (lang === 'en' ? ' and ' : ' e ') + a[a.length - 1]);
  return String(t)
    .replace(/\{sobreviventes\}|\{survivors\}/g, String(sobreviventes()))
    .replace(/\{nomes\}|\{names\}/g, junta(nomes))
    .replace(/\{nome\}|\{name\}/g, humanos[0] || '');
}

// ---------------------------------------------------------------- mídias
// Imagens novas que você ainda vai gerar: enquanto não existem, o motor usa a provisória (de outro capítulo).
const MIDIA = {
  img: (n) => 'assets/images/' + n + '.jpg',
  prov: {
    'mesa-vale': 'mesa', 'a01-maos': 'mesa', 'a02-cadeiras': 'mesa-figuras', 'a03-tres-fios': 'mesa-figuras', 'vale-velas': 'f-depois',
    'a05-porta-luz': 'porta-entreaberta', 'a06-borda': 'mesa', 'a07-laura-noite': 'e04-tenda', 'visao-mesa': 'mesa', 'goelas-alto': 'd01-goelas',
    'b02-tumulos': 'd05-tumulo', 'b03-lista': 'e04-tenda', 'estrada-volta': 'c-dia', 'c01-tigela': 'c-noite', 'c02-mao-vela': 'quarto-vela',
    'c03-berco': 'menina-dormindo', 'c04-soldado': 'c-feridos', 'c05-culpa': 'c-noite', 'c08-varr': 'e03-varr', 'c11-estrada': 'a07-portao',
    'capital-velas': 'a06-templo', 'd01-portao': 'a07-portao', 'd02-conselho': 'a04-aubert', 'd03-lei': 'a04-caderno', 'd04-espada': 'a05-deixar',
    'd04-mapa': 'a04-caderno', 'd05-escada': 'a03-corredor', 'd06-quarto': 'a03-dolores', 'd06b-carta': 'a03-dolores', 'carta-papel': 'a03-dolores',
    'd07-abraco': 'a02-capela', 'd07-fria': 'a02-capela', 'templo-pedra': 'a06-templo', 'e01-praca': 'a07-portao', 'e02-templo-laura': 'a06-templo',
    'e03-pedra': 'a06-templo', 'e04b-cavaleiro': 'cavaleiro-sombra', 'e05-sopro-cavaleiro': 'a06-templo', 'e05-sopro-pedra': 'a06-templo',
    'e06-corredor-templo': 'a06-templo', 'codex-lei-portao': 'codex-goelas', 'codex-esmer': 'a06-templo', 'codex-alvena': 'a05-deixar',
    'vontade-thrym': 'mesa-figuras', 'vontade-aelith': 'mesa-figuras',
  },
  // onde está o assunto de cada imagem e vídeo (v:), de 0 (esquerda) a 1 (direita); [x, proporção] quando não é 16:9
  assunto: {
    'a02-cadeiras': .5, 'a03-tres-fios': .55, 'a05-porta-luz': .72, 'a06-borda': .2, 'a06-templo': .66, 'a07-laura-noite': .32, 'b02-tumulos': .66, 'b03-lista': .5, 'c01-tigela': .36,
    'c10-cadeira-noite': .66, 'c03-berco': .5, 'c04-soldado': .45, 'c05-culpa': .58, 'c08-varr': .38, 'c11-estrada': .67, 'capital-velas': .62, 'cavaleiro-sombra': [.66, 2.33], 'd03-lei': .6, 'd05-escada': .34, 'd06-quarto': .76,
    'd06b-carta': .57, 'd07-abraco': .3, 'd07-fria': .36, 'dolores-maos': [.62, 1.5], 'e01-praca': .42, 'e02-templo-laura': .7, 'e04b-cavaleiro': .62, 'e05-sopro-cavaleiro': .4, 'e05-sopro-pedra': .36, 'e06-corredor-templo': .57,
    'estrada-volta': .45, 'f13-joseph': .52, 'f13-posto': .65, 'goelas-alto': .64, 'jardim-ronda': [.8, .667], 'maos-empunhadura': [.52, 2.33], 'menina-dormindo': [.74, 2.33], 'menina-janela': [.74, 2.33], 'porta-entreaberta': [.58, 2.33],
    'v:coluna-volta': .42, 'v:dolores-maos': .55, 'v:espada-laura': .36, 'v:porta-luz-fecha': .73, 'v:praca-costas': .42,
  },
  // a imagem da página pode mudar com a rota
  imgDaPagina(p) {
    if (p.id === 'b01') return josephMorreu() ? 'f13-posto' : 'f13-joseph';
    if (p.id === 'd04') return c8().espada === 'deixar' ? 'd04-espada' : 'd04-mapa';
    if (p.id === 'd07') return c8().justine === 'prometeu' ? 'd07-abraco' : 'd07-fria';
    if (p.id === 'e05') return st.escolhas.ultima === 'descer' ? 'e05-sopro-cavaleiro' : 'e05-sopro-pedra';
    if (p.id === 'a02' && st.olhando) return { gwor: 'vontade-thrym', mehtra: 'vontade-aelith', kelua: 'a02-cadeiras' }[st.olhando] || p.img;
    return p.img;
  },
  // a página começa com este vídeo (null = começa só com a imagem; o vídeo entra numa linha)
  videoInicial(p) { return ({ c04: null, d01: null, e01: 'portao-sul' })[p.id] !== undefined ? ({ c04: null, d01: null, e01: 'portao-sul' })[p.id] : p.video; },
  // trocas de fundo presas a uma linha da página
  porLinha: {
    c07: [
      { texto: 'Em Redom rezam para mim', img: 'menina-janela', video: 'corredor-caminhada' },
      { voz: 'D28', img: 'jardim-ronda' },
      { texto: '— Eu quero ser igual', img: 'cavaleiro-sombra' },
      { voz: 'cav-entre-nos', img: 'maos-empunhadura', video: 'espada-laura' },
      { voz: 'cav-durma', img: 'menina-dormindo' },
      { voz: 'D29', img: 'jardim-ronda', video: 'portao-saida', umaVez: true, depois: { img: 'jardim-ronda' } },
    ],
    c10: [{ voz: 'D31', img: 'c10-cadeira-noite' }, { voz: 'D32', img: 'a06-templo' }],
    d01: [{ texto: 'Há gente dos dois lados', img: 'd01-portao', video: 'portao-sul' }],
    e01: [{ voz: 'D39', img: 'e01-praca', video: 'praca-costas' }],
    e04b: [{ texto: 'Ele desembainha a espada', img: 'e04b-cavaleiro' }],
    e05: [
      { texto: 'Ela passa por ele', se: () => st.escolhas.ultima === 'descer', img: 'e05-sopro-cavaleiro', video: 'cavaleiro-some', umaVez: true, som: true, depois: 'vela-fumaca', semVideo: () => Som.sfx('cavaleiro-po', .8) },
      { voz: 'D44', se: () => st.escolhas.ultima !== 'descer', img: 'e05-sopro-pedra', video: 'vela-fumaca' },
    ],
  },
  // vídeos que existem como loop; os de gesto (porta) o motor arrasta pelo dedo
  video: (n) => 'assets/video/' + n + '.mp4',
  zona(z) {
    if (!z) return null;
    const f = z === 'oratorio' ? 'oratorio.mp3' : /-loop$/.test(z) ? z + '.mp3' : z + '-loop.mp3';
    return 'assets/audio/' + f;
  },
  zonaProv: { 'vale-chamas': 'deserto-noite-loop.mp3', 'vale-noite': 'deserto-noite-loop.mp3', 'tenda': 'acampamento-loop.mp3', 'estrada-dia': 'estrada-loop.mp3',
    'estrada-noite': 'acampamento-loop.mp3', 'memoria': 'quarto-vela-loop.mp3', 'vela-vento': 'dunas-loop.mp3', 'vela-silencio': 'quarto-vela-loop.mp3',
    'capital-calada': 'capital-dia-loop.mp3', 'sala-mapas': 'aposentos.mp3', 'quarto-vazio': 'aposentos.mp3', 'praca-muda': 'capital-dia-loop.mp3',
    'templo-noite': 'capital-noite-loop.mp3', 'esmer': 'capital-noite-loop.mp3' },
  voz: (id) => 'assets/audio/voz/' + id + '.mp3',
  sfx: (n) => 'assets/audio/sfx/' + n + '.mp3',
  // efeitos presos a uma linha: [página, começo ou trecho do texto PT (ou a voz), efeito, volume, atraso em ms, corta: para quando a linha seguinte entra]
  somDaLinha: [
    ['a06', 'Na borda da mesa aparece alguém', 'luz', .5, 300],
    ['b01', 'bebem do mesmo gargalo', 'gole', .7, 300], ['b01', 'Laura bebe até o fim', 'gole', .6, 200],
    ['b02', 'Ela sobe o muro velho', 'vento-ferro', .4, 500], ['b02', 'O vento passa na ponta de ferro', 'vento-ferro', .7, 200],
    ['b03', 'Escrevo quantos morreram', 'pena-papel', .45, 700], ['b03', 'vai para a Capital com nome', 'pena-papel', .45, 700], ['b03', 'Depois escrevo os mortos', 'pena-papel', .4, 1200],
    ['c01', 'Uma colher. Outra.', 'colher-tigela', .6, 900], ['c01', 'Uma colher. Outra.', 'colher-tigela', .5, 2700],
    ['c04', 'A coluna cala', 'cascos-calados', .8, 200],
    ['c08', 'Ele começa.', 'coro-terceira', .8, 300],
    ['c11', 'Endireito', 'vestir', .8, 300],
    ['d01', 'D33', 'mil-cabecas', .55, 0],
    ['d01', 'Ele entrega a carta', 'papel-selo', .5, 300], ['d06b', 'Isto ficou no portão', 'papel-selo', .5, 1200], ['d06b', 'Viro a carta', 'papel-selo', .5, 200],
    ['d03', 'Uma cadeira arrasta', 'cadeira-arrasta', .8, 150],
    ['d04', 'embrulhada em pano vermelho', 'embrulho-mesa', .7, 300],
    ['d06', 'Deito no lugar dela', 'cama-armadura', .8, 200],
    ['d07', 'e a pena cai', 'pena-cai', .7, 900],
    ['e04b', 'Um cavaleiro de armadura gasta', 'passo-armadura', .4, 0, true],
    ['e04b', 'Ele desembainha a espada', 'espada-desembainhar', .35, 200],
  ],
};

// ---------------------------------------------------------------- textos da interface
const UI11 = {
  mouse: { pt: { corra: 'Segure o botão e passe o mouse pela palavra.', carta: 'Segure o botão e passe o mouse na carta.', subir: 'Clique para subir.', visao: 'Clique nas chamas.' }, en: { corra: 'Hold the button and run the mouse along the words.', carta: 'Hold the button and run the mouse over the letter.', subir: 'Click to climb.', visao: 'Click the flames.' } },   // no computador
  pt: { capitulo: 'As Quatro Vontades · Livro I · Capítulo XI', titulo: 'Rêghos, a Vontade da Ordem', sub: 'O Cavaleiro e a Juíza', capaDica: 'Use fones para uma experiência melhor. Leia com atenção, no seu tempo. Avance deslizando a tela ou com as teclas →, Espaço ou Enter.', capaDicaToque: 'Use fones para uma experiência melhor. Leia com atenção, no seu tempo. Avance deslizando a tela.', doInicio: 'Começar do início', titDoc: 'Rêghos, a Vontade da Ordem · As Quatro Vontades', som: 'Som', fechar: 'Fechar', comecar: 'Começar', continuar: 'Continuar de onde parei',
    prox: 'Próxima', cont: 'Continuar', pensa: 'pensa', laura: 'Laura pensa', outraVoz: 'Outra voz', esmer: 'Esmér', ouve: 'Minha escolhida ouve.', vacila: 'Minha escolhida vacila.',
    segure: 'Segure a palavra até ela acender.', corra: 'Passe o dedo pela palavra.', retirar: 'Arraste a mão para fora da mesa.', maos: 'Segure para pôr as mãos na mesa.', porta: 'Arraste a porta.', subir: 'Toque para subir.',
    carta: 'Passe o dedo na carta.', cidade: 'Segure o dedo sobre a praça.', visao: 'Toque nas chamas.', recomeca: 'O capítulo recomeça.', pular: 'Pular até a noite no vale',
    fimLivro: 'Fim do Livro I.', revela: 'O luto tem nome.', notas: 'O que ficou', codex: 'Codex', jogar: 'Começar', duasMaos: 'Duas mãos. Segure as chamas.', vela1: 'Proteja a chama do vento. Ela também precisa de ar.', voltar: 'Jogar de novo',
    escolha: 'Escolha' },
  en: { capitulo: 'The Four Wills · Book I · Chapter XI', titulo: 'Rêghos, the Will of Order', sub: 'The Knight and the Judge', capaDica: 'Wear headphones for a better experience. Read closely, at your own pace. Move on by swiping, or with the →, Space or Enter keys.', capaDicaToque: 'Wear headphones for a better experience. Read closely, at your own pace. Swipe to move on.', doInicio: 'Start from the beginning', titDoc: 'Rêghos, the Will of Order · The Four Wills', som: 'Sound', fechar: 'Close', comecar: 'Begin', continuar: 'Continue where I left off',
    prox: 'Next', cont: 'Continue', pensa: 'thinks', laura: 'Laura thinks', outraVoz: 'Another voice', esmer: 'Esmér', ouve: 'My chosen listens.', vacila: 'My chosen falters.',
    segure: 'Hold the word until it lights.', corra: 'Run your finger along the words.', retirar: 'Drag the hand off the table.', maos: 'Hold to lay your hands on the table.', porta: 'Drag the door.', subir: 'Tap to climb.',
    carta: 'Run your finger over the letter.', cidade: 'Hold your finger over the square.', visao: 'Touch the flames.', recomeca: 'The chapter begins again.', pular: 'Skip to the night in the valley',
    fimLivro: 'End of Book I.', revela: 'Grief has a name.', notas: 'What remained', codex: 'Codex', jogar: 'Begin', duasMaos: 'Two hands. Hold the flames.', vela1: 'Shelter the flame from the wind. It needs air too.', voltar: 'Play again',
    escolha: 'Choice' },
};
// nomes de quem pensa ou fala, em inglês
const NOMES_EN = {
  'Joseph pensa': 'Joseph thinks', 'Um soldado do posto pensa': 'A soldier of the post thinks', 'Varr pensa': 'Varr thinks', 'Ansel pensa': 'Ansel thinks',
  'A mulher do templo pensa': 'The woman in the temple thinks', 'Um ferido pensa': 'A wounded man thinks', 'O rapaz pensa': 'The boy thinks', 'A criada pensa': 'The maid thinks',
  'Tobias pensa': 'Tobias thinks', 'O soldado sem a mão pensa': 'The soldier without a hand thinks', 'Um guarda do portão sul pensa': 'A guard of the south gate thinks',
  'O pai pensa': 'The father thinks', 'Um cabo pensa': 'A corporal thinks', 'Um padeiro pensa': 'A baker thinks', 'Uma viúva pensa': 'A widow thinks', 'Uma mãe pensa': 'A mother thinks',
  'O mais velho pensa': 'The oldest thinks', 'O das contas pensa': 'The man of accounts thinks', 'A de luto pensa': 'The woman in mourning thinks', 'Aubert pensa': 'Aubert thinks',
  'Osmund pensa': 'Osmund thinks', 'O mais velho': 'The oldest', 'Laura, seis anos': 'Laura, six years old', 'Soldado': 'Soldier', 'Oficial': 'Officer', 'Cavaleiro': 'The Knight',
};

// ---------------------------------------------------------------- a tela final (o narrador, fora da história)
function telaFinal(lang) {
  const pt = lang !== 'en', L = (a, b) => (pt ? a : b), e = st.escolhas;
  const desceu = e.ultima === 'descer';
  const frase = desceu ? L('Rêghos desceu ao templo. Ela apagou a vela diante dele.', 'Rêghos went down to the temple. She put out the candle in front of him.')
    : L('Rêghos acompanhou Laura do Último Gole até Redom. Ela apagou a vela.', 'Rêghos followed Laura from the Last Swallow to Redom. She put out the candle.');
  const n = [];
  if (josephMorreu()) n.push(L('Joseph morreu no Último Gole, entre o Maior e os arqueiros.', 'Joseph died at the Last Swallow, between the Biggest and the archers.'));
  else if (c8().vinho === 'prometer') n.push(L('Joseph guardou o vinho para a volta, e os dois beberam.', 'Joseph kept the wine for her return, and they drank it.'));
  else n.push(L('Joseph ficou olhando a estrada depois do último.', 'Joseph went on watching the road after the last man.'));
  n.push({ honra: L('Varr ganhou a canção, e a coluna cantou com ele.', 'Varr got his song, and the column sang it with him.'), calar: L('Varr cantou sozinho.', 'Varr sang alone.'), ordem: L('Varr foi para o fim da coluna.', 'Varr went to the back of the column.') }[e.D6] || '');
  n.push({ disciplina: L('Os mortos foram para a Capital com nome.', 'The dead went to the Capital with their names.'), ordem: L('Os mortos foram para a Capital num número.', 'The dead went to the Capital as a number.') }[e.D2] || '');
  n.push({ ordem: L('Laura contou ao conselho o que viu no Último Gole, e Redom inteira repetiu.', 'Laura told the council what she saw at the Last Swallow, and all of Redom repeated it.'), forca: L('Laura deu ao conselho só os números.', 'Laura gave the council only the numbers.') }[e.relato] || '');
  if (comJustine()) n.push(c8().justine === 'prometeu' ? L('Justine deixou tinta no rosto dela.', 'Justine left ink on her face.') : L('Justine foi ao enterro no lugar dela.', 'Justine went to the burial in her place.'));
  else if (consorte() === null) n.push(L('Justine escreveu a segunda linha da lei.', 'Justine wrote the law’s second line.'));
  n.push(e.carta === 'honra' ? L('Dolores contou a vigésima primeira volta. Laura leu a carta e a guardou na armadura.', 'Dolores counted the twenty-first return. Laura read the letter and kept it in her armour.')
    : L('Dolores contou a vigésima primeira volta. Laura não abriu a carta. Tobias guardou.', 'Dolores counted the twenty-first return. Laura did not open the letter. Tobias kept it.'));
  if (c8().espada === 'deixar') n.push(L('A espada de Simon voltou de Alvena embrulhada.', 'Simon’s sword came back from Alvena wrapped in cloth.'));
  n.push({ mae: L('A vela que subiu no templo foi Rêghos.', 'The candle that rose in the temple was Rêghos.'), perdao: L('A mão no ombro foi Rêghos.', 'The hand on her shoulder was Rêghos.'), grakh: L('Laura pediu para matar o Grakh, e Rêghos não se mexeu.', 'Laura asked to kill the Grakh, and Rêghos did not move.') }[prece()]);
  const calou = ['D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'relato', 'R1', 'R2', 'R3', 'carta'].filter((k) => e[k] === 'calar').length;
  if (calou >= 9) n.push(L('Rêghos quase sempre retirou a mão. Laura voltou para casa decidindo sozinha.', 'Rêghos nearly always withdrew his hand. Laura came home deciding for herself.'));
  const dela = ['livre1', 'livre2', 'livre3'].filter((k) => e[k] === 'dela').length;
  n.push(dela >= 2 ? L('Rêghos acha que foi Laura quem quis a espada e o Torneio.', 'Rêghos believes it was Laura who wanted the sword and the Tournament.')
    : L('Rêghos acha que foi ele quem quis a espada e o Torneio.', 'Rêghos believes it was he who wanted the sword and the Tournament.'));
  return { frase, notas: n.filter(Boolean) };
}

// ---------------------------------------------------------------- o que o capítulo grava (aqv_estado.cap11)
function estadoFinal() {
  const e = st.escolhas;
  return {
    chamaInicial: st.chamaInicial, chamaChegada: st.chamaChegada == null ? null : st.chamaChegada, chamaMinima: st.chamaMin, faixaAntesDoFim: st.faixaAntesDoFim || null,
    gameOvers: st.gameOvers || 0, livre: [e.livre1 || null, e.livre2 || null, e.livre3 || null],
    escolhas: Object.assign({}, e), esmerCedo: !!st.f.esmerVista, desceu: e.ultima === 'descer', leiDuasLinhas: true,
    carta: e.carta || null, relato: e.relato || null, duasMaos: st.jogos.duasMaos || null, vela: [st.jogos.vela1 || null, st.jogos.vela2 || null, st.jogos.vela3 || null],
    quando: new Date().toISOString(),
  };
}
