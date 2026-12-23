/* ============================================================================
   O SUSSURRO — Núcleo: tela, viewport dinâmico e carregamento preguiçoso de assets
   ----------------------------------------------------------------------------
   Canvas 960×540 lógico; VIEW_W/VIEW_OFF adaptam a largura sem esticar a arte. Assets só baixam por grupo do cômodo/fase, atrás do fade da porta.

   ORDEM DE CARGA: este arquivo é um script clássico (sem módulos) e depende
   dos anteriores na ordem numerada do index.html. Não reordenar sem testar:
   const/let de topo são compartilhados entre os arquivos na ordem de carga.
   Mapa completo de manutenção: README.md.
   ============================================================================ */
"use strict";


const canvas=document.getElementById("game-canvas");
let ctx=canvas.getContext("2d");
const W=960,H=540,CELL=12,GRID_X0=-132,GRID_W=102,GRID_H=45;
// Constantes de regra do jogo (um lugar só para calibrar):
// - smokeDurationMs: a nuvem de fumaça É o relógio dos finais B/C/D (34s,
//   calibragem do Rafael no aparelho). Sem medidor, como a sanidade.
// - previewSmokeDurationMs: só a prévia do final D encurta para testar rápido.
// - playerSpeed: px/s no espaço lógico 960×540 (cadência aprovada da rua).
// - traceRevealMs: quanto o brilho dos rastros fica após revelar com a luz negra.
const CONFIG={smokeDurationMs:34000,previewSmokeDurationMs:12000,playerSpeed:112,traceRevealMs:7000};
// Chaves do localStorage (save, checkpoints e registro de finais p/ sequência).
const STORAGE_KEYS={save:"osussurro-save",gateCheckpoint:"osussurro-gate-checkpoint",basementCheckpoint:"osussurro-basement-checkpoint",ending:"osussurro-ending"};
// Tela cheia em celular deitado: o jogo lógico continua 960×540 (16:9), mas o canvas
// alarga até a proporção do aparelho (até ~20:9) e o fundo cobre a largura extra;
// o cenário jogável fica centralizado com uma margem de cada lado.
let VIEW_W=960,VIEW_OFF=0;
function fitScreen(){
 const landscape=innerWidth>=innerHeight;
 const aspect=landscape?innerWidth/Math.max(1,innerHeight):16/9;
 // Abaixo de 16:9 (iPad 4:3) a cena NÃO encolhe nem corta as saídas:
 // canvas lógico fica 960x540 e o CSS encaixa o quadro 16:9 na tela
 // (letterbox). Acima de ~20:9 o quadro também para de alargar, para
 // nunca esticar a arte em ultrawide/fullscreen.
 VIEW_W=aspect>=16/9?Math.min(1200,Math.round(540*aspect)):960;
 VIEW_OFF=(VIEW_W-W)/2;
 const c=$("game-canvas");if(c&&c.width!==VIEW_W)c.width=VIEW_W;
 document.documentElement.style.setProperty("--ga",(VIEW_W/H).toFixed(4));
}
addEventListener("resize",fitScreen);addEventListener("orientationchange",()=>setTimeout(fitScreen,300));
const $=id=>document.getElementById(id);

