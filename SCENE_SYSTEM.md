# Sistema de cenários — O Sussurro

Este documento descreve como editar salas, colisões e objetos interativos no `game.js`.

## Conceitos separados

Cada sala em `rooms` possui quatro partes independentes:

- `walk`: retângulo de limites gerais do piso (x, y, w, h).
- `walkablePolygon`: polígono que define o formato real da área onde o personagem pode caminhar.
- `colliders`: obstáculos físicos que bloqueiam a passagem.
- `objects`: pontos clicáveis que iniciam interações da história.

A posição do personagem representa o ponto dos pés no chão, não a posição da cabeça nem a posição visual do PNG.

## Formato de uma colisão

```js
{
  id: "sofa_collision",
  type: "furniture",
  x: 350,
  y: 330,
  w: 245,
  h: 82,
  blocksMovement: true
}
```

As colisões são retângulos independentes do PNG. Isso é intencional: transparências e margens vazias da imagem não devem bloquear o personagem. Ajuste x, y, w e h para cobrir apenas a área física relevante.

## Formato de um objeto interativo

```js
{
  id: "photo_wedding",
  x: 370,
  y: 145,
  r: 25,
  label: "Fotografia · casamento",
  type: "wall_object",
  interactive: true,
  blocksMovement: false,
  approach: { mode: "floor_front", radius: 64 }
}
```

- `x` e `y` indicam onde o jogador toca para selecionar o objeto.
- `r` define o raio da área clicável.
- `label` é o nome mostrado quando o personagem se aproxima.
- `type` classifica o elemento: `wall_object`, `furniture`, `door`, `clue`, `floor_clue`, entre outros.
- `approach` determina como o sistema procura um ponto caminhável para o personagem se aproximar.

O comportamento narrativo continua ligado ao `id` no `switch` da função `interact()`. Ao criar um hotspot novo, inclua também seu caso nessa função.

## Entidades visuais

A lista `furniture` descreve os sprites desenhados na sala: identificador, tipo, arquivo, posição, largura e camada de profundidade. A colisão física correspondente deve ser declarada separadamente em `rooms.living.colliders`.

Camadas:
- `wall`: desenhada atrás do personagem.
- `floor`: decoração do piso, atrás do personagem.
- `foreground`: móvel desenhado conforme a posição vertical do personagem.

## Limites e proteção

O personagem só pode caminhar dentro de `walkablePolygon`, dentro do retângulo `walk` e fora dos `colliders`. O caminho automático usa essas mesmas regras. Cliques fora do piso são recusados. Posições antigas carregadas do salvamento são corrigidas para um ponto caminhável.

## Ao criar uma sala nova

1. Defina `walk` e desenhe o `walkablePolygon` sobre o piso visível.
2. Adicione cada obstáculo em `colliders`, com identificador próprio e `blocksMovement: true`.
3. Cadastre hotspots em `objects`, com identificadores únicos, categoria e ponto visual de clique.
4. Defina o comportamento narrativo de cada hotspot em `interact()`.
5. Posicione a entrada e a saída dentro da área caminhável.
6. Teste cantos, bordas, móveis e aproximação dos objetos no Safari em orientação horizontal.

**Regra prática:** a arte mostra o cenário; o polígono define o piso; os colliders definem o que bloqueia; os hotspots definem o que pode ser investigado.
