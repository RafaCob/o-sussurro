# Assets runtime redimensionados

Cópias a ~2× do tamanho lógico exibido no canvas (960–1200×540), geradas
dos originais em `assets/source/character-frames/`,
`assets/interiors/furniture/` e `assets/items/` (intactos como fonte,
exceto idle/livro do detetive e frames direcionais da esposa, cujos
originais idênticos estão fora do repo, em
`workspace/game_1926/assets/sprites_repouso_interacao/` e
`workspace/game_1926/assets/sprites_novos/`).

O jogo carrega estes arquivos sob demanda, por cômodo/fase
(`lazyImage`/`roomAssetGroups` no `game.js`). Ao trocar uma arte-fonte,
regenerar a cópia aqui no mesmo tamanho e subir a versão `?v=` no
`game.js`.
