# As Quatro Vontades · Capítulo XI · Rêghos, a Vontade da Ordem · livro interativo

Último capítulo do Livro I. POV de Rêghos, a Vontade que Redom chama de Cavaleiro e de Juíza.

## Os arquivos

- `index.html` · o livro
- `dados11.js` · o texto inteiro (PT e EN), as escolhas e as condições. **É gerado** do documento `CAP11_REGHOS_TEXTO_COMPLETO_v11.md` pelo `tools/build11.py`. Para mudar o texto, mude o documento e gere de novo: `python3 tools/build11.py`
- `capitulo11.js` · as regras: o que o capítulo lê dos anteriores (`aqv_estado.cap3`, `cap4`, `cap7`, `cap8`), a chama de Laura, as mídias, a tela final e o que ele grava (`aqv_estado.cap11`)
- `motor11.js` · o motor: páginas, linhas, escolhas, a vontade que acende na pedra, os gestos, a Visão da Mesa, o codex, o game over
- `jogos11.js` · os minijogos: Duas mãos, A mão e a vela (três noites), a praça e o campo de luzes
- `teste11.js` · só com `?teste=1`: a gaveta que leva a cada tela
- `cap11.css` · o visual

## As mídias

Toda mídia nova tem o nome que está nos documentos de mídias (`CAP11_REGHOS_MIDIAS_v3_1_IMAGENS.md` e `..._v3_2_VIDEOS_SONS_VOZES.md`).

- **Imagens:** `assets/images/<nome>.jpg`. Enquanto uma imagem nova não existe, o capítulo mostra uma provisória de outro capítulo, da pasta `assets/images/prov/`. Quando a certa chega com o nome certo, ela entra sozinha.
- **Vídeos:** `assets/video/<nome>.mp4`.
- **Ambientes:** `assets/audio/<nome>-loop.mp3`. Os que faltam tocam um ambiente parecido dos capítulos anteriores.
- **Efeitos:** `assets/audio/sfx/<nome>.mp3`.
- **Vozes:** `assets/audio/voz/<código>.mp3` (`D01.mp3`, `I03.mp3`, `J1.mp3`…). As do Cavaleiro (`cav-*.mp3`) já vêm do Cap. III.

## Para testar

- `index.html?pagina=d06b` abre direto numa página, com o estado padrão.
- O capítulo funciona sem os anteriores: toda variável tem valor padrão.

Endereço previsto: https://marcelomartinsjorge.github.io/the4willschapter11/

## Mídias (21/12)
- Entraram as imagens, os vídeos, os ambientes, os efeitos e as vozes enviados em 21/12.
- `vontade-chega.mp3` é a soma de `vontade-chega1` e `vontade-chega2`.
- Efeitos com variações: `chamas-apagam1..4`, `multidao-vira1..4`, `vento-mao1..3` (o motor sorteia).
- Som dos vídeos: `sopro-vela` e `cavaleiro-some` tocam com o próprio áudio; `porta-luz-fecha` toca o áudio seguindo o dedo quando a porta fecha. Os vídeos em loop ficam mudos (o ambiente da página toca por baixo).
- Em `e06`, a primeira fala de Esmér leva o fundo ao laranjal (`laranjal-lua`), a segunda às mãos de Dolores (`dolores-maos`, do Cap. IV).
- Todas as mídias pedidas estão no capítulo.

## 22/12
- Jogos refeitos; clareza e listas de três aplicadas; celular em pé e deitado.
- `assets/images/m/` são as versões leves (WebP) para o celular. Imagem nova ou trocada precisa da sua versão ali; sem ela, o capítulo usa o JPG.
- `rosto-madrinha.webp` e `rosto-maior.webp`: recortes usados em Duas mãos.
