# Sistema de cenários — O Sussurro

## Estrutura de assets

- `assets/scenes/`: fundos 16:9 sem móveis.
  - `living-room-1926.jpg`: sala de estar.
  - `hallway-1926.jpg`: corredor.
  - `bedroom-before-disappearance.jpg`: quarto antes do desaparecimento.
  - `bedroom-after-disappearance.jpg`: quarto depois do desaparecimento.
- `assets/characters/detective/`: sprites direcionais do detetive (`walk-north/south/east/west.png`).
- `assets/characters/wife/`: sprites direcionais da esposa.
- `assets/interiors/furniture/`: móveis em PNG com transparência.
- `assets/source/character-frames/`: quadros individuais originais dos personagens.
- `assets/source/furniture-sprite-sheet.png`: folha original de móveis.
- `assets/source/reference-screenshots/`: capturas de tela usadas apenas como referência visual.
- `assets/source/legacy-scenes/` e `assets/characters/legacy/`: versões anteriores preservadas.

## Carregamento e composição

Os fundos são carregados em `sceneBackgrounds` por `sceneFiles`. O quarto antes e depois do desaparecimento usa dois arquivos de fundo distintos.

Os sprites de personagem são tiras horizontais de quatro quadros. Direções: north = costas, south = frente, east = direita, west = esquerda.

A mobília independente é carregada por `FURNITURE_FILES` e posicionada em `SCENE_PROPS`. Cada prop define `asset`, posição, tamanho e `sortY`. O renderizador ordena móveis e personagens pelo eixo Y para permitir que o personagem passe à frente ou atrás dos objetos.

## Caminhabilidade e colisões

Cada cômodo define uma área caminhável (`walk` / `walkablePolygon`) e colisores próprios (`colliders`). A posição do personagem representa os pés no chão. Colisões devem representar somente a base física do móvel — pernas, pés ou estrutura inferior — e não o retângulo inteiro da imagem.

A profundidade visual (`sortY`), a colisão física e a área de interação são independentes. Isso permite contornar mesas e camas e caminhar por trás delas quando houver espaço.

## Objetos narrativos

Os objetos interativos são cadastrados em `objects` e podem ter `properties`, `flags`, `triggers` e `colliderIds`. Os eventos são processados por `OBJECT_EVENT_HANDLERS`; flags persistentes acompanham o salvamento do prólogo.

## Ao adicionar novos assets

1. Salve o arquivo na pasta da categoria correta.
2. Cadastre o nome em `FURNITURE_FILES` ou no carregador correspondente.
3. Posicione móveis em `SCENE_PROPS` e ajuste `sortY` pela linha de profundidade.
4. Defina colisores pequenos e independentes da arte.
5. Associe hotspots e gatilhos narrativos sem bloquear a navegação.
6. Teste no Safari em orientação horizontal.
