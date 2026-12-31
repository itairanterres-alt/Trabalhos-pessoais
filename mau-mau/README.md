# Deu jogo!

Placar de mau mau, canastra, truco, general, rummikub, cacheta, Caiu Perdeu, Flip 7, Nem a Pato! e outros jogos.

- `index.html`: versão individual, só de mau mau, usada como artefato no Claude.
- `site/`: versão coletiva. Site estático, sem etapa de build; basta servir a pasta.

A versão coletiva guarda as mesas no Supabase, no schema `mau_mau`, isolado das
outras tabelas do projeto (migração `mau_mau_mesas`). O navegador só chama
`mm_criar`, `mm_ler` e `mm_salvar`. Cada mesa tem dois códigos: um permite anotar
e o outro só assistir. `mm_salvar` recusa gravações sobre versão antiga, e o site
refaz a mudança sobre a versão nova.

`site/logic.js` tem as contas de cada jogo e `site/app.js`, as telas. A partida guarda
só os acontecimentos, e o placar é recalculado a partir deles. Partida sem o campo
`game` é das antigas, de mau mau.

Temporada: é uma linha comum de `mesas` cujo estado tem `fam` (`temps`, com nome e
datas, e `mesas`, com os códigos ligados, e `gente`, a lista de
quem joga; `antes` guarda as grafias antigas de cada nome). Não guarda resultado nenhum: a função
`temporada` em `logic.js` recalcula tudo a partir das partidas das mesas ligadas.

Limites: 1000 mesas no total, 100 novas por dia, 400 KB por mesa.

`site/qrcode.js` é o qrcode-generator 1.4.4, de Kazuhiko Arase (licença MIT).
