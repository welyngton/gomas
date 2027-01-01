# Gomas

Jogo de combinar docinhos brasileiros em 3D, com 999 fases numa estrada do Oiapoque ao Chuí.

**Jogar:** https://welyngton.github.io/gomas/

- 13 docinhos: brigadeiro, beijinho, casadinho, bicho-de-pé, cajuzinho, paçoca, bala de banana, quindim, bala baiana, doce de abóbora, goma, goma de uva e maçã do amor.
- Os doces caem de cima, brotam do chão, entram pelos lados, vêm do céu e do chão ao mesmo tempo, giram como cata-vento ou mudam de direção no meio da fase.
- 27 paradas, uma por estado e o Distrito Federal, com 37 fases cada.
- Funciona em celular, tablet e computador, e pode ser instalado na tela inicial. Depois da primeira visita roda sem internet.

## Como as fases são feitas

`js/levels.js` monta cada fase a partir do número dela: formato da mesa, doces, direção, obstáculos e objetivos. `tools/tune.mjs` faz um robô jogar cada fase 24 vezes e define lances e estrelas pela dificuldade desejada (fácil, normal, difícil ou super difícil). O resultado fica em `js/tuning.js`.

## Desenvolvimento

Não tem etapa de build.

```
npm start      # abre em http://localhost:8080
npm test       # regras do jogo e as 999 fases
npm run tune   # recalibra depois de mudar regras ou o gerador
```

Para testar uma fase específica sem mexer no progresso: `?fase=150`.

A trilha é um baião original sintetizado por `tools/trilha.mjs`. Bibliotecas: [three.js](https://threejs.org) (MIT), fontes Chango e Baloo 2 (OFL).
