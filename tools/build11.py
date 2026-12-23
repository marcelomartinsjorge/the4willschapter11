import re, json, sys
import os
SRC = os.environ.get('CAP11_MD', os.path.join(os.path.dirname(__file__), 'CAP11_REGHOS_TEXTO_COMPLETO_v11.md'))
md = open(SRC, encoding='utf8').read()
corpo = md[md.index('# PARTE 1 · O TEXTO'):md.index('# PARTE 2 · OS JOGOS')]
codex_md = md[md.index('## 3.1 Codex'):md.index('## 3.2 Tela final')]

COND = {
 'justine prometeu': "comJustine() && c8().justine === 'prometeu'",
 'justine brigou': "comJustine() && c8().justine !== 'prometeu'",
 'joseph morreu': "josephMorreu()", 'joseph ficou': "!josephMorreu()",
 'joseph ficou, vinho prometer': "!josephMorreu() && c8().vinho === 'prometer'",
 'joseph ficou, vinho derramou': "!josephMorreu() && c8().vinho === 'derramou'",
 'joseph ficou, outros': "!josephMorreu() && c8().vinho !== 'prometer'",
 'prece mae': "prece() === 'mae'", 'prece perdao': "prece() === 'perdao'", 'prece grakh': "prece() === 'grakh'", 'outras preces': "prece() !== 'mae'",
 'inocentes': "inocentes().length > 0", 'sem inocentes': "inocentes().length === 0",
 'inocentes (menos a Nymae)': "inocentesHumanos().length > 0",
 'faixa baixa': "faixa() === 'baixa'", 'faixa media': "faixa() === 'media'",
 'faixa baixa, primeira vez': "faixa() === 'baixa' && !st.f.esmerVista",
 'consorte markus': "consorte() === 'markus'", 'consorte justine': "consorte() === 'justine'", 'consorte null': "consorte() === null",
 'outros': "consorte() !== 'markus'", 'markus': "consorte() === 'markus'",
 'faixa baixa, markus': "faixa() === 'baixa' && consorte() === 'markus'", 'faixa baixa, outros': "faixa() === 'baixa' && consorte() !== 'markus'",
 'ansel vivo': "c8().ansel !== false",
 'promessaMae comer': "c8().promessaMae === 'comer'", 'sem a promessa': "c8().promessaMae !== 'comer'",
 'sem inocentes, joseph morreu, joseph8 ir': "inocentes().length === 0 && josephMorreu() && c8().joseph8 !== 'pedir'",
 'sem inocentes, joseph morreu, joseph8 pedir': "inocentes().length === 0 && josephMorreu() && c8().joseph8 === 'pedir'",
 'sem inocentes, joseph ficou': "inocentes().length === 0 && !josephMorreu()",
 'varr8 cancao': "c8().varr8 === 'cancao'", 'varr8 dois-mil': "c8().varr8 === 'dois-mil'", 'varr8 foco': "c8().varr8 === 'foco'", 'varr8 null': "!['cancao','dois-mil','foco'].includes(c8().varr8)",
 'correcoes < 3': "correcoes() < 3", 'correcoes 3+ · vale +2': "correcoes() >= 3", 'correcoes 3+': "correcoes() >= 3",
 'pagamento colar': "c4().pagamento === 'colar'", 'pagamento promessa': "c4().pagamento === 'promessa'", 'pagamento confissao': "c4().pagamento === 'confissao'", 'sem o Cap. IV': "!c4().pagamento",
 'espada deixar': "c8().espada === 'deixar'", 'espada levar': "c8().espada !== 'deixar'",
 'vigilia medo': "c4().vigilia === 'medo'", 'vigilia paz': "c4().vigilia === 'paz'",
 'noite justine ou markus': "['justine','markus'].includes(c4().noite)",
 'noite ficar, mae cinco': "c4().noite === 'ficar' && c4().mae === 'cinco'", 'noite ficar, mae desculpa': "c4().noite === 'ficar' && c4().mae === 'desculpa'", 'noite ficar, mae calar': "c4().noite === 'ficar' && c4().mae === 'calar'",
 'dolores volto': "c8().dolores === 'volto'", 'dolores simon': "c8().dolores === 'simon'", 'dolores torneio': "c8().dolores === 'torneio'",
 'justine prometeu, e no Cap. IV foi ao oratório com o lenço': "comJustine() && c8().justine === 'prometeu' && !!c4().lenco",
 'moeda8 pegar': "c8().moeda === 'pegar'", 'Cap. IV, olhar cavaleiro': "c4().olhar === 'cavaleiro'",
 'desceu': "st.escolhas.ultima === 'descer'", 'não desceu': "st.escolhas.ultima !== 'descer'",
 'carta lida': "st.escolhas.carta === 'honra'", 'carta fechada': "st.escolhas.carta !== 'honra'",
 'no jogo, as mãos bastaram': "(st.jogos.duasMaos || {}).antes >= 5", 'no jogo, perdeu cedo': "!((st.jogos.duasMaos || {}).antes >= 5)",
 'no jogo, tirou a mão': "(st.jogos.vela3 || {}).tirouMao !== false", 'no jogo, a mão caiu': "(st.jogos.vela3 || {}).tirouMao === false",
 'só se justine prometeu': "comJustine() && c8().justine === 'prometeu'", 'só se justine brigou': "comJustine() && c8().justine !== 'prometeu'",
 'só se inocentes (menos a Nymae)': "inocentesHumanos().length > 0",
}
PAGE_SE = {'e04a': "st.escolhas.ultima === 'descer'", 'e04b': "st.escolhas.ultima === 'descer'", 'e04c': "st.escolhas.ultima !== 'descer'", 'd07': "comJustine()"}
GESTOS = {'Pôr as mãos na mesa': 'maos', 'Fechar a porta': 'porta', 'Querer': 'querer', 'Subir': 'subir', 'Ler o papel fechado': 'carta', 'Segurar a cidade': 'cidade', 'Abrir a porta': 'abrir'}
JOGOS = {'Duas mãos': 'duasMaos', 'A mão e a vela': 'vela'}
usados = set()
def cfn(c):
    c = c.strip()
    if c not in COND: sys.exit('condição sem mapa: ' + repr(c))
    usados.add(c); return c

