# O Sussurro — Blackmoor, 1926

Jogo narrativo 2D de horror psicológico (Canvas, sem build, sem dependências).
Publicado via GitHub Pages a partir da branch `main` deste repositório:
https://rafacob.github.io/o-sussurro/

## Como o código está organizado

Não há bundler: são **scripts clássicos numerados** em `js/`, carregados com
`defer` na ordem do `index.html`. A ordem importa — `const`/`let` de topo são
compartilhados entre os arquivos na ordem de carga. Não reordenar sem testar.

| Arquivo | O que vive nele |
|---|---|
| `index.html` | Estrutura da página: canvas, HUD, diálogo, painéis, menu principal. |
| `style.css` | Toda a UI (HUD, diálogo sem painel, painéis, menu, safe-area, escala pelo quadro). |
| `js/01-nucleo-e-assets.js` | Canvas 960×540 lógico, viewport dinâmico (`VIEW_W`/`VIEW_OFF`), `CONFIG` (constantes de regra) e carregamento preguiçoso de assets por grupo. |
| `js/02-estado-comodos-objetos.js` | `freshStory()`/`state` (fonte única de verdade), `rooms` (geometria, colisores, hotspots), portais e definições de objetos. |
| `js/03-dialogo-paineis-movimento.js` | Caderno/bolso, relógio monotônico, diálogo, painéis/HUD, grade + A* de movimento e aproximação. |
| `js/04-transicoes-e-interacoes.js` | Transição de cômodos (fade + caminhar até a porta) e diálogos/interações da casa, rua e interiores. |
| `js/05-ato-final-e-finais.js` | Casa abandonada, ritual, dinamite/símbolo/fumaça/correntes e os quatro finais A–D. |
| `js/06-marcos-e-cenas-da-casa.js` | Marcos 3h/4h/5h (rastros, percepção, chave/portão), abertura, jantar/dormir, desaparecimento, cozinha. |
| `js/07-sprites-animacao-e-render.js` | Registro de sprites, NPCs atrás de balcão, cutscenes, entidades e desenho das cenas. |
| `js/08-paranormal-e-alucinacoes.js` | Sprites paranormais, alucinações grandes/ambientes, efeitos do ato final e `renderFrame`. |
| `js/09-save-menu-e-boot.js` | Save (validar/migrar/carregar), prévias, reset, menu principal, inatividade de 2 min e boot. |

Assets em `assets/` (cenas, personagens, itens, paranormal, runtime). Cada
imagem se registra num **grupo** via `lazyImage(url, grupos)`; entrar num
cômodo espera só os grupos dele atrás do fade da porta.

## Regras que não podem quebrar (invariantes)

- **Informação é poder:** diálogo só relata pista realmente vista; cada
  revelação tem um dono (ex.: o padrão das vítimas é só dos policiais às 4h).
- **Caderno é o ponto de lucidez** — e isso **nunca** é explicado em voz alta.
- **Relógio e stage só avançam**, nunca regridem ao revisitar cômodos.
- **Toda travessia de porta** tem fade curto e o Luke caminha até a porta
  antes de trocar de cômodo; área de toque cobre o objeto desenhado inteiro.
- **Faixa caminhável = piso desenhado** de cada cômodo; pés nunca sobre móvel.
- **NPC atrás de balcão** usa recorte-silhueta do próprio balcão (tampo e
  objetos na frente, torso atrás) em todos os quadros.
- **Quedas são quadros desenhados** — nunca sprite em pé encolhendo/girando.
- **Fumaça é o relógio** dos finais B/C/D (`CONFIG.smokeDurationMs`), sem
  medidor; **nenhum save durante a fumaça** (volta ao checkpoint do subsolo).
- **Prévias** (`?preview=...`) são só memória: nunca tocam o save real.
- **Menu nunca grava** por cima da noite salva; 2 min inativo volta ao menu.

## Onde mexer para…

- **Calibrar dificuldade/ritmo:** `CONFIG` em `js/01` (fumaça, velocidade).
- **Mudar um diálogo:** ache a função `inspect*`/`talk*` em `js/04` (casa/rua/
  interiores), `js/05` (ato final) ou `js/06` (marcos/casa).
- **Mover um móvel/porta/hotspot:** `rooms` em `js/02` (colisor + touchRect +
  approach juntos; confira a faixa caminhável do cômodo).
- **Trocar/adicionar sprite:** registro em `js/07`/`js/08` com o grupo certo;
  transparência real conferida sobre fundo contrastante antes de publicar.
- **Mexer no save:** `js/09` — suba `SAVE_VERSION` e migre em `migrateStory`
  se o formato mudar; save antigo/corrompido nunca pode quebrar o jogo.

## Testar e publicar

1. Sintaxe: `for f in js/*.js; do node --check "$f"; done`
2. Servir local: `python3 -m http.server` na raiz e abrir no navegador.
3. Prévias diretas (sem tocar o save): `?preview=basement`,
   `?preview=ending-a|ending-b|ending-c|ending-d`, `?preview=officers`,
   `?preview=pharmacist`, `?preview=hallucination`, `?preview=final-rooms`.
4. Gancho de teste: `?test=1` expõe `window.__osussurroTest` para harness.
5. **Cache:** a cada publicação, suba o `?v=` de `style.css` e de todos os
   `js/*.js` no `index.html` (ex.: `20261223p53` → `p54`). Sem isso o celular
   testa a versão antiga. Ao pedir reteste: fechar e reabrir a aba.
6. Commit direto na `main` e push; o Pages atualiza em ~1 minuto. Confira a
   página ao vivo servindo o `?v=` novo antes de anunciar.