// Carregamento preguiçoso por cômodo/fase: nenhuma imagem baixa no boot
// além das do cômodo inicial. Cada imagem se registra num grupo; entrar
// num cômodo espera (atrás do fade da porta) só os grupos dele, e os
// cômodos vizinhos são pré-carregados em repouso. Sem flash de objeto
// faltando no fluxo normal: o fade só abre com os assets do cômodo.
const ASSET_REGISTRY=[],assetPromises=new Map();
function lazyImage(url,groups){
 const img=new Image();img.decoding="async";
 ASSET_REGISTRY.push({img,url,groups});return img;
}
function loadAssetEntry(entry){
 if(!assetPromises.has(entry.url)){
  assetPromises.set(entry.url,new Promise(resolve=>{
   let pending=0;
   ASSET_REGISTRY.filter(e=>e.url===entry.url).forEach(e=>{
    if(e.img.src)return;
    pending++;
    e.img.onload=()=>{if(--pending<=0)resolve(true)};
    e.img.onerror=()=>{console.warn("Falha ao carregar:",e.url);if(--pending<=0)resolve(false)};
    e.img.src=e.url;
   });
   if(!pending)resolve(true);
  }));
 }
 return assetPromises.get(entry.url);
}
function ensureAssetGroups(groups){
 const wanted=new Set(groups);
 const entries=ASSET_REGISTRY.filter(e=>e.groups.some(g=>wanted.has(g)));
 // Teto de espera: rede muito lenta não prende o jogador no fade;
 // o que faltar entra quando chegar, sobre o fundo escuro da cena.
 return Promise.race([
  Promise.all(entries.map(loadAssetEntry)),
  new Promise(r=>setTimeout(r,8000))
 ]);
}
function roomAssetGroups(room){
 const st=state.story,g=["detective"];
 if(st.blackLight||st.afterFaint)g.push("paranormal"); // símbolos/ilusões só depois do bastão
 // Alucinações grandes só pós-desmaio — e nunca na pensão (última luz)
 // nem na farmácia (proteções do farmacêutico): santuários da noite.
 if(st.afterFaint&&room!=="lodgings"&&room!=="chemist"&&room!=="basement")g.push("hallucinations"); // subsolo: tudo é real, sem alucinação
 if(room==="living"){g.push("living","livingFurniture");if(!st.dinnerDone)g.push("wifeIdle");if(st.slept&&!st.dressed)g.push("casual")}
 else if(room==="hall"){g.push("hall");if(st.slept&&!st.dressed)g.push("casual")}
 else if(room==="kitchen"){g.push("kitchen","expressions");if(!st.dinnerDone)g.push("wifeIdle");if(st.slept&&!st.dressed)g.push("casual")}
 else if(room==="bedroom"){
  const after=st.disappearanceSeen||st.soundChecked;
  g.push(after?"bedroomAfter":"bedroomBefore","bedroomFurniture","expressions");
  if(after)g.push("bedroomAfterFurniture");
  if(st.dinnerDone&&!st.disappearanceSeen)g.push("wifePajama");
  if(st.dinnerDone&&!st.dressed)g.push("casual");
 }
 else if(room==="street1"){g.push("street1","expressions");if(st.endingDone)g.push("ritual","hallucinations")} 
 else if(room==="street2"){g.push("street2","expressions");if(st.hasKey&&!st.hoodedSeen)g.push("hooded");if(st.endingDone||state.final.meeting)g.push("epilogue","ritual")}
 else if(room==="police"){g.push("police","expressions");if(st.afterFaint)g.push("officers");else{g.push("attendant");if(!st.blackLight)g.push("baton")}}
 else if(room==="lodgings")g.push("lodgings");
 else if(room==="bar")g.push("bar","expressions");
 else if(room==="chemist")g.push("chemist");
 else if(room==="garden")g.push("garden","expressions","ritual","epilogue");
 else if(room==="finalHall")g.push("finalHall","expressions","ritual");
 else if(room==="library")g.push("library","expressions");
 else if(room==="basement")g.push("basement","expressions","ritual");
 return g;
}
function ensureRoomAssets(room){return ensureAssetGroups(roomAssetGroups(room))}
function roomAssetsReady(room){
 const wanted=new Set(roomAssetGroups(room));
 return ASSET_REGISTRY.filter(e=>e.groups.some(g=>wanted.has(g)))
  .every(e=>e.img.complete&&e.img.naturalWidth>0);
}
// Abre a cena atrás de fade só se ainda falta asset; com tudo em cache
// (reset, retorno) a abertura é imediata, sem preto desnecessário.
let fadeGeneration=0;
function openRoomWithFade(room){
 const gen=++fadeGeneration;
 if(roomAssetsReady(room)){state.fade=0;state.fadeTarget=0;preloadAdjacent(room);return}
 state.fade=1;state.fadeTarget=1;
 ensureRoomAssets(room).then(()=>{if(gen!==fadeGeneration)return;state.fadeTarget=0;preloadAdjacent(room)});
}
const ADJACENT_ROOMS={living:["hall","street1"],hall:["living","bedroom","kitchen"],bedroom:["hall"],kitchen:["hall"],street1:["living","street2","police","lodgings"],street2:["street1","bar","chemist"],police:["street1"],lodgings:["street1"],bar:["street2"],chemist:["street2"],garden:["finalHall"],finalHall:["garden","library","basement"],library:["finalHall"],basement:["finalHall"]};
let preloadTimer=0;
function preloadAdjacent(room){
 clearTimeout(preloadTimer);
 preloadTimer=setTimeout(()=>{
  (ADJACENT_ROOMS[room]||[]).forEach(next=>{
   // Rua só é vizinha provável depois de sair de casa; antes disso,
   // pré-carregar a rua desperdiçaria a rede do cômodo atual.
   if(next==="street1"&&room==="living"&&!state.story.leftHome)return;
   ensureRoomAssets(next);
  });
 },1600);
}