def js(o): return json.dumps(o, ensure_ascii=False)

QUEM = lambda lab: ('reghos' if lab.startswith('Rêghos') else 'esmer' if 'Esmér' in lab else 'laura' if lab.startswith('Laura pensa') else 'pensa' if lab.endswith('pensa') else 'cavaleiro' if lab == 'Cavaleiro' else 'fala')

def parse_line(raw):
    """'- ↳ *(c)* 🎙 `D01` **Rêghos:** texto' -> dict"""
    s = raw.strip()[2:]
    d = {'t': 'linha'}
    while True:
        m = re.match(r'↳ \*\((.*?)\)\* ', s)
        if m: d['se'] = cfn(m.group(1)); s = s[m.end():]; continue
        m = re.match(r'🎙 `([^`]+)` ', s)
        if m: d['voz'] = m.group(1); s = s[m.end():]; continue
        m = re.match(r'(🛡|🕯|💭|🌫) ', s)
        if m: s = s[m.end():]; continue
        break
    m = re.match(r'\*\*(?P<lab>[^*]+?):?\*\*(?: \*\(chama (?P<ch>alta|média|baixa)\)\*)?:? (?P<txt>.*)$', s)
    if not m: return None
    lab = m.group('lab').rstrip(':')
    d['quem'] = QUEM(lab)
    nome = lab.replace(', em voz alta', '')
    if d['quem'] in ('fala', 'pensa', 'cavaleiro'): d['nome'] = nome
    if m.group('ch'): d['chama'] = {'alta': 'alta', 'média': 'media', 'baixa': 'baixa'}[m.group('ch')]
    d['pt'] = m.group('txt').strip()
    return d

