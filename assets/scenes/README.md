# Cenários do prólogo

Os quatro fundos enviados para a nova ambientação estão integrados ao canvas 960×540:

- `living-room-1926.jpg`: sala de estar/jantar.
- `hallway-1926.jpg`: corredor com três portas; esquerda = sala, centro = porta da frente, direita = quarto.
- `bedroom-before-disappearance.jpg`: quarto antes do desaparecimento.
- `bedroom-after-disappearance.jpg`: quarto depois do desaparecimento.

## Hotspots alinhados à arte

As coordenadas abaixo usam o espaço lógico do canvas (960×540), não os pixels originais dos JPGs.

### Sala
- Retrato emoldurado: x338, y158.
- Paisagem costeira: x620, y170.
- Relógio: x330, y285.
- Lareira: x342, y370.
- Estante: x92, y270.
- Livros e papéis escolares no aparador: x690, y282.
- Bilhete no aparador: x735, y275.
- Mesa de jantar: x700, y390.
- Esposa: x475, y485.
- Saída para o corredor: borda direita da sala.

### Corredor
- Porta da sala: x185, y345.
- Porta da frente / ruído: x480, y345.
- Porta do quarto: x775, y345.
- A entrada vinda da sala posiciona o personagem diante da porta esquerda; a entrada vinda do quarto, diante da porta direita.

### Quarto
- Quadro costeiro: x180, y220.
- Cômoda: x165, y365.
- Cama: x480, y360.
- Criado-mudo e livros: x670, y385.
- Janela: x790, y195.
- Após o desaparecimento, água no assoalho: x815, y455; livro caído: x715, y505.
- Porta para o corredor: x35, y350.

Os hotspots de parede usam pontos de aproximação no piso. A cama, cômoda, poltrona e mesa de jantar têm colisores independentes. As áreas caminháveis permanecem no piso e impedem a saída dos limites do cenário.

Os personagens continuam como sprites separados dos fundos. As imagens de quarto antes/depois alternam pelo estado narrativo `disappearanceSeen`.
