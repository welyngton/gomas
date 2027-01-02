# Gomas

Jogo de combinar docinhos brasileiros em 3D, com 999 fases numa estrada do Oiapoque ao Chuí.

**Jogar:** https://welyngton.github.io/gomas/

- 32 docinhos: os clássicos de festa (brigadeiro, beijinho, casadinho, bala baiana, bala de banana, paçoca) e os regionais de cada estado, como açaí, cupuaçu, castanha, buriti, caju, rapadura, alfenim, cocada, cuca, sagu e camafeu.
- Os doces caem de cima, brotam do chão, entram pelos lados, vêm do céu e do chão ao mesmo tempo, giram como cata-vento ou mudam de direção no meio da fase.
- Cada fase é uma lojinha ou parada de estrada. São 26 estados e o Distrito Federal, com 37 paradas cada. Toda parada leva o nome de uma cidade, marco ou ponto turístico do estado, e a paisagem, os bichos e os doces mudam de um para o outro.
- Cada capital tem uma fase de desafio, que rende uma ajuda de cada tipo.
- Funciona em celular, tablet e computador, e pode ser instalado na tela inicial. Depois da primeira visita roda sem internet.

## Como as fases são feitas

`js/levels.js` monta cada fase a partir do número dela: formato da mesa, doces, direção, obstáculos e objetivos. `tools/tune.mjs` faz um robô jogar cada fase 24 vezes e define lances e estrelas pela dificuldade desejada (fácil, normal, difícil ou super difícil). O resultado fica em `js/tuning.js`. Os doces, cidades, bichos e plantas de cada estado ficam em `js/states.js`, os nomes das 999 paradas em `js/lugares.js`, e os modelos do mapa em `js/cenario.js`.

## Desenvolvimento

Não tem etapa de build.

```
npm start      # abre em http://localhost:8080
npm test       # regras do jogo e as 999 fases
npm run tune   # recalibra depois de mudar regras ou o gerador
```

Para testar uma fase específica sem mexer no progresso: `?fase=150`.

A trilha é original: três músicas (um ijexá no mapa, um piseiro nas fases e um funk nas difíceis), compostas e gravadas por `tools/trilha.py` em trechos que o jogo emenda na hora. Bibliotecas: [three.js](https://threejs.org) (MIT), fontes Chango e Baloo 2 (OFL).