EN_NOMES = {}
def en_of(lines, i):
    if i + 1 < len(lines):
        m = re.match(r'^\s*- \*EN:\* (.*)$', lines[i + 1])
        if m: return m.group(1).strip()
    return None

paginas = []; abertura = []
cur = None; parte = None
lines = corpo.split('\n')
i = 0
escolha = None; opcao = None
def fecha_escolha():
    global escolha, opcao
    escolha = None; opcao = None

while i < len(lines):
    ln = lines[i]
    if ln.startswith('### Abertura'):
        j = i + 1
        while not lines[j].startswith('---'):
            m = re.match(r'^- (.+)$', lines[j])
            if m and not lines[j].strip().startswith('- *EN'):
                abertura.append({'pt': m.group(1), 'en': en_of(lines, j)})
            j += 1
        i = j; continue
    m = re.match(r'^### (Parte [IVX]+ · .+)$', ln)
    if m:
        fecha_escolha()
        en = re.match(r'^\*EN: (.+)\*$', lines[i + 1]).group(1)
        card = {'id': 'parte' + str(len([p for p in paginas if p.get('cartao')]) + 1), 'cartao': True, 'pt': m.group(1), 'en': en}
        j = i + 2
        while j < len(lines) and not lines[j].startswith('####'):
            l2 = lines[j]
            mm = re.match(r'^> \*\*(.+)\*\*$', l2)
            if mm: card['inscricao'] = mm.group(1)
            mm = re.match(r'^> \*EN:\* \*\*(.+)\*\*$', l2)
            if mm: card['inscricaoEn'] = mm.group(1)
            mm = re.match(r'^> 🎙 `([^`]+)`', l2)
            if mm: card['voz'] = mm.group(1)
            mm = re.search(r'imagem do cartão: `([^`]+)`', l2)
            if mm: card['img'] = mm.group(1)
            j += 1
        paginas.append(card); i = j; continue
    m = re.match(r'^#### (\w+) · (.+)$', ln)
    if m:
        fecha_escolha()
        pid = m.group(1); titulo = re.sub(r' · \*.*$', '', m.group(2)).strip()
        meta = lines[i + 1] if lines[i + 1].startswith('*') else ''
        cur = {'id': pid, 'titulo': titulo, 'itens': []}
        imgs = re.findall(r'`([a-z0-9-]+)`', meta.split('·')[0] if 'imagens' not in meta else meta.split('·')[0])
        mi = re.search(r'image(?:m|ns) (?:do Cap\. [IVX]+: |que já existem: )?`([^`]+)`', meta)
        if mi: cur['img'] = mi.group(1)
        mv = re.search(r'vídeo `([^`]+)\.mp4`', meta)
        if mv: cur['video'] = mv.group(1)
        mz = re.search(r'som de fundo `([^`]+)`', meta)
        if mz: cur['zona'] = mz.group(1)
        mg = re.search(r'golpe: (?:a chama perde )?(\d+)%(?:, ou (\d+)% se `consorte` = markus)?', meta)
        if mg: cur['golpe'] = [int(mg.group(1)), int(mg.group(2) or mg.group(1))]
        if pid in PAGE_SE: cur['se'] = PAGE_SE[pid]
        if 'imagens do Cap. III' in meta: cur['imgs'] = re.findall(r'`([a-z0-9-]+)`', meta.split('·')[0])
        paginas.append(cur); i += 2 if meta else 1; continue
    if cur is None: i += 1; continue
    # escolha
    m = re.match(r'^\*\*Escolha · (.+?)\*\* \*\(EN: (.+?)\)\*(.*)$', ln)
    if m:
        rest = m.group(3)
        escolha = {'t': 'escolha', 'pt': m.group(1), 'en': m.group(2), 'opcoes': []}
        mk = re.search(r'grava `([^`]+)`', rest); escolha['id'] = mk.group(1) if mk else cur['id']
        if 'dois olhares' in rest: escolha['multi'] = 2
        if 'três escutas' in rest: escolha['multi'] = 3
        if 'não mexe na chama' in rest or 'Nenhuma mexe na chama' in rest: escolha['neutra'] = True
        ms = re.search(r'\*só se (justine prometeu|justine brigou)\*', rest)
        if ms: escolha['se'] = cfn('só se ' + ms.group(1))
        if 'as outras duas somem' in rest: escolha['some'] = True
        cur['itens'].append(escolha); opcao = None; i += 1; continue
    if escolha is not None:
        m = re.match(r'^- \*\*\[([\w-]+)\]\*\* (?:\*\*(?P<vir>[^*]+)\*\* · )?“(?P<pt>.+?)” \*\(EN: (?P<en>.+?)\)\*(?P<rest>.*)$', ln)
        if m:
            en = m.group('en'); vir = m.group('vir'); viren = None
            if vir and ' · ' in en: viren, en = en.split(' · ', 1)
            opcao = {'k': m.group(1), 'pt': m.group('pt'), 'en': en, 'resp': []}
            if vir: opcao['virtude'] = vir; opcao['virtudeEn'] = viren
            rest = m.group('rest')
            mc = re.search(r'_chama ([+−-]?\d)_', rest)
            if mc: opcao['chama'] = int(mc.group(1).replace('−', '-'))
            mv = re.search(r'🎙 `([^`]+)`', rest)
            if mv: opcao['voz'] = mv.group(1)
            ms = re.search(r'\*só se (inocentes \(menos a Nymae\))\*', rest)
            if ms: opcao['se'] = cfn('só se ' + ms.group(1))
            escolha['opcoes'].append(opcao); i += 1; continue
        if opcao is not None and re.match(r'^  - ', ln) and not ln.strip().startswith('- *EN'):
            d = parse_line(ln)
            if d:
                d['en'] = en_of(lines, i); opcao['resp'].append(d)
            i += 1; continue
        if ln.strip() == '' or ln.strip().startswith('- *EN') or re.match(r'^\s{4}', ln): i += 1; continue
        if ln.startswith('- '): fecha_escolha()  # linhas depois da escolha continuam a página
        elif not ln.startswith('**Escolha'): fecha_escolha()
    # gesto
    m = re.match(r'^\*\*Gesto · (.+?)\*\*(?: \*\(EN: (.+?)\)\*)?(.*)$', ln)
    if m:
        cur['itens'].append({'t': 'gesto', 'g': GESTOS[m.group(1)], 'pt': m.group(1), 'en': m.group(2) or m.group(1)})
        i += 1; continue
    m = re.match(r'^\*\[Momento de jogo: \*\*(.+?)\*\*(.*?)\]', ln)
    if m:
        jid = JOGOS[m.group(1)]; noite = re.search(r'(primeira|segunda|terceira) noite', m.group(2))
        it = {'t': 'jogo', 'j': jid}
        if noite: it['noite'] = {'primeira': 1, 'segunda': 2, 'terceira': 3}[noite.group(1)]
        cur['itens'].append(it); i += 1; continue
    m = re.match(r'^\*(Goelas|A coluna, no vale|A coluna|Redom|Alvena|A estrada)\*(.*)$', ln)
    if m:
        cur['itens'].append({'t': 'grupo', 'g': m.group(1), 'apagada': 'apagada' in m.group(2)}); i += 1; continue
    if ln.startswith('> ') and cur['id'] == 'd06b':
        carta = next((x for x in cur['itens'] if x['t'] == 'carta'), None)
        if not carta: carta = {'t': 'carta', 'trechos': []}; cur['itens'].append(carta)
        body = ln[2:].strip()
        if body.startswith('**A carta') or body == '': i += 1; continue
        if body.startswith('*EN:'):
            carta['trechos'][-1]['en'] = body[len('*EN: '):].rstrip('*').strip(); i += 1; continue
        mc = re.match(r'↳ \*\((.*?)\)\* (.*)$', body)
        tre = {'pt': mc.group(2) if mc else body}
        if mc:
            cc = mc.group(1)
            if cc == 'outras preces': tre['se'] = cfn('outras preces')
            else: tre['se'] = cfn(cc)
        carta['trechos'].append(tre); i += 1; continue
    if ln.startswith('- ') and not ln.startswith('- *EN'):
        d = parse_line(ln)
        if d:
            d['en'] = en_of(lines, i); cur['itens'].append(d)
        i += 1; continue
    i += 1

