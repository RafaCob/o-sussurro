# Sistema de cenários — O Sussurro

Este documento descreve a organização atual dos fundos, móveis, sprites, colisões e objetos interativos do prólogo.

## Organização dos arquivos

- `assets/scenes/`: fundos sem mobília, em 16:9.
  - `living-room-1926.jpg`
  - `hallway-1926.jpg`
  - `bedroom-1926.jpg`
- `assets/characters/detective/`: quatro sprites direcionais do detetive.
- `assets/characters/wife/`: quatro sprites direcionais da esposa.
- `assets/interiors/furniture/`: PNGs transparentes e individuais de móveis.
- `assets/source/character-frames/`: quadros originais separados, preservados como fonte.
- `assets/source/furniture-sprite-sheet.png`: folha original de móveis.
- `assets/source/legacy-scenes/` e `assets/characters/legacy/`: versões anteriores preservadas para referência e fallback.

Os sprites direcionais são tiras horizontais com quatro quadros RGBA. Direções: `north` = costas, `south` = frente, `east` = direita, `west` = esquerda.

## Conceitos separados

Cada sala em `rooms` possui:

- `walk`: limite retangular da área caminhável.
- `walkablePolygon`: polígono sobre o piso.
- `colliders`: geometrias físicas independentes da arte.
- `objects`: hotspots narrativos, com propriedades, flags e gatilhos.

A posição do personagem representa o ponto dos pés no chão.

## Fundos e objetos visuais

Os fundos são carregados em `sceneBackgrounds`. A mobília independente é declarada em `SCENE_PROPS`, com:

- `asset`: nome do PNG em `assets/interiors/furniture/`.
- `x`, `y`, `w`, `h`: posição e dimensão de desenho.
- `sortY`: linha de profundidade visual; valores menores são desenhados atrás dos personagens.
- `id`: identificador do objeto/entidade relacionado quando aplicável.

O renderizador reúne móveis e personagens e os ordena pelo eixo Y. Assim, um personagem que caminha atrás de uma mesa é desenhado antes dela; ao chegar à frente, é desenhado depois dela. A mesma regra vale para a cama e outros móveis.

## Colisões e passagem por móveis

Colisões não são derivadas do tamanho inteiro do PNG. Devem representar apenas a parte física relevante: pés, base, pernas ou estrutura do móvel. Isso deixa faixas caminháveis atrás e à frente dos objetos, e permite contorná-los pelas laterais.

Exemplo:

```js
{
  id: "dining_table_footprint",
  ownerId: "dinner",
  type: "furniture",
  x: 700,
  y: 465,
  w: 18,
  h: 65,
  blocksMovement: true
}
```

A entidade pode referenciar seus obstáculos por `colliderIds`. Profundidade visual, colisão e área de toque são sistemas independentes.

## Objetos narrativos

Cada objeto pode definir `properties`, `flags`, `triggers` e `colliderIds`. Os eventos são despachados por `OBJECT_EVENT_HANDLERS`. Flags persistentes são salvas junto com o progresso.

Exemplo:

```js
dinner: {
  kind: "furniture",
  properties: { usable: true, interaction: "meal" },
  flags: { mealStarted: false, mealCompleted: false },
  triggers: { onInteract: "startDinner" },
  colliderIds: ["dining_table_footprint", "dining_table_far_leg"]
}
```

## Corredor e quarto

O corredor tem três portas visuais alinhadas aos hotspots: sala à esquerda, entrada ao centro e quarto à direita. O quarto utiliza o mesmo fundo base antes e depois do desaparecimento; a esposa e os vestígios são controlados pelo estado narrativo.

No quarto, cama, cômoda, guarda-roupa e criado-mudo possuem colisões próprias. A esposa aparece antes do desaparecimento. Os objetos de pista permanecem independentes do fundo.

## Ao adicionar um objeto ou cômodo

1. Coloque o PNG transparente em sua pasta de categoria.
2. Cadastre o objeto visual em `SCENE_PROPS`.
3. Defina `sortY` pela linha de profundidade do móvel.
4. Crie colisores pequenos para a estrutura física, não para a imagem inteira.
5. Cadastre o hotspot e o evento narrativo separadamente.
6. Teste passagem por trás, pela frente e pelas laterais no Safari horizontal.

**Regra prática:** o fundo estabelece o espaço; o PNG estabelece a aparência; `sortY` estabelece a oclusão; os colliders estabelecem os bloqueios; os hotspots estabelecem as interações.