# a Visão da Mesa: agrupar Rêghos + pensamento em chamas
for p in paginas:
    if not p['id'].startswith('v'): continue
    novos = []; grupo = None; intro = []; outro = []
    its = p['itens']
    k = 0
    while k < len(its):
        it = its[k]
        if it['t'] == 'grupo': grupo = it; k += 1; continue
        if grupo is None: intro.append(it); k += 1; continue
        if it.get('quem') == 'reghos':
            nxt = its[k + 1] if k + 1 < len(its) else None
            if nxt and nxt.get('quem') == 'pensa':
                novos.append({'t': 'chama', 'g': grupo['g'], 'quem': it, 'pensa': nxt, 'se': it.get('se')}); k += 2; continue
            if grupo['apagada']:
                novos.append({'t': 'chama', 'g': grupo['g'], 'quem': it, 'apagada': True, 'se': it.get('se')}); k += 1; continue
            outro.append(it); k += 1; continue
        k += 1
    p['itens'] = intro + [{'t': 'visao', 'chamas': novos}] + outro

# codex
codex = []
for bloco in re.split(r'\n(?=\*\*[^*]+\*\* · \*)', codex_md)[1:]:
    h = re.match(r'\*\*(.+?)\*\* · \*(.+?)\*(?: \((.*?)\))?', bloco)
    if not h: continue
    img = re.search(r'imagem `([^`]+)`', h.group(3) or '')
    pt = re.findall(r'^- (?!\*EN)(.+)$', bloco, re.M); en = re.findall(r'^  - \*EN:\* (.+)$', bloco, re.M)
    codex.append({'id': re.sub(r'\W+', '-', h.group(1).lower()), 'pt': h.group(1), 'eyebrow': h.group(2), 'img': img.group(1) if img else None, 'pags': pt, 'pagsEn': en, 'depois': 'e06' if 'depois de `e06`' in (h.group(3) or '') else None})
EN_TIT = {'As Vontades': 'The Wills', 'A aposta': 'The wager', 'O Último Gole': 'The Last Swallow', 'A Lei do Portão': 'The Law of the Gate', 'Alvena': 'Alvena', 'Esmér': 'Esmér'}
EN_EYE = {'As quatro que fizeram o mundo': 'The four who made the world', 'Por que existe um mundo': 'Why there is a world', 'A batalha': 'The battle', 'Costume de campanha': 'A campaign custom', 'Porto da costa': 'Harbour of the coast', 'O luto': 'Grief'}
for c in codex: c['en'] = EN_TIT.get(c['pt'], c['pt']); c['eyebrowEn'] = EN_EYE.get(c['eyebrow'], c['eyebrow'])

nunca = set(COND) - usados - {'só se justine brigou'}
out = '/* Gerado de CAP11_REGHOS_TEXTO_COMPLETO_v11.md por build11.py. Não editar à mão: mude o texto e gere de novo. */\n'
out += 'window.CAP11_DADOS = ' + js({'abertura': abertura, 'paginas': paginas, 'codex': codex}) + ';\n'
out += 'window.CAP11_COND = {\n' + ',\n'.join(f'  {js(k)}: () => {v}' for k, v in COND.items()) + '\n};\n'
open(os.path.join(os.path.dirname(__file__), '..', 'dados11.js'), 'w', encoding='utf8').write(out)
print('páginas', len(paginas), '· codex', len(codex), '· condições sem uso', sorted(nunca))
for p in paginas:
    print(p['id'], p.get('img'), p.get('video'), p.get('zona'), p.get('golpe'), len(p.get('itens', [])), [(x['t'], x.get('g') or x.get('j') or x.get('id'), len(x.get('opcoes',[]) or x.get('chamas',[]) or x.get('trechos',[]))) for x in p.get('itens', []) if x['t'] != 'linha'])
