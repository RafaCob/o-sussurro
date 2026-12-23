(() => {
"use strict";

const canvas=document.getElementById("game-canvas");
let ctx=canvas.getContext("2d");
const W=960,H=540,CELL=12,GRID_X0=-132,GRID_W=102,GRID_H=45;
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

const freshStory=()=>({
 stage:"arrival",clockRank:0,leftHome:false,wifeMet:false,dinnerDone:false,slept:false,soundChecked:false,
 disappearanceSeen:false,windowChecked:false,traceChecked:false,symbolChecked:false,
 drawingSeen:false,drawingCollected:false,dressed:false,wetTrailChecked:false,policeTalked:false,blackLight:false,afterFaint:false,officersHeard:false,husbandTalked:false,ownerTalked:false,barOwnerTalked:false,girl1Talked:false,girl2Talked:false,pharmacistTalkedBeforeFaint:false,pharmacistTalked230:false,pharmacistTalked3h:false,pharmacistMetLate:false,symbolDrawn:false,tracesStreet1:false,tracesStreet2:false,tracesBar:false,tracesHome:false,hallucinationSeen:false,halStreet5hSeen:false,halBar5hSeen:false,halPoliceSeen:false,halKitchenSeen:false,barConfronted:false,hasKey:false,hoodedSeen:false,gateOpened:false,enteredGarden:false,enteredFinalHall:false,enteredLibrary:false,enteredBasement:false,namesListSeen:false,mapSeen:false,diarySeen:false,membersSeen:false,pregnancyKnown:false,chestOpened:false,hasDynamite:false,hasSmokeBomb:false,dynamitePlanted:false,symbolUsed:false,smokeUsed:false,finalCheckpoint:false,endingDone:false,endingASeen:false,endingBSeen:false,endingCSeen:false,endingDSeen:false,freedWoman1:false,freedWoman2:false,freedWoman3:false,freedWoman4:false,freedWoman5:false,
 photos:{summer:false,factory:false},portrait:false,fireplace:false,clock:false,letter:false,bookcaseRead:false,barProofHint:false,ownerDelegaciaHint:false,interacted:{}
});
// Ordem da noite: stage e relógio só avançam, nunca regridem (voltar para
// casa depois do bastão não pode replayar a primeira saída nem voltar a 2h30).
const STAGE_ORDER={arrival:0,afterDinner:1,noise:2,return:3,missing:4,prologueComplete:5,outside:6,blacklight:7,perception:8,key:9,gate:10,ending:11};
const CLOCK_RANKS={"8 DA NOITE":0,"10 DA NOITE":1,"2H DA MANHÃ":2,"2H30 DA MANHÃ":3,"3H DA MANHÃ":4,"4H DA MANHÃ":5,"5H DA MANHÃ":6,"7H DA MANHÃ":7};
function setStage(stage){
 if(!(stage in STAGE_ORDER))return state.story.stage;
 if(STAGE_ORDER[stage]>=(STAGE_ORDER[state.story.stage]??0))state.story.stage=stage;
 return state.story.stage;
}
const state={
 room:"living",
 player:{x:420,y:515,speed:112,dir:"south",moving:false,cutsceneMoving:false,path:[],animFrame:0,animElapsed:0,idleTime:0},
 panel:null,dialogue:null,dialogueQueue:[],dialogueOnClose:null,pendingSequences:[],pendingToast:null,
 journal:[],inventory:[],story:freshStory(),toastTimer:0,lastTime:0,
 pendingObject:null,pendingRoom:null,pendingRoomTarget:null,objectFlags:{},started:false,preview:false,previewKind:null,startled:false,atMenu:false
};

// Estado transitório do ato final (não vai para o save durante a fumaça):
// fase da cena, mulheres libertadas e suas posições, inimigos, portal,
// fumaça/luz/rachaduras/amanhecer para o desenho.
function freshFinal(){return{phase:"hidden",freed:[false,false,false,false,false],positions:[null,null,null,null,null],gone:[false,false,false,false,false],freeing:null,smokeEndsAt:0,smokeDuration:34000,enemies:"ritual",portal:"open",light:0,cracks:0,dawn:0,shake:0,tremor:0,dust:0,enemyFallStart:0,flash:0,fleeArmedUntil:0,fleeArmed:false,circleSmokeArmed:false,endingCStarted:false,ending:null,cityTaken:false,cityVision:0,locked:false,collapse:0,meeting:false,meetingTargets:null,helenaFollow:false,helenaMoving:false,fuseLit:false,fuseLitAt:0}}
state.final=freshFinal();
state.player.entity={id:"detective",kind:"character",properties:{role:"protagonist",age:32,occupation:"detetive particular",movement:"tap-to-walk",collisionAnchor:"feet"},flags:{controlled:true,arrivedHome:false,slept:false,wifeGone:false,heardNoise:false,enteredBedroom:false}};

const rooms={
living:{name:"A CASA · SALA DE ESTAR",walk:{x:0,y:472,w:960,h:68},walkablePolygon:[{x:0,y:472},{x:960,y:472},{x:960,y:540},{x:0,y:540}],colliders:[
{id:"armchair_footprint",ownerId:"living_armchair",type:"furniture",x:37,y:450,w:105,h:50,blocksMovement:true},
{id:"fireplace_footprint",ownerId:"fire",type:"environment",x:225,y:450,w:215,h:38,blocksMovement:true},
{id:"dining_table_footprint",ownerId:"dinner",type:"furniture",x:665,y:470,w:16,h:35,blocksMovement:true},
{id:"dining_table_far_leg",ownerId:"dinner",type:"furniture",x:875,y:470,w:16,h:35,blocksMovement:true},
{id:"bookcase_footprint",ownerId:"bookcase",type:"furniture",x:470,y:450,w:125,h:38,blocksMovement:true}
],objects:[
{id:"wife",type:"character",x:480,y:497,touchRect:{x:442,y:344,w:76,h:168},touchPriority:2,r:34,label:"Sua esposa",hitRadius:72,hintX:480,hintY:512,approach:{mode:"nearest_walkable",radius:76}},
{id:"fire",type:"environment",x:332,y:385,touchRect:{x:210,y:287,w:245,h:205},r:42,label:"Lareira",hitRadius:66,hintX:332,hintY:425,approach:{mode:"floor_front",radius:80}},
{id:"portrait",type:"wall_object",x:156,y:189,touchRect:{x:108,y:125,w:100,h:122},r:38,label:"Retrato na parede",hitRadius:64,hintX:156,hintY:425,approach:{mode:"floor_front",radius:90}},
{id:"photoSummer",type:"wall_object",x:672,y:189,touchRect:{x:595,y:125,w:155,h:122},r:42,label:"Quadro da costa",hitRadius:66,hintX:672,hintY:425,approach:{mode:"floor_front",radius:90}},
{id:"photoFactory",type:"wall_object",x:420,y:210,touchRect:{x:385,y:165,w:70,h:89},touchPriority:2,r:34,label:"Fotografia da fábrica",hitRadius:60,hintX:420,hintY:425,approach:{mode:"floor_front",radius:90}},
{id:"clock",type:"wall_object",x:332,y:345,touchRect:{x:292,y:300,w:80,h:70},touchPriority:2,r:32,label:"Relógio sobre a lareira",hitRadius:62,hintX:332,hintY:425,approach:{mode:"floor_front",radius:75}},
{id:"schoolwork",type:"surface_object",x:495,y:300,touchRect:{x:462,y:272,w:68,h:60},touchPriority:2,r:35,label:"Livros e papéis da escola",hitRadius:66,hintX:495,hintY:485,approach:{mode:"floor_front",radius:80}},
{id:"letter",type:"surface_object",x:570,y:300,touchRect:{x:542,y:272,w:58,h:60},touchPriority:2,r:24,label:"Bilhete sobre o aparador",hitRadius:54,hintX:570,hintY:485,approach:{mode:"floor_front",radius:80}},
{id:"drawing",type:"surface_object",x:670,y:400,touchRect:{x:638,y:372,w:66,h:58},touchPriority:2,r:26,label:"Desenho da criança",hitRadius:58,hintX:670,hintY:495,approach:{mode:"floor_front",radius:85}},
{id:"dinner",type:"furniture",x:760,y:435,touchRect:{x:620,y:347,w:280,h:165},r:58,label:"Mesa de jantar",hitRadius:76,touchX:760,touchY:475,touchRadius:45,hintX:695,hintY:520,approach:{mode:"nearest_walkable",radius:135}},
{id:"bookcase",type:"furniture",x:532,y:380,touchRect:{x:455,y:277,w:155,h:215},r:42,label:"Estante",hitRadius:68,hintX:532,hintY:425,approach:{mode:"floor_front",radius:100}},
{id:"frontDoor",type:"door",x:35,y:380,touchX:60,touchY:490,touchRect:{x:-24,y:287,w:118,h:253},r:48,label:"Porta da rua",hitRadius:76,hintX:60,hintY:490,approach:{mode:"nearest_walkable",radius:40}},
{id:"hallDoor",type:"door",x:789,y:385,touchX:789,touchY:490,touchRect:{x:730,y:287,w:118,h:253},r:48,label:"Passagem para o corredor",hitRadius:72,hintX:789,hintY:490,approach:{mode:"nearest_walkable",radius:70}}
]},
hall:{name:"A CASA · CORREDOR",walk:{x:20,y:500,w:920,h:40},walkablePolygon:[{x:20,y:500},{x:940,y:500},{x:940,y:540},{x:20,y:540}],colliders:[],objects:[
{id:"livingDoor",type:"door",x:132,y:380,touchX:132,touchY:485,touchRect:{x:68,y:270,w:128,h:220},r:48,label:"Porta da sala de estar",hitRadius:76,hintX:132,hintY:485,approach:{mode:"nearest_walkable",radius:35}},
{id:"noise",type:"clue",x:480,y:345,touchRect:{x:418,y:270,w:124,h:220},r:48,label:"Porta do fundo do corredor · investigar o ruído",hitRadius:78,hintX:480,hintY:475,approach:{mode:"floor_front",radius:90}},
{id:"bedroomDoor",type:"door",x:828,y:380,touchX:828,touchY:485,touchRect:{x:764,y:270,w:128,h:220},r:48,label:"Porta do quarto do casal",hitRadius:76,hintX:828,hintY:485,approach:{mode:"nearest_walkable",radius:35}}]},
kitchen:{name:"A CASA · COZINHA",walk:{x:0,y:486,w:960,h:39},walkablePolygon:[{x:0,y:486},{x:960,y:486},{x:960,y:525},{x:0,y:525}],colliders:[
{id:"kitchen_stove_footprint",ownerId:"kitchenStove",type:"furniture",x:110,y:448,w:170,h:38,blocksMovement:true},
{id:"kitchen_table_footprint",ownerId:"kitchenTable",type:"furniture",x:400,y:452,w:165,h:34,blocksMovement:true},
{id:"kitchen_sink_footprint",ownerId:"kitchenSink",type:"furniture",x:700,y:448,w:230,h:38,blocksMovement:true}
],objects:[
{id:"kitchenStove",type:"furniture",x:195,y:420,touchRect:{x:100,y:295,w:190,h:215},r:48,label:"Fogão a lenha",hitRadius:76,hintX:195,hintY:505,approach:{mode:"floor_front",radius:80}},
{id:"kitchenTable",type:"furniture",x:478,y:430,touchRect:{x:378,y:360,w:205,h:155},r:48,label:"Mesa da cozinha",hitRadius:76,hintX:478,hintY:512,approach:{mode:"nearest_walkable",radius:95}},
{id:"kitchenSink",type:"furniture",x:810,y:420,touchRect:{x:700,y:330,w:220,h:180},r:48,label:"Pia da cozinha",hitRadius:76,hintX:810,hintY:505,approach:{mode:"floor_front",radius:80}},
{id:"kitchenShelf",type:"wall_object",x:800,y:250,touchRect:{x:688,y:192,w:222,h:112},touchPriority:2,r:42,label:"Prateleira de louças",hitRadius:70,hintX:800,hintY:505,approach:{mode:"floor_front",radius:85}}
]},
bedroom:{name:"A CASA · QUARTO DO CASAL",walk:{x:0,y:472,w:960,h:68},walkablePolygon:[{x:0,y:472},{x:960,y:472},{x:960,y:540},{x:0,y:540}],colliders:[
{id:"dresser_collision",ownerId:"dresser",type:"furniture",x:125,y:450,w:200,h:62,blocksMovement:true},
{id:"bed_collision",ownerId:"bed",type:"furniture",x:368,y:455,w:255,h:44,blocksMovement:true},
{id:"bedside_collision",ownerId:"bedsideTable",type:"furniture",x:635,y:450,w:180,h:62,blocksMovement:true},
{id:"wardrobe_collision",ownerId:"wardrobe",type:"furniture",x:845,y:450,w:95,h:62,blocksMovement:true}
],objects:[
{id:"bed",type:"furniture",x:495,y:405,touchRect:{x:355,y:358,w:280,h:160},r:78,label:"Cama do casal",hitRadius:96,touchX:495,touchY:475,touchRadius:75,hintX:495,hintY:505,approach:{mode:"nearest_walkable",radius:110}},
{id:"window",type:"wall_object",x:695,y:216,touchRect:{x:562,y:52,w:266,h:314},r:50,label:"Janela",hitRadius:84,hintX:695,hintY:475,approach:{mode:"floor_front",radius:80}},
{id:"trace",type:"floor_clue",x:815,y:455,touchRect:{x:760,y:445,w:110,h:67},touchPriority:2,r:38,label:"Água no assoalho",hitRadius:86,touchX:815,touchY:500,touchRadius:45,hintX:815,hintY:500,approach:{mode:"nearest_walkable",radius:58}},
{id:"symbol",type:"wall_object",x:770,y:398,touchRect:{x:724,y:352,w:92,h:88},touchPriority:2,r:40,label:"Símbolo na parede",hitRadius:84,touchX:770,touchY:398,touchRadius:44,hintX:770,hintY:490,approach:{mode:"floor_front",radius:85}},
{id:"bedroomPainting",type:"wall_object",x:222,y:230,touchRect:{x:148,y:162,w:148,h:116},r:38,label:"Quadro da costa",hitRadius:66,touchRadius:30,hintX:222,hintY:475,approach:{mode:"floor_front",radius:90}},
{id:"dresser",type:"furniture",x:225,y:405,touchRect:{x:110,y:380,w:230,h:150},r:48,label:"Escrivaninha",hitRadius:76,hintX:225,hintY:475,approach:{mode:"floor_front",radius:70}},
{id:"bedsideTable",type:"furniture",x:750,y:405,touchRect:{x:685,y:442,w:135,h:88},touchPriority:2,r:34,label:"Criado-mudo e livros",hitRadius:70,hintX:750,hintY:475,approach:{mode:"floor_front",radius:65}},
{id:"wetTrail",type:"floor_clue",x:690,y:505,touchX:690,touchY:505,touchRect:{x:575,y:472,w:275,h:63},touchPriority:-1,r:42,label:"Rastro molhado no assoalho",hitRadius:80,touchRadius:52,hintX:690,hintY:510,approach:{mode:"nearest_walkable",radius:70}},
{id:"uvBedroom",type:"clue",x:640,y:500,touchX:640,touchY:500,touchRect:{x:605,y:465,w:70,h:70},r:26,label:"Luz negra no quarto",hitRadius:60,touchRadius:40,hintX:640,hintY:500,approach:{mode:"nearest_walkable",radius:55}},
{id:"wardrobe",type:"furniture",x:892,y:400,r:42,label:"Guarda-roupa",hitRadius:72,touchX:892,touchY:490,touchRadius:55,touchRect:{x:838,y:300,w:112,h:212},hintX:892,hintY:490,approach:{mode:"floor_front",radius:70}},
{id:"bedroomHall",type:"door",x:35,y:350,touchX:35,touchY:485,touchRect:{x:-24,y:287,w:118,h:253},r:42,label:"Porta para o corredor",hitRadius:78,hintX:75,hintY:485,approach:{mode:"nearest_walkable",radius:35}}
]},
street1:{name:"BLACKMOOR · A RUA",walk:{x:0,y:460,w:960,h:30},walkablePolygon:[{x:0,y:460},{x:960,y:460},{x:960,y:490},{x:0,y:490}],colliders:[],objects:[
{id:"policeDoor",type:"place",x:368,y:400,touchX:368,touchY:478,touchRect:{x:325,y:312,w:86,h:146},r:40,label:"Delegacia",hitRadius:70,touchRadius:42,hintX:368,hintY:478,approach:{mode:"nearest_walkable",radius:40}},
{id:"lodgingsDoor",type:"place",x:605,y:405,touchX:605,touchY:478,touchRect:{x:563,y:315,w:84,h:143},r:40,label:"Last Light Lodgings",hitRadius:70,touchRadius:42,hintX:605,hintY:478,approach:{mode:"nearest_walkable",radius:40}},
{id:"uvStreet1",type:"clue",x:700,y:472,touchX:700,touchY:472,touchRect:{x:665,y:437,w:70,h:70},r:26,label:"Rastros na calçada",hitRadius:60,touchRadius:40,hintX:700,hintY:472,approach:{mode:"nearest_walkable",radius:45}},
{id:"husband",type:"character",x:486,y:478,touchX:486,touchY:478,touchRect:{x:462,y:372,w:48,h:110},r:36,label:"Marido da pensão",hitRadius:64,touchRadius:40,hintX:486,hintY:478,approach:{mode:"nearest_walkable",radius:52}}
]},
street2:{name:"BLACKMOOR · A RUA, MAIS ESCURA",walk:{x:0,y:494,w:960,h:26},walkablePolygon:[{x:0,y:494},{x:960,y:494},{x:960,y:520},{x:0,y:520}],colliders:[],objects:[
{id:"barDoor",type:"place",x:128,y:405,touchX:128,touchY:508,touchRect:{x:90,y:318,w:80,h:160},r:40,label:"The Anchor",hitRadius:70,touchRadius:42,hintX:128,hintY:508,approach:{mode:"nearest_walkable",radius:40}},
{id:"chemistDoor",type:"place",x:790,y:410,touchX:790,touchY:508,touchRect:{x:746,y:318,w:84,h:160},r:40,label:"Farmácia",hitRadius:70,touchRadius:42,hintX:790,hintY:508,approach:{mode:"nearest_walkable",radius:40}},
{id:"uvStreet2",type:"clue",x:430,y:505,touchX:430,touchY:505,touchRect:{x:395,y:470,w:70,h:70},r:26,label:"Rastros na rua escura",hitRadius:60,touchRadius:40,hintX:430,hintY:505,approach:{mode:"nearest_walkable",radius:45}},
{id:"ironGate",type:"place",x:955,y:420,touchX:955,touchY:508,touchRect:{x:893,y:372,w:128,h:108},r:38,label:"Portão de ferro",hitRadius:66,touchRadius:40,hintX:955,hintY:508,approach:{mode:"nearest_walkable",radius:40}}
]},
police:{name:"BLACKMOOR · DELEGACIA",walk:{x:0,y:486,w:960,h:39},walkablePolygon:[{x:0,y:486},{x:960,y:486},{x:960,y:525},{x:0,y:525}],colliders:[
{id:"counter_footprint",ownerId:"attendant",type:"furniture",x:430,y:445,w:650,h:38,blocksMovement:true},
{id:"bench_footprint",ownerId:"bench",type:"furniture",x:70,y:448,w:235,h:35,blocksMovement:true}
],objects:[
{id:"attendant",type:"character",x:755,y:330,touchX:755,touchY:300,touchRect:{x:706,y:241,w:98,h:100},r:44,label:"Atendente da noite",hitRadius:76,touchRadius:60,hintX:755,hintY:500,approach:{mode:"floor_front",radius:70}},
{id:"baton",type:"clue",x:625,y:322,touchX:625,touchY:322,touchRect:{x:596,y:302,w:58,h:40},touchPriority:2,r:26,label:"Bastão sobre o balcão",hitRadius:60,touchRadius:40,hintX:625,hintY:500,approach:{mode:"floor_front",radius:70}},
{id:"notices",type:"wall_object",x:540,y:205,touchX:540,touchY:205,touchRect:{x:412,y:138,w:216,h:134},r:40,label:"Quadro de avisos",hitRadius:70,touchRadius:50,hintX:540,hintY:500,approach:{mode:"floor_front",radius:80}},
{id:"officers",type:"character",x:315,y:380,touchX:315,touchY:380,touchRect:{x:214,y:260,w:206,h:245},touchPriority:1,r:60,label:"Dois policiais conversando",hitRadius:90,touchRadius:70,hintX:315,hintY:505,approach:{mode:"floor_front",radius:85}},
{id:"bench",type:"furniture",x:185,y:400,touchX:185,touchY:400,touchRect:{x:62,y:322,w:242,h:140},touchPriority:-1,r:40,label:"Banco da recepção",hitRadius:70,touchRadius:50,hintX:185,hintY:505,approach:{mode:"floor_front",radius:70}}
]},
lodgings:{name:"BLACKMOOR · LAST LIGHT LODGINGS",walk:{x:0,y:486,w:960,h:39},walkablePolygon:[{x:0,y:486},{x:960,y:486},{x:960,y:525},{x:0,y:525}],colliders:[
{id:"desk_footprint",ownerId:"owner",type:"furniture",x:570,y:445,w:510,h:38,blocksMovement:true},
{id:"armchair_footprint",ownerId:"tea",type:"furniture",x:240,y:450,w:145,h:33,blocksMovement:true},
{id:"tea_table_footprint",ownerId:"tea",type:"furniture",x:390,y:452,w:90,h:31,blocksMovement:true}
],objects:[
{id:"owner",type:"character",x:800,y:330,touchX:800,touchY:290,touchRect:{x:750,y:227,w:100,h:112},r:44,label:"Dona da pensão",hitRadius:76,touchRadius:60,hintX:800,hintY:500,approach:{mode:"floor_front",radius:70}},
{id:"register",type:"surface_object",x:765,y:330,touchX:765,touchY:330,touchRect:{x:700,y:310,w:140,h:42},touchPriority:3,r:26,label:"Livro de registro",hitRadius:56,touchRadius:40,hintX:770,hintY:500,approach:{mode:"floor_front",radius:70}},
{id:"tea",type:"furniture",x:360,y:390,touchX:360,touchY:390,touchRect:{x:232,y:295,w:252,h:168},r:38,label:"Poltrona e chá",hitRadius:66,touchRadius:50,hintX:430,hintY:505,approach:{mode:"floor_front",radius:70}}
]},
bar:{name:"BLACKMOOR · THE ANCHOR",walk:{x:0,y:486,w:960,h:39},walkablePolygon:[{x:0,y:486},{x:960,y:486},{x:960,y:525},{x:0,y:525}],colliders:[
{id:"bar_counter_footprint",ownerId:"barOwner",type:"furniture",x:455,y:445,w:505,h:38,blocksMovement:true},
{id:"bar_table_footprint",ownerId:"drunk",type:"furniture",x:160,y:448,w:200,h:35,blocksMovement:true}
],objects:[
{id:"barOwner",type:"character",x:720,y:330,touchX:720,touchY:300,touchRect:{x:674,y:229,w:92,h:108},r:44,label:"Dono do bar",hitRadius:76,touchRadius:60,hintX:720,hintY:500,approach:{mode:"floor_front",radius:70}},
{id:"uvBar",type:"clue",x:560,y:500,touchX:560,touchY:500,touchRect:{x:525,y:465,w:70,h:70},r:26,label:"Rastros no chão do bar",hitRadius:60,touchRadius:40,hintX:560,hintY:500,approach:{mode:"floor_front",radius:55}},
{id:"girl1",type:"character",x:760,y:400,touchX:760,touchY:400,touchRect:{x:724,y:290,w:72,h:218},r:40,label:"Garota do bar",hitRadius:70,touchRadius:55,hintX:760,hintY:505,approach:{mode:"floor_front",radius:60}},
{id:"girl2",type:"character",x:824,y:405,touchX:824,touchY:405,touchRect:{x:788,y:294,w:72,h:218},r:40,label:"Garota do bar",hitRadius:70,touchRadius:55,hintX:824,hintY:510,approach:{mode:"floor_front",radius:60}}
]},
chemist:{name:"BLACKMOOR · A FARMÁCIA",walk:{x:0,y:486,w:960,h:39},walkablePolygon:[{x:0,y:486},{x:960,y:486},{x:960,y:525},{x:0,y:525}],colliders:[
{id:"chemist_counter_footprint",ownerId:"pharmacist",type:"furniture",x:300,y:445,w:660,h:38,blocksMovement:true},
{id:"chemist_drawers_footprint",ownerId:"carboys",type:"furniture",x:120,y:445,w:260,h:38,blocksMovement:true}
],objects:[
{id:"pharmacist",type:"character",x:530,y:330,touchX:530,touchY:280,touchRect:{x:478,y:221,w:104,h:118},r:44,label:"Atendente da farmácia",hitRadius:76,touchRadius:60,hintX:530,hintY:500,approach:{mode:"floor_front",radius:70}},
{id:"carboys",type:"wall_object",x:868,y:162,touchX:868,touchY:162,touchRect:{x:748,y:118,w:240,h:88},r:40,label:"Garrafões coloridos",hitRadius:66,touchRadius:50,hintX:868,hintY:500,approach:{mode:"floor_front",radius:80}}
]},
garden:{name:"A CASA ABANDONADA · JARDIM",walk:{x:0,y:462,w:960,h:63},walkablePolygon:[{x:0,y:462},{x:960,y:462},{x:960,y:525},{x:0,y:525}],colliders:[],objects:[
{id:"gardenGate",type:"place",x:10,y:400,touchX:10,touchY:500,touchRect:{x:-80,y:320,w:180,h:150},r:44,label:"Portão de ferro",hitRadius:70,touchRadius:48,hintX:40,hintY:500,approach:{mode:"nearest_walkable",radius:55}},
{id:"litWindow",type:"wall_object",x:812,y:150,touchRect:{x:785,y:85,w:60,h:135},r:36,label:"Janela acesa",hitRadius:64,hintX:812,hintY:500,approach:{mode:"floor_front",radius:80}},
{id:"gardenTrail",type:"floor_clue",x:430,y:500,touchX:430,touchY:500,touchRect:{x:250,y:462,w:420,h:63},touchPriority:-1,r:42,label:"Rastro arrastado no caminho",hitRadius:80,touchRadius:52,hintX:430,hintY:505,approach:{mode:"nearest_walkable",radius:70}}
]},
finalHall:{name:"A CASA ABANDONADA · HALL",walk:{x:0,y:492,w:960,h:48},walkablePolygon:[{x:0,y:492},{x:960,y:492},{x:960,y:540},{x:0,y:540}],colliders:[
// Footprints até a base visual de cada móvel (mesa ~518, móveis cobertos ~525):
// os pés só pisam na frente deles (corredor frontal y>=534) ou ao lado, nunca sobre.
{id:"finalhall_table_footprint",ownerId:"namesList",type:"furniture",x:115,y:466,w:150,h:45,blocksMovement:true},
{id:"finalhall_stairs_footprint",ownerId:"blockedStairs",type:"furniture",x:330,y:466,w:180,h:34,blocksMovement:true},
{id:"finalhall_covered_footprint",ownerId:"coveredFurniture",type:"furniture",x:605,y:466,w:165,h:52,blocksMovement:true}
],objects:[
{id:"gardenDoorLocked",type:"door",x:50,y:350,touchX:50,touchY:505,touchRect:{x:-10,y:195,w:120,h:315},r:44,label:"Porta para o jardim",hitRadius:70,touchRadius:48,hintX:60,hintY:505,approach:{mode:"nearest_walkable",radius:50,x:60,y:534}},
{id:"namesList",type:"surface_object",x:185,y:405,touchRect:{x:120,y:385,w:135,h:75},touchPriority:2,r:34,label:"Lista de nomes",hitRadius:66,hintX:185,hintY:505,approach:{mode:"floor_front",radius:70,x:185,y:534}},
{id:"blockedStairs",type:"environment",x:480,y:180,touchRect:{x:390,y:20,w:190,h:330},touchPriority:-1,r:48,label:"Escada lacrada",hitRadius:76,hintX:480,hintY:505,approach:{mode:"floor_front",radius:85,x:480,y:514}},
{id:"coveredFurniture",type:"furniture",x:680,y:390,touchRect:{x:605,y:270,w:165,h:215},r:44,label:"Móveis cobertos",hitRadius:72,hintX:680,hintY:505,approach:{mode:"floor_front",radius:75,x:680,y:534}}
]},
library:{name:"A CASA ABANDONADA · BIBLIOTECA",walk:{x:0,y:494,w:960,h:46},walkablePolygon:[{x:0,y:494},{x:960,y:494},{x:960,y:540},{x:0,y:540}],colliders:[
// A mesa desenhada desce até y~535 e o baú até y~515: os colisores vão até a
// base visual, então os pés só pisam no corredor frontal (y>=534, na frente
// da mesa) ou ao lado dos móveis — nunca sobre o pé/pedestal da mesa.
{id:"library_desk_footprint",ownerId:"sectDiary",type:"furniture",x:145,y:466,w:400,h:57,blocksMovement:true},
{id:"library_shelves_footprint",ownerId:"membersRegister",type:"furniture",x:545,y:466,w:415,h:34,blocksMovement:true},
{id:"library_chest_footprint",ownerId:"sectChest",type:"furniture",x:610,y:466,w:200,h:42,blocksMovement:true}
],objects:[
{id:"townMap",type:"wall_object",x:320,y:240,touchRect:{x:170,y:150,w:300,h:180},r:46,label:"Mapa marcado",hitRadius:76,hintX:320,hintY:505,approach:{mode:"floor_front",radius:90,x:320,y:534}},
{id:"sectDiary",type:"surface_object",x:320,y:390,touchRect:{x:235,y:350,w:170,h:62},touchPriority:2,r:34,label:"Diários sobre a mesa",hitRadius:66,hintX:320,hintY:505,approach:{mode:"floor_front",radius:75,x:300,y:534}},
{id:"gestationRegister",type:"surface_object",x:470,y:390,touchRect:{x:412,y:350,w:125,h:62},touchPriority:3,r:32,label:"Registro sobre a mesa",hitRadius:62,hintX:470,hintY:505,approach:{mode:"floor_front",radius:75,x:470,y:534}},
{id:"membersRegister",type:"wall_object",x:750,y:260,touchRect:{x:600,y:90,w:340,h:300},touchPriority:-1,r:48,label:"Estantes e registros",hitRadius:80,hintX:750,hintY:505,approach:{mode:"floor_front",radius:90,x:865,y:512}},
{id:"sectChest",type:"furniture",x:705,y:435,touchRect:{x:610,y:360,w:200,h:145},touchPriority:2,r:44,label:"Baú aberto",hitRadius:76,hintX:705,hintY:510,approach:{mode:"nearest_walkable",radius:80,x:705,y:524}}
]},
basement:{name:"A CASA ABANDONADA · SUBSOLO",walk:{x:0,y:462,w:960,h:63},walkablePolygon:[{x:0,y:462},{x:960,y:462},{x:960,y:525},{x:0,y:525}],colliders:[
{id:"basement_stairs_footprint",ownerId:"basementStairs",type:"furniture",x:0,y:448,w:95,h:38,blocksMovement:true},
{id:"basement_pillar_footprint",ownerId:"ritualPillar",type:"furniture",x:120,y:448,w:205,h:44,blocksMovement:true},
{id:"basement_ritual_footprint",ownerId:"ritualCircle",type:"furniture",x:360,y:440,w:600,h:40,blocksMovement:true}
],objects:[
{id:"basementStairs",type:"door",x:35,y:300,touchX:35,touchY:505,touchRect:{x:-20,y:60,w:115,h:445},touchPriority:1,r:44,label:"Escada para o hall",hitRadius:74,touchRadius:52,hintX:60,hintY:505,approach:{mode:"nearest_walkable",radius:55}},
{id:"ritualPillar",type:"environment",x:228,y:270,touchRect:{x:120,y:0,w:205,h:500},touchPriority:-1,r:52,label:"Pilastra de pedra",hitRadius:84,hintX:228,hintY:510,approach:{mode:"floor_front",radius:90,x:228,y:512}},
{id:"ritualCircle",type:"floor_clue",x:605,y:455,touchX:605,touchY:500,touchRect:{x:405,y:420,w:400,h:80},touchPriority:-1,r:52,label:"Círculo do ritual",hitRadius:88,touchRadius:60,hintX:605,hintY:505,approach:{mode:"nearest_walkable",radius:80}},
{id:"ritualChain1",type:"environment",x:400,y:230,touchRect:{x:364,y:0,w:72,h:460},touchPriority:2,r:40,label:"Mulher nas correntes",hitRadius:70,hintX:400,hintY:505,approach:{mode:"floor_front",radius:90,x:400,y:510}},
{id:"ritualChain2",type:"environment",x:472,y:230,touchRect:{x:436,y:0,w:72,h:460},touchPriority:2,r:40,label:"Mulher nas correntes",hitRadius:70,hintX:472,hintY:505,approach:{mode:"floor_front",radius:90,x:472,y:510}},
{id:"ritualChain3",type:"environment",x:544,y:230,touchRect:{x:508,y:0,w:72,h:460},touchPriority:2,r:40,label:"Mulher nas correntes",hitRadius:70,hintX:544,hintY:505,approach:{mode:"floor_front",radius:90,x:544,y:510}},
{id:"ritualChain4",type:"environment",x:616,y:230,touchRect:{x:580,y:0,w:72,h:460},touchPriority:2,r:40,label:"Mulher nas correntes",hitRadius:70,hintX:616,hintY:505,approach:{mode:"floor_front",radius:90,x:616,y:510}},
{id:"ritualChain5",type:"environment",x:688,y:230,touchRect:{x:652,y:0,w:72,h:460},touchPriority:2,r:40,label:"Mulher nas correntes",hitRadius:70,hintX:688,hintY:505,approach:{mode:"floor_front",radius:90,x:688,y:510}},
{id:"portalGlow",type:"environment",x:950,y:270,touchRect:{x:882,y:130,w:110,h:280},r:44,label:"Fenda roxa na parede",hitRadius:76,hintX:950,hintY:505,approach:{mode:"floor_front",radius:80,x:930,y:522}}
]}

};

// Portais de cômodo: a área de ativação cobre a abertura visual da porta e sua soleira.
// Assim, a transição não depende de acertar um hotspot minúsculo no centro da parede.
const ROOM_PORTALS={
 // Portal = a porta desenhada (nem um palmo a mais): tocar na mesa, no
 // balcão ou na parede ao lado nunca troca de cômodo. doorX/doorY é o
 // ponto do piso em frente à porta para onde ele caminha antes do fade.
 // edge: saídas pela borda da rua, que acompanham a largura da tela.
 living:[{id:"living_to_hall",x:730,y:287,w:118,h:253,to:"hall",doorX:789,doorY:520}],
 hall:[
  {id:"hall_to_living",x:68,y:270,w:128,h:270,to:"living",doorX:132,doorY:520},
  {id:"hall_to_kitchen",x:418,y:270,w:124,h:270,to:"kitchen",doorX:480,doorY:520},
  {id:"hall_to_bedroom",x:764,y:270,w:128,h:270,to:"bedroom",doorX:828,doorY:520}
 ],
 kitchen:[{id:"kitchen_to_hall",x:0,y:280,w:72,h:260,to:"hall",doorX:20,doorY:505}],
 bedroom:[{id:"bedroom_to_hall",x:-24,y:287,w:118,h:253,to:"hall",doorX:35,doorY:520}],
 street1:[
  {id:"street1_home",x:0,y:200,w:104,h:340,to:"living",doorX:40,doorY:478,edge:"left"},
  {id:"street1_to_street2",x:856,y:200,w:104,h:340,to:"street2",doorX:920,doorY:478,edge:"right"}
 ],
 street2:[{id:"street2_to_street1",x:0,y:200,w:104,h:340,to:"street1",doorX:40,doorY:508,edge:"left"}],
 police:[{id:"police_to_street1",x:0,y:85,w:72,h:455,to:"street1",doorX:25,doorY:505}],
 lodgings:[{id:"lodgings_to_street1",x:0,y:85,w:72,h:455,to:"street1",doorX:25,doorY:505}],
 bar:[{id:"bar_to_street2",x:0,y:85,w:72,h:455,to:"street2",doorX:25,doorY:505}],
 chemist:[{id:"chemist_to_street2",x:0,y:85,w:72,h:455,to:"street2",doorX:25,doorY:505}],
 garden:[{id:"garden_to_finalHall",x:640,y:265,w:72,h:240,to:"finalHall",doorX:675,doorY:500}],
 finalHall:[
  {id:"finalHall_to_library",x:750,y:195,w:125,h:330,to:"library",doorX:812,doorY:505},
  {id:"finalHall_to_basement",x:888,y:195,w:72,h:340,to:"basement",doorX:930,doorY:505}
 ],
 library:[{id:"library_to_finalHall",x:0,y:170,w:72,h:355,to:"finalHall",doorX:20,doorY:505}],
 basement:[{id:"basement_to_finalHall",x:0,y:60,w:72,h:465,to:"finalHall",doorX:35,doorY:505}]
};
function portalAt(x,y){
 return (ROOM_PORTALS[state.room]||[]).filter(p=>!(p.id==="hall_to_kitchen"&&hasSlept()&&!state.story.soundChecked)).find(p=>{
  // Saída pela borda da rua (voltar para casa / trocar de trecho): faixa
  // larga em coordenadas do jogo, da margem até ~104px da composição,
  // em qualquer largura de tela e incluindo a calçada — tocar à esquerda
  // na calçada ou nos prédios da esquina sempre volta. Objetos são
  // checados antes do portal, então porta nenhuma é roubada por ele.
  const x0=p.edge==="left"?-VIEW_OFF:(p.edge==="right"?W-72:p.x);
  const x1=p.edge==="left"?72:(p.edge==="right"?W+VIEW_OFF:p.x+p.w);
  return x>=x0&&x<=x1&&y>=p.y&&y<=p.y+p.h;
 })||null;
}
// Cada hotspot conserva seus metadados no próprio registro; o padrão de aproximação é calculado por categoria.
const OBJECT_DEFINITIONS={
 detective:{kind:"character",properties:{role:"protagonist",age:32,occupation:"detetive particular",movement:"tap-to-walk",collisionAnchor:"feet"},flags:{controlled:true}},
 wife:{kind:"character",properties:{role:"wife",occupation:"professora",presence:"living-room-until-disappearance",dialogue:"wife-dialogue"},flags:{introduced:false,spokenTo:false,disappearanceObserved:false},triggers:{onInteract:"talkToWife"}},
 fire:{kind:"environment",properties:{role:"fireplace",heatSource:true,inspectable:true,collision:"wall-attached-full-footprint"},flags:{inspected:false},colliderIds:["fireplace_footprint"],triggers:{onInteract:"inspectFire"}},
 dinner:{kind:"furniture",properties:{role:"dining-table",usable:true,blocksMovement:true,interaction:"meal"},flags:{mealStarted:false,mealCompleted:false},triggers:{onInteract:"startDinner"},colliderIds:["dining_table_footprint","dining_table_far_leg"]},
 hallDoor:{kind:"portal",properties:{connects:["living","hall"],oneWay:false,activation:"wide-doorway-zone"},flags:{used:false}},
 livingDoor:{kind:"portal",properties:{connects:["hall","living"],oneWay:false,activation:"wide-doorway-zone"},flags:{used:false}},
 bedroomDoor:{kind:"portal",properties:{connects:["hall","bedroom"],oneWay:false,activation:"wide-doorway-zone"},flags:{used:false}},
 bedroomHall:{kind:"portal",properties:{connects:["bedroom","hall"],oneWay:false,activation:"wide-doorway-zone"},flags:{used:false}},
 portrait:{kind:"wall-object",properties:{inspectable:true,location:"living-wall"},flags:{inspected:false}},
 photoSummer:{kind:"wall-object",properties:{inspectable:true,location:"living-wall",memoryObject:true},flags:{inspected:false}},
 schoolwork:{kind:"surface-object",properties:{inspectable:true,ownerId:"wife",narrativeRole:"teacher-work"},flags:{inspected:false}},
 letter:{kind:"surface-object",properties:{inspectable:true,location:"sideboard"},flags:{inspected:false}},
 drawing:{kind:"surface-object",properties:{inspectable:true,location:"sideboard",narrativeRole:"student-drawing-clue"},flags:{inspected:false}},
 photoFactory:{kind:"wall-object",properties:{inspectable:true,memoryObject:true},flags:{inspected:false}},
 clock:{kind:"wall-object",properties:{inspectable:true,mechanical:true},flags:{inspected:false}},
 noise:{kind:"clue",properties:{narrativeTrigger:true,requiresStage:"noise"},flags:{investigated:false}},
 window:{kind:"wall-object",properties:{inspectable:true,clueSource:true},flags:{inspected:false}},
 trace:{kind:"clue",properties:{inspectable:true,clueType:"salt-water"},flags:{collected:false}},
 symbol:{kind:"clue",properties:{inspectable:true,clueType:"fallen-book"},flags:{collected:false}},
 bedroomPainting:{kind:"wall-object",properties:{inspectable:true},flags:{inspected:false}},
 dresser:{kind:"furniture",properties:{inspectable:true,blocksMovement:true},flags:{inspected:false},colliderIds:["dresser_collision"]},
 bedsideTable:{kind:"furniture",properties:{inspectable:true,blocksMovement:true},flags:{inspected:false},colliderIds:["bedside_collision"]},
 wardrobe:{kind:"furniture",properties:{inspectable:true,blocksMovement:true},flags:{inspected:false},colliderIds:["wardrobe_collision"]},
 living_armchair:{kind:"furniture",properties:{inspectable:true,blocksMovement:true,depthSorting:"y-axis"},flags:{inspected:false},colliderIds:["armchair_footprint"]},
 bookcase:{kind:"furniture",properties:{inspectable:true,blocksMovement:true},flags:{inspected:false},colliderIds:["bookcase_footprint"]},
 bed:{kind:"furniture",properties:{usable:true,blocksMovement:true,interaction:"sleep",depthSorting:"y-axis"},flags:{used:false},triggers:{onInteract:"startNight"},colliderIds:["bed_collision"]}
};
Object.values(rooms).forEach(room=>room.objects.forEach(o=>{
 const def=OBJECT_DEFINITIONS[o.id]||{};
 o.kind=def.kind||o.type;
 o.properties={...(def.properties||{}),...(o.properties||{})};
 o.flags={...(def.flags||{}),...(state.objectFlags[o.id]||{}),...(o.flags||{})};
 o.triggers={...(def.triggers||{}),...(o.triggers||{})};
 o.colliderIds=def.colliderIds||o.colliderIds||[];
 o.interactive=o.interactive!==false;
 o.blocksMovement=!!o.blocksMovement;
 o.approach=o.approach||{mode:o.type==="wall_object"?"floor_front":"nearest_walkable",radius:Math.max(64,o.r+30)};
}));

function setEntityFlag(id,flag,value=true){
 if(id==="detective"){
  state.player.entity.flags[flag]=value;
  save();return value;
 }
 const live=Object.values(rooms).flatMap(room=>room.objects).find(o=>o.id===id);
 if(live){live.flags=live.flags||{};live.flags[flag]=value;}
 state.objectFlags[id]={...(state.objectFlags[id]||{}),[flag]:value};
 save();return value;
}
function getEntityFlag(id,flag){
 if(id==="detective")return !!state.player.entity.flags[flag];
 const live=Object.values(rooms).flatMap(room=>room.objects).find(o=>o.id===id);
 return !!(state.objectFlags[id]?.[flag]??live?.flags?.[flag]);
}
// Caderno: dedupe é por id (ou título+texto exatos), nunca só pelo título —
// duas entradas distintas com o mesmo título ganham sufixo e nenhuma se perde.
function journalId(title,text){
 let h=0;const s=title+"\n"+text;
 for(let i=0;i<s.length;i++)h=((h<<5)-h+s.charCodeAt(i))|0;
 return "j"+(h>>>0).toString(36);
}
function addJournal(title,text,image=null,id=null,opts={}){
 const entryId=id||journalId(title,text);
 if(state.journal.some(x=>x.id===entryId||(x.title===title&&x.text===text)))return false;
 let shownTitle=title,n=2;
 while(state.journal.some(x=>x.title===shownTitle))shownTitle=title+" ("+(n++)+")";
 state.journal.push({id:entryId,title:shownTitle,text,image:image||null});
 if(!opts.silent){showToast("ANOTAÇÃO ADICIONADA AO CADERNO");save()}
 return true;
}
function addItem(name,description,image=null,opts={}){
 if(state.inventory.some(x=>x.name===name&&x.description===description))return false;
 let shownName=name,n=2;
 while(state.inventory.some(x=>x.name===shownName))shownName=name+" ("+(n++)+")";
 state.inventory.push({name:shownName,description,image:image||null});
 if(!opts.silent)save();
 return true;
}
// Relógio monotônico: um heading mais cedo nunca sobrescreve um mais tarde.
// force só para load/reset/prévia, que reconstroem a cena do zero.
function setClock(text,force=false){
 const rank=Object.entries(CLOCK_RANKS).find(([label])=>text.includes(label))?.[1];
 if(rank!==undefined){
  if(!force&&rank<(state.story.clockRank||0))return false;
  state.story.clockRank=rank;
 }
 document.querySelector(".chapter-kicker").textContent=text;
 return true;
}
function showToast(message){
 // Toast durante diálogo espera o diálogo acabar (a recompensa já foi
 // entregue no início; o aviso é que continua no fim, como antes).
 if(state.dialogue){state.pendingToast=message;return}
 const el=$("toast");el.textContent=message;el.classList.add("visible");
 clearTimeout(state.toastTimer);
 state.toastTimer=setTimeout(()=>el.classList.remove("visible"),Math.min(5200,2200+message.length*45));
}
function stopPlayer(){const p=state.player;p.path=[];p.moving=false;p.cutsceneMoving=false;p.idleTime=0;state.pendingObject=null;state.pendingRoom=null;state.pendingRoomTarget=null}
function say(speaker,text){
 // say() solto durante um diálogo entra na fila, nunca sobrescreve a
 // sequência atual (queue/onClose dela sobrevivem).
 if(state.dialogue){state.pendingSequences.push({lines:[[speaker,text]],onComplete:null});return}
 state.dialogue={speaker,text};$("speaker").textContent=speaker.toUpperCase();$("dialogue-text").textContent=text;$("dialogue").classList.remove("hidden")}
// Recompensa atômica: flag/item/caderno do onComplete são entregues no
// INÍCIO do diálogo, não no fim — fechar a aba no meio não perde nada.
// Só transições de cômodo e o fim de passo de cutscene usam {defer:true};
// esses casos são retomáveis (tocar de novo / a cena pendente redispara).
function sequence(lines,onComplete=null,opts={}){
 if(!lines||!lines.length){if(onComplete)onComplete();return}
 stopPlayer(); // diálogo aberto = Luke parado (nada de andar atrás do texto)
 if(state.dialogue){
  state.pendingSequences.push({lines,onComplete:opts.defer?onComplete:null,image:opts.image||null});
  if(onComplete&&!opts.defer)onComplete();
  return;
 }
 state.dialogueQueue=lines.slice(1);
 state.dialogueOnClose=opts.defer?onComplete:null;
 if(opts.image)showDialogueImage(opts.image);
 say(lines[0][0],lines[0][1]);
 if(onComplete&&!opts.defer)onComplete();
}
function showDialogueImage(src){const img=$("dialogue-image");img.src=src;img.classList.remove("hidden")}
function closeDialogue(){
 if(typeof noteActivity==="function")noteActivity();
 if(state.dialogueQueue.length){const line=state.dialogueQueue.shift();say(line[0],line[1]);return}
 state.dialogue=null;$("dialogue").classList.add("hidden");$("dialogue-image").classList.add("hidden");
 const done=state.dialogueOnClose;state.dialogueOnClose=null;
 if(done)done();
 if(!state.dialogue&&state.pendingSequences.length){
  const next=state.pendingSequences.shift();
  state.dialogueQueue=next.lines.slice(1);state.dialogueOnClose=next.onComplete;
  if(next.image)showDialogueImage(next.image);
  say(next.lines[0][0],next.lines[0][1]);
  return;
 }
 if(!state.dialogue&&state.pendingToast){const toast=state.pendingToast;state.pendingToast=null;showToast(toast)}
}
$("dialogue-next").addEventListener("click",closeDialogue);
$("dialogue").addEventListener("click",e=>{if(e.target.id!=="dialogue-next")closeDialogue()});

function openPanel(name){
 // Painel nunca abre durante diálogo/cutscene (nem com cena pendente atrás).
 if(state.dialogue||state.cutscene||state.pendingSequences.length||state.fade>0.05)return;
 stopPlayer(); // painel aberto não deixa caminhada pendente disparar atrás
 state.panel=name;
 const panel=$("panel"),title=$("panel-title"),content=$("panel-content");
 title.textContent=name==="journal"?"Caderno":name==="inventory"?"Bolso":"Menu";
 if(name==="journal"){
  // O símbolo do atendente fica desenhado na capa: aparece no painel do
  // caderno (não é o manual da estante, que é um livro impresso).
  const symbolMark=state.story.symbolDrawn?'<div class="panel-entry" style="text-align:center"><img src="assets/paranormal/sign-branch.png?v=20261221p21" alt="Símbolo desenhado na capa do caderno" style="width:64px;height:auto;filter:drop-shadow(0 0 6px rgba(220,180,90,.45))"><p style="margin:2px 0 0">Desenhado na capa, com tinta escura.</p></div>':"";
  const symbolOption=(state.room==="basement"&&state.story.symbolDrawn&&state.final.phase==="hidden")?'<div class="panel-entry" style="text-align:center"><p style="margin:0 0 8px">O símbolo na capa está quente sob os dedos.</p><button id="use-symbol" class="text-button" style="position:static;padding:10px 16px">USAR O SÍMBOLO PARA PARAR O RITUAL</button></div>':"";
  content.innerHTML=symbolMark+symbolOption+(state.journal.length?state.journal.map(e=>entry(e.title,e.text,e.image)).join(""):'<p class="panel-copy">O caderno ainda está vazio. Observe a casa e registre o que considerar importante.</p>');
  const useBtn=content.querySelector("#use-symbol");if(useBtn)useBtn.onclick=()=>{closePanel();useNotebookSymbol()};
 }
 if(name==="inventory"){
  const finalActions=state.room==="basement"&&state.final.phase==="hidden"?'<div class="panel-entry" style="text-align:center">'
   +(state.story.hasDynamite&&!state.story.dynamitePlanted?'<button id="plant-dynamite" class="text-button" style="position:static;padding:10px 14px;margin:2px">PLANTAR A DINAMITE NA PILASTRA</button>':"")
   +(state.story.hasSmokeBomb?'<button id="throw-smoke" class="text-button" style="position:static;padding:10px 14px;margin:2px">JOGAR A BOMBA DE FUMAÇA NO RITUAL</button>':"")
   +'</div>':"";
  content.innerHTML=finalActions+(state.inventory.length?state.inventory.map(e=>entry(e.name,e.description,e.image)).join(""):'<p class="panel-copy">O bolso está vazio.</p>');
  const plantBtn=content.querySelector("#plant-dynamite");if(plantBtn)plantBtn.onclick=()=>{closePanel();plantDynamite()};
  const smokeBtn=content.querySelector("#throw-smoke");if(smokeBtn)smokeBtn.onclick=()=>{closePanel();throwSmokeBomb()};
 }
 if(name==="menu"){
  const seenEndings=["A","B","C","D"].filter(k=>state.story["ending"+k+"Seen"]);
  const endingBlock=(state.story.endingDone||seenEndings.length)?'<div class="panel-entry"><strong>A noite terminou</strong><p>Finais já vistos: '+(seenEndings.length?seenEndings.join(", "):"—")+'.'+(state.story.endingDone?' Voltar ao portão restaura as 5h, antes de entrar na casa, para tentar outro caminho sem rejogar a noite inteira.</p><button id="return-gate" class="text-button" style="position:static;padding:8px 0">VOLTAR AO PORTÃO · 5H DA MANHÃ</button>':'</p>')+'</div>':"";
  if(state.preview){
   // Prévia: nada salva e o reset só reinicia a prévia em memória —
   // o save real fica intacto.
   content.innerHTML=endingBlock+'<p class="panel-copy">PRÉVIA — esta sessão não salva nada e não apaga o seu progresso salvo.</p><div class="panel-entry"><button id="reset-game" class="text-button" style="position:static;padding:8px 0;color:#c88f7d">REINICIAR A PRÉVIA</button></div>';
   content.querySelector("#reset-game").onclick=()=>{if(confirm("Reiniciar só a prévia? O progresso salvo não é apagado."))resetPrologue()};
  }else{
   content.innerHTML=endingBlock+'<p class="panel-copy">O progresso e as descobertas são salvos neste aparelho.</p><div class="panel-entry"><button id="save-now" class="text-button" style="position:static;padding:8px 0">SALVAR AGORA</button></div><div class="panel-entry"><button id="main-menu-btn" class="text-button" style="position:static;padding:8px 0">MENU PRINCIPAL</button></div><div class="panel-entry"><button id="reset-game" class="text-button" style="position:static;padding:8px 0;color:#c88f7d">RECOMEÇAR A NOITE</button></div>';
   content.querySelector("#save-now").onclick=()=>showToast(save()?"PROGRESSO SALVO":"NÃO DÁ PARA SALVAR AGORA — TERMINE A CENA PRIMEIRO");
   content.querySelector("#main-menu-btn").onclick=()=>returnToMainMenu();
   content.querySelector("#reset-game").onclick=()=>{if(confirm("Recomeçar a noite e apagar o progresso salvo?"))resetPrologue()};
  }
  const gateBtn=content.querySelector("#return-gate");if(gateBtn)gateBtn.onclick=()=>{closePanel();returnToGate()};
 }
 panel.classList.remove("hidden");
 if(name==="journal"&&!content.querySelector("#use-symbol"))requestAnimationFrame(()=>{content.scrollTop=content.scrollHeight});
}
function entry(t,d,img){return '<div class="panel-entry"><strong>'+escapeHTML(t)+'</strong>'+(img?'<img class="panel-image" src="'+img+'" alt="">':'')+'<p>'+escapeHTML(d)+'</p></div>'}
function escapeHTML(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function closePanel(){state.panel=null;$("panel").classList.add("hidden")}
$("panel-close").addEventListener("click",closePanel);
document.querySelectorAll(".hud-button[data-panel]").forEach(b=>b.addEventListener("click",()=>{
 const n=b.dataset.panel;if(state.panel===n)closePanel();else{closePanel();openPanel(n)}
}));
// Tela cheia: no Android/PC usa a API de fullscreen; no iPhone o Safari não permite
// fullscreen de elemento — lá, vale adicionar à tela de início para abrir sem o navegador.
$("fullscreen-button").addEventListener("click",()=>{
 const shell=$("game-shell");
 if(document.fullscreenElement){document.exitFullscreen();return}
 const req=shell.requestFullscreen||shell.webkitRequestFullscreen;
 if(req){Promise.resolve(req.call(shell)).catch(()=>showToast("ESTE NAVEGADOR NÃO PERMITE TELA CHEIA"));return}
 if(/iPhone|iPad/.test(navigator.userAgent))showToast("NO IPHONE: ADICIONE À TELA DE INÍCIO PARA TELA CHEIA");
 else showToast("ESTE NAVEGADOR NÃO PERMITE TELA CHEIA");
});
document.addEventListener("fullscreenchange",()=>setTimeout(fitScreen,200));

// O ponto de referência do personagem é o centro dos pés. A área caminhável é um polígono independente da arte.
function pointInPolygon(x,y,polygon){
 let inside=false;
 for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
  const a=polygon[i],b=polygon[j];
  const crosses=((a.y>y)!==(b.y>y))&&(x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x);
  if(crosses)inside=!inside;
 }
 return inside;
}
function insideWalk(x,y){
 const room=rooms[state.room],a=room.walk;
 if(y<a.y+4||y>a.y+a.h-4)return false;
 // Em telas largas a área jogável continua pelas margens laterais.
 if(x<a.x+4-VIEW_OFF||x>a.x+a.w-4+VIEW_OFF)return false;
 if(x<a.x||x>a.x+a.w)return true;
 return !room.walkablePolygon||pointInPolygon(x,y,room.walkablePolygon);
}
// Flag do detetive: só depois de dormir o ruído existe para investigar e o quarto muda.
function hasSlept(){return state.story.slept||state.player.entity.flags.slept}
// A esposa só fala nos objetos da sala enquanto está nela: antes do jantar.
// Depois ela está no quarto — e, após o desaparecimento, não pode responder.
function wifeInLivingRoom(){return !state.story.dinnerDone&&!hasSlept()&&!state.story.disappearanceSeen}
// Informação é poder: ele só relata a pista que de fato inspecionou.
function clueReport(){
 const st=state.story,parts=[];
 if(st.windowChecked)parts.push("a janela estava aberta um palmo, sem sinal de arrombamento");
 if(st.traceChecked)parts.push("havia água salgada no assoalho");
 if(st.symbolChecked)parts.push("havia um símbolo úmido marcado na parede");
 return parts;
}
function clueSentence(){
 const parts=clueReport();
 if(!parts.length)return "Ela sumiu da cama enquanto eu investigava um ruído no corredor. Não havia sinal de entrada forçada.";
 const joined=parts.length===1?parts[0]:parts.slice(0,-1).join(", ")+" e "+parts[parts.length-1];
 return "Quando voltei ao quarto, ela tinha sumido: "+joined+".";
}
function clueEcho(){
 const st=state.story,parts=[];
 if(st.windowChecked)parts.push("Janela aberta");
 if(st.traceChecked)parts.push("água salgada");
 if(st.symbolChecked)parts.push("um símbolo");
 return parts.length?parts.join(", ")+"." : "Sumiu da cama, é isso?";
}
function clockHour(){return ["8 da noite","10 da noite","2h da manhã","2h30 da manhã","3h da manhã","4h da manhã","5h da manhã","7h da manhã"][state.story.clockRank||0]||"de madrugada"}
function lateFirstLine(kind){
 const st=state.story;
 if(st.afterFaint)return kind==="girl"?["UMA GAROTA",clockHour().replace(/^./,c=>c.toUpperCase())+" e um homem pálido entrando no bar. Isso nunca é boa notícia."]:kind==="barOwner"?["DONO DO BAR","A esta hora, com essa cara? O senhor não veio beber."]:kind==="owner"?["DONA DA PENSÃO","Meu Deus, senhor... são "+clockHour()+" e o senhor está branco como papel. Sente-se."]:["MARIDO","O senhor também está procurando? A esta hora? Então... então aconteceu com o senhor também."];
 if(st.blackLight)return kind==="girl"?["UMA GAROTA","Três da manhã, casaco bom e cara de quem perdeu alguma coisa."]:kind==="barOwner"?["DONO DO BAR","Três da manhã. Se veio beber, seja rápido."]:kind==="owner"?["DONA DA PENSÃO","Três da manhã, senhor... o senhor viu o pobre homem lá fora?"]:["MARIDO","Desculpe, eu... o senhor está procurando alguém também? A esta hora?"];
 return null;
}
// Presença coerente com a história: cada objeto só existe no momento em que a narrativa o coloca em cena.
function objectInScene(o){
 if(o.id==="noise")return hasSlept()&&!state.story.soundChecked;
 if(o.id==="wife")return !hasSlept()&&!state.story.disappearanceSeen&&!state.story.dinnerDone;
 if(o.id==="trace"||o.id==="symbol"||o.id==="wetTrail")return state.story.disappearanceSeen;
 if(o.id==="drawing")return !state.story.drawingCollected;
 if(o.id==="baton")return !state.story.blackLight;
 if(o.id==="attendant")return !state.story.afterFaint;
 if(o.id==="officers")return !!state.story.afterFaint;
 if(o.id==="uvBedroom")return !!state.story.afterFaint; // sem anel jogável: o quarto é cutscene; depois, só o pensamento
 if(o.id.startsWith("uv"))return !!state.story.blackLight&&state.story.disappearanceSeen;
 return true;
}
// NPCs ocupam o próprio espaço: ninguém é atravessável. O bloqueio é só
// nos pés (base-16..base+6), então sempre sobra passagem na frente dele
// (mais perto da câmera) ou ao lado — nunca uma barreira na faixa inteira.
const NPC_FOOTPRINTS={
 police:()=>state.story.afterFaint?[[262,503],[368,503]]:[],
 bar:()=>[[332,470],[760,508,-8],[824,512,-8]], // bêbado sentado; garotas bloqueiam atrás, passagem na frente
 street1:()=>[[225,478,-2],[485,478,-2],[905,478,-2]], // postes da rua
 street2:()=>[[198,508,-2],[225,508,-2],[475,508,-2],[835,508,-2]] // fumante e postes: na rua a passagem é na frente, nunca atrás
};
function blocked(x,y){
 // A esposa ocupa o próprio espaço na sala: dá para circundá-la, mas não atravessá-la.
 if(state.room==="living"&&!state.story.dinnerDone&&!hasSlept()&&Math.abs(x-480)<16&&y>494&&y<520)return true;
 if(state.room==="street1"&&!state.final.cityTaken&&!state.story.endingDone&&Math.abs(x-state.husband.x)<16&&y>462&&y<486)return true; // epílogo D: rua vazia, ele corre até o fim sem travar no marido invisível
 const feet=(NPC_FOOTPRINTS[state.room]?.()||[]);
 if(feet.some(([nx,base,front=6])=>Math.abs(x-nx)<20&&y>base-16&&y<base+front))return true;
 return rooms[state.room].colliders.some(o=>o.blocksMovement&&
  x>o.x-14&&x<o.x+o.w+14&&y>o.y-11&&y<o.y+o.h+8);
}
function walkable(x,y){return x>=-VIEW_OFF+10&&x<=W+VIEW_OFF-10&&y>=10&&y<=H-4&&insideWalk(x,y)&&!blocked(x,y)}
function clampToWalkable(x,y){
 const room=rooms[state.room],a=room.walk;
 let px=Math.max(a.x+12-VIEW_OFF,Math.min(a.x+a.w-12+VIEW_OFF,x));
 let py=Math.max(a.y+12,Math.min(a.y+a.h-12,y));
 if(walkable(px,py))return{x:px,y:py};
 for(let radius=1;radius<18;radius++){
  for(let dy=-radius;dy<=radius;dy++)for(let dx=-radius;dx<=radius;dx++){
   const nx=px+dx*CELL,ny=py+dy*CELL;
   if(walkable(nx,ny))return{x:nx,y:ny};
  }
 }
 return{x:480,y:515};
}
function cell(x,y){return{x:Math.max(0,Math.min(GRID_W-1,Math.floor((x-GRID_X0)/CELL))),y:Math.max(0,Math.min(GRID_H-1,Math.floor(y/CELL)))}}
function center(c){return{x:GRID_X0+c.x*CELL+CELL/2,y:c.y*CELL+CELL/2}}
function findPath(sx,sy,ex,ey){
 const start=cell(sx,sy),goal=cell(ex,ey),key=c=>c.x+","+c.y;
 const nearest=c=>{
  if(walkable(center(c).x,center(c).y))return c;
  for(let r=1;r<9;r++)for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++){
   const n={x:c.x+x,y:c.y+y};
   if(n.x>=0&&n.x<GRID_W&&n.y>=0&&n.y<GRID_H&&walkable(center(n).x,center(n).y))return n;
  }
  return start;
 };
 const s=nearest(start),g=nearest(goal),open=[s],came=new Map(),gScore=new Map([[key(s),0]]),fScore=new Map([[key(s),Math.hypot(s.x-g.x,s.y-g.y)]]),closed=new Set();
 while(open.length){
  open.sort((a,b)=>(fScore.get(key(a))??1e9)-(fScore.get(key(b))??1e9));
  const cur=open.shift(),ck=key(cur);
  if(ck===key(g)){
   const out=[cur];let k=ck;
   while(came.has(k)){const p=came.get(k);out.unshift(p);k=key(p)}
   return out.slice(1).map(center);
  }
  closed.add(ck);
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
   const n={x:cur.x+dx,y:cur.y+dy},nk=key(n);
   if(n.x<0||n.x>=GRID_W||n.y<0||n.y>=GRID_H||closed.has(nk))continue;
   const p=center(n);if(!walkable(p.x,p.y))continue;
   if(dx&&dy){
    const sideA=center({x:cur.x+dx,y:cur.y}),sideB=center({x:cur.x,y:cur.y+dy});
    if(!walkable(sideA.x,sideA.y)||!walkable(sideB.x,sideB.y))continue;
   }
   const tentative=(gScore.get(ck)??1e9)+(dx&&dy?1.414:1);
   if(tentative<(gScore.get(nk)??1e9)){
    came.set(nk,cur);gScore.set(nk,tentative);fScore.set(nk,tentative+Math.hypot(n.x-g.x,n.y-g.y));
    if(!open.some(q=>key(q)===nk))open.push(n);
   }
  }
 }
 return [];
}
function approachPoint(o){
 // Ponto explícito no piso (móveis de primeiro plano da casa abandonada):
 // ele para na frente/ao lado do móvel, nunca sobre o footprint desenhado.
 if(o.approach?.x!=null&&o.approach?.y!=null&&walkable(o.approach.x,o.approach.y)){
  const route=findPath(state.player.x,state.player.y,o.approach.x,o.approach.y);
  if(route.length||Math.hypot(o.approach.x-state.player.x,o.approach.y-state.player.y)<=34)
   return{x:o.approach.x,y:o.approach.y,route};
 }
 // Objetos de parede usam um ponto de aproximação no piso, nunca a coordenada visual do objeto:
 // a âncora é o topo do piso, não a altura do objeto na parede.
 const floor=rooms[state.room].walk;
 const radius=o.approach?.radius??Math.max(64,o.r+30);
 const anchorY=Math.max(floor.y+floor.h-14,o.y);
 const candidates=[];
 for(let i=0;i<32;i++){
  const a=i*Math.PI/16;
  const x=Math.max(floor.x+18-VIEW_OFF,Math.min(floor.x+floor.w-18+VIEW_OFF,o.x+Math.cos(a)*radius));
  const y=Math.max(floor.y+12,Math.min(floor.y+floor.h-12,anchorY+Math.sin(a)*radius));
  if(!walkable(x,y))continue;
  const route=findPath(state.player.x,state.player.y,x,y);
  const distance=Math.hypot(x-state.player.x,y-state.player.y);
  if(!route.length&&distance>34)continue;
  candidates.push({x,y,route,cost:route.length+distance/100+Math.abs(x-o.x)/28+(y<floor.y+floor.h-18?2.5:0)});
 }
 candidates.sort((a,b)=>a.cost-b.cost);
 if(candidates.length)return candidates[0];
 // Último recurso: varrer a faixa de piso em busca da célula caminhável mais próxima do objeto.
 for(let py=floor.y+12;py<=floor.y+floor.h-12;py+=CELL){
  for(let dx=0;dx<=40;dx++){
   for(const px of [o.x+dx*CELL,o.x-dx*CELL]){
    if(px<floor.x+5-VIEW_OFF||px>floor.x+floor.w-5+VIEW_OFF)continue;
    if(walkable(px,py)){
     const route=findPath(state.player.x,state.player.y,px,py);
     if(route.length||Math.hypot(px-state.player.x,py-state.player.y)<=34)return{x:px,y:py,route};
    }
   }
  }
 }
 return null;
}
function moveTo(x,y,pending=null,pendingRoom=null){
 const room=rooms[state.room],floor=room.walk;
 // Toques na parede não viram caminhadas forçadas até o rodapé: o jogador precisa tocar no piso.
 if(y<floor.y-16)return;
 let tx=Math.max(floor.x+5-VIEW_OFF,Math.min(floor.x+floor.w-5+VIEW_OFF,x));
 let ty=Math.max(floor.y+5,Math.min(floor.y+floor.h-5,y));
 if(!walkable(tx,ty)){
  // Toque em móvel/parede não aterrissa longe nem do outro lado do
  // colisor: só aceita ponto caminhável bem perto do toque.
  let best=null,bestD=1e9;
  for(let dy=-36;dy<=36;dy+=6)for(let dx=-36;dx<=36;dx+=6){
   const nx=tx+dx,ny=ty+dy,d=Math.hypot(dx,dy);
   if(d<bestD&&walkable(nx,ny)){best={x:nx,y:ny};bestD=d}
  }
  if(!best){if(!pending&&!pendingRoom)showToast("CAMINHO BLOQUEADO");return}
  tx=best.x;ty=best.y;
 }
 const p=state.player;let route=findPath(p.x,p.y,tx,ty);
 if(!route.length&&Math.hypot(p.x-tx,p.y-ty)>18){
  // Rota direta falhou (bloqueio dinâmico, ex.: marido no caminho):
  // tenta via meio da faixa antes de desistir — voltar para casa ou
  // trocar de trecho nunca pode depender de um caminho perfeito.
  const midX=Math.max(floor.x+40,Math.min(floor.x+floor.w-40,(p.x+tx)/2)),midY=floor.y+floor.h-6;
  const legA=findPath(p.x,p.y,midX,midY),legB=findPath(midX,midY,tx,ty);
  if(legA.length&&legB.length)route=legA.concat(legB);
 }
 if(!route.length&&Math.hypot(p.x-tx,p.y-ty)>18){
  // Porta sem rota NÃO teleporta: ele precisa caminhar até ela.
  state.pendingObject=null;state.pendingRoom=null;state.pendingRoomTarget=null;
  showToast("CAMINHO BLOQUEADO");return}
 p.path=route;p.moving=p.path.length>0;state.pendingObject=pending;state.pendingRoom=pendingRoom;
 state.pendingRoomTarget=pendingRoom?{x:tx,y:ty}:null;
 if(!p.moving&&pendingRoom){state.pendingRoom=null;state.pendingRoomTarget=null;transitionRoom(pendingRoom);return}
 if(!p.moving&&pending){interact(pending);state.pendingObject=null}
}
function nearestObject(x,y){
 // Área de toque independente da área de aproximação: evitar que objetos capturem o piso ao redor.
 const radiusByType={wall_object:22,surface_object:23,environment:25,furniture:26,door:28,character:30,clue:24,floor_clue:25};
 return rooms[state.room].objects.map(o=>{
  const tx=o.touchX??o.x,ty=o.touchY??o.y;
  // Todo objeto tem área de toque retangular sobre o desenho inteiro:
  // tocar no topo, no meio ou na base funciona, não só num raio central.
  const r=o.touchRect,inRect=!!(r&&x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h);
  return {...o,d:inRect?0:Math.hypot(x-tx,y-ty),inRect,area:r?r.w*r.h:1e9,touchRadius:o.touchRadius??radiusByType[o.type]??24};
 }).filter(o=>o.interactive&&(OBJECT_EVENT_BY_ID[o.id]||o.triggers?.onInteract)&&(o.inRect||o.d<=o.touchRadius)&&objectInScene(o))
  // Sobreposição: vence a prioridade declarada (registro sobre o balcão,
  // desenho sobre a mesa) e, empatando, o retângulo menor — o objeto
  // específico, não o móvel grande atrás dele.
  .sort((a,b)=>(b.inRect-a.inRect)||((b.touchPriority||0)-(a.touchPriority||0))||(a.inRect&&b.inRect?a.area-b.area:0)||(a.d-b.d))[0];
}
function setRoomLabel(room){
 $("location-label").textContent=rooms[room].name;
 canvas.setAttribute("aria-label",rooms[room].name+". Toque no chão para caminhar e nos objetos para investigar.");
}
function transitionRoom(to){
 if(state.cutscene)return; // nunca sobrescreve uma cutscene em andamento
 stopPlayer();
 // Toda travessia de porta tem um fade curto, mais rápido que os de cena.
 // Os assets do cômodo destino carregam durante o fade e a cena só abre
 // com eles prontos — nada de objeto aparecendo depois.
 runCutscene([stepFade(1,3.2),stepAwait(ensureRoomAssets(to)),stepDo(()=>changeRoom(to)),stepFade(0,3.2)]);
}
function changeRoom(to){
 const from=state.room;if(!rooms[to]||to===from)return;
 state.room=to;
 const p=state.player;p.path=[];p.moving=false;state.pendingObject=null;state.pendingRoom=null;state.pendingRoomTarget=null;p.dir="south";
 // Entradas posicionam o personagem ao lado da porta correspondente, não no extremo oposto do cômodo.
 const spawns={
  "living:hall":{x:110,y:520},
  "hall:living":{x:900,y:520},
  "hall:bedroom":{x:105,y:520},
  "bedroom:hall":{x:850,y:520},
  "hall:kitchen":{x:110,y:520},
  "kitchen:hall":{x:480,y:520},
  "living:street1":{x:120,y:478},
  "street1:living":{x:110,y:520},
  "street1:street2":{x:95,y:508},
  "street2:street1":{x:855,y:478},
  "street1:police":{x:95,y:502},
  "police:street1":{x:368,y:478},
  "street1:lodgings":{x:110,y:505},
  "lodgings:street1":{x:605,y:478},
  "street2:bar":{x:95,y:505},
  "bar:street2":{x:128,y:508},
  "street2:chemist":{x:95,y:505},
  "chemist:street2":{x:790,y:508},
  "street2:garden":{x:120,y:500},
  "garden:finalHall":{x:80,y:530},
  "finalHall:library":{x:110,y:505},
  "library:finalHall":{x:812,y:505},
  "finalHall:basement":{x:100,y:505},
  "basement:finalHall":{x:900,y:505}
 };
 if(to==="garden"&&from==="street2")saveGateCheckpoint();
 const spawn=spawns[from+":"+to]||{x:480,y:515};
 if(to==="street2"&&state.story.hasKey&&!state.story.hoodedSeen)state.pendingHooded=true;
 // Rua/bar: evento único garantido (rua principal na primeira aparição
 // pós-encapuzado das 5h; bar na primeira entrada pós-desmaio) — nunca
 // de novo. Delegacia/cozinha sorteio; pensão/farmácia, nunca.
 if(!state.story.endingDone&&!state.final.locked){
  if(state.story.afterFaint&&!state.story.hallucinationSeen&&(to==="street1"||to==="street2"))state.pendingHallucination=true;
  else if(setPieceDue(to))state.pendingSetPiece=to;
  else if(rollHallucination(to))state.pendingSetPiece=to;
 }
 const safe=clampToWalkable(spawn.x,spawn.y);p.x=safe.x;p.y=safe.y;
 if(state.final.helenaFollow&&state.final.freed[0]&&["basement","finalHall","garden","street2"].includes(to))
  state.final.positions[0]={x:Math.max(46,Math.min(914,p.x+62)),y:p.y,moving:false,dir:"west"};
 setRoomLabel(to);preloadAdjacent(to);
 const portalObject=rooms[from].objects.find(o=>o.type==="door"&&((o.id==="hallDoor"&&to==="hall")||(o.id==="livingDoor"&&to==="living")||(o.id==="bedroomDoor"&&to==="bedroom")||(o.id==="bedroomHall"&&to==="hall")));
 if(portalObject){portalObject.flags.used=true;state.objectFlags[portalObject.id]={...portalObject.flags};}
 save();
 // O sequestro só acontece enquanto ele investiga a porta do fundo do corredor. Se ele
 // voltar ao quarto antes disso, ela continua lá e o quarto está normal.
 // Ato final: primeira entrada em cada ambiente tem pensamento próprio.
 if(to==="garden"&&!state.story.enteredGarden){state.story.enteredGarden=true;setTimeout(()=>sequence([
  ["NARRAÇÃO","O portão range atrás dele — e fecha. O ferro bate no ferro, e a rua fica do outro lado."],
  ["DETETIVE","(Não volto sem ela.)"],
  ["DETETIVE","A casa, de perto, não parece abandonada. Parece esperando. Uma janela acesa lá em cima. Alguém está em casa."]]),450)}
 if(to==="finalHall"&&!state.story.enteredFinalHall){state.story.enteredFinalHall=true;setTimeout(()=>sequence([
  ["DETETIVE","Velas recentes. Móveis cobertos, mas o chão varrido. Esta casa não está abandonada — está ocupada."],
  ["DETETIVE","E esse cheiro... maré. Sal. Numa casa no interior, longe do mar. O cheiro sobe de baixo."]]),450)}
 if(to==="library"&&!state.story.enteredLibrary){state.story.enteredLibrary=true;setTimeout(()=>say("DETETIVE","Uma biblioteca acesa no meio da noite. Mapas, diários... Se esta casa tem um cérebro, é aqui."),450)}
 if(to==="basement"){
  const firstBasement=!state.story.enteredBasement;
  state.story.enteredBasement=true;
  // O caderno registra o real: a entrada no subsolo entra no diário
  // sempre, não só se ele tocar no círculo.
  addJournal("O subsolo","Sob a casa abandonada: três cultistas encapuzados em volta de um círculo de ritual, cinco mulheres penduradas pelos pulsos em ordem de gestação — Helena a primeira —, uma criatura de guarda junto a uma fenda roxa que solta agulhas de luz. É aqui que eles abrem a porta.",null,"subsolo-ritual",{silent:true});
  if(!state.story.endingDone&&state.final.phase==="hidden")saveBasementCheckpoint();
  if(firstBasement){setExpression("fear",25);setTimeout(()=>sequence([
  ["NARRAÇÃO","Ele desce os últimos degraus e para atrás da pilastra. O subsolo inteiro se abre diante dele — e ninguém olha para trás."],
  ["DETETIVE",state.story.pregnancyKnown?"(Helena. Pendurada pelos pulsos, a primeira da fila. E mais quatro... em ordem, como o registro dizia.)":"(Helena. Pendurada pelos pulsos, a primeira da fila. E mais quatro mulheres, todas grávidas, em ordem.)"],
  ["DETETIVE",state.story.drawingSeen?"(Três encapuzados em volta do círculo. E aquilo, junto ao portal, de guarda. O desenho da criança não exagerou nada.)":"(Três encapuzados em volta do círculo. E aquilo, junto ao portal, de guarda. Aquilo não é gente.)"],
  ["DETETIVE","(Meu Deus. É aqui. Preciso pensar antes de me mexer.)"],
  ...(state.story.symbolDrawn?[["DETETIVE","(O caderno... está quente. O símbolo na capa está brilhando fraco.)"]]:[])]),450)}
 }
 if(to==="bedroom"){
  state.player.entity.flags.enteredBedroom=true;save();
  if(state.story.soundChecked&&!state.story.disappearanceSeen)revealDisappearance();
  else if(state.story.stage==="noise")say("ESPOSA","E então? Era alguma coisa? ...Você está me assustando com essa cara. Vai ver o que foi, eu fico aqui.");
  // Marco das 3h: voltar ao quarto com a luz negra é cutscene, não ponto
  // jogável. Fica pendente até o fade da porta terminar (render dispara).
  if(state.story.blackLight&&state.story.disappearanceSeen&&!state.story.afterFaint)state.pendingBedroomCutscene=true;
 }
}
const OBJECT_EVENT_HANDLERS={
 talkToWife:o=>{o.flags.spokenTo=true;state.objectFlags[o.id]={...o.flags};talkToWife();},
 inspectFire:o=>{o.flags.inspected=true;state.objectFlags[o.id]={...o.flags};inspectFire();},
 inspectBookcase:()=>inspectBookcase(),
 inspectPhotoSummer:()=>inspectPhoto(),
 inspectPortrait:o=>{o.flags.inspected=true;state.objectFlags[o.id]={...o.flags};inspectPortrait();},
 inspectSchoolwork:()=>inspectSchoolwork(),
 inspectClock:()=>inspectClock(),
 inspectLetter:()=>inspectLetter(),
 inspectDrawing:()=>inspectDrawing(),
 inspectWardrobe:()=>inspectWardrobe(),
 inspectFrontDoor:()=>inspectFrontDoor(),
 inspectFactoryPhoto:()=>inspectFactoryPhoto(),
 startDinner:o=>{o.flags.mealStarted=true;state.objectFlags[o.id]={...o.flags};startDinner();},
 startNight:o=>{o.flags.used=true;state.objectFlags[o.id]={...o.flags};startNight();},
 investigateNoise:()=>investigateNoise(),
 inspectWindow:()=>inspectWindow(),
 inspectTrace:()=>inspectTrace(),
 inspectSymbol:()=>inspectSymbol(),
 inspectBedroomPainting:()=>inspectBedroomPainting(),
 inspectDresser:()=>inspectDresser(),
 inspectBedsideTable:()=>inspectBedsideTable(),
 inspectPoliceDoor:()=>inspectPoliceDoor(),
 inspectLodgingsDoor:()=>inspectLodgingsDoor(),
 inspectBarDoor:()=>inspectBarDoor(),
 inspectChemistDoor:()=>inspectChemistDoor(),inspectUvStreet1:()=>inspectUvStreet1(),inspectUvStreet2:()=>inspectUvStreet2(),inspectUvBar:()=>inspectUvBar(),inspectUvBedroom:()=>inspectUvBedroom(),
 inspectIronGate:()=>inspectIronGate(),
 talkAttendant:()=>talkAttendant(),overhearOfficers:()=>overhearOfficers(),talkHusband:()=>talkHusband(),talkOwner:()=>talkOwner(),inspectRegister:()=>inspectRegister(),inspectTea:()=>inspectTea(),talkBarOwner:()=>talkBarOwner(),talkGirl1:()=>talkGirl1(),talkGirl2:()=>talkGirl2(),talkPharmacist:()=>talkPharmacist(),inspectCarboys:()=>inspectCarboys(),
 takeBaton:()=>takeBaton(),
 inspectNotices:()=>inspectNotices(),
 inspectBench:()=>inspectBench(),inspectWetTrail:()=>inspectWetTrail(),inspectKitchenStove:()=>inspectKitchenStove(),inspectKitchenTable:()=>inspectKitchenTable(),inspectKitchenSink:()=>inspectKitchenSink(),inspectKitchenShelf:()=>inspectKitchenShelf(),
 inspectGardenGate:()=>inspectGardenGate(),inspectLitWindow:()=>inspectLitWindow(),inspectGardenTrail:()=>inspectGardenTrail(),inspectGardenDoorLocked:()=>inspectGardenDoorLocked(),inspectNamesList:()=>inspectNamesList(),inspectBlockedStairs:()=>inspectBlockedStairs(),inspectCoveredFurniture:()=>inspectCoveredFurniture(),inspectTownMap:()=>inspectTownMap(),inspectSectDiary:()=>inspectSectDiary(),inspectGestationRegister:()=>inspectGestationRegister(),inspectMembersRegister:()=>inspectMembersRegister(),openSectChest:()=>openSectChest(),inspectRitualPillar:()=>inspectRitualPillar(),inspectRitualCircle:()=>inspectRitualCircle(),inspectRitualChains:o=>inspectRitualChains(o),inspectPortalGlow:()=>inspectPortalGlow(),inspectBasementStairs:()=>inspectBasementStairs()
};
const OBJECT_EVENT_BY_ID={
 wife:"talkToWife",fire:"inspectFire",bookcase:"inspectBookcase",photoSummer:"inspectPhotoSummer",
 portrait:"inspectPortrait",schoolwork:"inspectSchoolwork",clock:"inspectClock",letter:"inspectLetter",drawing:"inspectDrawing",photoFactory:"inspectFactoryPhoto",
 dinner:"startDinner",bed:"startNight",noise:"investigateNoise",window:"inspectWindow",
 trace:"inspectTrace",symbol:"inspectSymbol",bedroomPainting:"inspectBedroomPainting",
 dresser:"inspectDresser",bedsideTable:"inspectBedsideTable",wardrobe:"inspectWardrobe",frontDoor:"inspectFrontDoor",
 policeDoor:"inspectPoliceDoor",lodgingsDoor:"inspectLodgingsDoor",barDoor:"inspectBarDoor",chemistDoor:"inspectChemistDoor",ironGate:"inspectIronGate",uvStreet1:"inspectUvStreet1",uvStreet2:"inspectUvStreet2",uvBar:"inspectUvBar",uvBedroom:"inspectUvBedroom",attendant:"talkAttendant",officers:"overhearOfficers",baton:"takeBaton",notices:"inspectNotices",bench:"inspectBench",husband:"talkHusband",owner:"talkOwner",register:"inspectRegister",tea:"inspectTea",barOwner:"talkBarOwner",girl1:"talkGirl1",girl2:"talkGirl2",pharmacist:"talkPharmacist",carboys:"inspectCarboys",wetTrail:"inspectWetTrail",kitchenStove:"inspectKitchenStove",kitchenTable:"inspectKitchenTable",kitchenSink:"inspectKitchenSink",kitchenShelf:"inspectKitchenShelf",
 gardenGate:"inspectGardenGate",litWindow:"inspectLitWindow",gardenTrail:"inspectGardenTrail",gardenDoorLocked:"inspectGardenDoorLocked",namesList:"inspectNamesList",blockedStairs:"inspectBlockedStairs",coveredFurniture:"inspectCoveredFurniture",townMap:"inspectTownMap",sectDiary:"inspectSectDiary",gestationRegister:"inspectGestationRegister",membersRegister:"inspectMembersRegister",sectChest:"openSectChest",ritualPillar:"inspectRitualPillar",ritualCircle:"inspectRitualCircle",ritualChain1:"inspectRitualChains",ritualChain2:"inspectRitualChains",ritualChain3:"inspectRitualChains",ritualChain4:"inspectRitualChains",ritualChain5:"inspectRitualChains",portalGlow:"inspectPortalGlow",basementStairs:"inspectBasementStairs"
};
// Ponto já visitado: a luz de interação some depois da primeira vez.
function everInteracted(o){
 if(state.story.interacted?.[o.id])return true;
 const f=o.flags||{};return !!(f.inspected||f.spokenTo||f.used||f.mealCompleted||f.mealStarted);
}
function interact(o){
 if(!o||!o.interactive)return;
 state.story.interacted=state.story.interacted||{};state.story.interacted[o.id]=true;
 const eventName=o.triggers?.onInteract||OBJECT_EVENT_BY_ID[o.id];
 const handler=OBJECT_EVENT_HANDLERS[eventName];
 if(handler){handler(o);save();}
}

function talkToWife(){
 setWifeExpression("warm",16);
 if(!state.story.wifeMet){
  state.story.wifeMet=true;
  sequence([
   ["ESPOSA","Luke, aí está você. Já estava começando a achar que a noite tinha levado meu detetive favorito."],
   ["DETETIVE","A noite tentou. Mas descobriu que eu sou mais teimoso do que pareço."],
   ["ESPOSA","Isso eu posso confirmar. Pendure o casaco perto da lareira, você está tremendo de frio."],
   ["DETETIVE","Boa noite para você também."],
   ["ESPOSA","Boa noite. Venha cá."],
   ["ESPOSA","Foi um dia difícil? Você está com aquela expressão de quem passou horas ouvindo pessoas dizerem que não sabem de nada."],
   ["DETETIVE","Um homem perdeu uma carteira, outro perdeu a paciência e uma senhora jurou que o vizinho roubou seu gato. No fim, o gato estava dormindo dentro do armário dela."],
   ["ESPOSA","Um caso complexo. Espero que tenha cobrado honorários à altura."],
   ["DETETIVE","O gato não quis dar depoimento."],
   ["ESPOSA","Então teremos de aceitar que o mistério ficará sem solução."],
   ["DETETIVE","Um ano de detetive e é isso que eu tenho para mostrar. Gatos em armários."],
   ["ESPOSA","Um ano de contas pagas, meu bem. Quando a fábrica te dispensou na crise do carvão, foi a sua teimosia que manteve esta casa de pé. Não diminua isso."],
   ["DETETIVE","Foi você que manteve esta casa de pé. Eu só aprendi a procurar gatos."],
   ["ESPOSA","Então somos uma boa dupla. E você? Quer saber como foi a escola?"]
  ],()=>{
   state.player.entity.flags.arrivedHome=true;setEntityFlag("wife","introduced",true);addJournal("A chegada","Luke White voltou para casa depois de um dia de trabalho. Helena, sua esposa, estava esperando por ele, como de costume.");
   save();showToast("VOCÊ PODE EXPLORAR A CASA");
  });
 }else if(state.story.stage==="arrival"&&!state.story.drawingSeen){
  state.story.drawingSeen=true;
  sequence([
   ["ESPOSA","Eu estava corrigindo alguns exercícios. As crianças escreveram histórias sobre o mar — nenhuma delas viu o mar de verdade, então imagina o tamanho das ondas."],
   ["ESPOSA","Mas olha este desenho que uma das crianças da turma fez para mim."],
   ["DETETIVE","Nossa. Que esquisito."],
   ["ESPOSA","Você não viu nada. Outra criança desenhou algo que parecia um macaco tocando trompete."],
   ["DETETIVE","Tá. Mas esse aqui é macabro."],
   ["ESPOSA","É só um desenho, meu bem. Crianças desenham o que sonham."],
   ["DETETIVE","Então essa criança anda sonhando coisas bem estranhas."],
   ["ESPOSA","Vou deixar o desenho ali no aparador. Amanhã eu devolvo para a criança, com um elogio. Crianças precisam ser elogiadas."]
  ],()=>{addJournal("O desenho da criança","Uma criança da turma da esposa fez um desenho estranho, quase macabro: uma figura alta de cabeça de polvo, tentáculos no lugar da boca, e ao lado um olho dentro de um anel de cinco tentáculos. Ela o deixou sobre o aparador da sala.","assets/items/desenho_aluno.jpg?v=20261216p1");save()},{image:"assets/items/desenho_aluno.jpg?v=20261216p1"});
 }else{
  sequence([
   ["ESPOSA","Está tudo bem. Só quero aproveitar um pouco a noite com você."],
   ["DETETIVE","Então é exatamente o que faremos."]
  ]);
 }
}
function inspectPhoto(){
 const p=state.story.photos;
 if(!p.summer){
  p.summer=true;
  if(!wifeInLivingRoom()){
   sequence([
    ["DETETIVE","Nosso primeiro verão juntos. A única vez que vimos o mar. O vento quase levou o chapéu dela naquele dia, e eu voltei sem um sapato."],
    ["DETETIVE","Ela disse que um dia a gente volta lá."]
   ],()=>addJournal("Fotografia — o primeiro verão","A fotografia registra uma viagem à costa, anos atrás — a única vez que o casal viu o mar. No verso, a esposa escreveu: “Nosso primeiro verão”. O casal parece genuinamente feliz."));
   return;
  }
  sequence([
   ["DETETIVE","Olha nós dois. Nosso primeiro verão juntos, a única vez que vimos o mar. O vento quase levou seu chapéu naquele dia, lembra?"],
   ["ESPOSA","E você correu atrás dele pela metade da praia. Ainda tenho areia daquele passeio dentro de uma caixa, em algum lugar."],
   ["DETETIVE","Você disse que era uma lembrança romântica."],
   ["ESPOSA","Era. Principalmente porque você voltou com o chapéu e sem um sapato. Um dia a gente volta lá."]
  ],()=>addJournal("Fotografia — o primeiro verão","A fotografia registra uma viagem à costa, anos atrás — a única vez que o casal viu o mar. No verso, a esposa escreveu: “Nosso primeiro verão”. O casal parece genuinamente feliz."));
 }else if(wifeInLivingRoom()){
  sequence([["DETETIVE","Nosso primeiro verão. Um dia a gente volta à costa."],["ESPOSA","E você tenta não perder o sapato desta vez."]]);
 }else say("DETETIVE","Uma lembrança do primeiro verão do casal, na única viagem que fizeram à costa.");
}
function inspectFactoryPhoto(){
 const p=state.story.photos;
 if(p.factory){if(wifeInLivingRoom()&&!state.story.dinnerDone)sequence([["DETETIVE","Dezessete anos da minha vida naquela fotografia."],["ESPOSA","E um ano de detetive. A conta está melhorando."]]);else say("DETETIVE","A fábrica. Dezessete anos da minha vida naquela fotografia.");return}
 p.factory=true;
 if(!state.story.dinnerDone&&!state.story.disappearanceSeen){
  sequence([
   ["DETETIVE","A foto da fábrica. Eu tinha o quê, vinte anos? Carregava bobina desde os catorze e ainda parecia um menino, não parecia?"],
   ["ESPOSA","Você odiava aquela foto. Fui eu que insisti em pendurar."],
   ["DETETIVE","Quando a crise do carvão me dispensou, há um ano, eu achei que nunca mais ia trabalhar. Nem o auxílio eu consegui — nenhuma fábrica contratava, e eu não tinha como provar que estava procurando."],
   ["ESPOSA","E olha para nós agora. Não estamos ricos, mas estamos de pé. Muito melhores do que naquela época."],
   ["DETETIVE","Graças a você. Seu salário de professora segurou esta casa enquanto eu aprendia a ser detetive."],
   ["ESPOSA","Graças a nós dois, meu bem. Você só precisava de uma chance."]
  ],()=>addJournal("Fotografia — a fábrica","Ele trabalhou numa fábrica de tecidos desde os catorze anos, por dezessete anos. A crise do carvão o dispensou aos trinta e um, e o auxílio do governo nunca veio. Foi o salário de professora dela que sustentou a casa até ele se firmar como detetive particular, há um ano."));
 }else{
  sequence([
   ["DETETIVE","A foto da fábrica. Dezessete anos carregando bobina, desde os catorze. A crise do carvão me dispensou num inverno, há um ano."],
   ["DETETIVE","Foi ela que segurou esta casa. Eu devo tudo a ela."]
  ],()=>addJournal("Fotografia — a fábrica","Ele trabalhou numa fábrica de tecidos desde os catorze anos, por dezessete anos. A crise do carvão o dispensou aos trinta e um, e o auxílio do governo nunca veio. Foi o salário de professora dela que sustentou a casa até ele se firmar como detetive particular, há um ano."));
 }
}
function inspectPortrait(){
 if(!state.story.portrait){
  state.story.portrait=true;
  if(!wifeInLivingRoom()){
   sequence([
    ["DETETIVE","O retrato dela. Foi feito alguns anos atrás, mas ainda reconheço esse jeito sério de olhar para a câmera."],
    ["DETETIVE","Ela estava tentando não rir. Nunca foi muito boa em ficar parada."]
   ],()=>addJournal("O retrato da esposa","Um retrato emoldurado da esposa ocupa a parede da sala. A imagem lembra ao detetive a leveza e o humor dela."));
   return;
  }
  sequence([
   ["DETETIVE","Seu retrato. Foi feito alguns anos atrás, mas ainda reconheço esse seu jeito sério de olhar para a câmera."],
   ["ESPOSA","Eu estava tentando não rir. O fotógrafo pediu que eu ficasse imóvel por quase um minuto."],
   ["DETETIVE","Você nunca foi muito boa em ficar parada."],
   ["ESPOSA","E você nunca foi muito bom em perceber quando estou prestes a rir."]
  ],()=>addJournal("O retrato da esposa","Um retrato emoldurado da esposa ocupa a parede da sala. A imagem lembra ao detetive a leveza e o humor dela."));
 }else if(wifeInLivingRoom())sequence([["DETETIVE","Você parece prestes a rir nessa fotografia."],["ESPOSA","Eu estava. E você continua percebendo."]]);
 else say("DETETIVE","O retrato dela. Parece que vai começar a rir a qualquer momento.");
}
function inspectFire(){
 if(!state.story.fireplace){
  state.story.fireplace=true;
  if(wifeInLivingRoom()){
   sequence([
    ["DETETIVE","Você alimentou a lareira antes de eu chegar."],
    ["ESPOSA","Você chegou tremendo. Sente-se um pouco perto do fogo, pelo menos enquanto o jantar não fica pronto."],
    ["DETETIVE","É bom encontrar a casa exatamente como eu esperava."]
   ],()=>addJournal("A lareira","A lareira foi alimentada recentemente. A casa está quente e acolhedora apesar do frio lá fora."));
   return;
  }
  sequence([
   ["DETETIVE","O fogo está quase no fim. Ela deve ter colocado mais lenha antes de eu chegar."],
   ["DETETIVE","Há algo tranquilizador em encontrar a casa exatamente como se espera."]
  ],()=>addJournal("A lareira","A lareira foi alimentada recentemente. A casa está quente e acolhedora apesar do frio lá fora."));
 }else if(wifeInLivingRoom())sequence([["DETETIVE","As brasas ainda mantêm a sala aquecida."],["ESPOSA","Graças a mim. Pode agradecer quando quiser."]]);
 else say("DETETIVE","As brasas ainda mantêm a sala aquecida.");
}
function inspectBookcase(){
 state.story.bookcaseRead=true;
 const journal=()=>addJournal("A estante","A estante reúne romances do casal, um atlas, os livros de aula da esposa — e, escondido entre eles, o manual de investigação de segunda mão que ele comprou ao virar detetive particular, há um ano. O manual é um livro impresso da estante; o caderno dele é outra coisa.");
 if(wifeInLivingRoom()){
  sequence([
   ["DETETIVE","Seus romances, o atlas, os livros das suas aulas..."],
   ["ESPOSA","E o seu manual de investigação escondido entre eles. Você acha que eu não reparei?"],
   ["DETETIVE","Comprei de segunda mão quando comecei, há um ano. Na época eu não sabia nem por onde começar um caso."],
   ["ESPOSA","Uma boa história leva alguém para muito longe, mesmo sem sair de casa. O manual, pelo visto, também."]
  ],journal);return;
 }
 sequence([
  ["DETETIVE","Alguns romances, um atlas e os livros que ela usa para preparar as aulas."],
  ["DETETIVE","E ali, escondido entre eles, o manual de investigação que comprei de segunda mão quando comecei. Um ano atrás, eu não sabia nem por onde começar um caso."],
  ["DETETIVE","Ela sempre diz que uma boa história pode levar alguém para muito longe, mesmo sem sair de casa."]
 ],journal);
}
function inspectSchoolwork(){
 const journal=()=>addJournal("Os materiais da escola","Livros de leitura e folhas corrigidas mostram o cuidado da esposa com suas aulas.");
 if(wifeInLivingRoom()){
  sequence([
   ["DETETIVE","Você separou tudo para a aula de amanhã."],
   ["ESPOSA","Livros, folhas corrigidas e anotações nas margens. Se eu não preparo hoje, amanhã a turma me vence."],
   ["DETETIVE","Você prepara cada aula com o mesmo cuidado com que organiza a casa."]
  ],journal);return;
 }
 sequence([["DETETIVE","Os livros e as folhas que ela separou para a aula de amanhã."],["DETETIVE","Há anotações nas margens. Ela prepara cada aula com o mesmo cuidado com que organiza a casa."]],journal);
}
function inspectClock(){
 if(!state.story.clock){
  state.story.clock=true;
  if(!wifeInLivingRoom()){
   sequence([
    ["DETETIVE","O relógio continua adiantado quatro minutos."],
    ["DETETIVE","Ela se recusa a acertá-lo. Diz que, toda semana, eu chego em casa — talvez o relógio esteja certo."]
   ],()=>addJournal("O relógio","O relógio da sala adianta quatro minutos. A esposa se recusa, brincando, a acertá-lo."));
   return;
  }
  sequence([
   ["DETETIVE","Seu relógio continua adiantado quatro minutos, sabia?"],
   ["ESPOSA","Eu sei que você está olhando para ele. Não vou acertá-lo."],
   ["DETETIVE","Você diz isso toda semana."],
   ["ESPOSA","E toda semana você chega em casa. Talvez o relógio esteja certo."]
  ],()=>addJournal("O relógio","O relógio da sala adianta quatro minutos. A esposa se recusa, brincando, a acertá-lo."));
 }else if(wifeInLivingRoom())sequence([["DETETIVE","Quatro minutos adiantado. Como sempre."],["ESPOSA","E você chegou em casa. Como sempre."]]);
 else say("DETETIVE","Quatro minutos adiantado. Como sempre.");
}
function inspectLetter(){
 if(!state.story.letter){
  state.story.letter=true;
  const note="“Luke, não se esqueça do livro de leitura para minha aula de amanhã. E, por favor, não trabalhe até tarde. O jantar é melhor quando você está aqui. — Helena”";
  const done=()=>{addJournal("Bilhete sobre a aula","O bilhete dela dizia: "+note);addItem("Bilhete de Helena","Lembrete sobre o livro de leitura e o pedido para voltar cedo: "+note);};
  if(wifeInLivingRoom()){
   sequence([
    ["DETETIVE","Um bilhete seu, sobre o aparador."],
    ["NARRAÇÃO","Ele lê: "+note],
    ["ESPOSA","Escrevi antes de você chegar. O livro é para amanhã, e o resto é porque eu conheço você."],
    ["DETETIVE","Não vou esquecer. Nem do livro, nem do jantar."]
   ],done);return;
  }
  sequence([
   ["DETETIVE","Um lembrete dela. Vou ler de novo."],
   ["NARRAÇÃO","O bilhete diz: "+note],
   ["DETETIVE","O livro de leitura para amanhã. E não trabalhar até tarde. Ela sabe que eu tendo a perder a hora."]
  ],done);
 }else if(wifeInLivingRoom())sequence([["DETETIVE","O livro de leitura. Não posso esquecer."],["ESPOSA","Isso. Amanhã, antes de qualquer caso."]]);
 else say("DETETIVE","O livro de leitura. Não posso esquecer.");
}
function inspectWardrobe(){
 if(state.story.disappearanceSeen&&!state.story.dressed){
  // Troca de aparência em cena sempre com fade, nunca abrupta.
  runCutscene([
   stepDialogue([["DETETIVE","Não posso sair pela rua de roupa de dormir. Casaco, gravata, sapatos."]]),
   stepFade(1),
   stepDo(()=>{state.story.dressed=true;state.casual=false;state.startled=false;
    addJournal("Roupa trocada","Ele se vestiu para sair: casaco, gravata e sapatos. A investigação começa lá fora.");save()}),
   stepFade(0),
   stepDialogue([["DETETIVE","Pronto. Agora sim, um detetive — ou algo parecido com um."]])
  ]);
 }else if(state.story.dressed){
  say("DETETIVE","Já estou vestido para sair. Não há mais nada aqui para mim agora.");
 }else if(hasSlept()){
  say("DETETIVE","Agora não. Primeiro preciso entender o que foi aquele barulho.");
 }else{
  say("DETETIVE","O guarda-roupa. Minhas roupas de trabalho de um lado, os vestidos dela do outro, tudo no lugar.");
 }
}
function inspectFrontDoor(){
 if(!state.story.disappearanceSeen){
  if(wifeInLivingRoom())sequence([
   ["DETETIVE","A porta da rua está bem trancada."],
   ["ESPOSA","Você sempre confere duas vezes. Lá fora, Blackmoor dorme — e a noite, por enquanto, é em casa."],
   ["DETETIVE","É o melhor lugar para ela estar."]
  ]);
  else say("DETETIVE","A porta da rua, a que dá para a calçada. Lá fora, Blackmoor dorme — e a noite, por enquanto, é em casa.");
  return;
 }
 // Saída repetida (já saiu uma vez, em qualquer marco da noite): só o fade
 // curto da porta. Sem replay da primeira saída e sem regredir o relógio.
 if(state.story.leftHome||STAGE_ORDER[state.story.stage]>=STAGE_ORDER.outside){
  state.story.leftHome=true;
  transitionRoom("street1");
  return;
 }
 if(!state.story.dressed){
  say("DETETIVE","Não posso sair assim, de roupa de dormir. Preciso me trocar antes.");
  return;
 }
 runCutscene([
  stepDialogue([
   ["DETETIVE",clueReport().length?"Helena está lá fora, em algum lugar. E o que ficou no quarto não devia estar lá: "+clueReport().join("; ")+".":"Helena está lá fora, em algum lugar. E eu não tenho quase nada além do grito dela e de um quarto vazio."],
   ["NARRAÇÃO","Ele abre a porta para a noite seca e fria de Blackmoor."]
  ]),
  stepFade(1),
  stepDo(()=>{state.story.leftHome=true;setStage("outside");
   addJournal("A saída",state.story.drawingCollected?"Vestido e com o desenho no bolso, ele saiu de casa para investigar o desaparecimento da esposa.":"Vestido, ele saiu de casa para investigar o desaparecimento da esposa.",null,"a-saida");save();
   setClock("BLACKMOOR · 1926 · 2H30 DA MANHÃ");
   $("chapter-card").classList.remove("hidden");ensureRoomAssets("street1")}),
  stepWait(2.6),
  stepAwait(ensureRoomAssets("street1")),
  stepDo(()=>{$("chapter-card").classList.add("hidden");changeRoom("street1")}),
  stepFade(0),
  stepDialogue([["DETETIVE","A delegacia, a pensão, o bar, a farmácia. Alguém nesta rua viu alguma coisa esta noite."]])
 ]);
}
function inspectPoliceDoor(){
 if(state.story.interacted?.policeDoorSeen){transitionRoom("police");return}
 state.story.interacted=state.story.interacted||{};state.story.interacted.policeDoorSeen=true;
 sequence([
 ["DETETIVE","A delegacia. A lâmpada azul é a única coisa nesta rua que parece saber o que está fazendo."],
 ["DETETIVE","Se alguém nesta rua viu alguma coisa, um registro oficial é o primeiro passo."]],
 ()=>transitionRoom("police"),{defer:true});}
function talkAttendant(){
 if(state.story.policeTalked){
  if(state.story.blackLight)say("ATENDENTE DA DELEGACIA","O senhor de novo. De manhã a gente vê se registra essa história. E devolva o bastão que pegou do balcão quando terminar, ouviu?");
  else say("ATENDENTE DA DELEGACIA","O senhor de novo. Volte de manhã, como todo mundo. Aí a gente vê se registra.");
  return;
 }
 state.story.policeTalked=true;
 const lines=[
  ["DETETIVE","Boa noite. Meu nome é Luke White. Preciso registrar um desaparecimento: minha esposa, Helena White, foi levada de casa esta noite."],
  ["ATENDENTE DA DELEGACIA","A esta hora? Esses bêbados da noite não dão paz."],
  ["DETETIVE","Não estou bêbado. "+clueSentence()+" Ela gritou. Eu ouvi."],
  ["ATENDENTE DA DELEGACIA",clueEcho()+" O senhor andou bebendo, não andou?"],
  ["DETETIVE","Não bebi nada. Estou dizendo que levaram minha esposa."],
  ["ATENDENTE DA DELEGACIA","Todo mundo que entra aqui de madrugada tem uma história. De manhã a gente verifica a sua."],
  ["DETETIVE","De manhã pode ser tarde demais."],
  ["ATENDENTE DA DELEGACIA","Então o senhor que procure. De manhã, se o senhor voltar sóbrio, a gente registra."]
 ];
 if(state.story.blackLight)lines.push(["ATENDENTE DA DELEGACIA","E devolva o que pegou do balcão quando terminar, ouviu?"]);
 sequence(lines,()=>{addJournal("A delegacia, por dentro","A atendente da noite não deu atenção ao relato e não registrou nada: mandou voltar de manhã, como se ele estivesse bêbado. Ninguém vai ajudar oficialmente.");save()});
}
function takeBaton(){
 if(state.story.blackLight)return;
 state.story.blackLight=true;setStage("blacklight");
 const readManual=state.story.bookcaseRead;
 sequence([
  ["DETETIVE","Um bastão de luz negra, esquecido sobre o balcão."],
  ["DETETIVE",readManual?"O manual de investigação lá da estante falava disso: luz negra revela impressões digitais e fluidos que o olho não vê.":"Eu já ouvi falar disso: luz negra revela impressões e fluidos que o olho não vê. Se for verdade, é exatamente o que eu preciso."],
  ["DETETIVE","Se quem levou minha esposa deixou um rastro, é com isto que eu vou enxergar."],
  ["NARRAÇÃO","Ele pega o bastão. A atendente levanta os olhos dos papéis, vê — e volta a mexer neles, como se nada tivesse acontecido. Por enquanto."]
 ],()=>{addItem("Bastão de luz negra","Um bastão que emite luz negra: revela impressões digitais, fluidos e rastros invisíveis a olho nu.","assets/runtime/items/bastao_luz_negra.png?v=20261221p18");addJournal("Luz negra",readManual?"Ele pegou o bastão de luz negra do balcão da delegacia, à vista da atendente. O manual de investigação da estante dizia que ela revela o que o olho não vê. A noite avançou: são 3h da manhã.":"Ele pegou o bastão de luz negra do balcão da delegacia, à vista da atendente. Dizem que essa luz revela o que o olho não vê. A noite avançou: são 3h da manhã.",null,"luz-negra");setClock("BLACKMOOR · 1926 · 3H DA MANHÃ");showToast("BLACKMOOR · 3H DA MANHÃ");save()});
}
function overhearOfficers(){
 if(state.story.officersHeard){
  sequence([
   ["POLICIAL","...e nada de falar disso lá fora, ouviu?"],
   ["SARGENTO","Ouvi. Três casos nas noites passadas, todos iguais. Isso não é coincidência."],
   ["DETETIVE","(Três mulheres, nas noites anteriores. Todas grávidas. E a minha... a minha não estava. Não estava.)"]
  ]);return;
 }
 state.story.officersHeard=true;
 const lines=[
  ["DETETIVE","(A atendente sumiu. E aqueles dois, no canto... estão falando baixo demais para ser conversa de plantão.)"],
  ["POLICIAL","Eu juntei os registros das noites passadas, sargento. Antes desta noite, foram três maridos. Três mulheres sumidas da cama, janela aberta, a mesma história."],
  ["SARGENTO","E você acreditou dessa vez?"],
  ["POLICIAL","Sargento... eu fui conferir caso por caso. As três estavam grávidas. Todas as três."],
  ["SARGENTO","Grávidas?"],
  ["POLICIAL","Uma morava perto da estação, outra do outro lado da cidade. Idades diferentes, ruas diferentes. Só uma coisa em comum: só levaram mulheres grávidas, sargento. Só elas."],
  ["SARGENTO","Isso não sai desta sala. Se a cidade souber, vira pânico — e o inspetor arranca a nossa pele."]
 ];
 if(state.story.policeTalked)lines.push(["DETETIVE","(Três maridos, nas noites passadas. E esta noite a atendente me tratou como um bêbado qualquer — o meu caso nem entrou nesses registros.)"]);
 else lines.push(["DETETIVE","(Três maridos, nas noites passadas. Então o que aconteceu esta noite não começou esta noite.)"]);
 lines.push(["DETETIVE","(Só mulheres grávidas... Então a minha esposa não era o alvo. Não pode ter sido. A minha não estava grávida. Eu saberia. Eu... saberia, não saberia?)"]);
 sequence(lines,()=>{addJournal("Só mulheres grávidas","Ouvindo dois policiais no canto da delegacia: nos registros das noites anteriores a esta, três maridos relataram mulheres sumidas da cama — e as três estavam grávidas."+(state.story.policeTalked?" O caso dele, dispensado pela atendente sem registro, nem entrou nesses registros.":"")+" A esposa dele, que ele saiba, não estava grávida — e é isso que não fecha.",null,"so-mulheres-gravidas");save()});
}
function inspectNotices(){sequence([
 ["DETETIVE","Avisos, um cartaz de procurado, coisas perdidas. Nada que ajude esta noite."],
 ["DETETIVE","Se a rua viu alguma coisa, não é neste quadro que eu vou saber."]],
 ()=>addJournal("O quadro de avisos","O quadro da delegacia não traz nada que ajude: avisos velhos, um procurado, coisas perdidas."));}
function inspectBench(){say("DETETIVE","Um banco duro para quem espera. Esperar aqui até de manhã não é uma opção.")}
function inspectLodgingsDoor(){
 if(state.story.interacted?.lodgingsDoorSeen){transitionRoom("lodgings");return}
 state.story.interacted=state.story.interacted||{};state.story.interacted.lodgingsDoorSeen=true;
 sequence([
 ["DETETIVE","Last Light Lodgings. A última luz."],
 ["DETETIVE","Uma janela acesa a esta hora. Quem dorme numa pensão acorda com qualquer barulho — e lembra dele."]],
 ()=>transitionRoom("lodgings"),{defer:true});}
function talkHusband(){
 if(state.story.husbandTalked){
  if(state.story.afterFaint)sequence([
   ["MARIDO","O senhor voltou. Eu continuo aqui. Andando. Se eu parar, eu penso. E se eu penso..."],
   ["DETETIVE","Continue aqui, perto da luz. Estou chegando perto de alguma coisa."],
   ["MARIDO","Traga ela de volta, por favor. Ela e o bebê. Traga as duas."]]);
  else if(state.story.blackLight)sequence([
   ["MARIDO","Achou alguma coisa? Qualquer coisa?"],
   ["DETETIVE","Um rastro, talvez. Ainda não sei ler o que ele diz."],
   ["DETETIVE","(E preciso voltar para casa com esta luz. Se há rastro na rua, no meu quarto ele deve dizer mais.)"],
   ["MARIDO","Então leia depressa. Por favor."]]);
  else sequence([
   ["MARIDO","Nada ainda? Eu fico aqui, andando. Não consigo ficar parado dentro daquele quarto vazio."],
   ["DETETIVE","Fique. Se alguém aparecer, o senhor vai ser o primeiro a ver."]]);
  return;
 }
 state.story.husbandTalked=true;
 const late=lateFirstLine("husband");
 const equal=(state.story.windowChecked||state.story.traceChecked)
   ?["DETETIVE","("+(state.story.traceChecked?"Água salgada. ":"")+(state.story.windowChecked?"Janela aberta. ":"")+"Igual ao meu quarto. Igual.)"]
   :["DETETIVE","(Sumida da cama, com a porta trancada por dentro. Igual à minha esposa.)"];
 const lines=[];
 if(late)lines.push(late);
 lines.push(
  ["DETETIVE","O senhor está bem? Está andando de um lado para o outro na calçada há um tempo."],
  ["MARIDO","Bem? Não. Não estou bem. Minha esposa... ela sumiu esta noite. Do quarto da pensão. Eu acordei e ela não estava lá. Ela está grávida de oito meses, senhor. Oito meses."],
  ["DETETIVE","Sumiu como? A porta estava trancada?"],
  ["MARIDO","Trancada por dentro. A janela, aberta. E havia água no chão. Água salgada, eu juro. Nesta cidade, longe do mar."],
  equal,
  ["MARIDO","Fui à delegacia. A moça do balcão olhou para mim como se eu estivesse bêbado. Disse para voltar de manhã."],
  state.story.policeTalked?["DETETIVE","Eu sei. Ela me tratou do mesmo jeito — nem registrou. Luke White. Minha esposa, Helena, também foi levada esta noite."]:["DETETIVE","Luke White. Minha esposa, Helena, também foi levada esta noite. Ainda não fui à delegacia — pelo visto, não vai adiantar."],
  ["MARIDO","O senhor também? Então não é só comigo... Graças a Deus, não é só comigo. Quer dizer — desculpe. Não é isso que eu quis dizer."],
  ["DETETIVE","Eu entendi. O senhor mora aqui em Blackmoor?"],
  ["MARIDO","Não. Estamos só de passagem. Não conheço ninguém nesta cidade. Não sei nem por onde começar a procurar."],
  ["DETETIVE","Comece ficando aqui, perto da pensão. Se ela voltar, ou se alguém aparecer, o senhor vai ver. Eu vou procurar pela rua."],
  ["MARIDO","Voltar... O senhor acha que ela pode voltar?"],
  ["DETETIVE","Acho que a gente não pode parar de procurar. É o que eu posso prometer."]);
 sequence(lines,()=>{addJournal("O marido da pensão","Um hóspede de passagem da Last Light Lodgings acordou e a esposa, grávida de oito meses, tinha sumido do quarto: porta trancada por dentro, janela aberta, água salgada no chão. A delegacia o tratou como bêbado. Ele não conhece ninguém em Blackmoor e anda de um lado para o outro na calçada, esperando.");save()});
}
function talkOwner(){
 const st=state.story;
 if(st.ownerTalked){
  if(st.afterFaint){
   const lines=[
    ["DONA DA PENSÃO","O senhor está pálido... pior do que antes. Sente-se um pouco, pelo amor de Deus."],
    ["DETETIVE","Não posso. Mas obrigado. A lamparina daqui continua acesa — isso ajuda."],
    ["DONA DA PENSÃO","Então volte sempre que precisar de uma luz acesa, meu filho. Ela fica assim a noite inteira."]];
   if(!st.ownerDelegaciaHint&&!st.officersHeard){st.ownerDelegaciaHint=true;
    lines.push(["DONA DA PENSÃO","E escute: a esta hora a delegacia troca de turno. A atendente some e os policiais de verdade aparecem. Se há algo para ouvir nesta cidade, é lá, agora."],
     ["DETETIVE","(A delegacia, às quatro da manhã. Com policiais de verdade. É para lá que eu vou.)"]);}
   sequence(lines);
  }
  else if(st.blackLight)sequence([
   ["DONA DA PENSÃO","Achou alguma pista, senhor? O pobre homem lá fora continua andando."],
   ["DETETIVE","Algo que brilha no escuro. Ainda estou aprendendo a olhar."],
   ["DETETIVE","(E em casa, no meu quarto, essa luz ainda não olhou. Preciso voltar lá.)"],
   ["DONA DA PENSÃO","Então olhe com calma. E volte aqui se precisar de chá ou de silêncio."]]);
  else sequence([
   ["DONA DA PENSÃO","Nenhuma notícia ainda, senhor. Nem um barulho na escada. Eu teria ouvido."],
   ["DETETIVE","Continue ouvindo, por favor. É mais do que a delegacia está fazendo."]]);
  return;
 }
 st.ownerTalked=true;
 const late=lateFirstLine("owner");
 const lines=[];
 if(late)lines.push(late);
 lines.push(
  ["DONA DA PENSÃO","Boa noite, senhor. Ou o que restou dela. O senhor viu o pobre homem lá fora?"],
  st.husbandTalked?["DETETIVE","Vi. Falei com ele. A esposa dele sumiu do quarto esta noite."]:["DETETIVE","Eu o vi andando de um lado para o outro na calçada."],
  ["DONA DA PENSÃO","Ele acordou e ela não estava lá. Não ouvi nada, senhor. Nada. E eu tenho o sono leve — qualquer degrau que range me acorda."],
  ["DETETIVE","Luke White, senhora. A minha esposa, Helena, também foi levada esta noite, da nossa casa. "+clueSentence()],
  ["DONA DA PENSÃO","Meu Deus. Outra?... Sente-se um pouco, senhor. Tem chá quente na mesinha. O senhor está com a cara de quem não senta desde ontem."],
  ["DETETIVE","Obrigado, mas não posso parar. Preciso procurar enquanto a noite não acaba."],
  ["DONA DA PENSÃO","Então escute bem: se eu ouvir qualquer coisa — um barulho, um nome dito na rua, qualquer coisa estranha — eu mando avisar o senhor."],
  ["DONA DA PENSÃO","E a lamparina fica acesa junto à porta a noite inteira. Se precisar de um lugar para voltar, é aqui."],
  ["DETETIVE","A última luz."],
  ["DONA DA PENSÃO","É o que dizem. A gente mantém a lamparina acesa para quem ainda não chegou. Esta noite... para quem ainda não voltou."]);
 if(st.afterFaint&&!st.officersHeard){st.ownerDelegaciaHint=true;
  lines.push(["DONA DA PENSÃO","E, senhor... a esta hora a delegacia troca de turno. A atendente some e os policiais de verdade aparecem. Se há algo para ouvir nesta cidade, é lá, agora."],
   ["DETETIVE","(A delegacia, às quatro da manhã. Com policiais de verdade. É para lá que eu vou.)"]);}
 sequence(lines,()=>{addJournal("A dona da pensão","A dona da Last Light Lodgings não ouviu nada na noite em que a hóspede sumiu — e ela tem o sono leve. Ofereceu chá, apoio e uma promessa: se ouvir qualquer coisa, avisa. A lamparina da pensão fica acesa a noite inteira.");save()});
}
function inspectRegister(){sequence([
 ["DETETIVE","O livro de registro da pensão. Poucos hóspedes esta semana."],
 ["DETETIVE","Quarto quatro: um casal de passagem, pago adiantado. A caligrafia é caprichada, sem pressa nenhuma. Quem escreve assim não planejava sumir."]],
 ()=>addJournal("O livro de registro","No registro da pensão, o casal do quarto quatro pagou adiantado. A caligrafia, caprichada e sem pressa, não é de quem planejava desaparecer."));}
function inspectTea(){sequence([
 ["DETETIVE","Uma poltrona gasta e uma mesinha com chá ainda quente."],
 ["DETETIVE","É o lugar mais acolhedor que vi esta noite. Justamente por isso, não posso ficar."]],
 ()=>addJournal("Chá quente","Na recepção da pensão há uma poltrona e chá quente esperando. Um lugar para voltar, se a noite deixar."));}
function inspectBarDoor(){
 if(state.story.interacted?.barDoorSeen){transitionRoom("bar");return}
 state.story.interacted=state.story.interacted||{};state.story.interacted.barDoorSeen=true;
 sequence([
 ["DETETIVE","The Anchor. Uma âncora, numa cidade que nunca viu o mar."],
 ["DETETIVE","O letreiro pisca, uma letra apagada. Lá dentro, a noite ainda não acabou para todo mundo."]],
 ()=>transitionRoom("bar"),{defer:true});}
function talkBarOwner(){
 const st=state.story;
 if(st.hasKey){sequence([
   ["DONO DO BAR","Já te dei o que tinha. Agora sai, e não volta."],
   ["DETETIVE","Não pretendo voltar."]]);return;}
 if(st.afterFaint&&st.officersHeard){barConfrontation();return}
 if(st.barOwnerTalked){
  if(st.afterFaint){
   st.barProofHint=true;
   sequence([
    ["DONO DO BAR","O senhor de novo. E com essa cara... pior que antes."],
    ["DETETIVE","Preciso saber quem esteve aqui nas últimas noites. Gente estranha. O senhor sabe de quem eu estou falando."],
    ["DONO DO BAR","Não sei de nada. E se continuar falando assim, eu chamo a polícia. Aquela que o senhor já conhece."],
    ["DETETIVE","(Ele só vai falar com algo concreto na mão. Uma prova que eu sei — ou algo que a própria polícia saiba e ele tema.)"],
    ["DETETIVE","(A delegacia a esta hora tem policiais de verdade. E o chão deste bar, com a luz certa, também tem o que dizer.)"]]);
  }
  else sequence([
   ["DONO DO BAR","Já disse: ou pede uma bebida, ou sai."],
   ["DETETIVE","Estou procurando minha esposa."],
   ["DONO DO BAR","E eu estou procurando cliente que pague. A gente nem sempre acha o que procura, não é?"]]);
  return;
 }
 st.barOwnerTalked=true;
 const late=lateFirstLine("barOwner");
 const lines=[];
 if(late)lines.push(late);
 lines.push(
  ["DETETIVE","Boa noite. Estou procurando minha esposa. Ela desapareceu esta noite, e eu queria saber se alguém estranho passou por aqui."],
  ["DONO DO BAR","Estranho? Aqui? O senhor olhou em volta?"],
  ["DETETIVE","Falo sério. "+clueSentence()+" Alguém levou ela."],
  ["DONO DO BAR",clueEcho()+" O senhor andou bebendo antes de entrar, foi?"],
  ["DETETIVE","Não bebi nada. Preciso de ajuda, não de piada."],
  ["DONO DO BAR","Então escuta, amigo: se você não vai pegar nenhuma bebida, você pode sair daqui."],
  ["DONO DO BAR","Ninguém aqui viu esposa de ninguém. E quem viu, não conta. É a regra da casa."],
  ["DETETIVE","(Ele sabe de alguma coisa. Ou sabe que não deve saber. Nesta noite, dá no mesmo.)"]);
 if(st.afterFaint){st.barProofHint=true;
  lines.push(["DETETIVE","(Ele só vai falar com algo concreto na mão. Uma prova que eu sei — ou algo que a própria polícia saiba e ele tema.)"],
   ["DETETIVE","(A delegacia a esta hora tem policiais de verdade. É lá que eu consigo isso.)"]);}
 sequence(lines,()=>{addJournal("O dono do Anchor","O dono do bar tem carisma zero e informação nenhuma: ou pede uma bebida, ou sai. Tratou o relato como alucinação de bêbado. Ninguém no Anchor conta o que viu — é a regra da casa.");save()});
}
function talkGirl1(){
 if(state.story.girl1Talked){sequence([
  ["UMA GAROTA","Voltou, bonitão? Mudou de ideia?"],
  ["DETETIVE","Continuo procurando minha esposa."],
  ["UMA GAROTA","Então continua, vai. Mas se cansar de procurar sozinho... você sabe onde eu fico."]]);return;}
 state.story.girl1Talked=true;
 const late1=lateFirstLine("girl");
 sequence([...(late1?[late1]:[]),
  ["UMA GAROTA","Olha só quem entrou. Sozinho, de casaco bom, com essa cara de quem perdeu alguma coisa."],
  ["DETETIVE","Perdi. Minha esposa. Ela desapareceu esta noite e estou procurando por ela."],
  ["UMA GAROTA","Esposa? Ai, que pena... Mas ó: por umas moedas, eu faço você esquecer ela por uma hora."],
  ["DETETIVE","Não. Obrigado. Não é isso que eu vim procurar aqui."],
  ["UMA GAROTA","Fiel até de madrugada. Que desperdício."],
  ["DETETIVE","Você viu alguém estranho por aqui nas últimas noites? Alguém que não combina com o lugar?"],
  ["UMA GAROTA","Amor, aqui ninguém combina com lugar nenhum. Mas pergunta pro dono. Ele finge que não vê nada — e é o que melhor sabe fazer."],
  ["DETETIVE","Obrigado. Se lembrar de alguma coisa..."],
  ["UMA GAROTA","Eu te acho. Homem fiel a gente não esquece."]
 ],()=>{addJournal("As garotas do Anchor","As garotas do bar convidaram, ele recusou: está procurando a esposa. Elas provocam, mas observam tudo — e apontaram o dono como quem finge não ver nada.");save()});
}
function talkGirl2(){
 if(state.story.girl2Talked){sequence([
  ["A OUTRA GAROTA","Ainda procurando ela, meu bem?"],
  ["DETETIVE","Ainda. E vou continuar até achar."],
  ["A OUTRA GAROTA","Sorte a dela. Azar o meu."]]);return;}
 state.story.girl2Talked=true;
 const late2=state.story.afterFaint?["A OUTRA GAROTA",clockHour().replace(/^./,c=>c.toUpperCase())+" e esse rosto pálido... Você não veio pelo que os outros vêm, veio?"]:state.story.blackLight?["A OUTRA GAROTA","Três da manhã, casaco bom, cheiro de homem decente. Isso aqui estraga rápido."]:null;
 sequence([...(late2?[late2]:[]),
  ["A OUTRA GAROTA","Você não é daqui, é? Tem cheiro de homem decente. Isso aqui estraga rápido."],
  ["DETETIVE","Moro nesta rua, a poucos passos daqui. Estou procurando minha esposa, ela foi levada esta noite."],
  ["A OUTRA GAROTA","Levada... E você veio procurar num bar? Pobrezinho. Quer companhia pra esquecer um pouco? Eu cobro barato pra homem triste."],
  ["DETETIVE","Não posso. Não quero esquecer. Quero encontrar ela."],
  ["A OUTRA GAROTA","Então escuta um conselho de graça: quem bebe aqui não conta o que viu. Nem pra polícia, nem pra marido desesperado."],
  ["DETETIVE","E você? Viu alguma coisa?"],
  ["A OUTRA GAROTA","Eu vejo tudo, meu bem. É o meu trabalho. Mas o que eu vejo, fica comigo... por enquanto."],
  ["DETETIVE","(Por enquanto. Todo mundo neste bar guarda alguma coisa.)"]
 ],()=>{addJournal("A outra garota do Anchor","A outra garota do bar também convidou, e ele recusou: está procurando a esposa. Ela disse que quem bebe ali não conta o que viu — nem para a polícia, nem para marido desesperado.",null,"outra-garota-anchor");save()});
}
function inspectChemistDoor(){
 if(state.story.interacted?.chemistDoorSeen){transitionRoom("chemist");return}
 state.story.interacted=state.story.interacted||{};state.story.interacted.chemistDoorSeen=true;
 sequence([
 ["DETETIVE","A farmácia. Os garrafões coloridos brilham na vitrine como olhos abertos."],
 ["DETETIVE","Aberta a noite inteira. O atendente da madrugada vê a rua como ninguém vê de dia."]],
 ()=>transitionRoom("chemist"),{defer:true});}
function talkPharmacist(){
 const st=state.story;
 // Regra do Rafa: falar com ele qualquer hora ANTES do desmaio (2h30 ou
 // 3h, com ou sem bastão) qualifica para o símbolo. Desmaiar antes de
 // falar é que perde o símbolo. Sem forquilha invisível.
 if(st.afterFaint){
  if(st.symbolDrawn){sequence([
   ["ATENDENTE DA FARMÁCIA","O caderno continua com o senhor? E a capa, como está?"],
   ["DETETIVE","O desenho continua lá. A tinta não desbotou."],
   ["ATENDENTE DA FARMÁCIA","Então guarde ele perto do peito. E não durma de janela aberta."]]);return;}
  if(!st.pharmacistTalkedBeforeFaint){sequence([
   ["DETETIVE","Preciso falar com o senhor. Aconteceu uma coisa comigo esta noite, eu vi—"],
   ["ATENDENTE DA FARMÁCIA","Não. O senhor não veio aqui antes, e eu não converso com quem chega assim, do nada, com essa cara. Volte de manhã."],
   ["DETETIVE","(Ele me olha como quem já decidiu. Não vai adiantar insistir.)"]],
   ()=>addJournal("A farmácia, tarde demais","O atendente da farmácia não quis conversa. Sem ter falado com ele antes do desmaio, não há abertura — e nenhuma ajuda virá daqui.",null,"farmacia-tarde-demais"));return;}
  sequence([
   ["DETETIVE","Eu voltei. E preciso que o senhor me ouça até o fim, porque ninguém mais vai acreditar."],
   ["DETETIVE","Eu vi coisas esta noite. No meu quarto, na rua. Coisas que somem quando eu pisco e voltam quando eu não quero. Não sei mais o que é real."],
   ["ATENDENTE DA FARMÁCIA","...Eu sabia. Dava para ver no seu rosto, da outra vez. O senhor andou olhando para o que não se olha."],
   ["DETETIVE","O senhor acredita em mim?"],
   ["ATENDENTE DA FARMÁCIA","Eu cresci numa cidadezinha da costa e trabalhei anos com circo, meu amigo. Passei anos ouvindo o que contavam nas estradas, nas cidades pequenas. A maioria ria. Eu aprendi a não rir."],
   ["ATENDENTE DA FARMÁCIA","Me dá o seu caderno."],
   ["NARRAÇÃO","Ele pega uma pena, molha num frasco escuro e desenha na capa do caderno um símbolo de traços firmes, sem hesitar. Como quem já fez isso antes."],
   ["ATENDENTE DA FARMÁCIA","Pronto. Não perca esse caderno, senhor White. Guarde ele com o senhor, aconteça o que acontecer."],
   ["DETETIVE","Por quê? O que o senhor desenhou aí?"],
   ["ATENDENTE DA FARMÁCIA","Uma coisa velha, que aprendi na estrada. Se eu explicar, o senhor não acredita. Se o senhor precisar, vai entender sozinho."]],
   ()=>{st.symbolDrawn=true;addJournal("O símbolo na capa do caderno","O atendente da farmácia desenhou, com tinta escura e traços firmes, um símbolo na capa do caderno dele. Não quis explicar o que era. Só pediu que ele não perdesse o caderno e o guardasse consigo.",null,"simbolo-caderno");showToast("SÍMBOLO DESENHADO NO CADERNO");save()});
  return;
 }
 if(st.pharmacistTalkedBeforeFaint){
  if(st.blackLight&&!st.pharmacistTalked3h){
   st.pharmacistTalked3h=true;
   sequence([
    ["ATENDENTE DA FARMÁCIA","O senhor voltou. E está diferente. Mais tenso. Está no rosto — quem trabalha de madrugada aprende a ler rosto."],
    ["DETETIVE","Achei um rastro. Coisas que só aparecem com a luz certa. Não sei se estou chegando perto ou enlouquecendo."],
    ["ATENDENTE DA FARMÁCIA","As duas coisas costumam andar juntas, por aqui. Continue. Mas se começar a ver o que não devia... volte aqui. Eu vou estar acordado."]],
    ()=>{addJournal("O atendente, outra vez","O atendente da farmácia notou a tensão no rosto do detetive antes de qualquer palavra. Disse que, se ele começar a ver o que não devia, é para voltar.",null,"atendente-outra-vez");save()});
  }else if(st.blackLight){sequence([
   ["ATENDENTE DA FARMÁCIA","Ainda de pé, então. Bom. A noite ainda não acabou com o senhor."],
   ["DETETIVE","Ainda não."]]);}
  else sequence([
   ["ATENDENTE DA FARMÁCIA","Ainda procurando, então. A rua continua aí fora, igualzinha. É assim que ela engana."],
   ["DETETIVE","O senhor fala como quem já viu ela enganar alguém."],
   ["ATENDENTE DA FARMÁCIA","Falo como quem trabalha nela de madrugada."]]);
  return;
 }
 // Primeira conversa antes do desmaio — às 2h30 ou já com o bastão, às 3h.
 // Pegar o bastão antes não fecha esta porta: ele recebe bem nas duas.
 st.pharmacistTalkedBeforeFaint=true;
 const journal=()=>{addJournal("O atendente da farmácia","O atendente noturno é tatuado nos antebraços e no pescoço. Disse que coisas estranhas acontecem em Blackmoor à noite, que já viu vultos na rua e que, se a noite ficar estranha demais, a farmácia fica aberta. O detetive não acreditou. Ainda.",null,"atendente-farmacia");save()};
 if(st.blackLight){
  st.pharmacistTalked3h=true;
  sequence([
   ["DETETIVE","Boa noite. Desculpe a hora. Estou procurando minha esposa — ela foi levada de casa esta noite, e eu não sei nem por onde começar."],
   ["ATENDENTE DA FARMÁCIA","Levada. Hm. E o senhor entrou aqui com um bastão de luz negra na mão e essa cara de quem viu o que não devia. A noite está rendendo, pelo visto."],
   ["DETETIVE","O senhor já ouviu essa palavra antes? Levada?"],
   ["ATENDENTE DA FARMÁCIA","Ouvi muita coisa, trabalhando de madrugada. Coisas estranhas acontecem nesta cidade à noite, meu amigo. Eu já vi vultos na rua que não eram de gente voltando para casa."],
   ["DETETIVE","Vultos. O senhor está falando sério?"],
   ["ATENDENTE DA FARMÁCIA","Estou falando o que eu vi. Cresci numa cidadezinha da costa, trabalhei anos com circo na estrada. Aprendi a não rir do que não entendo. Se o senhor acredita, é problema seu — por enquanto."],
   ["ATENDENTE DA FARMÁCIA","...O senhor está com um cheiro estranho. Não é daqui de dentro."],
   ["DETETIVE","Que cheiro?"],
   ["ATENDENTE DA FARMÁCIA","Nada. Esquece. Vá procurar sua esposa. E se começar a ver o que não devia... volte aqui. A farmácia fica aberta."]],
   journal);
  return;
 }
 st.pharmacistTalked230=true;
 sequence([
  ["DETETIVE","Boa noite. Desculpe a hora. Estou procurando minha esposa — ela foi levada de casa esta noite, e eu não sei nem por onde começar."],
  ["ATENDENTE DA FARMÁCIA","Levada. Hm. O senhor é o primeiro que entra aqui e fala essa palavra sem rir depois."],
  ["DETETIVE","O senhor já ouviu essa palavra antes?"],
  ["ATENDENTE DA FARMÁCIA","Ouvi muita coisa, trabalhando de madrugada. Coisas estranhas acontecem nesta cidade à noite, meu amigo. Eu já vi vultos na rua que não eram de gente voltando para casa."],
  ["DETETIVE","Vultos. O senhor está falando sério?"],
  ["ATENDENTE DA FARMÁCIA","Estou falando o que eu vi. Cresci numa cidadezinha da costa, trabalhei anos com circo na estrada. Aprendi a não rir do que não entendo. Se o senhor acredita, é problema seu — por enquanto."],
  ["ATENDENTE DA FARMÁCIA","...O senhor está com um cheiro estranho. Não é daqui de dentro."],
  ["DETETIVE","Que cheiro?"],
  ["ATENDENTE DA FARMÁCIA","Nada. Esquece. Vá procurar sua esposa. E se a noite ficar estranha demais... a farmácia fica aberta."]],
  journal);
}
function inspectCarboys(){sequence([
 ["DETETIVE","Garrafões de vidro com líquidos verde, vermelho e azul, acesos na vitrine."],
 ["DETETIVE","De longe, parecem olhos. De perto, continuam parecendo."]],
 ()=>addJournal("Os garrafões","Os garrafões coloridos da farmácia brilham a noite inteira na vitrine, mudando de cor devagar."));}

// --- Ato final: ambientes da casa abandonada (personagens/ações depois) ---
function inspectGardenGate(){say("DETETIVE","Trancado atrás de mim. A chave gira, mas o ferro não cede para fora. (Não volto sem ela.)")}
function inspectLitWindow(){sequence([
 ["DETETIVE","Uma janela acesa lá em cima. Cortina entreaberta... vultos, talvez. Não dá para ver quem está lá dentro."],
 ["DETETIVE","Mas alguém está. A casa inteira escura, e um quarto acordado às cinco da manhã."]])}
function inspectGardenTrail(){const st=state.story;const seen=[st.wetTrailChecked||st.traceChecked?"o do meu quarto":null,st.tracesStreet1||st.tracesStreet2?"o da calçada":null,st.tracesBar?"o do bar":null].filter(Boolean);sequence([
 ["DETETIVE","O rastro outra vez. Arrastado, úmido, brilhando fraco nas pedras — da rua até a porta da casa."],
 ["DETETIVE",seen.length?"Todos os rastros da noite terminam aqui: "+seen.join(", ")+". Todos.":"Ele termina aqui, na porta desta casa. É aqui que a noite estava escondida."]],
 ()=>addJournal("O jardim","O portão fechou atrás dele. No caminho de pedra, o rastro arrastado de água salgada leva até a porta da casa abandonada, e uma única janela está acesa no andar de cima.",null,"jardim-casa"))}
function inspectGardenDoorLocked(){say("DETETIVE","A porta para o jardim. Não. Não saio daqui sem ela — e o portão, lá fora, já decidiu isso por mim.")}
function inspectNamesList(){const st=state.story;const first=!st.namesListSeen;st.namesListSeen=true;const lines=[
 ["NARRAÇÃO","Uma lista, escrita à mão, com nomes de mulheres e datas. Quatro nomes, quatro noites. E um quinto, por último, sem data."],
 ["DETETIVE","Helena White. Sem data de conclusão. (Ainda dá tempo. Meu Deus, ainda dá tempo.)"]];
 if(st.officersHeard)lines.push(["DETETIVE","(Os três casos dos policiais, mais a esposa do marido da pensão. Estavam todos aqui, escritos, enquanto a delegacia fingia que não. E o meu caso nem entrou no registro deles — entrou no deles.)"]);
 sequence(lines,()=>addJournal("A lista de nomes","No hall da casa abandonada, uma lista manuscrita: quatro mulheres com datas — e Helena White por último, a quinta, sem data de conclusão. Ainda dá tempo.",null,"lista-nomes"))}
function inspectBlockedStairs(){say("DETETIVE","A escada para cima, lacrada com tábuas. O que quer que aconteça nesta casa, acontece embaixo.")}
function inspectCoveredFurniture(){sequence([
 ["DETETIVE","Móveis cobertos com lençóis, como numa casa de mortos. Mas as velas são de hoje — a cera ainda está mole."],
 ["DETETIVE","Alguém mantém esta casa. Alguém espera aqui dentro."]])}
function inspectTownMap(){const st=state.story;if(st.mapSeen){say("DETETIVE","O mapa continua lá: Blackmoor é só um ponto entre cidadezinhas do interior.");return}st.mapSeen=true;sequence([
 ["NARRAÇÃO","Um mapa grande, com alfinetes e linhas vermelhas ligando cidadezinhas do interior. Blackmoor é só um dos pontos."],
 ["DETETIVE","Começar pequeno. Cidades onde ninguém repara quando uma mulher some da cama. E depois... as grandes."],
 ["DETETIVE","(Não é um culto de esquina. É uma rede. E Blackmoor é onde ela está nascendo.)"]],
 ()=>addJournal("O mapa","Na biblioteca, um mapa liga Blackmoor a outras cidadezinhas do interior com linhas vermelhas. A seita começa pequena, onde ninguém repara — para depois crescer.",null,"mapa-seita"))}
function inspectSectDiary(){const st=state.story;if(st.diarySeen){say("DETETIVE","Os diários continuam sobre a mesa. Rituais, datas — e o Anchor como ponto de encontro.");return}st.diarySeen=true;sequence([
 ["NARRAÇÃO","Diários com a mesma caligrafia da lista. Rituais, datas, nomes de lugares — e uma anotação sobre o The Anchor: \"ponto de encontro, como sempre\"."],
 ["DETETIVE",(st.barOwnerTalked||st.girl1Talked||st.girl2Talked||st.tracesBar)?"O grupo estranho do bar. Os capuzes. Bebiam a poucos passos daqui enquanto ela estava...":"O bar da rua era o ponto de encontro deles. A poucos passos daqui, enquanto ela estava..."],
 ["DETETIVE","Eles escrevem sobre \"abrir a porta\" como quem fala de uma visita. Como se o que vem do outro lado fosse um hóspede."]],
 ()=>addJournal("Os diários da seita","Diários na biblioteca registram rituais e datas. O The Anchor era ponto de encontro deles. Falam de \"abrir a porta\" para o que vem do outro lado.",null,"diarios-seita"))}
function inspectGestationRegister(){const st=state.story;if(st.pregnancyKnown){say("DETETIVE","Um mês. Dois. Quatro. Seis. Oito. Helena é a primeira da fila — e ainda dá tempo.");return}st.pregnancyKnown=true;setExpression("grief",30);sequence([
 ["NARRAÇÃO","Um registro, em colunas: nome, idade... e meses de gestação. Um mês. Dois. Quatro. Seis. Oito."],
 ["DETETIVE","Helena White. Um mês."],
 ["DETETIVE","Um mês. Ela não sabia. Eu não sabia. (Um filho. Nós íamos ter um filho — e eles sabiam antes de nós.)"],
 ["DETETIVE","É por isso. Só mulheres grávidas. Duas vidas numa só — é isso que eles estão drenando."]],
 ()=>addJournal("Um mês","O registro da seita lista as cinco com os meses de gestação: 1, 2, 4, 6 e 8. Helena está de um mês. Nenhum dos dois sabia. É por isso que só levam mulheres grávidas.",null,"gravidez-helena"))}
function inspectMembersRegister(){const st=state.story;if(st.membersSeen){say("DETETIVE","Nomes, endereços, ocupações. Vizinhos. A seita mora na cidade, disfarçada de gente.");return}st.membersSeen=true;const lines=[
 ["NARRAÇÃO","Nas estantes, um registro de membros: nomes, endereços, ocupações. Gente comum de Blackmoor."],
 ["DETETIVE",st.drawingSeen?"Um sobrenome que eu conheço. Da rua da escola. Pai de uma criança da turma da Helena.":"Gente que eu cruzo na rua. Que compra pão, que cumprimenta."]];
 if(st.drawingSeen)lines.push(["DETETIVE","(A criança que desenhou o monstro viu o próprio pai falando com ele. E desenhou, porque era o único jeito de contar.)"]);
 lines.push(["DETETIVE","Não são só encapuzados. São vizinhos. Pais. A seita mora na cidade, disfarçada de gente."]);
 sequence(lines,()=>addJournal("O registro de membros","A seita tem membros comuns de Blackmoor, com nome e endereço."+(st.drawingSeen?" Um deles é pai de uma criança da turma de Helena — a criança do desenho viu o pai falando com a criatura.":""),null,"registro-membros"))}
function openSectChest(){const st=state.story;
 if(st.chestOpened){say("DETETIVE","O baú, já vazio do que importava. Dinamite e fumaça — ferramentas de quem não tem arma nem treino.");return}
 st.chestOpened=true;st.hasDynamite=true;st.hasSmokeBomb=true;
 sequence([
  ["NARRAÇÃO","No baú, entre papéis e cordas: um feixe de dinamite com pavio. E uma esfera de metal pesada, de um tipo que ele só viu em manual."],
  ["DETETIVE","Dinamite. E uma bomba de fumaça. (Eles guardam isto para quê? Para a casa, se algo der errado? Ou para a cidade?)"],
  ["DETETIVE","Não tenho arma. Não tenho treino. Mas tenho isto — e uma pilastra lá embaixo com o nome dela."]],
  ()=>{addItem("Dinamite","Um feixe de dinamite com pavio, tirado do baú da biblioteca da casa abandonada.","assets/items/dinamite.png?v=20261222p31");
       addItem("Bomba de fumaça","Uma esfera de metal pesada. Ao cair, levanta uma nuvem de fumaça — tempo comprado, não segurança.","assets/items/bomba_fumaca.png?v=20261222p31");
       addJournal("O baú","No baú da biblioteca: dinamite com pavio e uma bomba de fumaça. Sem arma e sem treino, é o que ele tem.",null,"bau-biblioteca");save()})}
function inspectRitualPillar(){plantDynamite()}
function inspectRitualCircle(){
 if(state.final.phase==="hidden"&&state.story.hasSmokeBomb&&state.story.symbolDrawn&&!state.final.circleSmokeArmed){
  // Tocar no círculo com o símbolo pronto não queima a escolha do
  // Final A sem confirmação: primeiro toque avisa, segundo joga.
  state.final.circleSmokeArmed=true;
  sequence([
   ["DETETIVE","(O caderno está quente no meu bolso. O símbolo quer ser usado.)"],
   ["DETETIVE","(Se eu jogar a fumaça, é a nuvem contra o relógio — e o símbolo fica para trás. Tocar no círculo de novo é escolher a fumaça.)"]]);
  return;
 }
 if(state.final.phase==="hidden"&&state.story.hasSmokeBomb){state.final.circleSmokeArmed=false;throwSmokeBomb();return}
 sequence([
  ["DETETIVE","O círculo desenhado no chão de pedra. O mesmo olho, os mesmos cinco tentáculos — em volta de um vazio que pulsa."],
  ["DETETIVE",state.story.symbolDrawn?"É aqui que eles abrem a porta. E o caderno está quente na minha mão...":"É aqui que eles abrem a porta. Sem fumaça e sem outra janela, eu não saio de trás da pilastra vivo."]],
  ()=>addJournal("O subsolo","Sob a casa abandonada: três cultistas encapuzados em volta de um círculo de ritual, cinco mulheres penduradas pelos pulsos em ordem de gestação — Helena a primeira —, uma criatura de guarda junto a uma fenda roxa que solta agulhas de luz. É aqui que eles abrem a porta.",null,"subsolo-ritual"))}
function inspectRitualChains(o){
 const i=Math.max(0,Math.min(4,(parseInt(String(o?.id||"ritualChain1").slice(-1),10)||1)-1));
 const f=state.final;
 if(f.freed[i]){say("DETETIVE",i===0?"Helena está solta, encostada na pilastra, respirando. Falta tirar as outras.":"Ela já está solta.");return}
 if(f.phase==="symbol"||f.phase==="smoke"){freeWoman(i);return}
 setExpression("grief",20);
 sequence([
  ["DETETIVE",i===0?(state.story.pregnancyKnown?"Helena. Pendurada pelos pulsos, respirando devagar. Um mês de gestação e ela nem sabia.":"Helena. Pendurada pelos pulsos, respirando devagar. Viva. Graças a Deus, viva."):("A "+(i+1)+"ª da fila: "+(state.story.pregnancyKnown?WOMAN_MONTHS[i]+" meses de gestação, ":"grávida, ")+"pendurada pelos pulsos, respirando devagar. Nenhuma acordada. Nenhuma morta.")],
  ["DETETIVE",state.story.pregnancyKnown?"(O ritual está drenando as cinco ao mesmo tempo. Começando pelo que elas carregam. Preciso de uma janela: o símbolo... ou a fumaça.)":"(Preciso de uma janela para soltar as correntes: o símbolo... ou a fumaça.)"]])}
function inspectPortalGlow(){sequence([
 ["DETETIVE","A fenda na parede respira. Roxa, molhada, com cheiro de maré."],
 ["DETETIVE","(Ela está esperando para abrir. E o que está do outro lado está esperando junto.)"]])}
function inspectBasementStairs(){
 const f=state.final;
 if(f.locked||f.phase==="paralyzed"||f.phase==="epilogue")return;
 if(f.phase==="symbol"){
  if(freedCount()===5){endingAExit();return}
  say("DETETIVE","Não saio daqui com mulher ainda nas correntes. Todas as cinco. Depois, a escada.");return;
 }
 if(f.phase==="smoke"){
  if(freedCount()===5){startEndingCSequence();return}
  if(f.freed[0]&&freedCount()===1){
   if(f.fleeArmed){f.fleeArmed=false;endingB();return}
   f.fleeArmed=true;
   sequence([
    ["DETETIVE","Só a Helena está solta. Se eu subir agora e acender o pavio, a casa cai — com as outras quatro ainda nas correntes."],
    ["DETETIVE","(Tocar na escada de novo é escolher isso. Só ela. Meu Deus, só ela.)"]]);
   return;
  }
  say("DETETIVE",f.freed[0]?"Não consigo deixar as que ainda estão presas — nem as que já soltei. Todas, ou a fumaça decide.":"Não vou embora sem ela. As correntes, rápido — a nuvem está afinando.");
  return;
 }
 transitionRoom("finalHall");
}
// --- Ato final: os quatro finais (Rafael, 2026-12-22) ---
// Sem combate: símbolo do caderno (A) ou fumaça que compra tempo (B/C/D).
// Dinamite plantada é pré-requisito da fumaça; antes de plantar/jogar ele
// pode subir de volta à biblioteca (sem softlock sem itens). Checkpoint ao
// descer e ao plantar; nenhum save durante a fumaça.
const WOMAN_X=[400,472,544,616,688];
const WOMAN_MONTHS=[1,2,4,6,8];
function removeItem(name){state.inventory=state.inventory.filter(x=>!x.name.startsWith(name))}
function freedCount(){return state.final.freed.filter(Boolean).length}
function syncNotebookGlow(){
 const btn=document.querySelector('.hud-button[data-panel="journal"]');
 if(btn)btn.classList.toggle("notebook-glow",state.room==="basement"&&state.story.symbolDrawn&&state.final.phase==="hidden");
}
function captureSnapshot(room,x,y,storyOverride){
 return{version:SAVE_VERSION,room,player:{x,y},journal:JSON.parse(JSON.stringify(state.journal)),
  inventory:JSON.parse(JSON.stringify(state.inventory)),
  story:JSON.parse(JSON.stringify(storyOverride||state.story)),
  objectFlags:JSON.parse(JSON.stringify(state.objectFlags)),
  playerEntityFlags:{...state.player.entity.flags}};
}
function storeCheckpoint(key,data){if(state.preview)return;try{localStorage.setItem(key,JSON.stringify(data))}catch(e){}}
function readCheckpoint(key){try{const d=JSON.parse(localStorage.getItem(key)||"null");return isPlainObject(d)&&isPlainObject(d.story)?d:null}catch(e){return null}}
function saveGateCheckpoint(){
 if(state.preview||state.story.enteredGarden)return;
 const story={...state.story,enteredGarden:false,enteredFinalHall:false,enteredLibrary:false,enteredBasement:false,
  namesListSeen:false,mapSeen:false,diarySeen:false,membersSeen:false,pregnancyKnown:false,chestOpened:false,
  hasDynamite:false,hasSmokeBomb:false,dynamitePlanted:false,symbolUsed:false,smokeUsed:false,endingDone:false,
  freedWoman1:false,freedWoman2:false,freedWoman3:false,freedWoman4:false,freedWoman5:false};
 const data=captureSnapshot("garden",120,500,story);
 data.inventory=data.inventory.filter(x=>!x.name.startsWith("Dinamite")&&!x.name.startsWith("Bomba de fumaça"));
 storeCheckpoint("osussurro-gate-checkpoint",data);
}
function saveBasementCheckpoint(){
 if(state.preview||state.story.endingDone)return;
 state.story.finalCheckpoint=true;
 storeCheckpoint("osussurro-basement-checkpoint",captureSnapshot("basement",100,505));
}
function endingRecord(){
 try{const r=JSON.parse(localStorage.getItem("osussurro-ending")||"null");return isPlainObject(r)?r:null}catch(e){return null}
}
function mergeEndingSeen(){
 const rec=endingRecord();
 if(rec&&Array.isArray(rec.seen))rec.seen.forEach(k=>{if(["A","B","C","D"].includes(k))state.story["ending"+k+"Seen"]=true});
}
function applySnapshot(d){
 state.room=rooms[d.room]?d.room:"garden";
 state.story=sanitizeStory(d.story);
 state.journal=sanitizeJournal(d.journal);
 state.inventory=sanitizeInventory(d.inventory);
 state.objectFlags=sanitizeFlags(d.objectFlags);
 state.final=freshFinal();state.cutscene=null;state.cutsceneQueue=[];state.dialogue=null;state.dialogueQueue=[];
 state.pendingSequences=[];state.fade=0;state.fadeTarget=0;fadeGeneration++;
 Object.values(rooms).forEach(room=>room.objects.forEach(o=>{o.flags={...(OBJECT_DEFINITIONS[o.id]?.flags||{}),...(state.objectFlags[o.id]||{})}}));
 migrateStory(state.story,state.room);mergeEndingSeen();
 const safe=clampToWalkable(finiteOr(d.player?.x,120),finiteOr(d.player?.y,500));
 state.player.x=safe.x;state.player.y=safe.y;state.player.path=[];state.player.moving=false;
 setClock(clockTextForRank(state.story.clockRank),true);setRoomLabel(state.room);
 $("dialogue").classList.add("hidden");closePanel();syncNotebookGlow();
}
function returnToGate(){
 if(state.preview){resetPrologue();return}
 if(!state.story.endingDone&&!state.story.hasKey&&!state.story.gateOpened){showToast("O PORTÃO AINDA NÃO FOI ALCANÇADO");return}
 let data=readCheckpoint("osussurro-gate-checkpoint");
 if(!data){
  // Save antigo já dentro da casa: sintetiza o portão a partir do estado
  // atual, limpando só o que pertence ao ato final.
  const story={...state.story,enteredGarden:false,enteredFinalHall:false,enteredLibrary:false,enteredBasement:false,
   namesListSeen:false,mapSeen:false,diarySeen:false,membersSeen:false,pregnancyKnown:false,
   chestOpened:false,hasDynamite:false,hasSmokeBomb:false,dynamitePlanted:false,symbolUsed:false,smokeUsed:false,endingDone:false,finalCheckpoint:false,
   freedWoman1:false,freedWoman2:false,freedWoman3:false,freedWoman4:false,freedWoman5:false,clockRank:6};
  data=captureSnapshot("garden",120,500,story);
  data.inventory=data.inventory.filter(x=>!x.name.startsWith("Dinamite")&&!x.name.startsWith("Bomba de fumaça"));
  data.journal=data.journal.filter(e=>!["lista-nomes","mapa-seita","diarios-seita","registro-membros","gravidez-helena","bau-biblioteca","dinamite-plantada","fumaca-ritual","luz-caderno","subsolo-ritual","jardim-casa"].includes(e.id)&&!/^final-[abcd]$/.test(e.id||""));
 }
 const seenBefore=["A","B","C","D"].filter(k=>state.story["ending"+k+"Seen"]);
 applySnapshot(data);
 seenBefore.forEach(k=>state.story["ending"+k+"Seen"]=true);
 state.story.endingDone=false;state.final=freshFinal();
 openRoomWithFade("garden");save();
 showToast("BLACKMOOR · 5H DA MANHÃ · O PORTÃO");
 sequence([["NARRAÇÃO","O portão range atrás dele — e fecha. Outra vez, a noite pode terminar de outro jeito."],
  ["DETETIVE","(Não volto sem ela.)"]]);
}
function plantDynamite(){
 const st=state.story;
 if(state.room!=="basement"||state.final.phase!=="hidden")return;
 if(st.dynamitePlanted){say("DETETIVE","A dinamite já está plantada na base da pilastra, pavio enrolado, esperando uma mão. A minha.");return}
 if(!st.hasDynamite){sequence([
  ["DETETIVE","Se esta pilastra cair, a casa cai junto. Mas com as mãos eu não derrubo pedra."],
  ["DETETIVE","(A biblioteca. Se esta casa guarda ferramentas para o fim do mundo, é lá.)"]]);return}
 st.dynamitePlanted=true;st.hasDynamite=false;removeItem("Dinamite");
 sequence([
  ["NARRAÇÃO","Atrás da pilastra, sem tirar os olhos do círculo, ele encaixa o feixe de dinamite na base da pedra e desenrola o pavio."],
  ["DETETIVE","(Plantada. Se eu acender, a casa inteira vem abaixo — eles, o portal, tudo. Só preciso do momento certo.)"]],
  ()=>{addJournal("A dinamite plantada","Dinamite plantada na base da pilastra do subsolo. Se a pilastra cair, a casa cai junto.",null,"dinamite-plantada");saveBasementCheckpoint();save()});
}
function useNotebookSymbol(){
 const st=state.story;
 if(state.room!=="basement"||!st.symbolDrawn||state.final.phase!=="hidden")return;
 st.symbolUsed=true;state.final.phase="light";state.final.locked=true;stopPlayer();
 setExpression("determined",30);
 runCutscene([
  stepDialogue([
   ["DETETIVE","O caderno está quente. O símbolo na capa... ele está brilhando."],
   ["DETETIVE","(É isto. Tem que ser isto. Olha para cá, todos vocês.)"],
   ["DETETIVE","Então olha para isto."]]),
  stepWait(1.15),
  stepDo(()=>{state.final.enemies="falling";state.final.enemyFallStart=performance.now();state.final.portal="collapsed"}),
  stepWait(2.85),
  stepDo(()=>{state.final.enemies="down";state.final.phase="symbol";state.final.locked=false;
   addJournal("A luz do caderno","O símbolo desenhado na capa do caderno expandiu uma luz que cegou cultistas e criatura e fez o portal colapsar. Sem confronto. Agora, libertar as cinco.",null,"luz-caderno");save()}),
  stepDialogue([
   ["NARRAÇÃO","A luz sai da capa do caderno como um amanhecer dentro da pedra. Os três encapuzados fraquejam em tempos diferentes, cobrindo os olhos, joelhos cedendo até desabarem no chão. A criatura recua cambaleando para a parede, tentáculos sobre os olhos espalhados pelo corpo, e tomba por último. A fenda roxa se fecha como uma boca."],
   ["DETETIVE","Funcionou. Meu Deus, funcionou. Helena — já vou. Uma a uma, todas vocês."]]),
  stepDo(()=>showToast("LIBERTE AS CINCO · TOQUE NAS CORRENTES"))
 ]);
}
function throwSmokeBomb(){
 const st=state.story;
 if(state.room!=="basement"||state.final.phase!=="hidden")return;
 if(!st.hasSmokeBomb){say("DETETIVE","Sem fumaça e sem símbolo, sair de trás da pilastra é ser visto. Preciso de uma janela — a biblioteca pode ter uma.");return}
 if(!st.dynamitePlanted){sequence([
  ["DETETIVE","(Primeiro a pilastra. Se eu jogar a fumaça sem a dinamite plantada, compro segundos e não mudo nada.)"],
  ["DETETIVE","A dinamite na base da pedra. Depois, a nuvem."]]);return}
 st.hasSmokeBomb=false;st.smokeUsed=true;removeItem("Bomba de fumaça");
 state.final.phase="smoke";state.final.fleeArmed=false;state.final.smokeDuration=state.previewKind==="ending-d"?12000:34000;
 state.final.smokeEndsAt=performance.now()+state.final.smokeDuration;
 setExpression("determined",40);
 sequence([
  ["NARRAÇÃO","A esfera de metal rola pelo chão de pedra e estoura no meio do círculo. A nuvem sobe de uma vez — cinzenta, densa, engolindo cultistas, monstro e portal."],
  ["DETETIVE","Agora. Enquanto a nuvem dura. As correntes, uma a uma — rápido, Luke, rápido."]],
  ()=>{addJournal("A fumaça","A bomba de fumaça cegou o ritual por alguns segundos. O tempo da nuvem é o tempo de libertar as mulheres.",null,"fumaca-ritual")});
 showToast("A NUVEM ESTÁ AFINANDO · LIBERTE AS MULHERES");
}
function freeWoman(i){
 const f=state.final;f.fleeArmed=false;
 if(f.freed[i]||f.freeing)return;
 if(f.phase!=="symbol"&&f.phase!=="smoke")return;
 f.freeing={i,until:performance.now()+(f.phase==="symbol"?1600:2400)};
 state.player.dir="north";setExpression("determined",10);
}
function completeFreeWoman(i){
 const f=state.final;
 if(f.phase!=="symbol"&&f.phase!=="smoke")return; // libertação não vaza para dentro de B/D
 f.freed[i]=true;state.story["freedWoman"+(i+1)]=true;
 f.positions[i]={x:WOMAN_X[i],y:512,moving:false};
 if(i===0){f.helenaFollow=true;
  if(f.phase==="symbol"){sequence([
   ["ESPOSA","Luke...? Luke, é você? Eu sonhei com água. Com um cheiro de maré e mãos..."],
   ["DETETIVE","Sou eu. Acabou a parte pior. Consegue ficar de pé? Fica atrás de mim, eu solto as outras."],
   ["ESPOSA","Um mês, Luke. Eles disseram um mês. Nós íamos..."],
   ["DETETIVE",state.story.pregnancyKnown?"Eu sei. Eu sei. A gente conversa lá fora, no amanhecer.":"Um mês...? Meu Deus. A gente conversa lá fora, no amanhecer."]]);
  state.story.pregnancyKnown=true;}
  else showToast("HELENA SOLTA · ELA SEGUE VOCÊ");
 }else if(f.phase==="symbol"){
  const lines=["Eu ouvia eles cantando. O tempo todo, cantando.","Não deixem eles pegarem meu bebê. Por favor.","Eu sabia que alguém vinha. Eu sabia.","Obrigada... obrigada. Meu marido está na pensão, ele não sabe de nada..."];
  sequence([["MULHER",lines[i-1]||"Obrigada."]]);
 }else showToast("UMA A MENOS NAS CORRENTES · "+freedCount()+" DE 5");
 if(f.phase==="symbol"){
  save();
  if(freedCount()===5)showToast("TODAS SOLTAS · SAIA PELA ESCADA");
 }
 if(f.phase==="smoke"&&freedCount()===5)startEndingCSequence();
}
// Final C encenado (Rafael, 2026-12-22): nada de paralisar a Helena no
// instante em que a última corrente cai. A última mulher sai correndo da
// sala, a fumaça acaba, e só quando o Luke está saindo com a Helena —
// a caminho da escada — é que ela é paralisada. Aí segue a cutscene.
function startEndingCSequence(){
 const f=state.final;
 if(f.phase!=="smoke"||freedCount()!==5||f.endingCStarted)return;
 f.endingCStarted=true;f.locked=true;stopPlayer();
 // A nuvem afina no ritmo da fuga: ela dura o bastante para a última
 // sair da sala e acaba logo depois — nunca um relógio parado no ar
 // enquanto todo mundo já saiu (nem encurta a fuga de quem ainda corre).
 const escapeSpeed=[0,195,168,142,118];
 let escapeMs=0;
 f.positions.forEach((pos,i)=>{
  if(i>0&&pos&&!f.gone[i])escapeMs=Math.max(escapeMs,(pos.x-72)/escapeSpeed[i]*1000);
 });
 f.smokeEndsAt=Math.min(f.smokeEndsAt,performance.now()+escapeMs+1800);
 const stepWaitUntil=fn=>()=>fn();
 const stepLukeRunToStairs=tx=>dt=>{
  const p=state.player,dx=tx-p.x;
  p.cutsceneMoving=Math.abs(dx)>4;p.idleTime=0;
  if(p.cutsceneMoving){p.x+=Math.sign(dx)*Math.min(152*dt,Math.abs(dx));p.dir=dx<0?"west":"east";
   p.animElapsed+=dt;if(p.animElapsed>.11){p.animElapsed=0;p.animFrame=(p.animFrame+1)%6}}
  // Helena vem pelo tracking: a paralisia só pega quando ela está
  // saindo junto dele, perto da escada — nunca largada no meio da sala.
  const hp=f.positions[0];
  return Math.abs(dx)<=4&&(!hp||Math.abs(hp.x-(tx+62))<=34);
 };
 runCutscene([
  // 1) A última mulher sai correndo da sala (gone = sumiu escada acima).
  stepWaitUntil(()=>[1,2,3,4].every(i=>f.gone[i])),
  // 2) A fumaça acaba de afinar até sumir.
  stepWaitUntil(()=>performance.now()>=f.smokeEndsAt),
  stepWait(.7),
  // 3) Luke sai com a Helena, correndo para a escada...
  stepLukeRunToStairs(196),
  // 4) ...e a dois passos dela, a paralisia pega. Segue a cutscene do C.
  stepDo(()=>endingC())
 ]);
}
function updateFinal(dt){
 const f=state.final,now=performance.now();
 if(f.shake>0)f.shake=Math.max(0,f.shake-dt);
 if(f.tremor>0)f.tremor=Math.max(0,f.tremor-dt*.45);
 if(f.dust>0)f.dust=Math.max(0,f.dust-dt*.28);
 if(f.flash>0)f.flash=Math.max(0,f.flash-dt*1.8);
 if(f.phase==="light")f.light=Math.min(1,f.light+dt/2.4);
 else if(f.light>0&&f.phase!=="epilogue")f.light=Math.max(0,f.light-dt*.25);
 if(f.freeing&&now>=f.freeing.until){const i=f.freeing.i;f.freeing=null;
  if(f.phase==="symbol"||f.phase==="smoke")completeFreeWoman(i)}
 // Helena segue o Luke (tracking) até o fim; as outras fogem para a
 // escada — poucos meses correndo, muitos meses andando rápido.
 f.helenaMoving=false;
 if(f.helenaFollow&&f.freed[0]&&f.positions[0]&&!f.meeting&&f.phase!=="paralyzed"&&
    ["basement","finalHall","garden","street2"].includes(state.room)){
  const hp=f.positions[0],p=state.player;
  const tx=Math.max(46,Math.min(914,p.x+(p.x<480?62:-62))),ty=p.y;
  const dx=tx-hp.x,dy=ty-hp.y,d=Math.hypot(dx,dy);
  if(d>14){const sp=Math.min(185,60+d*1.6)*dt;hp.x+=dx/d*Math.min(sp,d);hp.y+=dy/d*Math.min(sp,d);f.helenaMoving=true;hp.dir=dx>=0?"east":"west"}
 }
 const escapeSpeed=[0,195,168,142,118];
 f.positions.forEach((pos,i)=>{
  if(!pos||i===0||f.gone[i]||f.phase==="paralyzed")return;
  if((f.phase==="smoke"||f.phase==="symbol")&&state.room==="basement"){
   pos.moving=true;pos.x-=escapeSpeed[i]*dt;if(pos.x<=72){f.gone[i]=true;pos.moving=false}
  }
  // Fora do subsolo quem manda no moving são os passos da cutscene
  // (corrida ao portão e chegada na rua): não zerar aqui, senão elas
  // deslizam em idle em vez de correr.
 });
 // Com as cinco soltas quem manda é startEndingCSequence (a última sai,
 // a fumaça acaba, Luke sai com a Helena e aí ela paralisa) — o relógio
 // da fumaça nunca dispara o D nem o C por conta própria nesse estado.
 // O relógio da fumaça pausa fora do jogo jogável: menu, painel
 // (caderno/bolso), diálogo e segundo plano não disparam o Final D
 // atrás da tela nem gravam final sem jogar. A nuvem espera.
 if(f.phase==="smoke"&&(state.atMenu||state.panel||state.dialogue||document.hidden)){
  f.smokeEndsAt+=dt*1000;
  if(f.freeing)f.freeing.until+=dt*1000;
 }
 if(f.phase==="smoke"&&now>=f.smokeEndsAt&&freedCount()<5&&!state.cutscene&&!state.dialogue&&!state.panel&&!state.atMenu&&!document.hidden){
  // A fumaça acabou: paralisia e medo (Final D), mesmo com Helena solta
  // se ele não fugiu a tempo.
  endingD();
 }
 syncNotebookGlow();
}
function recordEnding(letter,data){
 const st=state.story;st.endingDone=true;st["ending"+letter+"Seen"]=true;setStage("ending");
 setClock("BLACKMOOR · 1926 · 7H DA MANHÃ");
 const prev=endingRecord()||{seen:[]};
 const seen=[...new Set([...(prev.seen||[]),letter])];
 const record={ending:letter,seen,symbolUsed:!!st.symbolUsed,
  helenaAlive:data.helenaAlive,childAlive:data.childAlive,othersAlive:data.othersAlive,
  cultAlive:data.cultAlive,monsterAlive:data.monsterAlive,cityTaken:!!data.cityTaken,
  sanity:data.sanity,at:new Date().toISOString()};
 if(!state.preview){try{localStorage.setItem("osussurro-ending",JSON.stringify(record))}catch(e){}}
 addJournal(data.journalTitle,data.journalText,null,"final-"+letter.toLowerCase());
 return record;
}
let endingWhisperTimers=[];
function clearEndingWhisper(){
 endingWhisperTimers.forEach(clearTimeout);endingWhisperTimers=[];
 const el=$("ending-whisper");if(el)el.classList.add("hidden");
}
function finishEpilogue(letter){
 state.final.phase="epilogue";state.final.locked=true;state.final.ending=letter;state.final.dawn=1;
 save(true); // epílogo grava mesmo dentro da cutscene final
 // Fim de jogo (Rafael, 2026-12-23): o jogador não seleciona menu.
 // Depois do CONTINUA.../diálogo final, fade out, a mensagem
 // "OS SUSSURROS CONTINUARÃO" sobe no preto e o jogo volta sozinho
 // ao menu principal. VOLTAR AO PORTÃO continua acessível carregando
 // o epílogo salvo (Carregar) e abrindo o painel MENU.
 clearEndingWhisper();
 const begin=()=>{
  if(state.dialogue||state.cutscene){endingWhisperTimers.push(setTimeout(begin,250));return}
  closePanel();
  state.fadeTarget=1;
  endingWhisperTimers.push(setTimeout(()=>{
   $("ending-whisper").classList.remove("hidden");
   endingWhisperTimers.push(setTimeout(()=>{
    clearEndingWhisper();
    state.fade=0;state.fadeTarget=0;fadeGeneration++;
    showMainMenu();
   },2900));
  },1300));
 };
 endingWhisperTimers.push(setTimeout(begin,700));
}
function explosionFx(){const f=state.final;f.shake=1.25;f.tremor=1;f.dust=1;f.flash=1;f.cracks=0}
// Pavio aceso (Rafael): faísca visível na dinamite plantada, sinal claro
// de que ela VAI explodir — e de que ele precisa estar fora quando isso
// acontecer. A explosão em si só vem com ele já do lado de fora.
function lightFuse(){const f=state.final;f.fuseLit=true;f.fuseLitAt=performance.now()}
function startTremor(intensity=1){const f=state.final;f.tremor=Math.max(f.tremor,intensity);f.dust=Math.max(f.dust,intensity);f.shake=Math.max(f.shake,.75*intensity)}
function stepTremor(sec,intensity=1){let t=0,started=false;return dt=>{if(!started){started=true;startTremor(intensity)}t+=dt;if(t<sec)startTremor(intensity*(1-t/sec*.45));return t>=sec}}
// Posicionamento orgânico das sobreviventes (Rafael, 2026-12-23):
// ninguém para em fila indiana. Cada mulher tem x, profundidade (y),
// atraso de partida e ritmo próprios no jardim, na corrida ao portão e
// no encontro perto do bar — umas mais fundo, outras mais perto da
// farmácia/bar, agrupadas ao redor do Luke sem se sobrepor nem tapar
// o diálogo. A escala no desenho acompanha a profundidade (y).
const SURVIVOR_GARDEN={
 A:[{x:352,y:522},{x:468,y:498},{x:562,y:526},{x:668,y:504},{x:782,y:518}],
 B:[{x:512,y:523},null,null,null,null],
 C:[null,{x:548,y:500},{x:632,y:525},{x:724,y:506},{x:822,y:520}]};
const SURVIVOR_GATE=[null,{x:232,y:496,delay:.25},{x:292,y:525,delay:.55},{x:382,y:505,delay:.1},{x:478,y:520,delay:.75}];
const SURVIVOR_MEETING={
 A:{player:{x:650,y:507},women:[{x:706,y:520,delay:0},{x:338,y:496,delay:.35},{x:452,y:524,delay:.15},{x:545,y:500,delay:.55},{x:402,y:514,delay:.8}]},
 B:{player:{x:515,y:506},women:[{x:575,y:521,delay:0},null,null,null,null]},
 C:{player:{x:628,y:509},women:[null,{x:330,y:498,delay:.3},{x:452,y:525,delay:.1},{x:540,y:502,delay:.5},{x:395,y:515,delay:.75}]}};
const SURVIVOR_MEETING_STARTS={
 A:[{x:958,y:520},{x:812,y:496},{x:866,y:525},{x:902,y:503},{x:936,y:516}],
 B:[{x:940,y:522},null,null,null,null],
 C:[null,{x:812,y:496},{x:866,y:525},{x:902,y:503},{x:936,y:516}]};
function survivorDepthScale(y){return .90+Math.max(0,Math.min(1,(y-488)/42))*.16}
// Saída pelo portão + casa ruindo + encontro perto do bar (Rafael): eles
// atravessam o portão, a casa desaba atrás, fade, e saem do portão
// correndo em direção ao bar, onde a dona da pensão e o farmacêutico
// esperam. Conversa rápida, fade, CONTINUA.
function stepGroupToGate(tx){
 // O grupo inteiro corre até o portão (mulheres com ciclo de fuga,
 // Helena seguindo o Luke) e a cena só avança quando TODOS chegam —
 // ninguém fica correndo parado nem congelado no jardim.
 let elapsed=0;
 return dt=>{
  elapsed+=dt;
  const p=state.player,f=state.final;let arrived=Math.abs(tx-p.x)<=4;
  p.y+=Math.sign(512-p.y)*Math.min(45*dt,Math.abs(512-p.y));
  const dx=tx-p.x,step=150*dt;
  p.cutsceneMoving=!arrived;
  if(!arrived){p.x+=Math.sign(dx)*Math.min(step,Math.abs(dx));p.dir=dx<0?"west":"east";p.idleTime=0;
   p.animElapsed+=dt;if(p.animElapsed>.11){p.animElapsed=0;p.animFrame=(p.animFrame+1)%6}}
  f.positions.forEach((pos,i)=>{
   if(!pos||i===0||f.gone[i]||!f.freed[i])return;
   const tg=SURVIVOR_GATE[i],d=tg.x-pos.x,dy=tg.y-pos.y;
   if(elapsed<tg.delay){arrived=false;pos.moving=false;return}
   if(Math.abs(d)>5||Math.abs(dy)>2){arrived=false;pos.moving=true;pos.dir=d<0?"west":"east";
    pos.x+=Math.sign(d)*Math.min((i<2?195:i<4?165:140)*dt,Math.abs(d));
    pos.y+=Math.sign(dy)*Math.min(60*dt,Math.abs(dy));}
   else{pos.x=tg.x;pos.y=tg.y;pos.moving=false;pos.dir="west"}
  });
  // Helena vem pelo tracking: a cena espera ela alcançar o Luke no portão.
  if(f.freed[0]&&!f.gone[0]&&f.positions[0]&&Math.abs(f.positions[0].x-(tx+62))>26)arrived=false;
  if(arrived){p.cutsceneMoving=false;f.positions.forEach(pos=>{if(pos)pos.moving=false})}
  return arrived;
 };
}
function stepGroupArrival(){
 // Chegada correndo do portão (direita) em direção ao bar (esquerda),
 // onde a dona da pensão e o farmacêutico esperam: ciclo de fuga até
 // pararem (idle) nas posições da conversa, virados para eles.
 let elapsed=0;
 return dt=>{
  elapsed+=dt;
  const p=state.player,f=state.final,tg=f.meetingTargets;if(!tg)return true;
  let arrived=true;
  const move=(obj,target,speed,isPlayer,index)=>{
   const dx=target.x-obj.x,dy=target.y-obj.y;
   if(Math.abs(dx)>4||Math.abs(dy)>2){arrived=false;
    obj.x+=Math.sign(dx)*Math.min(speed*dt,Math.abs(dx));
    obj.y+=Math.sign(dy)*Math.min(70*dt,Math.abs(dy));
    if(isPlayer){p.cutsceneMoving=true;p.idleTime=0;p.dir=dx<0?"west":"east";p.animElapsed+=dt;
     if(p.animElapsed>.11){p.animElapsed=0;p.animFrame=(p.animFrame+1)%6}}
    else{obj.moving=true;obj.dir=dx<0?"west":"east"}
   }else{obj.x=target.x;obj.y=target.y;if(isPlayer)p.cutsceneMoving=false;else{obj.moving=false;
    // Mulher de verde (8 meses, Rafael): corre e chega em pé; só senta
    // ao parar no lugar final da rua — nunca no jardim nem correndo.
    if(index===4&&!obj.seated){obj.seated=true;obj.seatAt=performance.now()}}}
  };
  move(p,tg.player,155,true);
  f.positions.forEach((pos,i)=>{if(!pos||!tg.women[i])return;
   if(elapsed<(tg.women[i].delay||0)){arrived=false;pos.moving=false;return}
   move(pos,tg.women[i],[190,180,155,135,118][i],false,i);
   if(!pos.moving)pos.dir=i===0?"west":"west"});
  return arrived;
 };
}
function stepCollapse(sec){
 let t=0;return dt=>{t+=dt;const f=state.final;
  f.collapse=Math.min(1,t/sec);f.shake=Math.max(f.shake,.6*(1-f.collapse)+.12);
  f.dust=Math.max(f.dust,.55*(1-f.collapse)+.15);
  return t>=sec};
}
function setupPharmacyMeeting(letter){
 const f=state.final;f.meeting=true;f.dawn=1;f.cracks=0;f.collapse=0;
 changeRoom("street2");
 // Amanhecer: relógio e heading certos, fundo da rua já carregado
 // (gateCollapseSteps aguarda os assets atrás do fade).
 setClock("BLACKMOOR · 1926 · 7H DA MANHÃ");
 $("location-label").textContent="BLACKMOOR · PERTO DO BAR";
 // Portão à direita (x955), bar à esquerda (porta x128): o grupo sai do
 // portão correndo para a esquerda, em direção à dona e ao farmacêutico
 // esperando perto do bar — nunca o contrário.
 state.player.x=918;state.player.y=508;state.player.dir="west";state.player.idleTime=0;
 const layout=SURVIVOR_MEETING[letter]||SURVIVOR_MEETING.A;
 f.positions=(SURVIVOR_MEETING_STARTS[letter]||SURVIVOR_MEETING_STARTS.A).map(p=>p?{...p,moving:false,dir:"west",seated:false,seatAt:0}:null);
 f.meetingTargets={player:{...layout.player},women:layout.women.map(w=>w?{...w}:null)};
 f.gone=letter==="B"?[false,true,true,true,true]:letter==="C"?[true,false,false,false,false]:[false,false,false,false,false];
}
function pharmacyMeetingLines(letter){
 const st=state.story;
 const owner=!st.ownerTalked?["DONA DA PENSÃO",letter==="A"?"Meu Deus... cinco mulheres saindo daquela casa. Eu sou a dona da pensão aqui da rua — a lamparina ficou acesa a noite inteira, e olha só: todas voltaram para a luz.":letter==="B"?"Ela voltou... Eu sou a dona da pensão aqui da rua. O marido que está hospedado comigo ainda espera a esposa dele, senhor.":"Quatro voltaram. Eu sou a dona da pensão aqui da rua — a de oito meses já está a caminho de lá, o marido dela vai chorar de alívio. A sua esposa, senhor... eu sinto muito."]
  :letter==="A"?["DONA DA PENSÃO","Meu Deus... cinco. As cinco. A lamparina ficou acesa a noite inteira, e olha só — todas voltaram para a luz."]
  :letter==="B"?["DONA DA PENSÃO","Ela voltou... Graças a Deus, ela voltou. E as outras, senhor White? O marido da pensão ainda está esperando a dele."]
  :["DONA DA PENSÃO","Quatro voltaram. A de oito meses já está a caminho da pensão, o marido dela vai chorar de alívio. Mas a sua esposa, senhor White... eu sinto muito. A lamparina vai ficar acesa por ela."];
 const pharm=letter==="A"?["FARMACÊUTICO","O símbolo segurou, então. Eu senti a luz daqui, como um amanhecer fora de hora. Guarde o caderno, senhor White — e não durma de janela aberta."]
  :!st.pharmacistTalkedBeforeFaint&&!st.symbolDrawn?["FARMACÊUTICO","Eu trabalho na farmácia aqui da rua. A casa caiu, mas o cheiro continua no ar... Isto não terminou, senhor. Não durma de janela aberta."]
  :letter==="B"?["FARMACÊUTICO","A casa caiu, mas o cheiro continua no ar. Eles escaparam, não foi? Então isto não terminou. Guarde o caderno — e não durma de janela aberta."]
  :["FARMACÊUTICO","O portal fechou. Dá para sentir o ar voltando ao normal. Ela fez o que tinha que fazer, senhor White. Agora o senhor faz a sua parte: continua vivo."];
 const helena=letter==="C"?[]:[["ESPOSA",letter==="A"?"Luke... eu quero ir para casa. E quero que você me conte tudo. Sem esconder nada.":"A gente deixou elas lá, Luke. Eu vou ouvir as correntes toda noite."]];
 return [owner,pharm,...helena,
  ["DETETIVE",letter==="C"?"Eu salvei a cidade. Eu salvei todo mundo. Menos a única pessoa que eu saí de casa para salvar.":"Acabou por esta noite. Só por esta noite."],
  ["NARRAÇÃO","Sete da manhã sobre Blackmoor. A casa abandonada é só escombro e poeira — mas a seita é maior que uma casa, e a noite, um dia, volta a sussurrar."],
  ["NARRAÇÃO","CONTINUA..."]];
}
function gateCollapseSteps(letter){
 return [
  stepGroupToGate(120),
  stepDialogue([["NARRAÇÃO","O portão range — desta vez para fora. Eles atravessam o ferro e param na rua, olhando para trás."]]),
  stepCollapse(4.4),
  stepDialogue([["NARRAÇÃO","A casa abandonada ruí para baixo, andar sobre andar, numa nuvem de poeira e pedra. O que quer que tenha ficado lá dentro, fica sob os escombros."]]),
  stepFade(1,2.4),
  stepAwait(ensureAssetGroups(["street2","expressions","epilogue","ritual","detective"])),
  stepDo(()=>setupPharmacyMeeting(letter)),
  stepFade(0,1.6),
  stepGroupArrival(),
  stepDialogue(pharmacyMeetingLines(letter)),
  stepFade(1,1.2),
 ];
}
function endingAExit(){
 const f=state.final;f.locked=true;f.cracks=0;
 runCutscene([
  stepTremor(2.4,1),
  stepDialogue([
   ["NARRAÇÃO","Com as cinco de pé, a casa começa a responder: um tremor forte sobe pelas pedras e a poeira cai do teto em cortinas finas."],
   ["DETETIVE","Vamos sair daqui, a casa vai desabar. Todo mundo para cima. Agora. Sem olhar para trás."]]),
  // Sem passagem pelo hall (Rafael): do subsolo, fade direto para fora,
  // já no jardim correndo para o portão.
  stepFade(1,2.2),stepDo(()=>{changeRoom("garden");state.player.x=250;state.player.y=510;state.player.dir="west";state.player.idleTime=0;f.dawn=1;startTremor(.65);f.positions=SURVIVOR_GARDEN.A.map(p=>({...p,moving:false,dir:"west"}));f.gone=[false,false,false,false,false]}),
  stepAwait(ensureAssetGroups(["garden","epilogue","ritual","detective"])),
  stepFade(0,1.6),
  stepDialogue([
   ["NARRAÇÃO","O céu clareia sobre Blackmoor. Cinco mulheres vivas no jardim, respirando o ar frio. Atrás delas, a casa treme e solta poeira de todas as juntas."],
   ["ESPOSA","Luke... o que era aquilo? O que aconteceu comigo?"],
   ["DETETIVE","Uma noite muito longa. Quando você quiser, eu conto tudo. Sem esconder nada. Para o portão, todas. Agora."],
   ["NARRAÇÃO","Ninguém sabe se os encapuzados e a criatura escaparam dos escombros. Ele e Helena saíram marcados, a cabeça cheia de olhos que piscam nos cantos. Mas saíram. E a criança, um mês de vida escondida, sai com eles para o amanhecer."]]),
  ...gateCollapseSteps("A"),
  stepDo(()=>{recordEnding("A",{helenaAlive:true,childAlive:true,othersAlive:4,cultAlive:null,monsterAlive:null,cityTaken:false,sanity:"muito baixa",
   journalTitle:"Amanhecer — o menos pior",journalText:"A luz do caderno cegou o ritual, as cinco foram libertadas e a casa desabou atrás deles ao amanhecer. Helena e a criança vivem. Se cultistas e criatura escaparam, ninguém sabe. Ele e Helena ficaram marcados — mas vivos."});
   finishEpilogue("A")})
 ]);
}
function endingB(){
 const f=state.final;f.freeing=null;f.phase="epilogue";f.locked=true;f.enemies="escaped";f.portal="collapsed";
 setExpression("grief",40);
 runCutscene([
  stepDialogue([
   ["DETETIVE","Só ela. Meu Deus... só ela."],
   ["ESPOSA","Luke, as outras — a gente não pode—"],
   ["DETETIVE","A fumaça está acabando. Se eu ficar, ele pega nós dois. Corre, Helena. Corre!"]]),
  stepWalkDetective(240,512),
  stepDo(()=>lightFuse()),
  stepDialogue([["NARRAÇÃO","Ele encosta a chama no pavio. A faísca pega e começa a comer o cordão, chiando — a dinamite vai explodir. Agora é correr: se ele estiver aqui dentro quando ela estourar, morre junto."],
   ["DETETIVE","Pavio aceso! Helena, corre — para a escada, sem parar!"]]),
  stepWalkDetective(60,505),
  stepFade(1,3.2),stepDo(()=>{changeRoom("garden");state.player.x=430;state.player.y=510;f.dawn=1;f.positions[0]={...SURVIVOR_GARDEN.B[0],moving:false,dir:"west"};f.gone=[false,true,true,true,true];f.fuseLit=false}),
  stepAwait(ensureAssetGroups(["garden","epilogue","ritual","detective"])),
  stepFade(0,1.4),
  stepDo(()=>explosionFx()),stepTremor(1.5,1),
  stepDialogue([
   ["NARRAÇÃO","O pavio encontra a dinamite e a pilastra cede. A casa começa a ruir sobre o círculo, sobre as correntes, sobre quatro mulheres que nunca acordaram."],
   ["NARRAÇÃO","No meio da poeira, figuras encapuzadas escapam pelos fundos — e algo grande demais se arrasta para a escuridão dos campos. O culto continua vivo. O ritual foi só interrompido."],
   ["DETETIVE","Para o portão, Helena. Não olha para trás."],
   ["NARRAÇÃO",state.story.pregnancyKnown?"Luke, Helena e a criança que ela carrega saem vivos. É o final mais inteiro para ele — e é justamente o que abandonou as outras.":"Luke e Helena saem vivos. É o final mais inteiro para ele — e é justamente o que abandonou as outras."]]),
  ...gateCollapseSteps("B"),
  stepDo(()=>{recordEnding("B",{helenaAlive:true,childAlive:true,othersAlive:0,cultAlive:true,monsterAlive:true,cityTaken:false,sanity:"culpa",
   journalTitle:"Amanhecer — só ela",journalText:"Ele libertou só Helena e fugiu; a dinamite ruiu a casa sobre as outras quatro. Cultistas e criatura escaparam e o culto continua vivo. Luke e Helena"+(state.story.pregnancyKnown?" e a criança":"")+" vivem."});
   finishEpilogue("B")})
 ]);
}
function endingC(){
 const f=state.final;if(f.phase!=="smoke")return;
 f.phase="paralyzed";f.locked=true;stopPlayer();setExpression("fear",40);
 runCutscene([
  stepDialogue([
   ["NARRAÇÃO","A última delas some escada acima. A nuvem afina até sumir — e, a dois passos da escada, Helena para no meio do passo, como uma estátua. Os olhos dela se movem. O corpo, não."],
   ["ESPOSA","Luke. Não consigo... ele está me segurando sem tocar. Sai daqui. Tira elas daqui."],
   ["DETETIVE","Não. Não, eu não atravessei a noite inteira para—"],
   ["ESPOSA","Sai daqui, Luke. Salva elas. Vai embora — você tem que sobreviver. Não morre aqui comigo. Vive."]]),
  stepWalkDetective(240,512),
  stepDialogue([["DETETIVE","(O pavio. A pilastra. Se a casa cai, o ritual cai, ele cai. E ela... ela fica.)"]]),
  stepDo(()=>lightFuse()),
  stepDialogue([["NARRAÇÃO","Ele encosta a chama no pavio. A faísca pega e começa a comer o cordão, chiando — a dinamite vai explodir. Se ele estiver aqui dentro quando ela estourar, morre junto."],
   ["ESPOSA","Isso. Agora corre, Luke. Corre e não olha para trás."]]),
  stepWalkDetective(60,505),
  stepFade(1,3.2),stepDo(()=>{changeRoom("garden");state.player.x=430;state.player.y=510;f.dawn=1;f.enemies="dead";f.portal="collapsed";f.fuseLit=false;
   f.positions=SURVIVOR_GARDEN.C.map(p=>p?{...p,moving:false,dir:"west"}:null);
   f.gone=[true,false,false,false,false]}),
  stepAwait(ensureAssetGroups(["garden","epilogue","ritual","detective"])),
  stepFade(0,1.4),
  stepDo(()=>explosionFx()),stepTremor(1.5,1),
  stepDialogue([
   ["NARRAÇÃO","Só com ele já do lado de fora é que a dinamite estoura. A casa começa a desabar sobre o círculo. O ritual para no meio da frase. Cultistas e criatura morrem sob a pedra — e Helena morre com eles, paralisada, olhando para a escada por onde ele saiu."],
   ["DETETIVE","Para o portão. Todas. Ela mandou tirar vocês daqui — então vocês saem."],
   ["NARRAÇÃO","Blackmoor acorda sem saber do que escapou. Luke White acorda todos os dias sabendo exatamente o que perdeu — e vendo olhos piscarem nos cantos escuros, para sempre."]]),
  ...gateCollapseSteps("C"),
  stepDo(()=>{recordEnding("C",{helenaAlive:false,childAlive:false,othersAlive:4,cultAlive:false,monsterAlive:false,cityTaken:false,sanity:"culpa e visões",
   journalTitle:"Amanhecer — a cidade",journalText:"Ele libertou as cinco na fumaça, mas Helena foi paralisada pela criatura e mandou ele tirar as outras. A dinamite matou culto e monstro — e Helena"+(state.story.pregnancyKnown?", com a criança":"")+". Quatro mulheres vivem; a cidade está salva."});
   finishEpilogue("C")})
 ]);
}
// Crescimento da cidade tomada: mesmo ritmo da alucinação da rua
// principal (2,8s), mas o estado fica em 1 para sempre — é real.
function stepCityVisionGrow(sec){let t=0;return dt=>{t+=dt;state.final.cityVision=Math.min(1,t/sec);return t>=sec}}
// Fuga pela rua principal até o fim: corrida de verdade (ciclo direcional,
// sem idle/livro), tentáculos vívidos ao redor, e o fade-out começa com
// ele ainda correndo, engolindo a saída da cidade.
function stepLukeRunCityStreet(){
 return dt=>{
  // Geografia (Rafael): ele vem do lado da casa abandonada (direita do
  // trecho 1) e foge para a saída da cidade (esquerda, além da casa
  // dele) — nunca em direção ao portão de onde acabou de escapar.
  const p=state.player,endX=15-VIEW_OFF;
  p.dir="west";p.idleTime=0;p.cutsceneMoving=p.x>endX;
  if(p.cutsceneMoving){
   p.x-=Math.min(192*dt,p.x-endX);
   p.animElapsed+=dt;if(p.animElapsed>.09){p.animElapsed=0;p.animFrame=(p.animFrame+1)%6}
  }
  if(p.x<260-VIEW_OFF*.5){state.fadeTarget=1;state.fade=Math.min(1,state.fade+dt*.7)}
  if(p.x<=endX&&state.fade>=.98){p.cutsceneMoving=false;return true}
  return false;
 };
}
function endingD(){
 const f=state.final;if(f.phase!=="smoke")return;
 f.freeing=null;f.phase="paralyzed";f.locked=true;stopPlayer();setExpression("fear",60);
 const freed=freedCount();
 runCutscene([
  stepDialogue([
   ["NARRAÇÃO","A nuvem afina, clareia — e os contornos voltam. A criatura vira a cabeça. Todas as mulheres param ao mesmo tempo, as soltas e as presas, como marionetes com os fios cortados."],
   ["DETETIVE","Helena? Helena, mexe a mão. Por favor, mexe a mão."],
   ["NARRAÇÃO","Então o medo chega. Não o medo dele — um medo despejado dentro dele, antigo e oceânico, que apaga qualquer outro pensamento. As pernas dele decidem antes dele."]]),
  stepWalkDetective(60,505),
  stepFade(1,3.2),
  // Fundo da rua e sprites da cidade tomada aguardados atrás do fade,
  // como nos outros finais: sem isto a prévia (que nunca passou pela
  // rua) abria num vazio marrom com os tentáculos flutuando — bug do
  // Rafael, 2026-12-22. A rua principal nunca tinha carregado.
  stepAwait(ensureAssetGroups(["street1","expressions","hallucinations","paranormal","detective"])),
  stepDo(()=>{f.enemies="ritual";f.portal="complete";f.cityTaken=true;f.cityVision=0;f.cracks=0;f.meeting=false;
   changeRoom("street1");state.player.x=810;state.player.y=478;state.player.dir="west";state.player.idleTime=0;
   f.positions=[null,null,null,null,null];f.gone=[true,true,true,true,true];f.helenaFollow=false;
   f.dawn=.85;setClock("BLACKMOOR · 1926 · 7H DA MANHÃ");
   $("location-label").textContent="BLACKMOOR · A RUA TOMADA"}),
  stepFade(0,1.4),
  // A alucinação das 5h, agora real (Rafael): a mesma animação da rua
  // tomada — massa atrás dos telhados, tentáculos agarrando as fachadas
  // e subindo da rua — só que mais vívida, densa e presente, porque
  // desta vez ela não desfaz. Sem joelhos, sem snap-back: ele corre.
  stepCityVisionGrow(2.8),
  stepDialogue([
   ["NARRAÇÃO","Ele corre. Não acende o pavio, não volta, não olha. Atrás dele, a casa continua de pé — e o portal termina de abrir."],
   ["NARRAÇÃO",state.story.halStreet5hSeen?"Na rua principal, a visão das cinco da manhã está esperando por ele. Só que desta vez ela não desfaz: a massa sobre os telhados respira, os tentáculos agarram as fachadas e sobem entre as pedras. Era uma alucinação. Agora é a rua.":"Na rua principal, a cidade já não é a cidade: a massa sobre os telhados respira, os tentáculos agarram as fachadas e sobem entre as pedras. Agora é a rua."],
   ["NARRAÇÃO",state.story.pregnancyKnown?"As cinco morrem drenadas, Helena entre elas, começando pelo que carregavam. E o que sai do portal encontra uma cidade inteira dormindo.":"As cinco morrem drenadas, Helena entre elas. E o que sai do portal encontra uma cidade inteira dormindo."],
   ["DETETIVE","Eu fugi. Eu deixei ela lá e fugi."]]),
  // Cutscene: ele atravessa a rua principal correndo para a saída da
  // cidade (esquerda), entre os tentáculos, e o fade-out o engole.
  stepLukeRunCityStreet(),
  stepDialogue([
   ["NARRAÇÃO","Sete da manhã sobre uma Blackmoor tomada: olhos nas janelas, tentáculos nas ruas, a última luz apagada. Luke White sai da cidade a pé, traumatizado, sem saber para onde vai — só sabendo que nunca mais vai dormir sem ver o subsolo."],
   ["NARRAÇÃO","CONTINUA..."]]),
  stepDo(()=>{recordEnding("D",{helenaAlive:false,childAlive:false,othersAlive:0,cultAlive:true,monsterAlive:true,cityTaken:true,sanity:"traumatizado",
   journalTitle:"Amanhecer — a cidade tomada",journalText:"A fumaça acabou com "+freed+" de cinco libertadas; a criatura paralisou todas e o medo avassalador fez Luke fugir sem acionar a dinamite. O ritual se completou, as cinco morreram e as criaturas tomaram Blackmoor."});
   finishEpilogue("D")})
 ]);
}
function inspectIronGate(){
 const st=state.story;
 setExpression("determined",30);
 if(st.gateOpened){transitionRoom("garden");return}
 if(st.hasKey){
  sequence([
   ["DETETIVE","A inscrição no ferro: um polvo de tentáculos enrolados. O mesmo da chave."],
   ["NARRAÇÃO","A chave gira na fechadura como se tivesse sido feita ontem. O portão range e cede."],
   ["DETETIVE","Ela está lá dentro. Todas elas. E o que quer que tenha levado minha esposa... também."],
   ["DETETIVE","Sem arma. Sem ajuda. Só o caderno, a luz e o que eu aprendi esta noite."]],
   ()=>{st.gateOpened=true;setStage("gate");addJournal("O portão aberto","A chave do polvo abriu o portão da casa abandonada. São 5h da manhã, e o amanhecer ainda está longe.",null,"portao-aberto");showToast("BLACKMOOR · 5H DA MANHÃ");save();transitionRoom("garden")});
  return;
 }
 const gateLines=[
  ["DETETIVE","Um portão de ferro, e atrás dele uma casa que a escuridão não deixa ver."],
  ["DETETIVE","Trancado. E com uma inscrição no metal: tentáculos enrolados em volta de uma forma que eu não reconheço. Não é um portão comum."]];
 if(st.drawingCollected||st.drawingSeen)gateLines.push(["DETETIVE","(Tentáculos enrolados... como os cinco em volta do olho, no desenho da criança. Não é o mesmo símbolo. Mas é da mesma mão. Ou da mesma coisa.)"]);
 sequence(gateLines,
  ()=>addJournal("O portão","No fim da rua, um portão de ferro trancado guarda uma casa abandonada quase invisível no escuro. Há uma inscrição de tentáculos enrolados no metal."+((st.drawingCollected||st.drawingSeen)?" Lembra, sem ser igual, o desenho da criança.":"")));}

// --- Eventos por marco: 3h rastros, 4h percepção, 5h chave e portão ---
// A luz negra revela rastros onde a criatura passou. O brilho fica alguns
// segundos na tela; o que ele significa depende do que já está no caderno.
function revealTraces(room){state.traceReveal={room,until:performance.now()+7000}}
function inspectUvStreet1(){
 const st=state.story;revealTraces("street1");
 if(st.tracesStreet1){say("DETETIVE","Os rastros continuam aqui, brilhando fraco na calçada. Seguem para o lado mais escuro da rua.");return}
 st.tracesStreet1=true;
 const lines=[
  ["NARRAÇÃO","Ele ergue o bastão. A luz negra varre a calçada — e a calçada responde."],
  ["DETETIVE","Marcas. Úmidas, arrastadas, brilhando onde não devia haver nada. Não são pegadas de gente."],
  ["DETETIVE","Vêm da direção das casas... e seguem para o fim da rua, onde a luz dos postes acaba."]];
 if(st.husbandTalked)lines.push(["DETETIVE","(O marido da pensão disse: janela aberta, água salgada. O que passou pela casa dele passou por aqui também.)"]);
 if(st.drawingSeen)lines.push(["DETETIVE","(E há uma marca menor, repetida: um olho cercado por cinco tentáculos. O símbolo do desenho. Eles marcam o caminho.)"]);
 if(!st.afterFaint)lines.push(["DETETIVE","(Se o rastro está na rua, em casa ele deve estar também. Preciso voltar ao meu quarto com esta luz e olhar onde ela dormia.)"]);
 sequence(lines,()=>{addJournal("Rastros na rua","Com a luz negra, marcas úmidas e arrastadas brilham na calçada da rua principal, seguindo para o trecho mais escuro. Não são pegadas humanas.");save()});
}
function inspectUvStreet2(){
 const st=state.story;revealTraces("street2");
 if(st.tracesStreet2){say("DETETIVE","Aqui o rastro se divide: parte entra no bar, parte continua até o portão de ferro. As duas direções me esperam.");return}
 st.tracesStreet2=true;
 const lines=[
  ["NARRAÇÃO","No trecho escuro da rua, a luz negra encontra mais: o rastro engrossa, como se muita coisa tivesse passado por aqui."],
  ["DETETIVE","Ele se divide. Uma parte entra no The Anchor. A outra continua... até o portão de ferro, no fim da rua."],
  ["DETETIVE","O bar que me tratou como maluco estava no meio disto o tempo todo."]];
 if(st.pharmacistTalkedBeforeFaint)lines.push(["DETETIVE","(Vultos na rua, ele disse. O atendente da farmácia não estava exagerando.)"]);
 if(!st.afterFaint)lines.push(["DETETIVE","(Mas antes do bar e do portão: em casa, no meu quarto, esta luz ainda não olhou. É lá que ela foi levada.)"]);
 sequence(lines,()=>{addJournal("O rastro se divide","No trecho escuro, os rastros da luz negra se dividem: parte entra no The Anchor, parte segue até o portão de ferro da casa abandonada.");save()});
}
function inspectUvBar(){
 const st=state.story;revealTraces("bar");
 if(st.tracesBar){say("DETETIVE","O chão do bar continua coberto de marcas. Quem frequenta este lugar anda sobre elas sem saber. Ou sabendo.");return}
 st.tracesBar=true;
 const lines=[
  ["NARRAÇÃO","Ele passa o bastão sobre o assoalho do bar, longe dos olhos do dono."],
  ["DETETIVE","Meu Deus. Está em todo lugar. No chão, junto ao balcão, perto da porta dos fundos."],
  ["DETETIVE","Não foi uma passagem. Foi frequência. O que levou minha esposa conhece este bar."]];
 if(st.girl1Talked||st.girl2Talked)lines.push(["DETETIVE","(As garotas disseram que o dono finge não ver nada. Agora eu sei o tamanho do que ele finge não ver.)"]);
 if(!st.afterFaint)lines.push(["DETETIVE","(E em casa? Se eles frequentam este bar, o que deixaram no meu quarto eu ainda não vi com esta luz. Preciso voltar para casa.)"]);
 sequence(lines,()=>{addJournal("Rastros no Anchor","Dentro do bar, a luz negra revela marcas por todo o assoalho, junto ao balcão e à porta dos fundos. Não foi uma passagem: foi frequência.");save()});
}
function inspectUvBedroom(){
 // Depois do desmaio, tocar no quarto só traz o pensamento — sem anel, sem
 // repetir a cena. Antes disso, quem dispara é a entrada no quarto.
 const st=state.story;
 if(!st.afterFaint)return;
 say("DETETIVE","Os desenhos continuam nas paredes, fracos, como tinta que só aparece com a luz certa. Eles estiveram aqui. Muitas vezes.");
}
// Cutscene do marco das 3h (direção do Rafa): ele chega ao quarto com a luz
// negra, acende, os desenhos aparecem nas paredes, ele desmaia, fade out, e
// acorda às 4h com os desenhos ainda no quarto. Não é jogável.
function bedroomBlackLightCutscene(){
 const st=state.story;
 if(!st.blackLight||!st.disappearanceSeen||st.afterFaint||state.room!=="bedroom")return;
 state.pendingBedroomCutscene=false;
 state.player.path=[];state.player.moving=false;state.pendingObject=null;state.pendingRoom=null;state.pendingRoomTarget=null;
 runCutscene([
  stepWalkDetective(500,518),
  stepDo(()=>{state.player.dir="north"}),
  stepDialogue([
   ["DETETIVE",(st.tracesBar?"Se o rastro estava na rua e até no chão do bar, aqui em casa ele deve estar...":(st.tracesStreet1||st.tracesStreet2)?"Se o rastro estava na rua, aqui em casa ele deve estar...":"É aqui que ela foi levada. Se esta luz mostra alguma coisa, é neste quarto.")],
   ["NARRAÇÃO","Ele ergue o bastão no quarto escuro e acende a luz negra."]]),
  stepDo(()=>{state.batonLit=true;state.symbolsRevealed=true;state.symbolsAlpha=0}),
  stepSymbols(1,.45),
  stepWait(1.6),
  stepDialogue([
   ["DETETIVE","Desenhos. Em todas as paredes. No teto. Na cabeceira da cama dela."],
   ["DETETIVE","Eles estiveram aqui. Não uma vez. Muitas. Observando a gente dormir."],
   ["NARRAÇÃO","O brilho violeta cresce além do que os olhos aguentam. Um zumbido, um cheiro de maré — e o chão some debaixo dele."]]),
  stepFade(1,.8),
  stepDo(()=>{state.batonLit=false;state.symbolsRevealed=false;state.symbolsAlpha=0;
   st.tracesHome=true;st.afterFaint=true;setStage("perception");
   st.interacted=st.interacted||{};st.interacted.uvBedroom=true;
   state.player.x=560;state.player.y=520;state.player.dir="south";state.player.path=[];state.player.moving=false;
   setClock("BLACKMOOR · 1926 · 4H DA MANHÃ");
   addJournal("O quarto cheio de desenhos","Com a luz negra, o quarto do casal se revelou coberto de desenhos — paredes, teto, cabeceira. Eles estiveram ali muitas vezes. Um zumbido e um cheiro de maré o derrubaram: ele desmaiou e acordou com a noite avançada. São 4h da manhã, e os desenhos continuam no quarto, fracos.");save()}),
  stepDialogue([["NARRAÇÃO","Ele acorda no assoalho, com a boca seca e o coração disparado. A casa está quieta. Quieta demais."]]),
  stepFade(0,.8),
  stepDialogue([
   ["DETETIVE","Quanto tempo eu fiquei apagado? ...Quatro da manhã. Perdi uma hora."],
   ["DETETIVE","E os desenhos... continuam aqui. Fracos, nas paredes. Então não foi imaginação."],
   ["DETETIVE","A esta hora a delegacia troca de turno. Se há policiais de verdade e respostas nesta cidade, é lá. Agora."]]),
  stepDo(()=>{setExpression("exhausted",40);showToast("BLACKMOOR · 4H DA MANHÃ")})
 ]);
}
function barConfrontation(){
 const st=state.story;setExpression("determined",45);
 const visitedBefore=st.barOwnerTalked||st.girl1Talked||st.girl2Talked||st.tracesBar;
 const lines=[
  ["NARRAÇÃO",visitedBefore?"Ele entra no bar diferente das outras visitas: pálido, olhos fundos, sem a educação de antes.":"Ele entra no bar pela primeira vez esta noite — pálido, olhos fundos, sem nenhuma educação para gastar."],
  ["DETETIVE","Quem esteve aqui nas últimas noites? Gente estranha. Que não bebe, não conversa, não olha para ninguém."],
  ["DONO DO BAR","Já disse que não sei de—"],
  ["NARRAÇÃO","A mão dele bate no balcão com força. Copos tremem. O bar inteiro fica em silêncio."],
  ["DETETIVE","Minha esposa foi levada esta noite. E eu ouvi, na delegacia, o que os policiais não querem que a cidade saiba: nas noites passadas, três mulheres sumiram da cama do mesmo jeito. Três — e esta noite já são duas."]]
 if(st.tracesBar)lines.push(["DETETIVE","E o chão deste bar está coberto de marcas que só aparecem com a luz certa. Eu vi, com os meus olhos. Então não minta para mim."]);
 if(st.drawingSeen&&st.symbolChecked)lines.push(["DETETIVE","Há um símbolo nisto tudo: um olho cercado por cinco tentáculos. Está no desenho de uma criança e estava na parede do meu quarto. O senhor já viu esse símbolo aqui dentro, não viu?"]);
 else if(st.drawingSeen)lines.push(["DETETIVE","Há um desenho de criança nesta história: um olho cercado por cinco tentáculos. O senhor já viu esse símbolo aqui dentro, não viu?"]);
 else if(st.symbolChecked)lines.push(["DETETIVE","Há um símbolo marcado na parede do meu quarto: um olho cercado por cinco tentáculos. O senhor já viu esse símbolo aqui dentro, não viu?"]);
 if(!st.tracesBar&&!st.drawingSeen&&!st.symbolChecked)lines.push(["DETETIVE","Se o senhor prefere, eu volto com os policiais que estão de plantão agora — e conto a eles onde a conversa deve começar."]);
 if(st.barProofHint)lines.push(["DETETIVE","(Era isto que faltava: algo concreto. Agora ele sabe que eu sei.)"]);
 lines.push(
  ["DONO DO BAR","...Está bem. Está bem! Um grupo estranho. Capuzes, sempre em silêncio, pagando em moedas velhas. Vieram algumas noites e pararam de vir."],
  ["DONO DO BAR","Deixaram uma coisa para trás, debaixo do balcão. Eu ia jogar fora. Toma. Não quero isso aqui."],
  ["NARRAÇÃO","Ele remexe debaixo do balcão por um tempo que parece não acabar. Lá fora, a rua vai ficando menos escura."],
  ["NARRAÇÃO","Uma chave pesada, de ferro escuro. No cabo, gravado em relevo, um polvo de tentáculos enrolados."],
  ["DETETIVE",st.drawingSeen?"Um polvo. Como os tentáculos do desenho. Como os símbolos.":"Um polvo gravado no cabo. Quem deixa uma chave assim para trás?"],
  ["DONO DO BAR","Agora sai daqui. E não volta. Se eles souberem que eu falei... sai."],
  ["DETETIVE","(Cinco da manhã. A noite está acabando — e eu ainda não a encontrei.)"]);
 sequence(lines,
  ()=>{st.barConfronted=true;st.hasKey=true;setStage("key");
   addItem("Chave do polvo","Uma chave pesada de ferro escuro, deixada no bar por um grupo estranho de capuzes. No cabo, um polvo gravado em relevo.","assets/items/chave_polvo.png?v=20261221p15");
   addJournal("A chave do polvo","Confrontado com o que ele sabia, o dono do Anchor entregou o que um grupo estranho de capuzes deixou no bar: uma chave de ferro escuro com um polvo gravado no cabo. A noite avançou: são 5h da manhã.",null,"chave-polvo");
   setClock("BLACKMOOR · 1926 · 5H DA MANHÃ");showToast("BLACKMOOR · 5H DA MANHÃ");save()});
}
function hoodedScene(){
 const st=state.story;if(st.hoodedSeen)return;
 // Sai da porta da farmácia (x790): caminhada curta e rápida até o portão
 // (~2s), um segundo parado junto ao ferro e fade out. Rápido de perceber,
 // sem atravessar a rua inteira vindo do nada.
 state.hooded={x:790,y:508,frame:0,frameT:0,alpha:1};
 runCutscene([
  stepDialogue([["NARRAÇÃO","A porta da farmácia se abre. Uma figura encapuzada sai e vai direto para o fim da rua, sem olhar para trás."]]),
  stepHoodedWalk(905),
  stepWait(1),
  stepHoodedFade(),
  stepDialogue([
   ["DETETIVE","Ele entrou pelo portão da casa abandonada. Como quem volta para casa."],
   ["DETETIVE","E a inscrição no ferro... é o mesmo polvo da chave."]]),
  stepDo(()=>{st.hoodedSeen=true;state.hooded=null;addJournal("A figura encapuzada","Ao sair do bar com a chave, Luke viu uma figura encapuzada sair da farmácia e ir direto ao portão da casa abandonada, sumindo no escuro junto ao ferro. A inscrição no portão é o mesmo polvo gravado na chave.",null,"figura-encapuzada");save();showToast("O PORTÃO, NO FIM DA RUA");
   // O ritual começou. A visão da rua tomada espera a primeira aparição
   // dele na rua principal (trecho 1) — aqui no trecho 2 ela não dispara.
   if(setPieceDue(state.room))state.pendingSetPiece=state.room;})
 ]);
}
function stepHoodedWalk(tx){return dt=>{const hd=state.hooded;if(!hd)return true;
 hd.x=Math.min(tx,hd.x+60*dt);hd.frameT+=dt;if(hd.frameT>0.13){hd.frameT=0;hd.frame=(hd.frame+1)%4}
 return hd.x>=tx}}
function stepHoodedFade(){return dt=>{const hd=state.hooded;if(!hd)return true;
 hd.alpha=Math.max(0,hd.alpha-dt/0.8);return hd.alpha<=0}}

function inspectDrawing(){
 if(state.story.disappearanceSeen){
  const sawSymbol=state.story.symbolChecked;
  const lines=[
   ["DETETIVE","O desenho da criança dela. Continua aqui, sobre o aparador."]
  ];
  if(sawSymbol)lines.push(["DETETIVE","Aquele olho cercado por cinco tentáculos... Eu já vi isso hoje. Na parede do quarto."],
   ["DETETIVE","Preciso levar isto comigo, no bolso. É a única ligação que eu tenho."]);
  else lines.push(["DETETIVE","Depois do que aconteceu esta noite, não consigo olhar para isto como um desenho qualquer. Vou dobrar e guardar no bolso."]);
  sequence(lines,()=>{state.story.drawingSeen=true;state.story.drawingCollected=true;addItem("Desenho da criança",sawSymbol?"O desenho macabro que uma criança da turma entregou à esposa: uma figura alta de cabeça de polvo e, ao lado, um olho dentro de um anel de cinco tentáculos. O símbolo é o mesmo encontrado na parede do quarto.":"O desenho macabro que uma criança da turma entregou à esposa: uma figura alta de cabeça de polvo e, ao lado, um olho dentro de um anel de cinco tentáculos.","assets/items/desenho_aluno.jpg?v=20261216p1");addJournal("O desenho, outra vez",sawSymbol?"O olho cercado por cinco tentáculos no desenho da criança é o mesmo símbolo marcado na parede do quarto na noite do desaparecimento. O detetive dobrou o desenho e guardou no bolso, anotando no caderno o que ele mostra.":"O detetive dobrou o desenho da criança e guardou no bolso. Depois do desaparecimento, ele não parece mais um desenho qualquer.","assets/items/desenho_aluno.jpg?v=20261216p1");save()},{image:"assets/items/desenho_aluno.jpg?v=20261216p1"});
  return;
 }
 if(!state.story.drawingSeen){
  state.story.drawingSeen=true;
  if(!wifeInLivingRoom()){
   sequence([
    ["DETETIVE","Um desenho de uma das crianças da turma dela, sobre o aparador. Que símbolo estranho..."],
    ["DETETIVE","Macabro, eu diria. Ela deve ter deixado aqui para devolver amanhã."]
   ],()=>{addJournal("O desenho da criança","Uma criança da turma da esposa fez um desenho estranho, quase macabro: uma figura alta de cabeça de polvo, tentáculos no lugar da boca, e ao lado um olho dentro de um anel de cinco tentáculos. Ela o deixou sobre o aparador da sala.","assets/items/desenho_aluno.jpg?v=20261216p1");save()},{image:"assets/items/desenho_aluno.jpg?v=20261216p1"});
   return;
  }
  sequence([
   ["DETETIVE","Que desenho é esse?"],
   ["ESPOSA","Uma das crianças da minha turma fez para mim. Esquisito, não é?"],
   ["DETETIVE","Macabro, eu diria."],
   ["ESPOSA","Você não viu nada. Outra criança desenhou um macaco tocando trompete."]
  ],()=>{addJournal("O desenho da criança","Uma criança da turma da esposa fez um desenho estranho, quase macabro: uma figura alta de cabeça de polvo, tentáculos no lugar da boca, e ao lado um olho dentro de um anel de cinco tentáculos. Ela o deixou sobre o aparador da sala.","assets/items/desenho_aluno.jpg?v=20261216p1");save()},{image:"assets/items/desenho_aluno.jpg?v=20261216p1"});
 }else say("DETETIVE","O desenho da criança dela. Continua me incomodando, sem eu saber por quê.");
}
function startDinner(){
 if(state.story.dinnerDone){say("DETETIVE","A mesa ainda guarda o calor da refeição. Foi bom ter passado a noite com ela.");return}
 if(!state.story.wifeMet){
  sequence([["ESPOSA","Antes do jantar, venha me dar um beijo. Você mal chegou e já está examinando a sala como se fosse uma cena de crime."],["DETETIVE","É um hábito difícil de abandonar."]],()=>{state.story.wifeMet=true;save()});
  return;
 }
 // Sem encenação por enquanto: a conversa, um fade com a lembrança
 // do jantar, e a sala já sem ela — foi para o quarto.
 setWifeExpression("warm",20);
 runCutscene([
  stepDialogue([
   ["ESPOSA","Luke, o jantar está pronto. Eu estava esperando você terminar sua investigação da sala."],
   ["DETETIVE","Não sabia que havia um prazo."],
   ["ESPOSA","Há. A comida não fica quente para sempre."],
   ["DETETIVE","Então não devemos deixar que se perca."],
   ["ESPOSA","Fiz ensopado. Uma vizinha trouxe batatas do mercado e me deu mais do que eu poderia usar sozinha."],
   ["DETETIVE","Ela continua tentando alimentar a rua inteira?"],
   ["ESPOSA","É a maneira dela de demonstrar afeto. Você deveria experimentar."],
   ["DETETIVE","Eu aceito. Mas só se você me contar como foi a história do peixe carteiro."],
   ["ESPOSA","Ele entregava cartas para os barcos. Até que um dia recebeu uma carta endereçada a ele mesmo."],
   ["DETETIVE","E o que dizia?"],
   ["ESPOSA","Que alguém sentia saudade dele. A criança não escreveu o final. Disse que ainda estava pensando."],
   ["DETETIVE","Talvez seja melhor assim. Algumas histórias precisam de tempo."],
   ["ESPOSA","Você fala como se soubesse disso por experiência."],
   ["DETETIVE","Acho que estou aprendendo."],
   ["ESPOSA","Prometa que amanhã vai buscar o livro antes de aceitar outro caso."],
   ["DETETIVE","Prometo tentar."],
   ["ESPOSA","Não foi exatamente o que pedi."],
   ["DETETIVE","Prometo."],
   ["ESPOSA","Ótimo. Agora coma, antes que eu tenha de registrar uma ocorrência por abandono de ensopado."]
  ]),
  stepFade(1),
  stepDo(()=>{state.wifeAnim.mode="hidden";state.wifeExpression=null;
   state.story.dinnerDone=true;setStage("afterDinner");setClock("BLACKMOOR · 1926 · 10 DA NOITE");setEntityFlag("dinner","mealCompleted",true);
   addJournal("O jantar","Durante o jantar, Luke e Helena conversaram sobre a escola, a vizinhança e os pequenos planos para o dia seguinte. A esposa pediu que ele buscasse um livro para a aula.");
   save()}),
  stepDialogue([["NARRAÇÃO","O jantar estava uma delícia. Foram momentos bons."]]),
  stepFade(0),
  stepDo(()=>showToast("A NOITE CONTINUA · VÁ AO QUARTO E DURMA"))
 ]);
}
function startNight(){
 if(state.story.stage!=="afterDinner"&&!state.story.slept){
  say("DETETIVE","Ainda não é hora de dormir. A noite mal começou.");return;
 }
 if(state.story.slept){say("DETETIVE","O quarto está silencioso.");return}
 // Boa noite, fade, e o fade-in já com os dois em pé ao lado da
 // cama, assustados com o barulho — ele de roupa casual, ela de camisola.
 runCutscene([
  stepDialogue([
   ["ESPOSA","Foi um dia comprido."],
   ["DETETIVE","Foi. Mas agora estou em casa."],
   ["ESPOSA","Amanhã podemos caminhar até o parque, se o tempo continuar firme assim."],
   ["DETETIVE","E depois buscar o livro para sua aula."],
   ["ESPOSA","Não se esqueça. Boa noite, Luke."],
   ["DETETIVE","Boa noite, Helena."]
  ]),
  stepFade(1),
  stepDialogue([["NARRAÇÃO","A casa adormece aos poucos. Lá fora, a noite está seca e silenciosa."]]),
  stepDo(()=>{state.casual=true;state.startled=true;setWifeExpression("startled",25);state.wifeAnim.mode="idle";state.wifeAnim.x=662;state.wifeAnim.y=512;
   state.player.x=495;state.player.y=522;state.player.dir="south";state.player.path=[];state.player.moving=false;
   state.story.slept=true;setStage("noise");setClock("BLACKMOOR · 1926 · 2H DA MANHÃ");
   state.player.entity.flags.slept=true;state.player.entity.flags.heardNoise=true;
   addJournal("O ruído da madrugada","Um barulho vindo do corredor o despertou. A esposa ainda estava ao lado dele quando ele se levantou.");
   save()}),
  stepFade(0),
  stepDialogue([
   ["NARRAÇÃO","Algum tempo depois, um ruído seco atravessa o silêncio. Como madeira batendo contra madeira."],
   ["DETETIVE","...Você ouviu isso?"],
   ["ESPOSA","Ouvi. Veio do corredor. ...Não foi a casa estalando, foi?"],
   ["DETETIVE","Fica aqui. Vou ver o que é e já volto."]
  ]),
  stepDo(()=>showToast("INVESTIGUE A PORTA AO FUNDO DO CORREDOR"))
 ]);
}
function investigateNoise(){
 if(state.story.stage!=="noise"){say("DETETIVE","O corredor está quieto.");return}
 sequence([
  ["DETETIVE","Veio da porta da cozinha, no meio do corredor. Atrás dela fica a porta do quintal. A porta da rua fica na sala, do outro lado da casa."],
  ["DETETIVE","A porta da cozinha está fechada, e a do quintal, trancada por dentro. Não parece que alguém entrou por aqui."],
  ["DETETIVE","Talvez tenha sido o vento. Esta casa estala quando a temperatura cai."],
  ["NARRAÇÃO","Então, atrás dele, um som abafado vem do quarto — madeira batendo, tecido arrastando, algo caindo no assoalho."],
  ["NARRAÇÃO","E um grito. O grito dela, cortado no meio."],
  ["DETETIVE","Helena?!"]
 ],()=>{
  state.story.soundChecked=true;setExpression("fear",25);setStage("return");state.player.entity.flags.wifeGone=true;
  addJournal("A porta do fundo","A porta do fundo do corredor, a do quintal, está trancada por dentro. Não há sinal evidente de arrombamento. Foi então que um segundo ruído veio do quarto — e o grito dela.");
  save();showToast("CORRA PARA O QUARTO · SAÍDA À DIREITA");
 });
}
function revealDisappearance(){
 if(state.story.disappearanceSeen)return;
 setExpression("grief",30);
 state.story.disappearanceSeen=true;setEntityFlag("wife","disappearanceObserved",true);setStage("missing");
 sequence([
  ["NARRAÇÃO","Ele volta pelo corredor o mais rápido que consegue. O silêncio que se segue é pior que o ruído."],
  ["DETETIVE","Helena?!"],
  ["DETETIVE","...Não."],
  ["DETETIVE","Ela gritou. Eu ouvi ela gritar."],
  ["DETETIVE","O lado dela está vazio."],
  ["DETETIVE","O lençol está amarrotado. Ela estava aqui há pouco..."],
  ["DETETIVE","Helena?"],
  ["DETETIVE","A janela. Eu me lembro de ter fechado a janela."],
  ["DETETIVE","Não há ninguém no corredor. A porta do fundo continua trancada por dentro — e a da rua também."],
  ["NARRAÇÃO","Uma corrente de ar frio entra pela janela aberta um palmo. As cortinas, amarradas, não se mexem. O parapeito está úmido, e o quadro na parede, um pouco torto."],
  ["DETETIVE","Não... Onde você está?"],
  ["NARRAÇÃO","Pela primeira vez naquela noite, o silêncio da casa parece responder."]
 ],()=>{
  addJournal("O desaparecimento","Depois de investigar o ruído junto à porta do fundo do corredor, ele voltou ao quarto. A cama estava vazia, a janela aberta um palmo e a esposa havia desaparecido. A porta do fundo e a porta da rua permaneciam trancadas por dentro.",null,"o-desaparecimento");
  save();showToast("EXAMINE OS VESTÍGIOS NO QUARTO");
 });
}

function inspectWetTrail(){
 if(!state.story.disappearanceSeen){say("DETETIVE","O assoalho está seco.");return}
 const st=state.story;
 if(st.wetTrailChecked){say("DETETIVE","O rastro continua ali: da janela até a cama, e da cama de volta à janela. Entrou e saiu pelo mesmo lugar.");return}
 st.wetTrailChecked=true;
 const lines=[
  ["DETETIVE","Espera. No assoalho, um rastro molhado. Marcas arrastadas, uma atrás da outra."],
  ["DETETIVE","Vem da janela até a cama dela... e volta da cama até a janela. O mesmo caminho, nos dois sentidos."],
  ["DETETIVE","O que quer que tenha entrado, entrou pela janela, foi até ela e saiu pela janela. Sem usar a porta. Sem deixar pegada de gente."]];
 if(st.traceChecked)lines.push(["DETETIVE","É a mesma água salgada. Sal, em Blackmoor, longe do mar."]);
 if(st.symbolChecked)lines.push(["DETETIVE","E deixou o símbolo na parede, como uma assinatura."]);
 sequence(lines,()=>{addJournal("O rastro molhado","Um rastro de marcas molhadas e arrastadas vai da janela até a cama de Helena e volta da cama à janela: o que entrou, saiu pelo mesmo lugar, sem usar a porta e sem deixar pegadas humanas.",null,"rastro-molhado");save()});
}
// Cozinha: só vida comum, nada sobrenatural — o peso dela é ser normal.
function kitchenWife(){return wifeInLivingRoom()&&state.story.wifeMet}
function inspectKitchenStove(){
 if(kitchenWife()){sequence([
  ["DETETIVE","O fogão ainda está morno. O ensopado é daqui, então."],
  ["ESPOSA","Luke? Se for mexer no fogão, cuidado com a chaleira. Ela já me queimou duas vezes esta semana."],
  ["DETETIVE","Anotado. A chaleira é a única coisa perigosa desta casa."],
  ["ESPOSA","Por enquanto."]],
  ()=>addJournal("A cozinha","O fogão a lenha ainda estava morno do jantar. Helena avisou, da sala, para ele ter cuidado com a chaleira."));return}
 if(state.story.disappearanceSeen){sequence([
  ["DETETIVE","O fogão esfriou. A chaleira continua no lugar, esperando um chá que ninguém vai fazer."],
  ["DETETIVE","Ela me avisou da chaleira hoje à noite. Hoje."]],
  ()=>addJournal("A cozinha, depois","O fogão esfriou e a chaleira ficou no lugar. A cozinha continua exatamente como Helena a deixou."));return}
 say("DETETIVE","O fogão a lenha, ainda morno. A casa inteira cheira ao jantar dela.");
}
function inspectKitchenTable(){
 if(kitchenWife()){sequence([
  ["DETETIVE","A mesa da cozinha, com o avental dela dobrado na cadeira."],
  ["ESPOSA","Não senta aí com o casaco de rua, Luke. Você sempre esquece."],
  ["DETETIVE","Eu não ia sentar. Estava só... investigando."],
  ["ESPOSA","Investigando a minha cozinha. O jantar é na sala, detetive."]],
  ()=>addJournal("A mesa da cozinha","O avental de Helena dobrado na cadeira, a mesa posta para o dia seguinte. A vida comum dos dois, em cada objeto."));return}
 if(state.story.disappearanceSeen){sequence([
  ["DETETIVE","O avental dela, dobrado na cadeira. A mesa pronta para um amanhã que não veio."],
  ["DETETIVE","Vou trazer ela de volta para esta mesa."]],
  ()=>addJournal("A mesa da cozinha","O avental de Helena continua dobrado na cadeira da cozinha, esperando o dia seguinte."));return}
 say("DETETIVE","A mesa da cozinha. O avental dela dobrado na cadeira, como sempre.");
}
function inspectKitchenSink(){
 if(kitchenWife()){sequence([
  ["DETETIVE","Louça lavada e empilhada. Você fez tudo sozinha de novo."],
  ["ESPOSA","Da sala eu ouço você se oferecendo para ajudar, Luke. É um som raro."],
  ["DETETIVE","Amanhã eu lavo. Prometo tentar."],
  ["ESPOSA","Amanhã, então. Vou cobrar."]],
  ()=>addJournal("A pia","A louça do jantar já estava lavada e empilhada. Helena fazia a casa funcionar sem fazer barulho."));return}
 if(state.story.disappearanceSeen){say("DETETIVE","A louça continua empilhada, seca. Ninguém tocou em nada aqui. Quem levou Helena não passou pela cozinha.");return}
 say("DETETIVE","A pia e a louça empilhada. Tudo no lugar, como ela gosta.");
}
function inspectKitchenShelf(){
 if(kitchenWife()){sequence([
  ["DETETIVE","Pratos, xícaras, os potes de tempero com a letra dela nos rótulos."],
  ["ESPOSA","Não mexe nos potes, Luke. Da última vez você trocou o sal pelo açúcar."],
  ["DETETIVE","Foi uma vez. Um chá só."],
  ["ESPOSA","Um chá inesquecível."]],
  ()=>addJournal("A prateleira","Potes de tempero com rótulos escritos à mão por Helena. A cozinha inteira tem a letra dela."));return}
 if(state.story.disappearanceSeen){say("DETETIVE","Os potes com a letra dela nos rótulos. Sal, açúcar, chá. A mão dela em cada um.");return}
 say("DETETIVE","Pratos e potes de tempero, cada rótulo com a letra dela.");
}
function inspectWindow(){
 if(!state.story.disappearanceSeen){say("DETETIVE","A janela está fechada. A noite lá fora está seca e quieta.");return}
 if(!state.story.windowChecked){
  state.story.windowChecked=true;
  sequence([
   ["DETETIVE","A trava não está quebrada. Não há marcas de ferramenta."],
   ["DETETIVE","Mas eu tenho certeza de que fechei esta janela."],
   ["DETETIVE","O parapeito está molhado... mas não choveu. De onde veio esta água?"]
  ],()=>{addJournal("A janela aberta","A janela estava fechada antes de dormir. A trava não apresenta sinais de arrombamento. Há umidade no parapeito.",null,"janela-aberta");checkPrologueEnd()});
 }else say("DETETIVE","A janela continua aberta. Cheiro de maresia... em Blackmoor. Isso não faz sentido nenhum.");
}
function inspectTrace(){
 if(!state.story.disappearanceSeen){say("DETETIVE","O chão está seco.");return}
 if(!state.story.traceChecked){
  state.story.traceChecked=true;
  sequence([
   ["DETETIVE","Água no assoalho. Uma trilha fina, como se algo molhado tivesse sido arrastado."],
   ["DETETIVE","É água salgada. Consigo sentir o cheiro. E não choveu a noite inteira..."],
   ["DETETIVE","Mas não há pegadas. Nem as dela."]
  ],()=>{addJournal("O rastro no assoalho","Uma trilha úmida atravessa parte do quarto. A água tem cheiro de sal, como a água do mar — e a casa fica longe da costa. Não choveu naquela noite. Não há pegadas nítidas.");checkPrologueEnd()});
 }else say("DETETIVE","A água salgada ainda está no assoalho. Não consigo entender como chegou aqui.");
}
function inspectSymbol(){
 if(!state.story.disappearanceSeen){say("DETETIVE","O quarto está como deixamos antes de dormir.");return}
 if(!state.story.symbolChecked){
  state.story.symbolChecked=true;
  const lines=[
   ["DETETIVE","Há um símbolo marcado na parede. Não estava aqui quando fomos dormir."],
   ["DETETIVE","Um olho cercado por cinco tentáculos enrolados, marcado na parede. Está úmido ao toque, como se tivesse sido desenhado com água... água salgada."]
  ];
  if(state.story.drawingSeen)lines.push(["DETETIVE","Espera. Eu conheço este símbolo. É o mesmo do desenho que a criança da turma dela fez. O desenho macabro, no aparador da sala."]);
  else lines.push(["DETETIVE","Não reconheço este símbolo. Mas alguém o deixou aqui de propósito."]);
  sequence(lines,()=>{addJournal("O símbolo na parede","Um símbolo foi marcado na parede do quarto, úmido como o rastro no assoalho."+(state.story.drawingSeen?" É o mesmo símbolo do desenho que uma criança da turma entregou à esposa naquela tarde.":""));checkPrologueEnd()});
 }else say("DETETIVE","O símbolo continua na parede. Preciso descobrir o que ele significa.");
}
function inspectBedroomPainting(){sequence([["DETETIVE","Um quadro do mar. Ela comprou numa feira, anos atrás — disse que era o mar mais perto que Blackmoor já teve."],["DETETIVE","Ela sempre quis morar perto da costa. Um dia, quem sabe."]],()=>addJournal("O quadro do quarto","Uma pequena paisagem do mar pendurada no quarto. Blackmoor fica longe da costa; o quadro é o jeito dela de ter o mar por perto."));}
function inspectDresser(){
 if(state.story.disappearanceSeen){sequence([["DETETIVE","A cômoda dela. As coisas dela continuam aqui — escova, pequenos frascos, papéis dobrados."],["DETETIVE","Quem entrou neste quarto não veio procurar objetos."]],()=>addJournal("A cômoda, depois","Os pertences da esposa permanecem na cômoda. Quem entrou no quarto não parecia procurar objetos.",null,"comoda-depois"));return}
 sequence([["DETETIVE","A cômoda dela. As coisas estão organizadas como sempre: escova, pequenos frascos e papéis dobrados."],["DETETIVE","Não há sinal de que alguém tenha remexido nas gavetas."]],()=>addJournal("A cômoda","A cômoda permanece organizada. Não há sinais evidentes de que tenha sido aberta às pressas."));
}
function inspectBedsideTable(){sequence([["DETETIVE","O livro que ela estava lendo ficou ao lado da lamparina. A página está marcada."],["DETETIVE","Acho que ela pretendia continuar amanhã."]],()=>addJournal("O criado-mudo","Um livro permanece ao lado da lamparina, com a página marcada. A esposa provavelmente estava lendo antes de dormir."));}
function checkPrologueEnd(){
 // Pistas do quarto conferidas tarde (já saiu de casa / já tem o bastão)
 // não regridem o stage nem replayam o fecho da abertura.
 if(state.story.windowChecked&&state.story.traceChecked&&state.story.symbolChecked&&STAGE_ORDER[state.story.stage]<STAGE_ORDER.prologueComplete){
  setStage("prologueComplete");
  sequence([
   ["NARRAÇÃO","Ele registra cada detalhe no caderno. A janela aberta. A água salgada. O símbolo na parede."],
   ["DETETIVE","A porta estava trancada. Não há sinais de invasão. E ela simplesmente desapareceu."],
   ["DETETIVE","Não tenho arma, não tenho treinamento, não tenho nem um caso grande no currículo. Só tenho isto: três pistas que não deveriam existir."],
   ["DETETIVE","Vou encontrá-la. Não importa o que aconteceu aqui."],
   ["NARRAÇÃO","Naquela madrugada, a busca pela esposa começou. E Blackmoor deixou de parecer a cidade tranquila que ele conhecia."]
  ],()=>{addJournal("O desaparecimento — as três pistas","A esposa desapareceu sem explicação. A investigação começa com três elementos: uma janela aberta, água salgada no assoalho e um símbolo marcado na parede."+(state.story.drawingSeen?" O símbolo é o mesmo do desenho da criança.":""),null,"desaparecimento-tres-pistas");save();showToast("A INVESTIGAÇÃO COMEÇA")});
 }
}

const sceneFiles={living:"living-room-1926.jpg",hall:"hallway-1926.jpg",bedroomBefore:"bedroom-before-disappearance.jpg",bedroomAfter:"bedroom-after-disappearance.jpg",street1:"street-1-1926.jpg",street2:"street-2-1926.jpg",police:"police-1926.jpg",lodgings:"lodgings-1926.jpg",bar:"bar-1926.jpg",chemist:"chemist-1926.jpg",kitchen:"kitchen-1926.jpg",garden:"garden-1926.jpg",finalHall:"final-hall-1926.jpg",library:"library-1926.jpg",basement:"basement-1926.jpg"};
const sceneBackgrounds={};
Object.entries(sceneFiles).forEach(([key,file])=>{
 sceneBackgrounds[key]=lazyImage("assets/scenes/"+file+"?v="+(key==="basement"?"20261222p34":(["garden","finalHall","library"].includes(key)?"20261222p31":key==="kitchen"?"20261222p23":(key==="chemist"?"20261221p12":(key==="bar"?"20261223p49":(key==="lodgings"?"20261221p5":(key==="police"?"20261221p2":"20261220p1")))))),[key]);
});
// Máscara do "C" do The Anchor, extraída dos pixels acesos da própria letra
// no fundo: o escurecimento cai só sobre o glifo, sem bola nem quadrado.
const ANCHOR_C_OFF=lazyImage("assets/scenes/anchor-c-off.png?v=20261221p1",["street2"]);
const ANCHOR_C_GLOW=lazyImage("assets/scenes/anchor-c-glow.png?v=20261221p1",["street2"]);
// Atendente da delegacia e a frente do balcão (recorte do próprio fundo,
// desenhado sobre ela para ela ficar atrás do balcão de verdade).
const ATTENDANT_IMG=lazyImage("assets/runtime/attendant/idle-01.png?v=20261221p18",["attendant"]);
// Atendente mexendo em papéis e os dois policiais das 4h: ciclos calmos de 4 quadros.
const ATTENDANT_PAPERS=[],OFFICER1_TALK=[],OFFICER2_TALK=[];
for(let i=1;i<=4;i++){
 ATTENDANT_PAPERS.push(lazyImage("assets/runtime/attendant/papers-0"+i+".png?v=20261221p18",["attendant"]));
 OFFICER1_TALK.push(lazyImage("assets/runtime/officer1/talk-0"+i+".png?v=20261221p18",["officers"]));
 OFFICER2_TALK.push(lazyImage("assets/runtime/officer2/talk-0"+i+".png?v=20261221p18",["officers"]));
}
function attendantFrame(t){const c=t%12;if(c<3)return 0;if(c<4.2)return 1;if(c<7)return 3;if(c<8.6)return 2;return 0}
function officer1Frame(t){const c=t%7;if(c<1.8)return 0;if(c<3.4)return 2;if(c<5)return 1;return 3}
function officer2Frame(t){const c=(t+2.5)%8;if(c<2.4)return 0;if(c<3.6)return 1;if(c<5.6)return 0;if(c<6.8)return 2;return 3}
const POLICE_COUNTER_IMG=lazyImage("assets/scenes/police-counter.png?v=20261221p14",["police"]);
// Marido da pensão andando na calçada e dona da pensão em repouso calmo.
const HUSBAND_WALK=[],HUSBAND_IDLE=[],OWNER_IDLE=[];
for(let i=1;i<=6;i++)HUSBAND_WALK.push(lazyImage("assets/runtime/husband/walk-0"+i+".png?v=20261221p18",["street1"]));
for(let i=1;i<=4;i++)HUSBAND_IDLE.push(lazyImage("assets/runtime/husband/idle-0"+i+".png?v=20261221p18",["street1"]));
for(let i=1;i<=4;i++)OWNER_IDLE.push(lazyImage("assets/runtime/owner/idle-0"+i+".png?v=20261221p18",["lodgings","epilogue"]));
const LODGINGS_DESK_IMG=lazyImage("assets/scenes/lodgings-desk.png?v=20261221p14",["lodgings"]);
function ownerFrame(t){const c=t%14;if(c<4.5)return 0;if(c<7)return 1;if(c<9.5)return 0;if(c<11.5)return 2;if(c<12.8)return 3;return 0}
// Bar: dono atrás do balcão, duas garotas, o bêbado sentado e o fumante da rua.
const BAROWNER_IDLE=[],GIRL1_IDLE=[],GIRL2_IDLE=[],SMOKER_IDLE=[],DRUNK_IDLE=[];
for(let i=1;i<=4;i++){
 BAROWNER_IDLE.push(lazyImage("assets/source/character-frames/barowner/idle-0"+i+".png?v=20261221p7",["bar"]));
 GIRL1_IDLE.push(lazyImage("assets/source/character-frames/girl1/idle-0"+i+".png?v=20261221p7",["bar"]));
 GIRL2_IDLE.push(lazyImage("assets/source/character-frames/girl2/idle-0"+i+".png?v=20261221p7",["bar"]));
 SMOKER_IDLE.push(lazyImage("assets/source/character-frames/smoker/idle-0"+i+".png?v=20261221p7",["street2"]));
 DRUNK_IDLE.push(lazyImage("assets/source/character-frames/drunk/idle-0"+i+".png?v=20261221p7",["bar"]));
}
const BAR_COUNTER_IMG=lazyImage("assets/scenes/bar-counter.png?v=20261221p14",["bar"]);
const BAR_BOX_IMG=lazyImage("assets/scenes/bar-box.png?v=20261221p10",["bar"]);
const BAR_GLASS_IMG=lazyImage("assets/scenes/bar-glass.png?v=20261221p11",["bar"]);
function barOwnerFrame(t){const c=t%13;if(c<4)return 0;if(c<5.6)return 1;if(c<8.5)return 0;if(c<10.5)return 2;return 3}
function girl1Frame(t){const c=t%9;if(c<2.6)return 0;if(c<4)return 1;if(c<6.2)return 2;if(c<7.4)return 3;return 0}
function girl2Frame(t){const c=(t+3)%10;if(c<2.8)return 0;if(c<5)return 1;if(c<7.2)return 2;if(c<8.6)return 3;return 1}
function smokerFrame(t){const c=t%11;if(c<4)return 0;if(c<5.4)return 1;if(c<8)return 2;if(c<9.6)return 3;return 0}
function drunkFrame(t){const c=t%12;if(c<3.5)return 0;if(c<5)return 1;if(c<7.5)return 0;if(c<9.5)return 2;return 3}
// Farmácia: atendente tatuado mexendo nas coisas do balcão.
const PHARMACIST_IDLE=[];
for(let i=1;i<=4;i++)PHARMACIST_IDLE.push(lazyImage("assets/source/character-frames/pharmacist/idle-0"+i+".png?v=20261221p12",["chemist","epilogue"]));
const CHEMIST_COUNTER_IMG=lazyImage("assets/scenes/chemist-counter.png?v=20261221p14",["chemist"]);
function pharmacistFrame(t){const c=t%13;if(c<3.6)return 0;if(c<6.4)return 1;if(c<9)return 0;if(c<11)return 2;return 3}
// O marido anda um trecho curto entre a delegacia e a pensão, em desespero:
// vai, para um instante nas pontas, volta. Não é passeio, é espera.
state.husband={x:532,y:478,dir:1,frame:0,frameT:0,pause:0,idleT:0};
function updateHusband(dt){
 const hb=state.husband,obj=rooms.street1.objects.find(o=>o.id==="husband");
 if(state.room==="street1"&&!state.dialogue&&!state.cutscene){
  if(hb.pause>0){hb.pause-=dt;hb.idleT+=dt}
  else{
   // mesma cadência do detetive (0,12s/quadro) e velocidade casada ao passo,
   // para o pé não deslizar nem a animação travar em câmera lenta
   hb.x+=hb.dir*68*dt;hb.frameT+=dt; // velocidade casada à passada (~55px/ciclo), sem patinar
   if(hb.frameT>0.12){hb.frameT=0;hb.frame=(hb.frame+1)%6}
   if(hb.x>=576){hb.x=576;hb.dir=-1;hb.pause=2.6;hb.idleT=0}
   if(hb.x<=488){hb.x=488;hb.dir=1;hb.pause=2.6;hb.idleT=0}
  }
 }
 if(obj){obj.x=hb.x;obj.touchX=hb.x;obj.hintX=hb.x;obj.touchRect={x:hb.x-24,y:372,w:48,h:110}}
}
// Bastão de luz negra: asset separado sobre o balcão, removido ao ser pego.
const BATON_IMG=lazyImage("assets/runtime/items/bastao_luz_negra.png?v=20261221p18",["baton"]);
const CHARACTER_FRAMES={detective:{}};
const CHARACTER_DIRECTIONS=["north","south","east","west"];
const CHARACTER_FRAME_COUNTS={detective:{north:8,south:8,east:6,west:6}};
for(const character of ["detective"]){
 for(const dir of CHARACTER_DIRECTIONS){
  CHARACTER_FRAMES[character][dir]=[];
  for(let frame=1;frame<=CHARACTER_FRAME_COUNTS[character][dir];frame++){
   CHARACTER_FRAMES[character][dir].push(lazyImage("assets/source/character-frames/"+character+"/"+dir+"-"+String(frame).padStart(2,"0")+".png?v=20261223p49",["detective"]));
  }
 }
}
// Repouso do detetive: 4 quadros de respiração e 1 de pegar o livro, usados quando ele fica parado.
const IDLE_FRAMES=[];
for(let frame=1;frame<=4;frame++)
 IDLE_FRAMES.push(lazyImage("assets/runtime/detective/idle-"+String(frame).padStart(2,"0")+".png?v=20261221p18",["detective"]));
const BOOK_FRAME=lazyImage("assets/runtime/detective/book-01.png?v=20261221p18",["detective"]);
function idleImage(){
 const t=state.player.idleTime;
 if(state.dialogue||state.panel||state.cutscene||state.atMenu)return IDLE_FRAMES[Math.floor(t/0.45)%4]||IDLE_FRAMES[0];
 // Depois de 5s parado, ele pega o livro por 2,5s e guarda; repete a cada 15s parado.
 if(t>=10&&((t-10)%10)<2.5)return BOOK_FRAME;
 return IDLE_FRAMES[Math.floor(t/0.45)%4]||IDLE_FRAMES[0];
}
const WIFE_IDLE=[],WIFE_PAJAMA=[],CASUAL_IMAGES={};
["idle","startled","walk-1","walk-2","walk-3","walk-4","south-1","south-2","south-3","south-4","north-1","north-2","north-3","north-4"].forEach(k=>{CASUAL_IMAGES[k]=lazyImage("assets/source/character-frames/detective/casual-"+k+".png?v=20261223p49",["casual"])});
for(let i=1;i<=6;i++)WIFE_IDLE.push(lazyImage("assets/source/character-frames/wife/idle-0"+i+".png?v=20261223p49",["wifeIdle"]));
for(let i=1;i<=4;i++)WIFE_PAJAMA.push(lazyImage("assets/source/character-frames/wife/pajama-"+i+".png?v=20261216p2",["wifePajama"]));

// Expressões: conjunto pequeno, só em cenas-chave, sem trocar o sprite base
// andando. Luke de casaco (rua/bar/depois de vestido) e Helena na sala/quarto.
const LUKE_EXPR={},HELENA_EXPR={};
["fear","grief","determined","exhausted"].forEach(k=>{LUKE_EXPR[k]=lazyImage("assets/source/character-frames/detective/expr-"+k+".png?v=20261221p19",["expressions"])});
["warm","startled"].forEach(k=>{HELENA_EXPR[k]=lazyImage("assets/source/character-frames/wife/expr-"+k+".png?v=20261223p49",["wifeIdle","wifePajama"])});
// Luke de joelhos em desespero (cutscenes rua/bar): registrado nos grupos
// que rua/bar já carregam — sem isto o sprite nunca baixava e a referência
// indefinida quebrava o render no meio da cena (congelava sem Luke/garotas).
const LUKE_KNEEL=lazyImage("assets/source/character-frames/detective/kneel-despair.png?v=20261222p28",["hallucinations","expressions"]);
state.expression=null;state.wifeExpression=null;
function setExpression(name,seconds=14){state.expression={name,until:performance.now()+seconds*1000}}
function setWifeExpression(name,seconds=12){state.wifeExpression={name,until:performance.now()+seconds*1000}}
function activeExpression(){return state.expression&&performance.now()<state.expression.until?LUKE_EXPR[state.expression.name]:null}
function activeWifeExpression(){return state.wifeExpression&&performance.now()<state.wifeExpression.until?HELENA_EXPR[state.wifeExpression.name]:null}
const FURNITURE_IMAGES={};
const FURNITURE_GROUPS={
 poltrona:["livingFurniture"],lareira:["livingFurniture"],mesa_jantar:["livingFurniture"],
 cristaleira:["livingFurniture"],foto_fabrica:["livingFurniture"],
 tapete:["livingFurniture","bedroomFurniture"],porta:["livingFurniture","bedroomFurniture"],
 cama_casal:["bedroomFurniture"],guarda_roupa:["bedroomFurniture"],
 escrivaninha:["bedroomFurniture"],mesa_cabeceira:["bedroomFurniture"],
 cama_desarrumada:["bedroomAfterFurniture"],escrivaninha_pos:["bedroomAfterFurniture"],
 mesa_cabeceira_lamparina_apagada:["bedroomAfterFurniture"],tapete_dobrado:["bedroomAfterFurniture"],
 simbolo_parede:["bedroomAfterFurniture"]
};
// Cópias em assets/runtime a ~2× do tamanho exibido; os originais em
// assets/interiors/furniture ficam intactos como fonte.
const RUNTIME_FURNITURE=new Set(["porta","simbolo_parede","foto_fabrica","cristaleira","guarda_roupa","mesa_cabeceira","mesa_cabeceira_lamparina_apagada"]);
Object.entries(FURNITURE_GROUPS).forEach(([id,groups])=>{
 FURNITURE_IMAGES[id]=RUNTIME_FURNITURE.has(id)
  ?lazyImage("assets/runtime/furniture/"+id+".png?v=20261221p18",groups)
  :lazyImage("assets/interiors/furniture/"+id+".png?v=20261216p2",groups);
});
const SCENE_PROPS={
 living:[
  {id:"living_rug",asset:"tapete",x:150,y:540,w:660,h:58,layer:"floor"},
  {id:"living_armchair",asset:"poltrona",x:30,y:520,w:118,h:142},
  {id:"fire",asset:"lareira",x:230,y:492,w:205,h:205},
  {id:"bookcase",asset:"cristaleira",x:472,y:492,w:120,h:215},
  {id:"dinner",asset:"mesa_jantar",x:620,y:512,w:280,h:165},
  {id:"photoFactory",asset:"foto_fabrica",x:385,y:254,w:70,h:89},
  ,{id:"livingDoorProp",asset:"porta",x:730,y:482,w:118,h:195,sortY:460},
  {id:"frontDoorProp",asset:"porta",x:-24,y:482,w:118,h:195,sortY:460}
 ],
 hall:[],
 bedroom:[
  {id:"bedroom_rug",asset:"tapete",assetAfter:"tapete_dobrado",x:190,y:540,w:580,h:58,layer:"floor"},
  {id:"dresser",asset:"escrivaninha",assetAfter:"escrivaninha_pos",x:130,y:530,w:190,h:150},
  {id:"bed",asset:"cama_casal",assetAfter:"cama_desarrumada",x:375,y:518,w:240,h:160},
  {id:"bedsideTable",asset:"mesa_cabeceira",assetAfter:"mesa_cabeceira_lamparina_apagada",x:685,y:530,w:135,h:105},
  {id:"wallSymbol",asset:"simbolo_parede",x:722,y:446,w:96,h:96},
  {id:"bedroomDoorProp",asset:"porta",x:-24,y:482,w:118,h:195,sortY:460},
  {id:"wardrobe",asset:"guarda_roupa",x:838,y:512,w:108,h:208}
 ]
};
const SCENE_PROP_DEFINITIONS={
 living_rug:{kind:"decoration",properties:{inspectable:false,depthSorting:"y-axis"},flags:{}},
 living_armchair:{kind:"furniture",properties:{usable:true,blocksMovement:true,depthSorting:"y-axis"},flags:{inspected:false},colliderIds:["armchair_footprint"]},
 fire:{kind:"environment",properties:{inspectable:true,blocksMovement:true,depthSorting:"y-axis"},flags:{inspected:false},colliderIds:["fireplace_footprint"]},
 dinner:{kind:"furniture",properties:{usable:true,blocksMovement:true,depthSorting:"y-axis",interaction:"meal"},flags:{mealStarted:false,mealCompleted:false},colliderIds:["dining_table_footprint","dining_table_far_leg"]},
 bookcase:{kind:"furniture",properties:{inspectable:true,blocksMovement:true,depthSorting:"y-axis"},flags:{inspected:false},colliderIds:["bookcase_footprint"]},
 bedroom_rug:{kind:"decoration",properties:{inspectable:false,depthSorting:"y-axis"},flags:{}},
 dresser:{kind:"furniture",properties:{inspectable:true,blocksMovement:true,depthSorting:"y-axis"},flags:{inspected:false},colliderIds:["dresser_collision"]},
 wardrobe:{kind:"furniture",properties:{inspectable:true,blocksMovement:true,depthSorting:"y-axis"},flags:{inspected:false},colliderIds:["wardrobe_collision"]},
 bed:{kind:"furniture",properties:{usable:true,blocksMovement:true,depthSorting:"y-axis",interaction:"sleep"},flags:{used:false},colliderIds:["bed_collision"]},
 bedsideTable:{kind:"furniture",properties:{inspectable:true,blocksMovement:true,depthSorting:"y-axis"},flags:{inspected:false},colliderIds:["bedside_collision"]}
};
Object.values(SCENE_PROPS).flat().forEach(prop=>{
 const def=SCENE_PROP_DEFINITIONS[prop.id]||{};
 prop.kind=def.kind||"furniture";prop.properties={...(def.properties||{})};
 prop.flags={...(def.flags||{}),...(state.objectFlags[prop.id]||{})};
 prop.colliderIds=def.colliderIds||[];
});
function drawDirectionalSprite(character,dir,frame,x,y,height){
 const frames=CHARACTER_FRAMES[character]?.[dir]||[];
 const idx=Math.max(0,Math.min(frames.length-1,frame));
 const img=frames[idx]||frames[0];
 if(img&&img.complete&&img.naturalWidth&&img.naturalHeight){
  const w=height*(img.naturalWidth/img.naturalHeight);
  ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(img,x-w/2,y-height,w,height);ctx.restore();return true;
 }
 return false;
}
function drawRoom(t){
 ctx.clearRect(0,0,VIEW_W,H);
 const key=state.room==="bedroom"?(state.story.disappearanceSeen?"bedroomAfter":"bedroomBefore"):state.room;
 // Colapso da casa: estágios pintados como fundo da cutscene, com
 // crossfade entre eles; o grupo fica em primeiro plano, longe da poeira.
 if(state.room==="garden"&&state.final.collapse>0){
  const cf=Math.min(2.999,state.final.collapse*3),ci=Math.floor(cf),frac=cf-ci;
  const drawPanel=(im,alpha)=>{
   if(!im||!im.complete||!im.naturalWidth)return;
   const dw=Math.max(VIEW_W,H*im.naturalWidth/im.naturalHeight),dh=dw*im.naturalHeight/im.naturalWidth;
   ctx.save();ctx.globalAlpha=alpha;ctx.drawImage(im,(VIEW_W-dw)/2,H-dh,dw,dh);ctx.restore();
  };
  drawPanel(COLLAPSE_BG[ci],1);
  if(frac>0.02&&COLLAPSE_BG[ci+1])drawPanel(COLLAPSE_BG[ci+1],frac);
  drawBasementHairlineCracks();return;
 }
 const img=sceneBackgrounds[key];
 if(img&&img.complete&&img.naturalWidth){
  // Cenários largos (20:9) centrados: no computador 16:9 aparece o centro
  // da sala; no celular deitado a sala inteira, sem bordas nem esticar.
  const dw=H*img.naturalWidth/img.naturalHeight;
  ctx.drawImage(img,(VIEW_W-dw)/2,0,dw,H);
 }else{ctx.fillStyle="#211f1d";ctx.fillRect(0,0,VIEW_W,H)}
 drawBasementHairlineCracks();
}
// Sem rachadura geral (Rafael): só fios orgânicos mínimos na parede do
// porão durante o tremor, atrás de todo mundo. O desabamento é contado
// pelo chacoalhão da tela + poeira caindo (drawFinalEffects).
function drawBasementHairlineCracks(){
 const f=state.final;
 if(state.room!=="basement"||!(f.tremor>0.08))return;
 ctx.save();ctx.translate(VIEW_OFF,0);ctx.beginPath();ctx.rect(90,20,850,400);ctx.clip();
 ctx.strokeStyle="rgba(12,10,12,"+(.28*Math.min(1,f.tremor))+")";ctx.lineWidth=1.4;ctx.lineCap="round";
 const cracks=[[[300,38],[318,92],[306,138],[330,190]],[[646,28],[632,84],[652,132],[640,176]],[[858,52],[842,104],[860,150]]];
 cracks.forEach(pts=>{ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]);pts.slice(1).forEach(q=>ctx.lineTo(q[0],q[1]));ctx.stroke()});
 ctx.restore();
}
function updatePlayer(dt){
 const p=state.player;
 if(p.moving&&p.path.length){
  const target=p.path[0],dx=target.x-p.x,dy=target.y-p.y,d=Math.hypot(dx,dy),step=p.speed*(0.72+0.28*detectiveScale())*dt;
  if(d<=step+1){p.x=target.x;p.y=target.y;p.path.shift()}else{p.x+=dx/d*step;p.y+=dy/d*step}
  p.moving=p.path.length>0;
  if(!p.moving&&state.pendingRoom){const to=state.pendingRoom;state.pendingRoom=null;state.pendingRoomTarget=null;transitionRoom(to);return}
  if(!p.moving&&state.pendingObject){const targetObject=state.pendingObject;state.pendingObject=null;interact(targetObject)}
  p.dir=Math.abs(dx)>Math.abs(dy)?(dx>0?"east":"west"):(dy>0?"south":"north");
  if(p.moving){const frameInterval=((p.dir==="east"||p.dir==="west")?0.12:0.09)/Math.max(.55,detectiveScale());p.animElapsed+=dt;while(p.animElapsed>=frameInterval){p.animElapsed-=frameInterval;p.animFrame=(p.animFrame+1)%CHARACTER_FRAME_COUNTS.detective[p.dir];}}
 }
 // O tempo parado conta sempre que ele não está andando (antes, só contava dentro do passo).
 if(p.moving||p.cutsceneMoving||state.dialogue||state.panel||state.cutscene||state.atMenu){p.idleTime=0}else{p.animFrame=0;p.animElapsed=0;p.idleTime+=dt;}
 if(!walkable(p.x,p.y)){
  // Bloqueio dinâmico (marido andando, poste) empurrou ele para fora da
  // faixa: reposiciona sem cancelar a travessia de cômodo pendente —
  // re-rota até a porta em vez de esquecer que ele estava voltando.
  const safe=clampToWalkable(p.x,p.y);p.x=safe.x;p.y=safe.y;
  if(state.pendingRoom&&state.pendingRoomTarget){
   const route=findPath(p.x,p.y,state.pendingRoomTarget.x,state.pendingRoomTarget.y);
   if(route.length){p.path=route;p.moving=true}
   else{p.path=[];p.moving=false;state.pendingObject=null;state.pendingRoom=null;state.pendingRoomTarget=null}
  }else{p.path=[];p.moving=false;state.pendingObject=null;state.pendingRoom=null;state.pendingRoomTarget=null}
 }
}
// Escala do detetive por cenário, medida contra as portas desenhadas:
// casa porta ~195px e ele 174; rua trecho 1 portas ~111px, trecho 2 ~165px
// (a câmera do trecho 2 é mais perto). Sem isso ele era maior que as portas.
function detectiveScale(){return state.room==="street1"?.60:(state.room==="street2"?.85:(state.room==="garden"?.82:(state.room==="police"?1.35:(state.room==="lodgings"||state.room==="bar"||state.room==="chemist"?1.28:(state.room==="kitchen"?1.15:(state.room==="finalHall"||state.room==="library"||state.room==="basement")?1.35:1)))))} // jardim 0,82: ele cabe na porta desenhada
function drawCharacterEntity(kind,dir,frame,x,y,depth){
 if(kind==="detective")depth*=detectiveScale();
 const h=(kind==="detective"?174:166)*depth;
 ctx.save();ctx.fillStyle="#0b1010aa";ctx.beginPath();ctx.ellipse(x,y,15*depth,5*depth,0,0,Math.PI*2);ctx.fill();ctx.restore();
 drawDirectionalSprite(kind,dir,frame,x,y,h);
}

// --- Animações de cena: esposa viva; jantar e dormir acontecem atrás de fade ---
state.wifeAnim={x:480,y:512,dir:"south",mode:"idle",t:0,tx:480,ty:512,frame:0,frameT:0};
state.cutscene=null;state.casual=false;state.fade=0;state.fadeTarget=0;
state.symbolsRevealed=false;state.symbolsAlpha=0;state.batonLit=false;state.pendingBedroomCutscene=false;
function wifeIdleFrame(t){ // ciclo bem calmo de 14s; a respiração é um balanço sutil no desenho
 const c=t%14;
 if(c<5)return 0;                              // respirando, olhando para frente
 if(c<7)return 2;                              // olha para um lado
 if(c<9.5)return 0;                            // volta, respira
 if(c<11.5)return 3;                           // olha para o outro lado
 if(c<12.8)return 4;                           // olha as unhas
 return 5;                                     // outra mão
}
function wifePajamaFrame(t){const c=t%14;if(c<4.5)return 0;if(c<6.5)return 2;if(c<9)return 0;if(c<11)return 1;if(c<12.5)return 0;return 3}
state.cutsceneQueue=[];
function runCutscene(steps){
 if(state.cutscene){state.cutsceneQueue.push(steps);return}
 state.cutscene={steps,index:0};
}
function stepWalkDetective(tx,ty){let started=false;return dt=>{const p=state.player;
 if(!started){started=true;p.path=findPath(p.x,p.y,tx,ty);p.moving=p.path.length>0}
 return !p.moving}}
function stepFade(target,rate=1.4){return dt=>{state.fadeTarget=target;
 const dir=target>state.fade?1:-1;state.fade=Math.max(0,Math.min(1,state.fade+dir*dt*rate));
 return Math.abs(state.fade-target)<0.02}}
function stepWait(sec){let t=0;return dt=>{t+=dt;return t>=sec}}
function stepAwait(promise){let done=false;promise.then(()=>done=true);return ()=>done}
function stepSymbols(target,rate=.45){return dt=>{const dir=target>state.symbolsAlpha?1:-1;
 state.symbolsAlpha=Math.max(0,Math.min(1,state.symbolsAlpha+dir*dt*rate));
 return Math.abs(state.symbolsAlpha-target)<0.02}}
function stepDo(fn){return ()=>{fn();return true}}
function stepDialogue(lines){let started=false,done=false;return ()=>{
 if(!started){started=true;sequence(lines,()=>{done=true},{defer:true})}
 return done}}
function updateCutscene(dt){
 state.wifeAnim.t+=dt;
 if(state.fadeTarget!==state.fade&&!state.cutscene){
  const dir=state.fadeTarget>state.fade?1:-1;
  state.fade=Math.max(0,Math.min(1,state.fade+dir*dt*1.4));}
 if(!state.cutscene)return;
 const step=state.cutscene.steps[state.cutscene.index];
 if(step&&step(dt)){state.cutscene.index++;
  if(state.cutscene.index>=state.cutscene.steps.length){
   state.cutscene=null;
   if(typeof noteActivity==="function")noteActivity();
   if(state.cutsceneQueue.length)runCutscene(state.cutsceneQueue.shift());
  }}
}
// Vida dos NPCs: crossfade curto entre quadros segurados (nada de corte
// seco/troca de pose) + respiração visível de ~0,7% ancorada na base.
const NPC_XFADE=new Map();
function npcFrameBlend(key,frames,idx){
 const now=performance.now();let st=NPC_XFADE.get(key);
 if(!st){st={idx,prev:idx,start:0};NPC_XFADE.set(key,st)}
 if(st.idx!==idx){st.prev=st.idx;st.idx=idx;st.start=now}
 const p=st.start?Math.min(1,(now-st.start)/160):1;
 if(p>=1||st.prev===idx||!frames[st.prev])return[{img:frames[idx],a:1}];
 const e=p*p*(3-2*p);return[{img:frames[st.prev],a:1-e},{img:frames[idx],a:e}];
}
function drawNpcSprite(key,frames,idx,x,baseY,h,opts={}){
 const breathe=1+Math.sin(performance.now()/1000*(opts.breathRate||1.25)+(opts.phase??x))*0.007;
 const hh=h*breathe;
 for(const {img,a} of npcFrameBlend(key,frames,idx)){
  if(!img||!img.complete||!img.naturalWidth)continue;
  const wd=hh*(img.naturalWidth/img.naturalHeight);
  ctx.save();ctx.globalAlpha=(opts.alpha??1)*a;ctx.imageSmoothingEnabled=false;
  if(opts.flip){ctx.translate(x,baseY);ctx.scale(-1,1);ctx.drawImage(img,-wd/2,-hh,wd,hh)}
  else ctx.drawImage(img,x-wd/2,baseY-hh,wd,hh);
  ctx.restore();
 }
}
// Caixa e copo na frente do dono sem desenho duplo: só a parte acima
// do tampo (y<319); a parte baixa já vem no recorte do balcão.
function drawBarCounterObjects(){
 ctx.save();ctx.beginPath();ctx.rect(470,290,490,29);ctx.clip();ctx.imageSmoothingEnabled=false;
 if(BAR_BOX_IMG.complete&&BAR_BOX_IMG.naturalWidth)ctx.drawImage(BAR_BOX_IMG,725,300,65,40);
 if(BAR_GLASS_IMG.complete&&BAR_GLASS_IMG.naturalWidth)ctx.drawImage(BAR_GLASS_IMG,691,301.5,18,33.5);
 ctx.restore();
}
function drawSceneEntities(t){
 const p=state.player,floorTop=rooms[state.room].walk.y;
 const depth=.97+Math.max(0,Math.min(1,(p.y-floorTop)/Math.max(1,540-floorTop)))*.07; // amplitude contida: ele não cresce 19% na fileira inferior
 const entities=[];
 (SCENE_PROPS[state.room]||[]).forEach(prop=>{
  if(prop.id==="wallSymbol"&&!state.story.disappearanceSeen)return;
  entities.push({sortY:prop.layer==="floor"?0:(prop.sortY??((prop.y??0)-18)),draw:()=>{
  const assetId=(state.room==="bedroom"&&state.story.disappearanceSeen&&prop.assetAfter)?prop.assetAfter:prop.asset;
  const img=FURNITURE_IMAGES[assetId];if(!img||!img.complete||!img.naturalWidth)return;
  if(prop.id==="wallSymbol"){ // pista central legível: halo violeta contido atrás do símbolo, sem virar adesivo neon
   const cx=prop.x+prop.w/2,cy=prop.y-prop.h/2,pulse=.16+.05*Math.sin(t/650);
   const g=ctx.createRadialGradient(cx,cy,4,cx,cy,72);
   g.addColorStop(0,"rgba(150,110,230,"+pulse+")");g.addColorStop(1,"rgba(150,110,230,0)");
   ctx.save();ctx.globalCompositeOperation="lighter";ctx.fillStyle=g;
   ctx.beginPath();ctx.arc(cx,cy,72,0,Math.PI*2);ctx.fill();ctx.restore();
  }
  ctx.save();ctx.imageSmoothingEnabled=false;
  if(prop.id==="wallSymbol")ctx.filter="brightness(1.45) saturate(1.15)";
  ctx.drawImage(img,prop.x,prop.y-prop.h,prop.w,prop.h);ctx.restore();
 }});});
 // A esposa está num cômodo só: sala antes do jantar, quarto depois dele,
 // e some do quarto só no momento em que ele sai para o corredor.
 const wifeRoom=state.story.disappearanceSeen||state.player.entity.flags.wifeGone?null:(hasSlept()?"bedroom":(state.story.dinnerDone?"bedroom":"living"));
 const w=state.wifeAnim;
 if(state.room==="police"){
  if(state.story.afterFaint){
   // 4h: a atendente sumiu; dois policiais conversam no canto, longe do balcão.
   const drawOfficer=(key,frames,frame,x)=>{
    ctx.save();ctx.fillStyle="#0b1010aa";ctx.beginPath();ctx.ellipse(x,503,20,6,0,0,Math.PI*2);ctx.fill();ctx.restore();
    drawNpcSprite(key,frames,frame,x,503,240);
   };
   entities.push({sortY:502,draw:()=>drawOfficer("officer2",OFFICER2_TALK,officer2Frame(t/1000),262)});
   entities.push({sortY:503,draw:()=>drawOfficer("officer1",OFFICER1_TALK,officer1Frame(t/1000),368)});
  }else{
  // Atendente atrás do balcão, mexendo em papéis; de vez em quando levanta o olhar, desdenhosa.
  entities.push({sortY:455,draw:()=>{
   // -8% de escala e base erguida: papéis/mãos acima do tampo (y~335),
   // cintura na linha do balcão, recorte com objetos na frente dela.
   drawNpcSprite("attendant",ATTENDANT_PAPERS,attendantFrame(t/1000),755,460,219);
  }});
  }
  entities.push({sortY:456,draw:()=>{
   const img=POLICE_COUNTER_IMG;if(!img.complete||!img.naturalWidth)return;
   ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(img,420,320,660,170);ctx.restore();
   if(!state.story.blackLight&&BATON_IMG.complete&&BATON_IMG.naturalWidth){ // o bastão esquecido sobre o balcão (asset próprio)
    const pulse=.35+.2*Math.sin(t/300);
    ctx.save();ctx.fillStyle="rgba(150,110,255,"+pulse+")";ctx.beginPath();ctx.ellipse(606,322,11,6,0,0,Math.PI*2);ctx.fill();ctx.restore();
    ctx.save();ctx.translate(625,324);ctx.rotate(-.05);ctx.imageSmoothingEnabled=false;
    const bw=54,bh=bw*(BATON_IMG.naturalHeight/BATON_IMG.naturalWidth); // tamanho de bastão de mão, não de porrete
    ctx.drawImage(BATON_IMG,-bw/2,-bh/2,bw,bh);ctx.restore();
   }
  }});
 }
 // Marido da pensão só durante a noite: no epílogo da cidade tomada
 // (Final D) a rua está vazia de gente — só ele, fugindo.
 if(state.room==="street1"&&!state.final.cityTaken&&!state.story.endingDone){
  const hb=state.husband;
  entities.push({sortY:hb.y,draw:()=>{
   // Nas pontas, no diálogo e na visão da rua ele repousa (nada de
   // congelar no meio da passada); na rua tomada a visão o apaga —
   // ninguém fica calmo ao lado do Luke de joelhos.
   const vision=state.setPiece&&state.setPiece.kind==="street";
   const resting=hb.pause>0||!!state.dialogue||vision;
   const idleIdx=hb.idleT<1.1?0:(hb.idleT<1.9?1:(hb.idleT<2.7?2:3));
   const alpha=vision?Math.max(.06,1-(state.setPiece.grow||0)*.94):1;
   ctx.save();ctx.globalAlpha=alpha;ctx.fillStyle="#0b1010aa";ctx.beginPath();ctx.ellipse(hb.x,hb.y,13,4,0,0,Math.PI*2);ctx.fill();ctx.restore();
   drawNpcSprite("husband",resting?HUSBAND_IDLE:HUSBAND_WALK,resting?idleIdx:hb.frame,hb.x,hb.y,104,{flip:!resting&&hb.dir<0,alpha,breathRate:resting?2.2:1.25});
  }});
 }
 if(state.room==="street2"&&!state.final.meeting){
  // O fumante encostado na parede ao lado do bar: só ambiente, sem
  // interação — e some no encontro do amanhecer (finais A/B/C).
  entities.push({sortY:508,draw:()=>{
   // Encostado junto ao bar (x198, entre a porta e o poste), não em
   // frente à loja fechada. A fumaça nasce da ponta do cigarro de
   // cada quadro — mão baixa, boca, mão baixa do outro lado.
   const frame=smokerFrame(t/1000);
   ctx.save();ctx.fillStyle="#0b1010aa";ctx.beginPath();ctx.ellipse(198,508,14,4,0,0,Math.PI*2);ctx.fill();ctx.restore();
   drawNpcSprite("smoker",SMOKER_IDLE,frame,198,508,150);
   const tip=[[18,-62,.7],[8,-132,1],[-20,-58,.8],[4,-70,.35]][frame];
   const s=t/1000;ctx.save();
   for(let i=0;i<3;i++){const ph=(s*.35+i/3)%1;
    ctx.fillStyle="rgba(200,205,215,"+(0.16*tip[2]*(1-ph))+")";
    ctx.beginPath();ctx.arc(198+tip[0]+Math.sin(ph*7+i)*4,508+tip[1]-ph*34,2.5+ph*5,0,Math.PI*2);ctx.fill();}
   ctx.restore();
  }});
 }
 if(state.room==="street2"&&state.hooded){
  const hd=state.hooded;
  entities.push({sortY:hd.y,draw:()=>{
   const img=HOODED_WALK[hd.frame];if(!img||!img.complete||!img.naturalWidth)return;
   const h=152,wd=h*(img.naturalWidth/img.naturalHeight);
   ctx.save();ctx.fillStyle="#0b1010aa";ctx.beginPath();ctx.ellipse(hd.x,hd.y,15,5,0,0,Math.PI*2);ctx.fill();ctx.restore();
   ctx.save();ctx.globalAlpha=hd.alpha??1;ctx.imageSmoothingEnabled=false;ctx.drawImage(img,hd.x-wd/2,hd.y-h,wd,h);ctx.restore();
  }});
 }
 if(state.room==="bar"){
  const drawNpc=(key,frames,frame,x,baseY,h,sortY,noShadow)=>entities.push({sortY:sortY??baseY,draw:()=>{
   if(!noShadow){ctx.save();ctx.fillStyle="#0b1010aa";ctx.beginPath();ctx.ellipse(x,baseY,16,5,0,0,Math.PI*2);ctx.fill();ctx.restore();}
   drawNpcSprite(key,frames,frame,x,baseY,h);
  }});
  drawNpc("drunk",DRUNK_IDLE,drunkFrame(t/1000),332,470,160,469); // alinhado à cadeira da direita da mesa, sem cadeira dupla
  // Dono -8% (213px) e erguido: copo/mãos acima do tampo (y~333),
  // cintura na linha do balcão; recorte com tampo/objetos na frente.
  drawNpc("barOwner",BAROWNER_IDLE,barOwnerFrame(t/1000),720,442,213,455,true);
  entities.push({sortY:456,draw:()=>{ // tampo + frente do balcão sobre o dono
   const img=BAR_COUNTER_IMG;if(!img.complete||!img.naturalWidth)return;
   ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(img,470,318,490,172);ctx.restore();
  }});
  entities.push({sortY:457,draw:()=>drawBarCounterObjects()});
  // As duas juntas, à direita do dono, encostadas no balcão.
  // À esquerda dos bancos (sem pernas cruzando assentos) e dentro do
  // quadro 16:9 — a garota 2 não é mais cortada no computador.
  drawNpc("girl1",GIRL1_IDLE,girl1Frame(t/1000),760,508,218);
  drawNpc("girl2",GIRL2_IDLE,girl2Frame(t/1000),824,512,218);
 }
 if(state.room==="chemist"){
  // Atendente atrás do balcão mexendo nas coisas; o recorte do balcão inclui
  // o tampo inteiro (desde y318) e todos os objetos sobre ele — balança,
  // almofariz, frascos, lamparina — na frente do corpo dele, nos 4 quadros.
  entities.push({sortY:455,draw:()=>{
   // -8% e erguido: mãos/almofariz acima do tampo, cintura no balcão,
   // recorte com balança/frascos/lamparina na frente dele.
   drawNpcSprite("pharmacist",PHARMACIST_IDLE,pharmacistFrame(t/1000),530,442,221);
  }});
  entities.push({sortY:456,draw:()=>{
   const img=CHEMIST_COUNTER_IMG;if(!img.complete||!img.naturalWidth)return;
   ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(img,288,318,540,177);ctx.restore();
  }});
 }
 if(state.room==="lodgings"){
  entities.push({sortY:455,draw:()=>{
   // -8% e erguida: mãos juntas acima do tampo, cintura na linha do
   // balcão, recorte com livro/objetos na frente dela.
   drawNpcSprite("owner",OWNER_IDLE,ownerFrame(t/1000),800,448,221);
  }});
  entities.push({sortY:456,draw:()=>{
   const img=LODGINGS_DESK_IMG;if(!img.complete||!img.naturalWidth)return;
   ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(img,590,317.5,490,172.5);ctx.restore();
  }});
 }
 if(wifeRoom===state.room){
  if(w.mode==="hidden"&&!state.cutscene)w.mode="idle"; // ela já está no quarto esperando
  if(w.mode==="idle"&&!state.cutscene){ // posição de repouso por cômodo
   if(state.room==="living"&&!state.story.dinnerDone){w.x=480;w.y=512}
   if(state.room==="bedroom"){w.x=662;w.y=512}
  }
  entities.push({sortY:w.y,draw:()=>{
    const pajama=state.room==="bedroom"&&state.story.dinnerDone;
    // Mesma profundidade contida do Luke, pela fileira dela no piso.
    const wDepth=.97+Math.max(0,Math.min(1,(w.y-floorTop)/Math.max(1,540-floorTop)))*.07;
    ctx.save();ctx.fillStyle="#0b1010aa";ctx.beginPath();ctx.ellipse(w.x,w.y,15*wDepth,5*wDepth,0,0,Math.PI*2);ctx.fill();ctx.restore();
    const exprImg=pajama?null:activeWifeExpression();
    if(exprImg&&exprImg.complete&&exprImg.naturalWidth){
     const h=166*wDepth,wd=h*(exprImg.naturalWidth/exprImg.naturalHeight);
     ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(exprImg,w.x-wd/2,w.y-h,wd,h);ctx.restore();
    }else if(pajama)drawNpcSprite("wifePajama",WIFE_PAJAMA,wifePajamaFrame(w.t),w.x,w.y,166*wDepth,{breathRate:1.5});
    else drawNpcSprite("wife",WIFE_IDLE,wifeIdleFrame(w.t),w.x,w.y,166*wDepth,{breathRate:1.5});
   }});
 }
 if((state.casual||hasSlept())&&!state.story.dressed){
  entities.push({sortY:p.y,draw:()=>{
   // Pijama só tem ciclo lateral: sul usa o frontal com balanço de
   // passo (bob+rock), norte os quadros estreitos de pernas juntas
   // com bob — nunca deslizar de perfil cheio na vertical.
   let img=CASUAL_IMAGES[state.startled&&!p.moving?"startled":"idle"],flip=false,bob=0,rock=0;
   if(p.moving||p.cutsceneMoving){
    state.startled=false;
    if(p.dir==="south"){img=CASUAL_IMAGES["south-"+(p.animFrame%4+1)];bob=Math.abs(Math.sin(t/95))*1.6}
    else if(p.dir==="north"){img=CASUAL_IMAGES["north-"+(p.animFrame%4+1)];bob=Math.abs(Math.sin(t/95))*1.6}
    else{img=CASUAL_IMAGES["walk-"+(p.animFrame%4+1)];flip=p.dir==="west"}
   }
   if(!img||!img.complete||!img.naturalWidth)return;
   const h=174*depth*detectiveScale(),wd=h*(img.naturalWidth/img.naturalHeight);
   ctx.save();ctx.fillStyle="#0b1010aa";ctx.beginPath();ctx.ellipse(p.x,p.y,15*depth,5*depth,0,0,Math.PI*2);ctx.fill();ctx.restore();
   ctx.save();ctx.imageSmoothingEnabled=false;ctx.translate(p.x,p.y-bob);if(rock)ctx.rotate(rock);if(flip)ctx.scale(-1,1);
   ctx.drawImage(img,-wd/2,-h,wd,h);
   ctx.restore();
  }});
 }
 else if(state.setPiece&&state.setPiece.kneel){
  // Desespero da visão: de joelhos, mãos na cabeça, casaco no chão.
  const h=174*depth*detectiveScale()*.70;
  entities.push({sortY:p.y,draw:()=>{
   const img=LUKE_KNEEL.complete&&LUKE_KNEEL.naturalWidth?LUKE_KNEEL:(LUKE_EXPR.fear&&LUKE_EXPR.fear.complete&&LUKE_EXPR.fear.naturalWidth?LUKE_EXPR.fear:idleImage());
   if(!img||!img.complete||!img.naturalWidth){drawCharacterEntity("detective","south",0,p.x,p.y,depth);return}
   const tremble=Math.sin(performance.now()/90)*.8;
   const w=h*(img.naturalWidth/img.naturalHeight);
   ctx.save();ctx.fillStyle="#0b1010aa";ctx.beginPath();ctx.ellipse(p.x,p.y,24*depth,6*depth,0,0,Math.PI*2);ctx.fill();ctx.restore();
   ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(img,p.x-w/2+tremble,p.y-h,w,h);ctx.restore();
  }});
 }
 else if(!p.moving&&!p.cutsceneMoving){
  const exprImg=activeExpression();const img=exprImg&&exprImg.complete&&exprImg.naturalWidth?exprImg:idleImage(),h=174*depth*detectiveScale();
  entities.push({sortY:p.y,draw:()=>{
   if(img&&img.complete&&img.naturalWidth&&img.naturalHeight){
    const w=h*(img.naturalWidth/img.naturalHeight);
    ctx.save();ctx.fillStyle="#0b1010aa";ctx.beginPath();ctx.ellipse(p.x,p.y,15*depth,5*depth,0,0,Math.PI*2);ctx.fill();ctx.restore();
    ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(img,p.x-w/2,p.y-h,w,h);ctx.restore();
   }else drawCharacterEntity("detective",p.dir,0,p.x,p.y,depth);
  }});
 }else entities.push({sortY:p.y,draw:()=>drawCharacterEntity("detective",p.dir,p.animFrame,p.x,p.y,depth)});
 // Sobreviventes no jardim/rua e dona+farmacêutico esperando: entidades
 // da cena (mesma luz do Luke, ordenadas pela base), ciclo de fuga
 // enquanto se movem e idle só paradas para a conversa.
 if((state.room==="garden"||state.room==="street2")&&(state.final.phase==="epilogue"||state.final.locked)){
  const fin=state.final;
  fin.positions.forEach((pos,i)=>{
   if(!pos||fin.gone[i]||!fin.freed[i])return;
   entities.push({sortY:pos.y,draw:()=>{
    const moving=i===0?(fin.meeting?pos.moving:fin.helenaMoving):pos.moving;
    const esc=moving?ESCAPE_WOMEN[i][Math.floor(t/1000*(i<2?8:5.5)+i*1.7)%4]:null;
    // Verde/8 meses: em pé (pose padrão) no jardim, correndo e na
    // chegada; sentada só depois de parar no destino final da rua.
    const seated=i===4&&!moving&&state.room==="street2"&&fin.meeting&&pos.seated;
    const pose=!moving&&(i!==4||seated)?SURVIVOR_POSES[i]:null;
    const img=(esc&&esc.complete&&esc.naturalWidth)?esc:(pose&&pose.complete&&pose.naturalWidth)?pose:FREED_WOMEN[i];
    if(!img||!img.complete||!img.naturalWidth)return;
    const ds=survivorDepthScale(pos.y);
    const h=((state.room==="garden"?143:140)+(i===0?2:0))*ds,wd=h*(img.naturalWidth/img.naturalHeight); // jardim: grupo a 0,82, cabendo na porta; escala pela profundidade
    const breathe=moving?0:Math.sin(t/900+i*1.9)*.7*ds; // respiração sutil, desencontrada
    ctx.save();ctx.fillStyle="#0b1010aa";ctx.beginPath();ctx.ellipse(pos.x,pos.y,(seated?24:17)*ds,5*ds,0,0,Math.PI*2);ctx.fill();
    ctx.imageSmoothingEnabled=false;
    if(pos.dir==="east"&&moving){ctx.translate(pos.x,pos.y);ctx.scale(-1,1);ctx.drawImage(img,-wd/2,-h,wd,h)}
    else{
     // Ao sentar, crossfade curto em pé -> sentada (sem corte seco).
     const sitK=seated&&pos.seatAt?Math.max(0,Math.min(1,(t-pos.seatAt)/700)):1;
     if(seated&&sitK<1){const stand=FREED_WOMEN[i];
      if(stand&&stand.complete&&stand.naturalWidth){const sw=h*(stand.naturalWidth/stand.naturalHeight);
       ctx.globalAlpha=1-sitK;ctx.drawImage(stand,pos.x-sw/2,pos.y-h+breathe,sw,h)}}
     ctx.globalAlpha=seated?sitK:1;
     ctx.drawImage(img,pos.x-wd/2,pos.y-h+breathe,wd,h);
     ctx.globalAlpha=1;
    }
    ctx.restore();
   }});
  });
  if(state.room==="street2"&&fin.meeting){
   const drawWait=(key,frames,x,y,h,off)=>entities.push({sortY:y,draw:()=>{
    const ds=survivorDepthScale(y);
    ctx.save();ctx.fillStyle="#0b1010aa";ctx.beginPath();ctx.ellipse(x,y,15*ds,5*ds,0,0,Math.PI*2);ctx.fill();ctx.restore();
    drawNpcSprite(key,frames,Math.floor(((t/1000+off)%14)/3.5)%4,x,y,h*ds);
   }});
   drawWait("ownerWait",OWNER_IDLE,168,506,140,0);
   drawWait("pharmacistWait",PHARMACIST_IDLE,248,519,146,5);
  }
 }
 if(state.room==="basement")entities.push(...drawBasementTableau(t));
 entities.sort((a,b)=>a.sortY-b.sortY);entities.forEach(e=>e.draw());
}
// Sinalizador suave, por cima de tudo: uma luzinha pulsando sobre o ponto quando ele se
// aproxima, só na primeira vez — depois de interagir, a luz não volta. A luz fica sobre o
// objeto em si (janela, foto, relógio), não no chão em frente a ele.

// Rastro molhado do quarto: mancha contínua de arrasto da janela até a
// cama e de volta, sutil, no assoalho — só depois do desaparecimento.
// Sprite de arrasto, sem pegadas e sem símbolo no chão (Rafael).
function drawWetTrail(t){
 if(state.room!=="bedroom"||!state.story.disappearanceSeen)return;
 const a=.33+.04*Math.sin((t||0)/700);
 drawPara("drag-trail",725,499,25,a,false,.045);
 drawPara("drag-trail",618,513,23,a*.9,true,-.03);
 drawPara("drag-trail",700,489,19,a*.55,true,-.02);
}
function drawGlows(t){
 if(state.final.locked)return; // cutscene/epílogo: nada pulsa para tocar
 rooms[state.room].objects.forEach(o=>{
  if(!o.interactive||o.type==="door"||o.id.startsWith("uv")||!objectInScene(o)||everInteracted(o))return;
  const hx=o.hintX??o.x,hy=o.hintY??o.y;
  if(Math.hypot(state.player.x-hx,state.player.y-hy)>=220)return;
  const gx=o.type==="floor_clue"?hx:(o.type==="character"?o.x:o.x);
  const gy=o.type==="floor_clue"?hy:(o.type==="character"?o.y-40:o.y);
  const pulse=.30+.18*Math.sin((t||0)/320);
  const g=ctx.createRadialGradient(gx,gy,2,gx,gy,26);
  g.addColorStop(0,`rgba(255,214,130,${pulse})`);g.addColorStop(1,"rgba(255,214,130,0)");
  ctx.save();ctx.fillStyle=g;ctx.beginPath();ctx.arc(gx,gy,26,0,Math.PI*2);ctx.fill();
  ctx.fillStyle=`rgba(255,226,160,${Math.min(1,pulse+.25)})`;ctx.beginPath();ctx.arc(gx,gy,3.5,0,Math.PI*2);ctx.fill();ctx.restore();
 });
}
// Letreiros vivos da rua: o POLICE é firme e certinho; a Última Luz tem um
// brilho quente estável; o bar pisca com uma letra quase sempre apagada; a
// farmácia muda de cor devagar nos garrafões. Coordenadas no espaço 960,
// medidas sobre os fundos largos (a composição não muda com a largura da tela).
function signGlow(x,y,w,h,color,alpha){
 ctx.save();ctx.globalCompositeOperation="lighter";
 const g=ctx.createRadialGradient(x+w/2,y+h/2,4,x+w/2,y+h/2,Math.max(w,h)*.72);
 g.addColorStop(0,color.replace("A",String(alpha)));g.addColorStop(1,color.replace("A","0"));
 ctx.fillStyle=g;ctx.fillRect(x-w*.35,y-h*1.4,w*1.7,h*3.8);ctx.restore();
}
function drawSignAnimations(t){
 const s=(t||0)/1000;
 // Amanhecer: letreiros apagam com a luz do dia (glow some, sem flicker).
 const dawnFade=1-Math.min(1,state.final.dawn||0);
 if(state.room==="street1"){
  if(dawnFade>0.05){
   signGlow(282,94,156,34,"rgba(90,160,255,A)",(.16+.02*Math.sin(s*1.3))*dawnFade); // POLICE, firme
   // Cidade tomada: a última luz apagada — sem brilho quente na pensão.
   if(!state.final.cityTaken)signGlow(482,262,248,40,"rgba(255,180,90,A)",(.13+.02*Math.sin(s*1.1+2))*dawnFade);
  }
 }else if(state.room==="street2"){
  // Bar: pisca de forma irregular; a letra do meio fica quase sempre apagada.
  const bucket=Math.floor(s*11),rand=Math.abs(Math.sin(bucket*127.1)*43758.5453)%1;
  const flicker=rand<.16?.25:(rand<.3?.55:1);
  if(dawnFade>0.05)signGlow(-100,232,270,52,"rgba(255,190,100,A)",.15*flicker*dawnFade);
  const letterOn=dawnFade>0.05&&rand<.07; // de vez em quando a letra tenta acender (nunca ao amanhecer)
  // Só o glifo do "C" apaga: máscara extraída da própria letra acesa no
  // fundo (x47,5–62,5, y252,5–271 no espaço 960), centrada nela.
  const cImg=letterOn?ANCHOR_C_GLOW:ANCHOR_C_OFF;
  if(cImg.complete&&cImg.naturalWidth){
   ctx.save();ctx.globalAlpha=letterOn?.55:.96;
   if(letterOn)ctx.globalCompositeOperation="lighter";
   ctx.drawImage(cImg,44,247.5,22,31.5);ctx.restore();
  }
  // Farmácia: a cor dos garrafões e do letreiro deriva devagar.
  const hue=(s*14)%360; // deriva contida e dessaturada, de época — nada de arco-íris
  if(dawnFade>0.05){
   signGlow(606,266,240,46,"hsla("+hue+",38%,62%,A)",(.07+.025*Math.sin(s*2))*dawnFade);
   signGlow(620,344,128,48,"hsla("+((hue+140)%360)+",42%,58%,A)",(.08+.03*Math.sin(s*2+1.5))*dawnFade);
  }
  // Placa pendurada do pilão balançando de leve no vento frio: um arco fino
  // de brilho que oscila sobre a placa, sem mancha nem quadrado.
  if(dawnFade>0.05){ // arco colado na placa pendurada do pilão (x~911,y~196)
   const sway=Math.sin(s*1.4)*3;
   ctx.save();ctx.globalCompositeOperation="lighter";
   ctx.strokeStyle="rgba(255,205,130,"+((.20+.08*Math.sin(s*2.2))*dawnFade)+")";ctx.lineWidth=2;
   ctx.beginPath();ctx.arc(911+sway,196,26,Math.PI*1.12,Math.PI*1.88);ctx.stroke();
   ctx.restore();
  }
 }
}

const HOODED_WALK=[];
for(let i=1;i<=4;i++)HOODED_WALK.push(lazyImage("assets/source/character-frames/hooded/walk-0"+i+".png?v=20261221p15",["hooded"]));
// Ato final, personagens do subsolo (Rafael, 2026-12-22): as cinco
// mulheres penduradas pelos pulsos em ordem de gestação (Helena, 1 mês,
// a mais perto da pilastra; depois 2, 4, 6, 8), três cultistas
// encapuzados sem rosto fazendo os sinais do culto em 4 quadros, e o
// monstro polvo bípede de guarda junto ao portal em 4 quadros (olhando
// para os lados, tentáculos ondulando). Grupo próprio: só baixa no
// subsolo. Proporções humanas como as do Luke; o monstro, 1,5x ele.
const CAPTIVE=[],CULTIST_TURNED=[],CULTIST_BACK=[],CULTIST_SIDE=[],MONSTER=[];
for(let i=1;i<=5;i++)CAPTIVE.push(lazyImage("assets/source/character-frames/captive/idle-0"+i+".png?v=20261222p32",["ritual"]));
for(let i=1;i<=4;i++){
 CULTIST_TURNED.push(lazyImage("assets/source/character-frames/cultist-turned/idle-0"+i+".png?v=20261222p35",["ritual"]));
 CULTIST_SIDE.push(lazyImage("assets/source/character-frames/cultist-side/idle-0"+i+".png?v=20261222p33",["ritual"]));
 MONSTER.push(lazyImage("assets/source/character-frames/monster/idle-0"+i+".png?v=20261222p32",["ritual"]));
}
for(let i=1;i<=3;i++)CULTIST_BACK.push(lazyImage("assets/source/character-frames/cultist-back/idle-0"+i+".png?v=20261222p33",["ritual"]));
// Corrente com algemas como asset próprio (Rafael: nada de corrente
// assada no cenário nem mulher flutuando) — pendura cada mulher pelos
// pulsos e balança com ela a partir da âncora no teto.
const RITUAL_CHAIN=lazyImage("assets/source/character-frames/ritual-chain.png?v=20261222p33",["ritual"]);
const FREED_WOMEN=[];for(let i=1;i<=5;i++)FREED_WOMEN.push(lazyImage("assets/source/character-frames/captive/freed-0"+i+".png?v=20261222p39",["ritual"]));
// Poses paradas variadas no jardim/rua (Rafael, 2026-12-23): ninguém
// em fila segurando a barriga olhando para baixo. Helena mão no peito
// aliviada, 2 meses segurando a barriga, 4 meses mão na cabeça
// assustada, 6 meses abraçando a si mesma, 8 meses (verde) sentada no
// chão cansada — só ao parar no destino final da rua; no jardim e
// correndo ela fica em pé na pose padrão. Canvas 520, sentada mais baixa.
const SURVIVOR_POSES=[];for(let i=1;i<=5;i++)SURVIVOR_POSES.push(lazyImage("assets/source/character-frames/captive/survivor-pose-0"+i+".png?v=20261223p51",["ritual","epilogue"]));
// Caídos de verdade (Rafael: nada de sprite em pé virado no chão ainda
// animando) e ciclos de fuga das libertadas: as de poucos meses correm,
// as de mais meses andam rápido segurando a barriga.
const ESCAPE_WOMEN=[[],[],[],[],[]]; // caídos estáticos não baixam: as quedas desenhadas são o quadro final
for(let i=1;i<=5;i++)for(let j=1;j<=4;j++)ESCAPE_WOMEN[i-1].push(lazyImage("assets/source/character-frames/captive/escape-"+i+"-"+j+".png?v=20261222p39",["ritual"]));
const SMOKE_CLOUD=lazyImage("assets/paranormal/smoke-cloud.png?v=20261222p37",["ritual"]);
// Queda em quadros reais (Rafael: nada de encolher até deitar): recuo
// cobrindo os olhos, cambaleio, joelhos cedendo, tombo — por orientação
// de cultista e para o monstro, qualidade de cutscene.
const CULTIST_FALL=[[],[],[]],MONSTER_FALL=[];
for(let r=1;r<=3;r++)for(let j=1;j<=4;j++)CULTIST_FALL[r-1].push(lazyImage("assets/source/character-frames/fallen/cultist"+r+"-fall-"+j+".png?v=20261222p41",["ritual"]));
for(let j=1;j<=4;j++)MONSTER_FALL.push(lazyImage("assets/source/character-frames/fallen/monster-fall-"+j+".png?v=20261222p41",["ritual"]));
// Casa ruindo em estágios (fundo de cutscene, grupo em primeiro plano).
const COLLAPSE_BG=[];
for(let i=1;i<=4;i++)COLLAPSE_BG.push(lazyImage("assets/scenes/collapse-"+i+".jpg?v=20261223p49",["ritual","epilogue"]));
const PLANTED_DYNAMITE=lazyImage("assets/items/dinamite.png?v=20261222p31",["ritual"]);
function cultistFrame(t,offset){const seq=[0,1,2,1,3,1],c=Math.floor(((t+offset)%11.4)/1.9);return seq[c]}
function monsterFrame(t){const seq=[0,0,1,2,2,1,3,1],c=Math.floor((t%12.8)/1.6);return seq[c]}
// Quadro vivo do subsolo: mulheres balançando quase nada nas correntes e
// respirando, cultistas nos sinais, monstro de guarda, portal soltando
// agulhas roxas e o círculo brilhando no chão. Sem ações ainda — a cena
// espera; o indicativo da pilastra só aparece com a dinamite no bolso.
// Glow do portal/círculo (pesquisa de referências de glow 2D: camadas
// aditivas, gradiente radial em camadas, partículas em espiral/motes e
// bloom suave — implementação original, sem assets de risco duro).
function softGlowEllipse(x,y,rx,ry,color,alpha){
 if(alpha<=0.003)return;ctx.save();ctx.globalCompositeOperation="lighter";ctx.translate(x,y);ctx.scale(1,ry/rx);
 const g=ctx.createRadialGradient(0,0,2,0,0,rx);
 g.addColorStop(0,color.replace("A",String(alpha)));
 g.addColorStop(.38,color.replace("A",String(alpha*.42)));
 g.addColorStop(.72,color.replace("A",String(alpha*.13)));
 g.addColorStop(1,color.replace("A","0"));
 ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,rx,0,Math.PI*2);ctx.fill();ctx.restore();
}
function enemyFallProgress(delay,duration){
 const f=state.final;
 if(f.enemies==="down"||f.enemies==="dead")return 1;
 if(f.enemies!=="falling"||!f.enemyFallStart)return 0;
 const p=((performance.now()-f.enemyFallStart)/1000-delay)/duration;
 return Math.max(0,Math.min(1,p));
}
const smooth01=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
// Quadro de queda real: poses desenhadas (recuo, cambaleio, joelhos,
// tombo), caixa fixa por quadro e crossfade curto entre poses — nenhum
// encolhimento/escala animada do sprite em pé.
function drawFallSequence(frames,progress,x,baseY,boxes,offsets,alpha=1){
 const cuts=[0,.30,.58,.84];
 let idx=0;while(idx<3&&progress>=cuts[idx+1])idx++;
 const drawOne=(j,a)=>{
  const img=frames[j];if(!img||!img.complete||!img.naturalWidth||a<=0.01)return;
  const [bw,bh]=boxes[j],sc=Math.min(bw/img.naturalWidth,bh/img.naturalHeight);
  const w=img.naturalWidth*sc,h=img.naturalHeight*sc;
  ctx.save();ctx.globalAlpha=alpha*a;ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
  ctx.drawImage(img,x+offsets[j]-w/2,baseY-h,w,h);ctx.restore();
 };
 if(idx<3){
  const span=cuts[idx+1]-cuts[idx],local=(progress-cuts[idx])/span;
  if(local>0.82){drawOne(idx,1-(local-.82)/.18);drawOne(idx+1,(local-.82)/.18);return}
 }
 drawOne(idx,1);
}
function drawBasementTableau(t){
 const s=t/1000,entities=[];
 // Círculo do ritual: glow em camadas aditivas, anéis suaves pulsando
 // em fases desencontradas, dashes orbitando devagar e motes subindo.
 entities.push({sortY:452,draw:()=>{
  const collapsed=state.final.portal==="collapsed";
  const base=collapsed?.025:.16+.055*Math.sin(s*2.1)+.03*Math.sin(s*3.7+1.3);
  softGlowEllipse(605,455,230,52,"rgba(150,90,255,A)",base*1.15);
  softGlowEllipse(605,455,165,38,"rgba(190,130,255,A)",base*.9);
  ctx.save();ctx.globalCompositeOperation="lighter";ctx.lineCap="round";
  [[195,36,2.6,.20,0],[158,28,1.8,.14,2.1],[118,20,1.4,.10,4.2]].forEach(([rx,ry,lw,a,ph])=>{
   const pulse=collapsed?.12:1+.10*Math.sin(s*2.4+ph);
   ctx.strokeStyle="rgba(196,142,255,"+(base*a*4*pulse)+")";ctx.lineWidth=lw;
   ctx.shadowColor="rgba(165,90,255,.85)";ctx.shadowBlur=collapsed?2:9;
   ctx.beginPath();ctx.ellipse(605,455,rx*pulse,ry*pulse,0,0,Math.PI*2);ctx.stroke();
  });
  // Dashes de energia orbitando o anel externo (sem risco duro: pontas
  // redondas, alpha respirando, blur de bloom).
  if(!collapsed)for(let i=0;i<14;i++){
   const a=s*.55+i*(Math.PI*2/14),a2=a+.16;
   ctx.strokeStyle="rgba(220,180,255,"+(.20+.16*Math.sin(s*3+i))+")";ctx.lineWidth=2.2;ctx.shadowBlur=8;
   ctx.beginPath();ctx.ellipse(605,455,195,36,0,a,a2);ctx.stroke();
  }
  // Motes violetas subindo do círculo.
  if(!collapsed)for(let i=0;i<22;i++){
   const seed=Math.abs(Math.sin(i*91.7)*24634.63)%1,ph=(s*(.12+seed*.16)+seed)%1;
   const ang=seed*Math.PI*2,rr=35+seed*145;
   const x=605+Math.cos(ang)*rr+Math.sin(s*1.7+i)*5,y=455+Math.sin(ang)*rr*.18-ph*74;
   ctx.fillStyle="rgba(216,175,255,"+(.5*(1-ph)) +")";ctx.shadowColor="rgba(170,95,255,.9)";ctx.shadowBlur=6;
   ctx.beginPath();ctx.arc(x,y,1.3+seed*1.7,0,Math.PI*2);ctx.fill();
  }
  ctx.restore();
 }});
 // Portal: núcleo + halo em camadas, rim wobbling de energia, partículas
 // em espiral entrando no vórtice e agulhas/motes escapando — bloom
 // suave aditivo, fiel ao roxo pixel-art do jogo.
 entities.push({sortY:453,draw:()=>{
  const collapsed=state.final.portal==="collapsed",complete=state.final.portal==="complete";
  // Fechamento visível: máscara escura elíptica crescendo sobre o oval
  // pintado (centro x950, legível também no 16:9), glow/agulhas
  // apagando junto. Sem queda em andamento (save restaurado), já fechado.
  const closeP=collapsed?(state.final.enemyFallStart?Math.min(1,Math.max(0,(performance.now()-state.final.enemyFallStart)/1800)):1):0;
  const closeE=closeP*closeP*(3-2*closeP);
  const breathe=((complete?.34:.20)+.045*Math.sin(s*1.7)+.025*Math.sin(s*2.9+1))*(1-closeE);
  softGlowEllipse(950,268,150,190,"rgba(145,80,255,A)",breathe*.85);
  softGlowEllipse(950,268,96,142,"rgba(185,120,255,A)",breathe);
  softGlowEllipse(950,268,52,96,"rgba(225,190,255,A)",breathe*.75);
  if(closeE>0.01){
   const rx=18+62*closeE,ry=34+122*closeE;
   ctx.save();ctx.translate(950,268);ctx.scale(1,ry/rx);
   const mg=ctx.createRadialGradient(0,0,2,0,0,rx);
   mg.addColorStop(0,"rgba(7,5,13,"+(.97*closeE)+")");
   mg.addColorStop(.72,"rgba(9,7,16,"+(.94*closeE)+")");
   mg.addColorStop(1,"rgba(9,7,16,0)");
   ctx.fillStyle=mg;ctx.beginPath();ctx.arc(0,0,rx,0,Math.PI*2);ctx.fill();ctx.restore();
   // reflexo roxo no piso morre junto
   ctx.save();ctx.translate(950,482);ctx.scale(1,.24);
   const fg=ctx.createRadialGradient(0,0,2,0,0,120*closeE+8);
   fg.addColorStop(0,"rgba(8,6,14,"+(.62*closeE)+")");fg.addColorStop(1,"rgba(8,6,14,0)");
   ctx.fillStyle=fg;ctx.beginPath();ctx.arc(0,0,120*closeE+8,0,Math.PI*2);ctx.fill();ctx.restore();
   // resíduo mínimo: um fio de luz onde a fenda esteve
   if(closeE>0.85)softGlowEllipse(950,268,10,64,"rgba(170,120,255,A)",.05*(closeE-.85)/.15);
  }
  ctx.save();ctx.globalCompositeOperation="lighter";ctx.lineCap="round";
  if(closeE<0.55){
   // Rim de energia oscilando (raio varia com ângulo+tempo).
   for(const [scale,lw,alpha,ph] of [[1,3,.34,0],[.82,2,.22,2.4],[1.16,1.6,.14,4.1]]){
    ctx.strokeStyle="rgba(214,170,255,"+(alpha*(1-closeE))+")";ctx.lineWidth=lw;
    ctx.shadowColor="rgba(170,90,255,.95)";ctx.shadowBlur=12;
    ctx.beginPath();
    for(let i=0;i<=44;i++){
     const a=i/44*Math.PI*2,wob=1+.035*Math.sin(a*5+s*2.6+ph)+.02*Math.sin(a*9-s*3.4+ph);
     const x=950+Math.cos(a)*58*scale*wob,y=268+Math.sin(a)*122*scale*wob;
     i?ctx.lineTo(x,y):ctx.moveTo(x,y);
    }
    ctx.closePath();ctx.stroke();
   }
   // Partículas em espiral sendo puxadas para o centro do vórtice.
   for(let i=0;i<30;i++){
    const seed=Math.abs(Math.sin(i*127.1)*43758.5453)%1,seed2=Math.abs(Math.sin(i*311.7)*12543.123)%1;
    const ph=(s*(.10+seed*.12)+seed2)%1; // 0 fora -> 1 centro
    const ang=seed*Math.PI*2+ph*4.4,dist=1-ph;
    const x=950+Math.cos(ang)*62*dist,y=268+Math.sin(ang)*128*dist;
    ctx.fillStyle="rgba(226,195,255,"+(.16+.55*ph)+")";
    ctx.shadowColor="rgba(175,95,255,.95)";ctx.shadowBlur=7;
    ctx.beginPath();ctx.arc(x,y,.9+ph*1.8,0,Math.PI*2);ctx.fill();
   }
   // Agulhas escapando, com cauda curta e ponta arredondada.
   for(let i=0;i<18;i++){
    const seed=Math.abs(Math.sin(i*157.3)*32145.67)%1,seed2=Math.abs(Math.sin(i*271.9)*9876.54)%1;
    const ph=(s*(.22+seed*.30)+seed2)%1,ang=seed*Math.PI*2,dist=20+ph*88;
    const x=950+Math.cos(ang)*dist*.62,y=268+Math.sin(ang)*dist*1.22-ph*20;
    const len=6+seed*10,dx=Math.cos(ang)*len*.62,dy=Math.sin(ang)*len*1.22-3;
    ctx.strokeStyle="rgba(214,170,255,"+(.65*(1-ph)) +")";ctx.lineWidth=1.7;ctx.shadowBlur=8;
    ctx.beginPath();ctx.moveTo(x-dx*.45,y-dy*.45);ctx.lineTo(x+dx,y+dy);ctx.stroke();
   }
  }
  ctx.restore();
 }});
 // Mulheres penduradas pelo asset da corrente: âncora no teto (y=0),
 // algemas nos pulsos no topo do sprite, pêndulo a partir da âncora com
 // corrente e mulher juntas, pés balançando acima do piso com sombra.
 const chainX=[400,472,544,616,688],fin=state.final;
 CAPTIVE.forEach((img,i)=>{
  entities.push({sortY:455+i,draw:()=>{
   const sway=Math.sin(s*.55+i*1.35)*0.014;
   // Corrente vazia continua pendurada depois da libertação.
   ctx.save();ctx.translate(chainX[i],0);ctx.rotate(sway);ctx.imageSmoothingEnabled=false;
   if(RITUAL_CHAIN.complete&&RITUAL_CHAIN.naturalWidth)ctx.drawImage(RITUAL_CHAIN,-18,-10,36,238); // algemas junto aos pulsos, não argolas ao lado das mãos
   ctx.restore();
   if(fin.freed[i]){
    if(fin.gone[i])return;
    const pos=fin.positions[i]||{x:chainX[i],y:512};
    const moving=fin.phase!=="paralyzed"&&(i===0?fin.helenaMoving:pos.moving);
    // Poucos meses: corrida; muitos meses: andar rápido segurando a barriga.
    const fps=i<2?8:5.5,frame=Math.floor(s*fps+i*1.7)%4;
    const esc=moving?ESCAPE_WOMEN[i][frame]:null;
    const fimg=(esc&&esc.complete&&esc.naturalWidth)?esc:FREED_WOMEN[i];
    if(!fimg||!fimg.complete||!fimg.naturalWidth)return;
    const h=235,wd=h*(fimg.naturalWidth/fimg.naturalHeight);
    // Helena paralisada (Final C): a criatura a segura sem tocar — ela
    // flutua de leve, pés fora do chão, dentro de uma aura roxa.
    const lev=(fin.phase==="paralyzed"&&i===0)?15+Math.sin(s*1.6)*3.5:0;
    ctx.save();ctx.fillStyle="#0b1010aa";ctx.beginPath();ctx.ellipse(pos.x,pos.y,lev?11:18,lev?3.5:5,0,0,Math.PI*2);ctx.fill();ctx.restore();
    ctx.save();
    if(lev){
     const ag=ctx.createRadialGradient(pos.x,pos.y-lev-h*.52,6,pos.x,pos.y-lev-h*.52,86);
     ag.addColorStop(0,"rgba(170,90,255,.34)");ag.addColorStop(.65,"rgba(145,70,255,.16)");ag.addColorStop(1,"rgba(145,70,255,0)");
     ctx.globalCompositeOperation="lighter";ctx.fillStyle=ag;
     ctx.beginPath();ctx.ellipse(pos.x,pos.y-lev-h*.52,58,112,0,0,Math.PI*2);ctx.fill();
     ctx.globalCompositeOperation="source-over";
     ctx.shadowColor="rgba(170,90,255,.95)";ctx.shadowBlur=20;
    }else if(fin.phase==="paralyzed"){ctx.shadowColor="rgba(170,90,255,.95)";ctx.shadowBlur=18}
    ctx.imageSmoothingEnabled=false;
    if(moving&&pos.dir==="east"){ctx.translate(pos.x,pos.y-lev);ctx.scale(-1,1);ctx.drawImage(fimg,-wd/2,-h,wd,h)}
    else ctx.drawImage(fimg,pos.x-wd/2,pos.y-lev-h,wd,h);
    ctx.restore();
    return;
   }
   if(!img.complete||!img.naturalWidth)return;
   const shake=fin.freeing&&fin.freeing.i===i?Math.sin(s*34)*2.2:0;
   const h=255*(1+Math.sin(s*1.05+i*1.7)*0.004),wd=h*(img.naturalWidth/img.naturalHeight);
   const wristY=198;
   ctx.save();ctx.fillStyle="#0b1010aa";ctx.beginPath();ctx.ellipse(chainX[i]+Math.sin(sway)*455,468,20,4.5,0,0,Math.PI*2);ctx.fill();ctx.restore();
   ctx.save();ctx.translate(chainX[i]+shake,0);ctx.rotate(sway);ctx.imageSmoothingEnabled=false;
   if(fin.phase==="paralyzed"){ctx.shadowColor="rgba(170,90,255,.9)";ctx.shadowBlur=16}
   ctx.drawImage(img,-wd/2,wristY,wd,h);
   ctx.restore();
   // Argolas das algemas POR CIMA dos pulsos (recorte inferior da
   // corrente), no mesmo pêndulo — presas nela, não flutuando ao lado.
   ctx.save();ctx.translate(chainX[i]+shake,0);ctx.rotate(sway);ctx.imageSmoothingEnabled=false;
   if(RITUAL_CHAIN.complete&&RITUAL_CHAIN.naturalWidth)
    ctx.drawImage(RITUAL_CHAIN,0,600,269,160,-18,184,36,48);
   ctx.restore();
  }});
 });
 // Monstro de guarda junto ao portal: 360px, 1,5x o Luke (235px aqui).
 // Estático e imponente (Rafael: nada de dançar) — só os quadros dele
 // olhando para os lados e uma respiração quase imperceptível.
 entities.push({sortY:514,draw:()=>{
  if(state.final.enemies==="escaped")return;
  const x=830,baseY=518;
  ctx.save();ctx.fillStyle="#0b1010bb";ctx.beginPath();ctx.ellipse(x,baseY,52,8,0,0,Math.PI*2);ctx.fill();ctx.restore();
  const fall=enemyFallProgress(.55,1.9);
  if(state.final.enemies==="ritual"||fall<=0){
   const img=MONSTER[monsterFrame(s)];if(!img||!img.complete||!img.naturalWidth)return;
   const h=360*(1+Math.sin(s*.8)*0.003),wd=h*(img.naturalWidth/img.naturalHeight);
   ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(img,x-wd/2,baseY-h,wd,h);ctx.restore();
  }else{
   drawFallSequence(MONSTER_FALL,fall,x,baseY,
    [[276,331],[308,324],[400,256],[363,191]],[0,16,30,24],
    state.final.enemies==="dead"?.88:1);
  }
 }});
 // Três cultistas espaçados em volta do círculo, todos olhando para o
 // centro do ritual (Rafael: nenhum olhando para a tela): um de perfil
 // à esquerda virado para o círculo, um de costas em primeiro plano no
 // centro, um de perfil à direita virado para o ritual. Sinais
 // desencontrados, mulheres visíveis atrás.
 const cultistDefs=[
  {frames:CULTIST_TURNED,x:365,baseY:520,h:235,off:0,flip:false,seq:null},
  {frames:CULTIST_BACK,x:588,baseY:532,h:240,off:3.8,flip:false,seq:[0,1,2,1,0,1]}, // fora da mulher 3 (x544), no vão do círculo
  {frames:CULTIST_SIDE,x:720,baseY:520,h:235,off:7.6,flip:true,seq:null}
 ];
 cultistDefs.forEach((d,i)=>{
  entities.push({sortY:518+i*2,draw:()=>{
   if(state.final.enemies==="escaped")return;
   ctx.save();ctx.fillStyle="#0b1010aa";ctx.beginPath();ctx.ellipse(d.x,d.baseY,22,5.5,0,0,Math.PI*2);ctx.fill();ctx.restore();
   const delays=[0,.30,.58],dirs=[-1,1,-1];
   const fall=enemyFallProgress(delays[i],1.55);
   if(state.final.enemies==="ritual"||fall<=0){
    const fi=d.seq?d.seq[Math.floor(((s+d.off)%11.4)/1.9)]:cultistFrame(s,d.off);
    const img=d.frames[fi];if(!img||!img.complete||!img.naturalWidth)return;
    const h=d.h*(1+Math.sin(s*1.15+d.off)*0.003),wd=h*(img.naturalWidth/img.naturalHeight);
    ctx.save();ctx.imageSmoothingEnabled=false;
    if(d.flip){ctx.translate(d.x,d.baseY);ctx.scale(-1,1);ctx.drawImage(img,-wd/2,-h,wd,h)}
    else ctx.drawImage(img,d.x-wd/2,d.baseY-h,wd,h);
    ctx.restore();
   }else{
    const k=d.h/235;
    drawFallSequence(CULTIST_FALL[i],fall,d.x,d.baseY,
     [[143*k,216*k],[202*k,213*k],[221*k,158*k],[267*k,77*k]],
     [0,dirs[i]*10,dirs[i]*22,dirs[i]*32],
     state.final.enemies==="dead"?.85:1);
   }
  }});
 });
 // Indicativo da pilastra com dinamite no bolso; depois de plantada, o
 // feixe fica visível na base da pedra com o pavio.
 if(state.story.dynamitePlanted)entities.push({sortY:522,draw:()=>{
  if(!PLANTED_DYNAMITE.complete||!PLANTED_DYNAMITE.naturalWidth)return;
  const h=52,wd=h*(PLANTED_DYNAMITE.naturalWidth/PLANTED_DYNAMITE.naturalHeight);
  ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(PLANTED_DYNAMITE,228-wd/2,512-h,wd,h);ctx.restore();
  if(state.final.fuseLit){
   // Faísca comendo o pavio: brilho pulsante, fagulhas voando e fio de
   // fumaça subindo — indício claro de que a dinamite vai explodir.
   const fx=240,fy=458,flick=.75+.25*Math.sin(s*31)+.12*Math.sin(s*57);
   ctx.save();ctx.globalCompositeOperation="lighter";
   const fg=ctx.createRadialGradient(fx,fy,1,fx,fy,30*flick);
   fg.addColorStop(0,"rgba(255,240,190,"+(.95*flick)+")");fg.addColorStop(.35,"rgba(255,170,60,"+(.55*flick)+")");fg.addColorStop(1,"rgba(255,120,30,0)");
   ctx.fillStyle=fg;ctx.beginPath();ctx.arc(fx,fy,30*flick,0,Math.PI*2);ctx.fill();
   for(let i=0;i<16;i++){
    const seed=Math.abs(Math.sin(i*97.3)*24634.6)%1,ph=(s*(1.6+seed)+seed*7)%1;
    const ang=seed*Math.PI*2,dist=4+ph*26;
    ctx.fillStyle="rgba(255,"+(190+Math.floor(seed*50))+","+(70+Math.floor(seed*80))+","+(1-ph)+")";
    ctx.beginPath();ctx.arc(fx+Math.cos(ang)*dist,fy+Math.sin(ang)*dist*.7-ph*14,1.4*(1-ph)+.5,0,Math.PI*2);ctx.fill();
   }
   ctx.restore();
   ctx.save();ctx.strokeStyle="rgba(200,200,210,.35)";ctx.lineWidth=2;ctx.lineCap="round";
   ctx.beginPath();ctx.moveTo(fx,fy-4);
   ctx.quadraticCurveTo(fx+Math.sin(s*2.2)*7,fy-26,fx+Math.sin(s*1.7+1)*11,fy-48);ctx.stroke();ctx.restore();
  }
 }});
 else if(state.story.hasDynamite)entities.push({sortY:521,draw:()=>{
  const pulse=.30+.18*Math.sin(s*3.1);
  const g=ctx.createRadialGradient(228,462,2,228,462,30);
  g.addColorStop(0,"rgba(255,214,130,"+pulse+")");g.addColorStop(1,"rgba(255,214,130,0)");
  ctx.save();ctx.fillStyle=g;ctx.beginPath();ctx.arc(228,462,30,0,Math.PI*2);ctx.fill();
  ctx.fillStyle="rgba(255,226,160,"+Math.min(1,pulse+.3)+")";
  ctx.beginPath();ctx.arc(228,462,3.5,0,Math.PI*2);ctx.fill();ctx.restore();
 }});
 // Nuvem de fumaça: a própria nuvem é o relógio — densa no início,
 // afinando e clareando até os contornos voltarem.
 if(state.final.phase==="smoke"||state.final.phase==="paralyzed"){
  const remain=state.final.phase==="paralyzed"?0:Math.max(0,(state.final.smokeEndsAt-performance.now())/state.final.smokeDuration);
  // A nuvem é o relógio: engole o ritual inteiro (mulheres, monstro e
  // portal) no início e afina/clareia conforme o tempo acaba.
  const density=state.final.phase==="paralyzed"?.08:Math.pow(Math.min(1,remain*1.35),.75);
  entities.push({sortY:454,draw:()=>{ // véu atrás do ritual, apagando o fundo
   if(density<=0.01)return;
   const g=ctx.createRadialGradient(620,300,30,620,300,380);
   g.addColorStop(0,"rgba(148,150,158,"+(.40*density)+")");
   g.addColorStop(.65,"rgba(132,134,144,"+(.26*density)+")");
   g.addColorStop(1,"rgba(132,134,144,0)");
   ctx.save();ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(620,300,380,225,0,0,Math.PI*2);ctx.fill();ctx.restore();
  }});
  entities.push({sortY:900,draw:()=>{
   if(!SMOKE_CLOUD.complete||!SMOKE_CLOUD.naturalWidth||density<=0.01)return;
   ctx.save();ctx.imageSmoothingEnabled=true;
   // Puffs altos e densos em duas fileiras: cintura e cabeça/portal.
   const puffs=[[430,452,470],[590,462,520],[750,452,480],[865,430,380],[500,318,430],[665,300,470],[810,312,400],[605,205,420],[735,190,340]];
   puffs.forEach(([x,y,w],i)=>{
    const drift=Math.sin(s*.32+i*1.9)*24;
    const h=w*(SMOKE_CLOUD.naturalHeight/SMOKE_CLOUD.naturalWidth)*1.30;
    ctx.globalAlpha=Math.min(.55,density*(i<4?.46:.38));
    ctx.drawImage(SMOKE_CLOUD,x-w/2+drift,y-h/2+Math.cos(s*.45+i)*7,w,h);
   });
   // véu frontal fino amarrando os puffs numa nuvem só
   const vg=ctx.createRadialGradient(625,335,40,625,335,360);
   vg.addColorStop(0,"rgba(160,162,170,"+(.30*density)+")");
   vg.addColorStop(1,"rgba(160,162,170,0)");
   ctx.globalAlpha=1;ctx.fillStyle=vg;
   ctx.beginPath();ctx.ellipse(625,335,365,215,0,0,Math.PI*2);ctx.fill();
   ctx.restore();
  }});
 }
 // Luz do símbolo expandindo do caderno.
 if(state.final.light>0)entities.push({sortY:950,draw:()=>{
  const a=state.final.light,r=120+state.final.light*760;
  const g=ctx.createRadialGradient(state.player.x,state.player.y-110,8,state.player.x,state.player.y-110,r);
  g.addColorStop(0,"rgba(255,244,205,"+(.92*a)+")");g.addColorStop(.45,"rgba(255,214,130,"+(.55*a)+")");g.addColorStop(1,"rgba(255,214,130,0)");
  ctx.save();ctx.globalCompositeOperation="lighter";ctx.fillStyle=g;ctx.fillRect(-VIEW_OFF,0,VIEW_W,H);ctx.restore();
 }});
 return entities;
}
// Arte paranormal em sprites pixel-art (nada de forma desenhada à mão no
// canvas — Rafael: destoava da identidade visual). Símbolos originais
// inspirados na tradição lovecraftiana: o olho em anel de cinco tentáculos
// do desenho, espiral de tentáculo, runas não-humanas, estrela distorcida
// de olho-chama, tentáculo enrolado com dois ramos e o ramo protetor
// dourado do caderno (tradição do Elder Sign, que protege — por isso ele
// é do farmacêutico, nunca da criatura).
const PARA={};
["sign-eye","sign-spiral","sign-runes","sign-star","sign-coil","sign-branch","eye-single","eye-pair","eye-large","tentacle-curl","wisp"].forEach(k=>{
 PARA[k]=lazyImage("assets/paranormal/"+k+".png?v=20261221p21",["paranormal"]);
});
// Rastro arrastado do chão (Rafael: nada de pegadas nem símbolos no chão —
// só a mancha contínua de algo pesado e molhado sendo arrastado). Também
// carrega com o quarto pós-desaparecimento, pois o rastro molhado da
// janela à cama aparece antes de ele ter o bastão.
PARA["drag-trail"]=lazyImage("assets/paranormal/drag-trail.png?v=20261222p22",["paranormal","bedroomAfter"]);
// Alucinações grandes pós-exposição (sprites originais HD pixel-art:
// tentáculos com ventosas detalhadas, massa com olhos sobre a cidade,
// corpos em silhueta sem gore, Helena de costas). Grupo próprio: só
// baixa depois do desmaio e fora dos santuários (pensão/farmácia).
["tentacle-rise","tentacle-descend","tentacle-cluster","sky-mass","body-fallen-1","body-fallen-2","helena-absence","eyes-cluster","ground-rift"].forEach(k=>{
 PARA[k]=lazyImage("assets/paranormal/"+k+".png?v="+(k==="ground-rift"?"20261222p30":"20261222p24"),["hallucinations"]);
});
// Movimento de minhoca (Rafael, 2026-12-22): os tentáculos não podem só
// piscar, sumir ou balançar — eles ondulam como um verme, com a onda
// viajando pelo corpo e a ponta alternando de direção. Deformação
// procedural em fatias horizontais sobre os sprites aprovados: cada
// fatia desloca em seno com fase própria ao longo do comprimento, e a
// amplitude cresce da base para a ponta (base presa, ponta livre
// chicoteando). Ventosas e qualidade pixel acompanham sem redesenho.
function tentacleWaveEnv(key,v){
 // v: 0 no topo do sprite, 1 na base. Amplitude máxima na ponta livre.
 if(key==="tentacle-rise"||key==="tentacle-cluster")return Math.pow(1-v,1.25); // ponta em cima
 if(key==="tentacle-descend"||key==="sky-mass")return Math.pow(v,1.25);        // ponta embaixo
 return Math.pow(Math.sin(Math.PI*v),.7);                                      // curl: meio livre
}
function drawTentacleWave(img,key,x,y,h,alpha,flip,rot,phase){
 if(!img||!img.complete||!img.naturalWidth||alpha<=0.003)return;
 const w=h*(img.naturalWidth/img.naturalHeight);
 const ampScale=key==="sky-mass"?.45:key==="tentacle-cluster"?.8:1;
 const amp=Math.min(26,h*.055)*ampScale;
 const t=performance.now()/1000,ph=(phase||0)*Math.PI*2;
 const SLICES=30,sh=img.naturalHeight;
 ctx.save();ctx.globalAlpha=Math.min(1,alpha);ctx.imageSmoothingEnabled=true;
 ctx.translate(x,y);if(rot)ctx.rotate(rot);if(flip)ctx.scale(-1,1);
 for(let i=0;i<SLICES;i++){
  const v=(i+.5)/SLICES;
  // onda viajante: 1,45 ciclos ao longo do corpo, descendo da base à
  // ponta; a ponta cruza o centro e alterna de direção a cada meio ciclo
  const off=amp*tentacleWaveEnv(key,v)*Math.sin(Math.PI*2*(v*1.45-t*.5)+ph);
  ctx.drawImage(img,0,i*sh/SLICES,img.naturalWidth,sh/SLICES+1,
   -w/2+off,-h/2+i*h/SLICES,w,h/SLICES+1.2);
 }
 ctx.restore();
}
function drawPara(key,x,y,h,alpha,flip,rot,filter){
 // Tentáculos ambientes e dos sorteios também ondulam como minhoca.
 if(key.startsWith("tentacle-")){drawTentacleWave(PARA[key],key,x,y,h,alpha,flip,rot,(x%97)/97);return}
 // Fenda e rastro dessaturados: resíduo úmido, não rio elétrico neon.
 const f=filter||(key==="ground-rift"||key==="drag-trail"?"saturate(.5) brightness(.82)":null);
 drawParaImg(PARA[key],x,y,h,alpha,flip,rot,f);
}
function drawParaAnim(key,x,y,h,alpha,flip,rot,phase){
 drawTentacleWave(PARA[key],key,x,y,h,alpha,flip,rot,phase);
}
function drawParaImg(img,x,y,h,alpha,flip,rot,filter){
 if(!img||!img.complete||!img.naturalWidth||alpha<=0.003)return;
 const w=h*(img.naturalWidth/img.naturalHeight);
 ctx.save();ctx.globalAlpha=Math.min(1,alpha);ctx.imageSmoothingEnabled=true;
 if(filter)ctx.filter=filter;
 ctx.translate(x,y);if(rot)ctx.rotate(rot);if(flip)ctx.scale(-1,1);
 ctx.drawImage(img,-w/2,-h/2,w,h);ctx.restore();
}
// Ponto de luz negra: nenhum símbolo no chão (Rafael) — só um borrão
// tênue de arrasto, a mancha úmida que a luz negra acorda, respirando
// devagar até o olho encontrar. Depois de revelado, quase some.
function drawUvPoints(t){
 if(!state.story.blackLight)return;
 rooms[state.room].objects.filter(o=>o.id.startsWith("uv")&&o.id!=="uvBedroom").forEach((o,oi)=>{
  const used=state.story.interacted?.[o.id];
  const breathe=.5+.5*Math.sin((t||0)/900+oi*1.7);
  const a=used?.06:.11+.07*breathe;
  drawPara("drag-trail",o.x,o.y+4,26,a,oi%2===1,oi%2?.02:-.02);
 });
}
function drawEyeSymbol(x,y,r,alpha){
 drawPara("sign-eye",x,y,r*2.7,alpha);
}
function drawTraces(t){
 const now=performance.now();
 if(state.room==="bedroom"&&(state.symbolsRevealed||(state.story.afterFaint&&state.story.tracesHome))){
  // Na cutscene os desenhos acendem com a luz negra (symbolsAlpha); depois
  // do desmaio eles ficam no quarto, fracos, de forma permanente.
  const base=state.symbolsRevealed?state.symbolsAlpha:.35;
  const pulse=base*(.75+.25*Math.sin((t||0)/200));
  // Glifos variados acendendo um a um sob a luz negra; depois do desmaio
  // ficam fracos nas paredes, resíduo permanente da exposição.
  const spots=[["sign-eye",110,130,62],["sign-spiral",250,95,52],["sign-runes",395,140,92],["sign-star",520,100,56],["sign-coil",548,215,60],["sign-eye",885,130,58],["sign-spiral",905,285,46],["sign-coil",130,320,54],["sign-star",315,312,48],["sign-runes",472,288,78],["sign-eye",575,328,44],["sign-spiral",335,232,42]];
  spots.forEach(([key,x,y,h],i)=>{
   const on=state.symbolsRevealed?Math.max(0,Math.min(1,(state.symbolsAlpha*1.25-i/spots.length)*4)):1;
   const a=(state.symbolsRevealed?.66:.20)*on*(0.78+0.22*Math.sin((t||0)/340+i*1.3));
   drawPara(key,x,y,h,Math.max(0,a),i%3===2,(i%5-2)*.04,"saturate(.65) brightness(.9)");
  });
  ctx.save();ctx.fillStyle="rgba(120,80,220,"+(.08*base)+")";ctx.fillRect(0,0,960,540);ctx.restore();
  if(state.batonLit){ // brilho violeta do bastão aceso na mão dele
   const px=state.player.x,py=state.player.y-95;
   const g=ctx.createRadialGradient(px,py,4,px,py,190);
   g.addColorStop(0,"rgba(190,150,255,.34)");g.addColorStop(1,"rgba(190,150,255,0)");
   ctx.save();ctx.globalCompositeOperation="lighter";ctx.fillStyle=g;
   ctx.beginPath();ctx.arc(px,py,190,0,Math.PI*2);ctx.fill();
   ctx.fillStyle="rgba(220,195,255,.95)";ctx.beginPath();ctx.arc(px+16,py+6,4,0,Math.PI*2);ctx.fill();ctx.restore();
  }
  return;
 }
 const tr=state.traceReveal;
 if(!tr||tr.room!==state.room||now>tr.until)return;
 const fade=Math.min(1,(tr.until-now)/1500),pulse=(.24+.08*Math.sin((t||0)/520))*fade;
 const paths={street1:[[560,478],[620,474],[680,472],[745,470],[815,468]],street2:[[300,512],[370,508],[430,505],[540,506],[660,507],[790,508],[900,508]],bar:[[300,512],[400,508],[500,504],[600,502],[700,500],[800,502]]};
 // Só o rastro: segmentos sobrepostos da mancha arrastada, contínuos,
 // com brilho de água salgada sob a luz negra. Nenhum símbolo no chão.
 (paths[state.room]||[]).forEach(([x,y],i)=>{
  drawPara("drag-trail",x,y+3,30,Math.min(.45,pulse*1.7),i%2===1,(i%3-1)*.025);
  if(state.room==="bar")drawPara("drag-trail",x+34,y-9,22,Math.min(.30,pulse*1.15),i%2===0,-.03);
 });
}
function hallucinationScene(){
 const st=state.story;if(st.hallucinationSeen)return;
 setExpression("fear",30);
 state.hallucinationEye=true;
 const lines=[
  ["NARRAÇÃO","No escuro entre dois postes, algo se abre. Um olho. Grande demais, calmo demais, olhando direto para ele."],
  ["DETETIVE","...Não. Não, não."],
  ["NARRAÇÃO","Ele pisca. O escuro volta a ser só escuro."]];
 lines.push(["DETETIVE","(Não estava lá. Não podia estar.)"],
  ["NARRAÇÃO","Ele aperta o caderno contra o peito até a respiração voltar. O escuro continua só escuro."]);
 lines.push(["DETETIVE","(A delegacia. Preciso chegar à delegacia e ouvir gente de verdade falando.)"]);
 sequence(lines,()=>{st.hallucinationSeen=true;state.hallucinationEye=false;save()},{defer:true});
}
// --- Alucinações grandes --------------------------------------------------
// A cidade como ela ficaria se eles vencessem: tentáculos subindo da
// calçada e das janelas, massa com olhos no céu, corpos no chão do bar,
// Helena de costas na cozinha. Nunca no caderno (regra da lucidez),
// nunca na pensão (a última luz é santuário) nem na farmácia (as
// proteções do farmacêutico valem mesmo para quem não pegou o símbolo —
// pista subjetiva).
// Rua e bar (Rafael, 2026-12-22): NÃO são sorteio recorrente. São evento
// único, 100% garantido, uma vez só. A rua tomada é o clímax das 5h —
// depois de todos os traumas, na PRIMEIRA vez que ele aparece na rua
// principal (trecho 1, a da delegacia; no trecho 2 nunca acontece — se
// ele estiver lá quando o encapuzado some, o evento espera ele voltar
// ao trecho 1). O bar pode acontecer já na primeira entrada pós-desmaio,
// antes mesmo de confrontar o dono. Nunca uma segunda vez.
// Delegacia (60%) e cozinha (80%) seguem sorteio por entrada pós-desmaio,
// com respiro entre tentativas; com o símbolo protetor no caderno, vêm
// menos e mais fracas — o caderno segura a cabeça dele. As ilusões
// ambientes pequenas pós-desmaio continuam como estavam.
const HAL_CHANCE={police:.60,kitchen:.80};
function isFiveAm(){const st=state.story;return (st.clockRank||0)>=6||st.hasKey||st.gateOpened}
function setPieceDue(room){
 const st=state.story;
 // Bar: primeira entrada depois do desmaio, mesmo antes do confronto.
 if(room==="bar")return st.afterFaint&&!st.halBar5hSeen;
 // Rua: só a principal (trecho 1), depois do encapuzado/ritual das 5h.
 if(room==="street1")return isFiveAm()&&st.hoodedSeen&&!st.halStreet5hSeen;
 return false;
}
const fiveAmSetPieceDue=setPieceDue; // nome antigo, mantido p/ harness
state.setPiece=null;state.pendingSetPiece=null;state.halNextRollAt={};
function hallucinationChance(room){
 if(!state.story.afterFaint)return 0;
 const base=HAL_CHANCE[room]||0;
 return state.story.symbolDrawn?base*.5:base;
}
function rollHallucination(room,rand){
 const chance=hallucinationChance(room);
 if(!chance)return false; // pré-desmaio, pensão e farmácia: nunca
 if(state.previewKind==="hallucination")return true; // prévia força ver
 const now=Date.now();
 if(now<(state.halNextRollAt[room]||0))return false;
 const hit=(rand??Math.random())<chance;
 state.halNextRollAt[room]=now+(hit?(state.story.symbolDrawn?120000:90000):25000);
 return hit;
}
const HAL_LINES={
 street:{flag:"halStreet5hSeen",once5h:true,
  first:[["NARRAÇÃO","A rua muda sem mudar de lugar. Tentáculos sobem entre as pedras da calçada, saem das janelas escuras, e sobre os telhados uma massa de carne e olhos respira devagar."],
   ["DETETIVE","(Cinco da manhã. O ritual começou — e é assim que Blackmoor fica se eles terminarem.)"],
   ["NARRAÇÃO","Ele fecha os olhos com força. Quando abre, a rua volta a ser só uma rua. Por enquanto, ela ainda é uma rua."]]},
 bar:{flag:"halBar5hSeen",onceAfterFaint:true,
  first:[["NARRAÇÃO","O bar está cheio de gente caída. Corpos entre as mesas, imóveis, enquanto tentáculos descem do teto e se enrolam nas garrafas."],
   ["DETETIVE","(Ninguém se mexe. Ninguém respira. Meu Deus...)"],
   ["NARRAÇÃO","Uma risada de verdade, de alguém vivo, corta a cena. Os corpos somem. Fica só o cheiro de cerveja e o medo."]]},
 police:{flag:"halPoliceSeen",
  first:[["NARRAÇÃO","No quadro de avisos, os papéis têm olhos. Um tentáculo desce da janela e tateia o balcão, paciente, como quem procura um nome numa lista."],
   ["DETETIVE","(Nem aqui. Nem na delegacia a noite é só a noite.)"],
   ["NARRAÇÃO","Ele pisca forte, duas vezes. Papel é papel outra vez. A janela, só janela."]],
  again:[["DETETIVE","(Os olhos no quadro. Eles sabem os nomes de todo mundo.)"],
   ["NARRAÇÃO","O tentáculo se recolhe para o escuro da janela. O relógio da parede continua marcando a hora errada."]]},
 kitchen:{flag:"halKitchenSeen",
  first:[["NARRAÇÃO","Helena está junto à pia, de costas, imóvel, no vestido borgonha. Atrás dela, do fogão frio, um tentáculo sobe devagar."],
   ["DETETIVE","Helena...?"],
   ["NARRAÇÃO","Ela não se vira. Ela nunca se vira. E então a cozinha está vazia, e o avental dela continua pendurado onde sempre esteve."],
   ["DETETIVE","(Não era ela. Não era ela.)"]],
  again:[["DETETIVE","(Não se vira. Por favor, não se vira.)"],
   ["NARRAÇÃO","A figura junto à pia some sem sair do lugar. A cozinha volta a cheirar só a lenha fria."]]}
};
// Layout da rua tomada ao redor do Luke (Rafael): os tentáculos aparecem
// EM VOLTA dele, fugindo da posição real dele no disparo — nenhum pode
// tampar o personagem, que cai de joelhos visível o tempo todo. Slots
// candidatos são escolhidos pela distância dele, com zona livre de
// ~150px para cada lado (largura do sprite + amplitude da onda).
function streetVisionLayout(lukeX){
 const far=(cands,n,minDist)=>{
  // slots fora da zona livre dele, espalhados pela rua para cercá-lo:
  // mantém os extremos e poda o interior mais apertado
  const picked=cands.filter(c=>Math.abs(c-lukeX)>=minDist).sort((a,b)=>a-b);
  while(picked.length>n){
   let worst=1,worstGap=Infinity;
   for(let i=1;i<picked.length-1;i++){
    const gap=Math.min(picked[i]-picked[i-1],picked[i+1]-picked[i]);
    if(gap<worstGap){worstGap=gap;worst=i}
   }
   picked.splice(worst,1);
  }
  return picked;
 };
 return{
  grips:far([150,320,500,690,870],3,150),   // descendo das fachadas
  rises:far([85,300,660,895],2,150),        // subindo da rua
  cluster:Math.abs(720-lukeX)>=Math.abs(250-lukeX)?720:250
 };
}
function startSetPiece(room){
 const kind=room==="street1"?"street":room;
 const def=HAL_LINES[kind];if(!def||state.setPiece)return false;
 const seen=state.story[def.flag];
 if(kind==="street"&&room!=="street1")return false; // rua tomada: só a principal
 if(def.once5h&&(seen||!isFiveAm()||!state.story.hoodedSeen))return false;
 if(def.onceAfterFaint&&(seen||!state.story.afterFaint))return false;
 // Flag só no fim da cena: fechar a aba ou expirar no meio não consome
 // a visão única — ela repete na próxima entrada, inteira.
 setExpression("fear",30);
 state.setPiece={kind,room,start:performance.now(),ending:0,kneel:false,grow:0,
  lukeX:state.player.x,layout:kind==="street"?streetVisionLayout(state.player.x):null};
 if(def.once5h||def.onceAfterFaint){halCutscene(kind,def);return true}
 sequence(seen&&def.again?def.again:def.first,()=>{state.story[def.flag]=true;save();if(state.setPiece)state.setPiece.ending=performance.now()},{defer:true});
 return true;
}
// Rua e bar às 5h são CUTSCENE (Rafael, 2026-12-22): sem jogabilidade
// durante a visão. O monstro vem por trás dos prédios, os tentáculos
// animados agarram as fachadas e sobem da rua se contorcendo; Luke cai
// de joelhos em desespero — e de repente tudo volta, ele em pé, a rua
// normal. No bar, os tentáculos saem de trás do balcão e enrolam as
// pessoas, com corpos no chão, até a risada viva cortar a cena.
// Input travado pelo sistema de cutscene; reset limpa setPiece+cutscene.
function halCutscene(kind,def){
 const p=state.player;p.path=[];p.moving=false;p.dir="south";
 const sp=state.setPiece;
 const growStep=sec=>{let t=0;return dt=>{t+=dt;sp.grow=Math.min(1,t/sec);return t>=sec}};
 const snap=()=>{sp.kneel=false;sp.grow=0;sp.ending=performance.now()-1500;setExpression("exhausted",18);
  state.story[def.flag]=true;save()};
 if(kind==="street"){
  runCutscene([
   growStep(2.8),
   stepDialogue([def.first[0]]),
   stepDo(()=>{sp.kneel=true}),
   stepWait(1.7),
   stepDialogue([def.first[1]]),
   stepFade(1,7),stepDo(snap),stepFade(0,3.2),
   stepDialogue([def.first[2]]),
   stepDo(()=>{state.setPiece=null})
  ]);
 }else{
  runCutscene([
   growStep(2.6),
   stepDialogue([def.first[0]]),
   stepDo(()=>{sp.kneel=true}),
   stepWait(1.5),
   stepDialogue([def.first[1]]),
   stepFade(1,7),stepDo(snap),stepFade(0,3.2),
   stepDialogue([def.first[2]]),
   stepDo(()=>{state.setPiece=null})
  ]);
 }
}
// Composições por cômodo: [sprite,x,y,altura,alpha,flip,rotação]
const HAL_SCENES={
 street1:[["sky-mass",480,92,290,.85],["tentacle-cluster",148,352,320,.9],["tentacle-rise",828,332,360,.92,1],["tentacle-descend",648,118,270,.8]],
 bar:[["eyes-cluster",468,168,175,.5],["tentacle-cluster",150,362,300,.88],["tentacle-descend",824,132,300,.88],["body-fallen-1",360,496,58,.85],["body-fallen-2",640,502,54,.8]],
 police:[["eyes-cluster",555,205,165,.55],["tentacle-descend",380,190,340,.88,false,-.45],["tentacle-descend",315,150,240,.7,true,-.2]], // desce da janela (x~300) e tateia o balcão
 kitchen:[["helena-absence",802,404,222,.92],["tentacle-rise",240,375,270,.85],["eyes-cluster",492,148,150,.45]]
};
function drawSetPiece(t){
 const sp=state.setPiece;if(!sp)return;
 // Limpeza mesmo fora do cômodo: sair durante o fade-out (delegacia/
 // cozinha) não pode deixar setPiece preso bloqueando as próximas cenas.
 if(sp.ending&&!state.cutscene&&(t||performance.now())-sp.ending>1600){state.setPiece=null;return}
 if(sp.room!==state.room)return;
 const now=t||performance.now();
 const fadeIn=Math.min(1,Math.max(0,(now-sp.start)/1400));
 let env=fadeIn;
 if(sp.ending){
  env=Math.min(env,Math.max(0,1-(now-sp.ending)/1600));
  if(env<=0){if(!sp.kneel&&sp.grow===0&&!state.cutscene)state.setPiece=null;return}
 }
 const breathe=.92+.08*Math.sin(now/700);
 const base=env*breathe*(state.story.symbolDrawn?.58:.84);
 if(sp.kind==="street"){drawStreetVision(sp,base,now);return}
 if(sp.kind==="bar"){drawBarVision(sp,base,now);return}
 (HAL_SCENES[sp.room]||[]).forEach(([key,x,y,h,a,flip,rot],i)=>{
  const sway=Math.sin(now/1100+i*1.7)*4;
  if(sp.room==="kitchen"&&key==="tentacle-rise"){
   // base escondida atrás do fogão: só a parte acima do tampo aparece
   ctx.save();ctx.beginPath();ctx.rect(-VIEW_OFF,0,VIEW_W,384);ctx.clip();
   drawPara(key,x+sway,y,h,base*a,flip,rot||0);ctx.restore();return;
  }
  drawPara(key,x+sway,y,h,base*a,flip,rot||0);
 });
 if(sp.room==="police"&&POLICE_COUNTER_IMG.complete&&POLICE_COUNTER_IMG.naturalWidth){
  // Mesma classe do bar: o recorte silhueta do balcão volta OPACO sobre
  // as bases dos tentáculos — elas somem atrás do tampo, ninguém (nem
  // tentáculo) lê na frente do balcão. Policiais ficam à esquerda dele.
  ctx.save();ctx.imageSmoothingEnabled=false;
  ctx.drawImage(POLICE_COUNTER_IMG,420,320,660,170);ctx.restore();
 }
}
// A cidade tomada: a massa de olhos e os tentáculos gigantes vêm POR
// TRÁS dos prédios (recortados na linha dos telhados), as pontas descem
// NA FRENTE das fachadas agarrando janelas e esquinas, e tentáculos
// sobem da rua se contorcendo. Tudo animado, roxo da identidade do jogo.
function drawStreetVision(sp,base,now,vivid=false){
 // vivid=true é o Final D: a mesma animação da alucinação, mas real —
 // mais densa (todos os slots), maior e opaca, sob amanhecer cinzento.
 const boost=vivid?1.10:1;
 const g=sp.grow,ease=g*g*(3-2*g);
 const roofY=104,gy=486; // rua principal (trecho 1) — único palco do evento
 const layout=sp.layout||streetVisionLayout(sp.lukeX??480);
 // véu da visão: a noite ganha um fundo roxo doente
 ctx.save();ctx.fillStyle=(vivid?"rgba(40,14,64,":"rgba(26,10,44,")+((vivid?.42:.34)*base*ease)+")";ctx.fillRect(-VIEW_OFF,0,VIEW_W,H);ctx.restore();
 // Atrás dos prédios com recorte SUAVE na linha dos telhados: camada
 // fora de tela com máscara em gradiente — nada de fatia reta cortando
 // massa/tentáculos atravessando as fachadas.
 {
  const off=drawStreetVision._off||(drawStreetVision._off=document.createElement("canvas"));
  if(off.width!==VIEW_W)off.width=VIEW_W;if(off.height!==H)off.height=H;
  const octx=off.getContext("2d");octx.clearRect(0,0,VIEW_W,H);
  const mainCtx=ctx;ctx=octx;
  try{
   ctx.save();ctx.translate(VIEW_OFF,0);
   drawParaAnim("sky-mass",480,(vivid?74:86)-(1-ease)*70,330*boost,Math.min(1,base*(vivid?1.05:.95))*ease,false,0,.13);
   drawParaAnim("tentacle-rise",150,300-(1-ease)*160,470*boost,Math.min(1,base*(vivid?1:.9))*ease,false,0,.31);
   drawParaAnim("tentacle-rise",822,300-(1-ease)*160,470*boost,Math.min(1,base*(vivid?1:.9))*ease,true,0,.57);
   drawParaAnim("tentacle-cluster",480,330-(1-ease)*150,430*boost,Math.min(1,base*(vivid?.92:.75))*ease,false,0,.83);
   ctx.restore();
   ctx.save();ctx.globalCompositeOperation="destination-in";
   const mg=ctx.createLinearGradient(0,roofY-46,0,roofY+62);
   mg.addColorStop(0,"rgba(0,0,0,1)");mg.addColorStop(.55,"rgba(0,0,0,.55)");mg.addColorStop(1,"rgba(0,0,0,0)");
   ctx.fillStyle=mg;ctx.fillRect(0,0,VIEW_W,H);ctx.restore();
  }finally{ctx=mainCtx}
  ctx.save();ctx.drawImage(off,-VIEW_OFF,0);ctx.restore();
 }
 // agarrando as fachadas: descem do telhado e enrolam na frente, nos
 // slots longe dele — em volta do Luke, nunca sobre ele
 layout.grips.forEach((x,i)=>{
  const h=[470,500,450][i%3]*boost; // pontas descem até perto da calçada, sem cacho no meio da fachada
  drawParaAnim("tentacle-descend",x,(h/2-30)-(1-ease)*(h*.72),h,Math.min(1,base*(vivid?1:.94))*ease,i%2===1,0,.21+i*.26);
 });
 // subindo da rua, ondulando entre as pedras, fugindo da posição dele
 layout.rises.forEach((x,i)=>{
  const h=(i===0?270:300)*boost;
  // base plantada no pavimento, saindo de fenda roxa acesa (Final D)
  if(vivid)drawPara("ground-rift",x,gy+2,42,Math.min(1,base)*.68*ease,i%2===1,0);
  drawParaAnim("tentacle-rise",x,gy-(h*ease)/2,h*Math.max(.05,ease),Math.min(1,base*(vivid?1:.92)),i%2===1,0,.37+i*.26);
 });
 (layout.clusters||[layout.cluster]).forEach((x,i)=>{
  const h=230*boost;
  if(vivid)drawPara("ground-rift",x,gy+2,38,Math.min(1,base)*.6*ease,x>480,0);
  drawParaAnim("tentacle-cluster",x,gy-(h*ease)/2,h*Math.max(.05,ease),Math.min(1,base*(vivid?.95:.85)),x>480,0,.91-i*.34);
 });
 // olhos na massa sobre os telhados
 drawPara("eyes-cluster",480,64-(1-ease)*50,150*boost,Math.min(1,base*(vivid?.85:.55))*ease);
 if(vivid){
  // olhos nas janelas do andar de cima: a cidade inteira acordou errada
  drawPara("eye-pair",312,168,56,base*.9*ease,false,0);
  drawPara("eye-single",694,168,50,base*.85*ease,false,0);
  drawPara("eye-pair",862,168,52,base*.8*ease,false,0);
 }
}
// O bar tomado: tentáculos saem de trás do balcão (a base some atrás do
// tampo), enrolam o dono e as garotas, um alcança o bêbado na mesa, e há
// corpos caídos no chão. No snap, todo mundo vivo e sem perceber nada.
function drawBarVision(sp,base,now){
 const g=sp.grow,ease=g*g*(3-2*g);
 ctx.save();ctx.fillStyle="rgba(26,10,44,"+(.30*base*ease)+")";ctx.fillRect(-VIEW_OFF,0,VIEW_W,H);ctx.restore();
 // corpos no chão entre as mesas
 drawPara("body-fallen-1",360,498,58,base*.9*ease);
 drawPara("body-fallen-2",640,512,54,base*.85*ease,true);
 drawPara("body-fallen-1",520,516,50,base*.7*ease,true);
 // Tentáculos de fundo: saem de trás do balcão, subindo pelas garrafas.
 // As bases somem quando o recorte do balcão é redesenhado OPACO abaixo
 // (antes ele voltava semitransparente durante o crescimento e o corpo
 // do dono aparecia NA FRENTE do balcão — bug do Rafael, 2026-12-22).
 drawParaAnim("tentacle-cluster",612,352-(1-ease)*120,330,base*.9*ease,false,0,.29);
 drawParaAnim("tentacle-rise",520,470-(330*ease)/2,330*Math.max(.05,ease),base*.85,false,0,.75);
 drawParaAnim("tentacle-rise",884,470-(300*ease)/2,300*Math.max(.05,ease),base*.88,true,0,.53);
 const redrawNpc=(frames,frame,x,baseY,h)=>{
  const img=frames[frame];if(!img||!img.complete||!img.naturalWidth)return;
  const wd=h*(img.naturalWidth/img.naturalHeight);
  ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(img,x-wd/2,baseY-h,wd,h);ctx.restore();
 };
 // Dono ATRÁS do balcão: redesenhado sobre os tentáculos de fundo, com o
 // enrolamento dele, e então o recorte silhueta do balcão OPACO por cima
 // (tampo e objetos na frente, torso/braços atrás), mais caixa e copo.
 redrawNpc(BAROWNER_IDLE,barOwnerFrame(now/1000),720,442,213);
 const wrap=(x,y,len,rot,phase)=>drawParaAnim("tentacle-descend",x,y,len*Math.max(.05,ease),base*.95*ease,false,rot,phase);
 wrap(720,368,340,1.32,.17);   // o dono: a ponta de baixo some atrás do tampo
 if(BAR_COUNTER_IMG.complete&&BAR_COUNTER_IMG.naturalWidth){
  // Recorte só até antes das garotas (x<795): redesenhar o balcão inteiro
  // por cima apagava as duas, que ficam NA FRENTE do balcão, à direita.
  ctx.save();ctx.beginPath();ctx.rect(470,318,325,172);ctx.clip();
  ctx.imageSmoothingEnabled=false;
  ctx.drawImage(BAR_COUNTER_IMG,470,318,490,172);ctx.restore();
 }
 drawBarCounterObjects();
 // Quem está na frente do balcão (bêbado e garotas) é redesenhado sobre
 // os tentáculos de fundo; os enrolamentos passam na frente deles.
 redrawNpc(DRUNK_IDLE,drunkFrame(now/1000),332,470,160);
 redrawNpc(GIRL1_IDLE,girl1Frame(now/1000),760,508,218);
 redrawNpc(GIRL2_IDLE,girl2Frame(now/1000),824,512,218);
 wrap(760,410,300,1.85,.43);   // garota 1: ponta de baixo chega ao assoalho
 wrap(824,414,290,-1.85,.67);  // garota 2: idem, encostada no balcão
 wrap(332,440,280,1.45,.89);   // o bêbado: ponta de baixo chega ao assoalho
 drawPara("eyes-cluster",468,168,175,base*.5*ease);
}
// Bordas da rua: um respiro de luz quente na calçada e uma setinha
// fantasma indicam a saída (esquerda do trecho 1 = voltar para casa, em
// qualquer horário). Sem label flutuante, sem anel: só o suficiente para
// o jogador saber que a rua continua — e que casa é para lá.
function drawEdgeHints(t){
 const interiorExit=["police","lodgings","bar","chemist","kitchen","bedroom","library","basement"].includes(state.room);
 if(state.room!=="street1"&&state.room!=="street2"&&!interiorExit)return;
 if(interiorExit&&VIEW_OFF>=45)return; // no wide a porta aparece inteira: sem seta flutuando
 if(state.final.locked||state.final.cityTaken||state.final.meeting)return; // epílogo: sem setinha de saída
 const breathe=.5+.5*Math.sin((t||0)/1100);
 const hint=(x,y,dir,strong)=>{
  const a=(strong?.30:.16)+.10*breathe;
  ctx.save();ctx.globalCompositeOperation="lighter";
  const g=ctx.createRadialGradient(x,y,2,x,y,58);
  g.addColorStop(0,"rgba(255,196,120,"+(a*.7)+")");g.addColorStop(1,"rgba(255,196,120,0)");
  ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(x,y,58,15,0,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle="rgba(255,220,165,"+a+")";ctx.lineWidth=2.4;ctx.lineCap="round";
  ctx.shadowColor="rgba(255,196,120,"+a+")";ctx.shadowBlur=8;
  const cx=x+dir*6*Math.sin((t||0)/700);
  ctx.beginPath();
  ctx.moveTo(cx-dir*7,y-34);ctx.lineTo(cx+dir*7,y-22);ctx.lineTo(cx-dir*7,y-10);
  ctx.stroke();ctx.restore();
 };
 if(state.room==="street1"){
  // casa: mais forte quando ele tem o bastão e ainda não desmaiou
  hint(30,478,-1,state.story.blackLight&&!state.story.afterFaint);
  hint(930,478,1,false);
 }else if(state.room==="street2")hint(30,508,-1,false);
 else hint(28,505,-1,false); // saída do interior cortada no 16:9: setinha na borda
}
function drawHallucinationEye(t){
 if(!state.hallucinationEye)return;
 const pulse=.8+.2*Math.sin((t||0)/420),x=VIEW_OFF+(state.room==="street2"?430:805),y=state.room==="street2"?210:225; // no escuro entre postes, longe de letreiro/janela acesa
 ctx.save();
 const g=ctx.createRadialGradient(x,y,8,x,y,170);
 g.addColorStop(0,"rgba(8,6,18,"+(.78*pulse)+")");g.addColorStop(1,"rgba(8,6,18,0)");
 ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,170,0,Math.PI*2);ctx.fill();
 ctx.restore();
 // o olho é sprite: abre no escuro entre os postes e some no piscar dele
 const blink=Math.max(0,Math.min(1,1.15-Math.abs(Math.sin((t||0)/900))*0.35));
 drawPara("eye-large",x,y,126,pulse*blink); // fora do translate: x já inclui VIEW_OFF
}
// Ilusões pós-exposição: olhos pequenos e pontas de tentáculo aparecem
// nos lugares escuros e somem, sem nunca entrar no caderno (regra da
// lucidez: o que não está registrado não aconteceu — ou aconteceu só
// para ele). Nada antes do desmaio. Com o símbolo protetor no caderno,
// vêm mais espaçadas e mais fracas: o caderno segura a cabeça dele.
// Tentáculos ambientes SEMPRE do chão (Rafael, 2026-12-22): nada saindo
// do meio de prédio, parede ou teto nas aparições pontuais. Eles nascem
// de uma fenda roxa no piso — sprite de fissura/portal que aparece,
// brilha/pulsa e some no fade durante a jogabilidade normal; às vezes um
// tentáculo sobe dela ondulando. Olhos/wisps podem ficar nos escuros.
// Formato chão: ["ground",x,baseY,alturaTentáculo,flip,modo]
// modo 0 = só a fenda; modo 1 = fenda + tentáculo subindo dela.
// baseY é o piso desenhado de cada cômodo (faixa de caminhada).
const ILLUSION_SPOTS={
 street1:[["eye-pair",150,175,52],["eye-single",905,150,64],["ground",150,488,125,0,1],["ground",815,488,0,1,0],["wisp",755,115,74]],
 street2:[["eye-pair",885,135,54],["eye-single",425,165,60],["ground",330,518,130,0,1],["ground",640,518,0,1,0],["wisp",175,105,70]],
 bar:[["eye-pair",115,145,50],["ground",445,523,120,0,1],["ground",610,523,0,1,0]],
 // pensão e farmácia fora da lista de propósito: última luz e proteções
 // do farmacêutico são santuários — nem ilusão ambiente entra ali.
 police:[["eye-single",118,140,60],["ground",880,523,125,1,1],["ground",140,523,0,0,0]],
 hall:[["eye-pair",480,118,46],["wisp",882,145,66],["ground",300,538,115,0,1]],
 living:[["eye-pair",92,138,48],["ground",255,538,120,0,1],["ground",640,538,0,1,0]],
 bedroom:[["eye-single",88,112,58],["ground",300,538,120,1,1]],
 kitchen:[["eye-pair",925,215,48],["ground",620,523,115,0,1],["ground",300,523,0,1,0]],
 // Casa abandonada: o lugar mais exposto da cidade — ilusões ambientes
 // no jardim/hall/biblioteca; subsolo fora da lista (tudo real lá).
 garden:[["eye-pair",300,150,52],["ground",260,523,125,0,1],["ground",820,523,0,1,0],["wisp",560,110,70]],
 finalHall:[["eye-single",480,110,54],["ground",285,538,120,0,1],["wisp",150,130,64]],
 library:[["eye-pair",880,140,50],["ground",520,538,115,1,1],["ground",700,538,0,0,0]]
};
function drawIllusions(t){
 if(!state.story.afterFaint||state.cutscene||state.dialogue||state.panel)return;
 const spots=ILLUSION_SPOTS[state.room];if(!spots||!spots.length)return;
 const protected_=state.story.symbolDrawn;
 const period=protected_?27000:17500;
 const slot=Math.floor((t||0)/period);
 let seed=slot*7919+state.room.length*104729;
 for(const c of state.room)seed=(seed*31+c.charCodeAt(0))>>>0;
 const spot=spots[seed%spots.length];
 const local=((t||0)%period)/1000,start=2.5+(seed%40)/10;
 const fadeIn=Math.min(1,Math.max(0,(local-start)/1.4));
 const fadeOut=Math.min(1,Math.max(0,(start+6.2-local)/1.8));
 const env=Math.min(fadeIn,fadeOut);if(env<=0)return;
 const strength=protected_?.34:.5;
 if(spot[0]==="ground"){
  // Longe do Luke: se ele estiver sobre a fenda, ela abre do outro lado.
  let x=spot[1];const baseY=spot[2];
  if(Math.abs(state.player.x-x)<110)x=960-x;
  const pulse=.75+.25*Math.sin((t||0)/380+seed);
  // fenda no piso: elipse larga e baixa, brilho respirando, fade suave
  drawPara("ground-rift",x,baseY-4,30+4*pulse,env*strength*.78*pulse,spot[4]);
  if(spot[5]===1&&spot[3]>0){
   // tentáculo subindo da fenda, base ancorada nela, ondulando
   const rise=Math.min(1,Math.max(0,(local-start-.5)/1.6));
   const h=spot[3]*Math.max(.08,rise);
   drawPara("tentacle-curl",x,baseY-h/2+6,h,env*strength,spot[4]);
  }
  return;
 }
 const blink=spot[0].startsWith("eye")?Math.max(.15,Math.min(1,1.2-Math.abs(Math.sin((t||0)/640+seed))*.55)):1;
 const sway=Math.sin((t||0)/900+seed)*3;
 drawPara(spot[0],spot[1]+sway,spot[2],spot[3],env*blink*strength,spot[4]);
}
// Layout fixo e denso da cidade tomada: a rua inteira ocupada (na
// alucinação os slots fugiam do Luke; aqui ele corre ENTRE eles).
const CITY_TAKEN_LAYOUT={grips:[150,320,500,690,870],rises:[85,300,660,895],clusters:[250,720]};
// Cidade tomada (Final D, Rafael): a MESMA animação da alucinação da rua
// principal — massa atrás dos telhados agarrando as fachadas, tentáculos
// de minhoca subindo da rua — só que mais vívida: todos os slots
// ocupados, maior e opaca (base ~1 contra ~.84 da visão, e sem o
// enfraquecimento do símbolo), porque ela se tornou realidade. Não
// desfaz, não ajoelha, não volta: ele corre através dela. Desenhada
// ATRÁS do Luke (renderFrame, antes das entidades): ele foge na frente,
// sempre visível, com a cidade tomada respirando atrás dele.
function drawCityTaken(t){
 if(!state.final.cityTaken||state.room!=="street1")return;
 const breathe=.97+.03*Math.sin(t/700);
 drawStreetVision({grow:state.final.cityVision??1,layout:CITY_TAKEN_LAYOUT},breathe,t,true);
}
function drawFinalEffects(t){
 const f=state.final,s=t/1000;
 ctx.save();ctx.translate(VIEW_OFF,0);
 if(f.shake>0)ctx.translate((Math.random()-.5)*10*f.shake,(Math.random()-.5)*7*f.shake);
 // Sobreviventes e quem espera são entidades da cena (drawSceneEntities);
 // o colapso é fundo pintado (drawRoom). Aqui só poeira, cidade tomada,
 // amanhecer e flash — nada cobrindo o grupo.
 // Poeira caindo do teto durante tremor/desabamento.
 if(f.dust>0.03&&["basement","finalHall","library","garden"].includes(state.room)){
  ctx.save();
  for(let i=0;i<90;i++){
   const seed=Math.abs(Math.sin(i*127.1)*43758.5453)%1,seed2=Math.abs(Math.sin(i*311.7)*12543.123)%1;
   const fall=((s*(.10+seed*.16)+seed2)%1);
   const x=-VIEW_OFF+seed*(VIEW_W+80)+Math.sin(s*1.4+i)*9,y=fall*(H+30)-15;
   ctx.fillStyle="rgba(214,198,170,"+((state.room==="garden"?.15:.34)*f.dust*(1-fall*.55)) +")";
   ctx.beginPath();ctx.arc(x,y,.8+seed*2.1,0,Math.PI*2);ctx.fill();
   if(i%3===0){ctx.strokeStyle="rgba(214,198,170,"+(.16*f.dust)+")";ctx.lineWidth=1;
    ctx.beginPath();ctx.moveTo(x,y-9-seed*14);ctx.lineTo(x+Math.sin(s+i)*2,y);ctx.stroke();}
  }
  ctx.restore();
 }
 ctx.restore();
 if(f.dawn>0){
  // Amanhecer do Final D é cinzento e doente, nunca dourado: a cidade
  // foi tomada, a última luz apagou.
  const grey=f.cityTaken;
  const g=ctx.createLinearGradient(0,0,0,H);
  g.addColorStop(0,grey?"rgba(148,158,175,"+(.30*f.dawn)+")":"rgba(255,190,120,"+(.34*f.dawn)+")");
  g.addColorStop(.55,grey?"rgba(140,150,168,"+(.15*f.dawn)+")":"rgba(255,214,160,"+(.16*f.dawn)+")");
  g.addColorStop(1,grey?"rgba(120,128,148,"+(.06*f.dawn)+")":"rgba(255,230,190,"+(.05*f.dawn)+")");
  ctx.save();ctx.globalCompositeOperation="lighter";ctx.fillStyle=g;ctx.fillRect(0,0,VIEW_W,H);ctx.restore();
 }
 if(f.flash>0){ctx.save();ctx.fillStyle="rgba(255,238,200,"+(.75*f.flash)+")";ctx.fillRect(0,0,VIEW_W,H);ctx.restore()}
}
function drawPostFaintDarkness(){
 // Depois das 4h o mundo deteriora: a cidade fica visivelmente mais
 // escura e macabra, bordas fechando sobre ele. Sem medidor de sanidade,
 // só a noite apertando — e os olhos que ela passa a ter.
 if(!state.story.afterFaint)return;
 const street=state.room==="street1"||state.room==="street2";
 const dawnLift=1-Math.min(1,state.final.dawn||0)*.88; // amanhecer levanta a escuridão
 if(dawnLift<=0.02)return;
 ctx.save();
 ctx.fillStyle=street?"rgba(2,3,12,"+(.27*dawnLift)+")":"rgba(2,3,12,"+(.15*dawnLift)+")";
 ctx.fillRect(0,0,VIEW_W,H);
 const g=ctx.createRadialGradient(VIEW_W/2,H*.55,170,VIEW_W/2,H*.55,VIEW_W*.72);
 g.addColorStop(0,"rgba(0,0,6,0)");g.addColorStop(1,"rgba(0,0,6,"+((street?.42:.26)*dawnLift)+")");
 ctx.fillStyle=g;ctx.fillRect(0,0,VIEW_W,H);
 const top=ctx.createLinearGradient(0,0,0,H*.5);
 top.addColorStop(0,"rgba(4,2,14,.20)");top.addColorStop(1,"rgba(4,2,14,0)");
 ctx.fillStyle=top;ctx.fillRect(0,0,VIEW_W,H*.5);
 ctx.restore();
}
function render(t){
 requestAnimationFrame(render); // agenda já: um erro de desenho nunca congela o jogo
 try{renderFrame(t)}catch(e){console.error("Erro de render (jogo continua):",e)}
}
function renderFrame(t){
 const dt=Math.min(.04,(t-state.lastTime)/1000||0);updateCutscene(dt);updateHusband(dt);updatePlayer(dt);updateFinal(dt);
 ctx.save();
 const tremor=Math.max(state.final.tremor||0,(state.final.shake||0)*.8);
 if(tremor>0.01)ctx.translate(Math.sin(t*.055)*7*tremor+Math.sin(t*.131)*3*tremor,Math.cos(t*.047)*5*tremor+Math.sin(t*.097)*2*tremor);
 drawRoom(t);
 ctx.save();ctx.translate(VIEW_OFF,0);drawSignAnimations(t);drawWetTrail(t);drawCityTaken(t);drawTraces(t);drawUvPoints(t);drawSceneEntities(t);drawGlows(t);drawEdgeHints(t);ctx.restore(); // rastros/glifos atrás do Luke, nunca por cima dele
 ctx.restore();
 drawPostFaintDarkness();ctx.save();ctx.translate(VIEW_OFF,0);drawIllusions(t);drawSetPiece(t);ctx.restore();drawHallucinationEye(t);drawFinalEffects(t);
 // Pendências só disparam com a cena aberta (fade<0.05): nada acontece
 // atrás do preto do carregamento/boot.
 if(state.fade<0.05&&state.pendingBedroomCutscene&&!state.cutscene&&!state.dialogue&&!state.panel&&state.room==="bedroom")bedroomBlackLightCutscene();
 if(state.fade<0.05&&state.pendingHooded&&!state.cutscene&&!state.dialogue&&!state.panel){state.pendingHooded=false;hoodedScene()}
 if(state.fade<0.05&&state.pendingHallucination&&!state.cutscene&&!state.dialogue&&!state.panel&&!state.pendingHooded){state.pendingHallucination=false;hallucinationScene()}
 if(state.pendingSetPiece&&!state.cutscene&&!state.dialogue&&!state.panel&&!state.pendingHooded&&!state.pendingHallucination&&state.fade<0.05){
  const room=state.pendingSetPiece;
  if(room!==state.room)state.pendingSetPiece=null; // changeRoom reavalia ao voltar
  else if(startSetPiece(room))state.pendingSetPiece=null; // recusa não consome o evento
 }
 if(state.fade>0){ctx.save();ctx.fillStyle="rgba(2,3,6,"+state.fade+")";ctx.fillRect(0,0,VIEW_W,H);ctx.restore()}
 const frameEl=$("game-frame");if(frameEl)frameEl.style.setProperty("--scene-fade",state.fade);
 state.lastTime=t;
}
const SAVE_VERSION=3;
// Snapshot do ato final que pode ir para o save: só fases estáveis
// (hidden/symbol/epilogue). Fumaça/paralisia/luz nunca gravam — fechar
// a aba nelas volta ao checkpoint do subsolo.
function finalSnapshot(){
 const f=state.final;
 return{phase:["symbol","epilogue"].includes(f.phase)?f.phase:"hidden",
  freed:f.freed.map(Boolean),gone:f.gone.map(Boolean),
  positions:f.positions.map(p=>p?{x:p.x,y:p.y,seated:!!p.seated}:null),
  enemies:f.enemies,portal:f.portal,meeting:!!f.meeting,
  helenaFollow:!!f.helenaFollow,dawn:f.dawn||0,ending:f.ending||null,
  cityTaken:!!f.cityTaken};
}
function save(force){
 if(state.preview||state.atMenu)return false; // prévia/menu: nunca grava por cima do save real
 if(state.final.phase==="smoke"||state.final.phase==="paralyzed"||state.final.phase==="light")return false;
 // Sem save no meio de cutscene (posição/flags transitórias): fechar a
 // aba aí volta ao último estado estável e a cena repete. Diálogo pode:
 // a recompensa é atômica no início dele e o estado já é consistente.
 // Exceção: epílogo (force) e final já registrado.
 if(!force&&state.cutscene&&!state.story.endingDone)return false;
 const data={version:SAVE_VERSION,savedAt:new Date().toISOString(),room:state.room,
  player:{x:state.player.x,y:state.player.y,dir:state.player.dir},
  journal:state.journal,inventory:state.inventory,story:state.story,
  objectFlags:state.objectFlags,playerEntityFlags:state.player.entity.flags,
  final:finalSnapshot()};
 try{localStorage.setItem("osussurro-save",JSON.stringify(data));return true}catch(e){showToast("NÃO FOI POSSÍVEL SALVAR NESTE NAVEGADOR");return false}
}
// Espia o save sem carregar (menu principal): só conta como noite salva
// se houver progresso de verdade — um save vazio de chegada não habilita
// "Carregar" nem pede confirmação para começar.
function peekSave(){
 try{
  const raw=localStorage.getItem("osussurro-save");if(!raw)return null;
  const d=JSON.parse(raw);
  if(!isPlainObject(d)||!isPlainObject(d.story))return null;
  const meaningful=(Array.isArray(d.journal)&&d.journal.length>0)||(d.story.clockRank||0)>0||
   (typeof d.story.stage==="string"&&d.story.stage!=="arrival")||d.story.endingDone===true;
  if(!meaningful)return null;
  return d;
 }catch(e){return null}
}
function saveInfoText(d){
 if(!d)return"Nenhuma noite salva neste aparelho";
 const clock=clockTextForRank(Math.max(0,Math.min(7,d.story.clockRank||0))).replace("BLACKMOOR · 1926 · ","");
 const room=rooms[d.room]?rooms[d.room].name:d.room;
 let when="";
 if(typeof d.savedAt==="string"){
  const t=new Date(d.savedAt);
  if(!isNaN(t))when=" · "+t.toLocaleDateString("pt-BR")+" às "+t.toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"});
 }
 return clock+" · "+room+when;
}
const isPlainObject=v=>!!v&&typeof v==="object"&&!Array.isArray(v);
const finiteOr=(v,fallback)=>typeof v==="number"&&Number.isFinite(v)?v:fallback;
// Valida tipos campo a campo: save antigo/corrompido não quebra o jogo nem
// injeta tipos errados na história; o que não presta volta ao padrão.
function sanitizeStory(raw){
 const story=freshStory();
 if(!isPlainObject(raw))return story;
 for(const key of Object.keys(story)){
  if(key==="stage"){if(typeof raw.stage==="string"&&raw.stage in STAGE_ORDER)story.stage=raw.stage}
  else if(key==="clockRank")story.clockRank=Math.max(0,Math.min(7,Math.floor(finiteOr(raw.clockRank,0))));
  else if(key==="photos"||key==="interacted"){
   if(isPlainObject(raw[key]))for(const sub of Object.keys(raw[key]))if(typeof raw[key][sub]==="boolean")story[key][sub]=raw[key][sub];
  }
  else if(typeof story[key]==="boolean")story[key]=raw[key]===true;
 }
 return story;
}
function sanitizeJournal(raw){
 if(!Array.isArray(raw))return[];
 const out=[];
 for(const e of raw){
  if(!isPlainObject(e)||typeof e.title!=="string"||typeof e.text!=="string")continue;
  // Journals de porta (antes de entrar) e abertura presciente de saves
  // antigos: os de porta saem; a abertura vira só o que ele viu.
  if(["A delegacia","Last Light Lodgings","The Anchor","A farmácia"].includes(e.title)&&/primeiro lugar a procurar|ouvem coisas|depois da meia-noite|conhece a rua de madrugada/.test(e.text))continue;
  let text=e.text;
  if(e.title==="Blackmoor, 1926")text="Luke White voltou para casa depois de mais um dia de trabalho. A luz da sala estava acesa; Helena ainda estava acordada.";
  if(e.title==="O livro de registro")text=text.replace("A letra dela, caprichada","A caligrafia, caprichada e sem pressa");
  if(e.title==="O atendente da farmácia")text=text.replace(" — coisa de marinheiro ou de circo","");
  if(e.title==="Só mulheres grávidas")text="Ouvindo dois policiais no canto da delegacia: nos registros das noites anteriores a esta, três maridos relataram mulheres sumidas da cama — e as três estavam grávidas. A esposa dele, que ele saiba, não estava grávida — e é isso que não fecha.";
  if(e.title==="A delegacia, por dentro")text="A atendente da noite não deu atenção ao relato e não registrou nada: mandou voltar de manhã, como se ele estivesse bêbado. Ninguém vai ajudar oficialmente.";
  if(e.title==="O marido da pensão")text=text.replace("sete meses","oito meses");
  if(e.title==="A lista de nomes")text="No hall da casa abandonada, uma lista manuscrita: quatro mulheres com datas — e Helena White por último, a quinta, sem data de conclusão. Ainda dá tempo.";
  if(e.title==="O símbolo na capa do caderno")text="O atendente da farmácia desenhou, com tinta escura e traços firmes, um símbolo na capa do caderno dele. Não quis explicar o que era. Só pediu que ele não perdesse o caderno e o guardasse consigo.";
  if(e.title==="Luz negra"&&text.includes("manual de investigação dizia"))text="Ele pegou o bastão de luz negra do balcão da delegacia, à vista da atendente. Dizem que essa luz revela o que o olho não vê. A noite avançou: são 3h da manhã.";
  if(e.title==="O portão aberto")text="A chave do polvo abriu o portão da casa abandonada. São 5h da manhã, e o amanhecer ainda está longe.";
  if(e.title==="A figura encapuzada")text="Ao sair do bar com a chave, Luke viu uma figura encapuzada sair da farmácia e ir direto ao portão da casa abandonada, sumindo no escuro junto ao ferro. A inscrição no portão é o mesmo polvo gravado na chave.";
  text=text.replace("guardou o desenho da criança no caderno","dobrou o desenho da criança e guardou no bolso").replace("guardou o desenho no caderno","dobrou o desenho e guardou no bolso").replace("anel de tentáculos","anel de cinco tentáculos").replace("A descarga o derrubou","Um zumbido e um cheiro de maré o derrubaram");
  const id=typeof e.id==="string"&&e.id?e.id:journalId(e.title,text);
  if(out.some(x=>x.id===id||(x.title===e.title&&x.text===text)))continue;
  let title=e.title==="O desenho do aluno"||e.title==="O desenho do aluno, outra vez"?"O desenho da criança":e.title==="A porta da frente"?"A porta do fundo":e.title,n=2;
  while(out.some(x=>x.title===title))title=e.title+" ("+(n++)+")";
  out.push({id,title,text,image:typeof e.image==="string"?e.image:null});
 }
 return out;
}
function sanitizeInventory(raw){
 if(!Array.isArray(raw))return[];
 const out=[];
 for(const e of raw){
  if(!isPlainObject(e)||typeof e.name!=="string"||typeof e.description!=="string")continue;
  if(e.name==="Fragmento de tecido úmido")continue; // item não-cânone, sem uso
  const itemName=e.name==="Desenho do aluno"?"Desenho da criança":e.name;
  const itemDesc=e.description.replace("anel de tentáculos","anel de cinco tentáculos");
  if(out.some(x=>x.name===itemName&&x.description===itemDesc))continue;
  out.push({name:itemName,description:itemDesc,image:typeof e.image==="string"?e.image:null});
 }
 return out;
}
function sanitizeFlags(raw){
 if(!isPlainObject(raw))return{};
 const out={};
 for(const [id,flags] of Object.entries(raw)){
  if(!isPlainObject(flags))continue;
  out[id]={};
  for(const [k,v] of Object.entries(flags))if(typeof v==="boolean")out[id][k]=v;
 }
 return out;
}
// Migração de saves antigos + reconciliação: flags novas derivadas das
// velhas, stage/relógio nunca atrás do que as flags já provam, e item/
// caderno de recompensa cuja flag existe mas o registro se perdeu
// (fechar a aba no meio do diálogo, antes desta correção) é reposto.
function migrateStory(story,room){
 const st=story;
 if(st.pharmacistTalked230||st.pharmacistTalked3h||st.pharmacistMetLate)st.pharmacistTalkedBeforeFaint=true;
 if(state.journal.some(x=>x.title.startsWith("A estante")))st.bookcaseRead=true;
 if(st.blackLight||st.afterFaint||st.hasKey||st.gateOpened||STAGE_ORDER[st.stage]>=STAGE_ORDER.outside||["street1","street2","police","lodgings","bar","chemist","garden","finalHall","library","basement"].includes(room))st.leftHome=true;
 const derivedStage=st.gateOpened?"gate":st.hasKey?"key":st.afterFaint?"perception":st.blackLight?"blacklight":st.leftHome?"outside":(st.windowChecked&&st.traceChecked&&st.symbolChecked)?"prologueComplete":st.disappearanceSeen?"missing":st.soundChecked?"return":st.slept?"noise":st.dinnerDone?"afterDinner":"arrival";
 setStage(derivedStage);
 const derivedClock=st.hasKey||st.gateOpened?6:st.afterFaint?5:st.blackLight?4:st.leftHome?3:st.slept?2:st.dinnerDone?1:0;
 st.clockRank=Math.max(st.clockRank||0,derivedClock);
 if(st.blackLight){
  addItem("Bastão de luz negra","Um bastão que emite luz negra: revela impressões digitais, fluidos e rastros invisíveis a olho nu.","assets/runtime/items/bastao_luz_negra.png?v=20261221p18",{silent:true});
  addJournal("Luz negra","Ele pegou o bastão de luz negra do balcão da delegacia, à vista da atendente. Dizem que essa luz revela o que o olho não vê. A noite avançou: são 3h da manhã.",null,"luz-negra",{silent:true});
 }
 if(st.officersHeard)addJournal("Só mulheres grávidas","Ouvindo dois policiais no canto da delegacia: nos registros das noites anteriores a esta, três maridos relataram mulheres sumidas da cama — e as três estavam grávidas."+(st.policeTalked?" O caso dele, dispensado pela atendente sem registro, nem entrou nesses registros.":"")+" A esposa dele, que ele saiba, não estava grávida — e é isso que não fecha.",null,"so-mulheres-gravidas",{silent:true});
 if(st.enteredBasement)addJournal("O subsolo","Sob a casa abandonada: três cultistas encapuzados em volta de um círculo de ritual, cinco mulheres penduradas pelos pulsos em ordem de gestação — Helena a primeira —, uma criatura de guarda junto a uma fenda roxa que solta agulhas de luz. É aqui que eles abrem a porta.",null,"subsolo-ritual",{silent:true});
 if(st.symbolDrawn)addJournal("O símbolo na capa do caderno","O atendente da farmácia desenhou, com tinta escura e traços firmes, um símbolo na capa do caderno dele. Não quis explicar o que era. Só pediu que ele não perdesse o caderno e o guardasse consigo.",null,"simbolo-caderno",{silent:true});
 if(st.hasKey){
  addItem("Chave do polvo","Uma chave pesada de ferro escuro, deixada no bar por um grupo estranho de capuzes. No cabo, um polvo gravado em relevo.","assets/items/chave_polvo.png?v=20261221p15",{silent:true});
  addJournal("A chave do polvo","Confrontado, o dono do Anchor entregou o que um grupo estranho de capuzes deixou no bar: uma chave de ferro escuro com um polvo gravado no cabo. A noite avançou: são 5h da manhã.",null,"chave-polvo",{silent:true});
 }
 if(st.hoodedSeen)addJournal("A figura encapuzada","Ao sair do bar com a chave, Luke viu uma figura encapuzada sair da farmácia e ir direto ao portão da casa abandonada, sumindo no escuro junto ao ferro. A inscrição no portão é o mesmo polvo gravado na chave.",null,"figura-encapuzada",{silent:true});
 if(st.hasDynamite)addItem("Dinamite","Um feixe de dinamite com pavio, tirado do baú da biblioteca da casa abandonada.","assets/items/dinamite.png?v=20261222p31",{silent:true});
 if(st.hasSmokeBomb)addItem("Bomba de fumaça","Uma esfera de metal pesada. Ao cair, levanta uma nuvem de fumaça — tempo comprado, não segurança.","assets/items/bomba_fumaca.png?v=20261222p31",{silent:true});
 if(st.drawingCollected&&!state.inventory.some(x=>x.name.startsWith("Desenho d")))
  addItem("Desenho da criança","O desenho macabro que uma criança da turma entregou à esposa: uma figura alta de cabeça de polvo e, ao lado, um olho dentro de um anel de cinco tentáculos.","assets/items/desenho_aluno.jpg?v=20261216p1",{silent:true});
}
function clockTextForRank(rank){
 return["BLACKMOOR · 1926 · 8 DA NOITE","BLACKMOOR · 1926 · 10 DA NOITE","BLACKMOOR · 1926 · 2H DA MANHÃ","BLACKMOOR · 1926 · 2H30 DA MANHÃ","BLACKMOOR · 1926 · 3H DA MANHÃ","BLACKMOOR · 1926 · 4H DA MANHÃ","BLACKMOOR · 1926 · 5H DA MANHÃ","BLACKMOOR · 1926 · 7H DA MANHÃ"][rank]||"BLACKMOOR · 1926 · 8 DA NOITE";
}
// Restaura o ato final salvo (fases estáveis). Save antigo sem o campo:
// deriva do que as flags provam — símbolo já usado no subsolo volta com
// inimigos caídos e portal colapsado; mulheres libertadas pelas flags.
function restoreFinalSnapshot(raw){
 const f=state.final,st=state.story;
 const bool5=v=>Array.isArray(v)?[0,1,2,3,4].map(i=>v[i]===true):[false,false,false,false,false];
 if(isPlainObject(raw)){
  if(["hidden","symbol","epilogue"].includes(raw.phase))f.phase=raw.phase;
  f.freed=bool5(raw.freed);f.gone=bool5(raw.gone);
  if(Array.isArray(raw.positions))f.positions=[0,1,2,3,4].map(i=>{
   const p=raw.positions[i];
   return isPlainObject(p)&&Number.isFinite(p.x)&&Number.isFinite(p.y)?{x:p.x,y:p.y,moving:false,dir:"west",seated:p.seated===true,seatAt:0}:null});
  if(["ritual","falling","down"].includes(raw.enemies))f.enemies=raw.enemies==="falling"?"down":raw.enemies;
  if(["open","collapsed"].includes(raw.portal))f.portal=raw.portal;
  f.meeting=raw.meeting===true;f.helenaFollow=raw.helenaFollow===true;
  f.dawn=Math.max(0,Math.min(1,finiteOr(raw.dawn,0)));
  f.ending=["A","B","C","D"].includes(raw.ending)?raw.ending:null;
  f.cityTaken=raw.cityTaken===true;f.cityVision=f.cityTaken?1:0;
  f.locked=f.phase==="epilogue";
 }
 for(let i=0;i<5;i++)if(st["freedWoman"+(i+1)])f.freed[i]=true;
 if(st.symbolUsed&&state.room==="basement"&&!st.endingDone&&f.phase==="hidden"){
  f.phase="symbol";f.enemies="down";f.portal="collapsed";
 }
 if(f.freed[0]&&f.phase==="symbol")f.helenaFollow=true;
}
function load(){
 try{
  const raw=localStorage.getItem("osussurro-save");if(!raw)return false;
  const d=JSON.parse(raw);
  if(!isPlainObject(d)||!isPlainObject(d.story))return false;
  if(d.version!==undefined&&![1,2,SAVE_VERSION].includes(d.version))return false;
  state.dialogue=null;state.dialogueQueue=[];state.dialogueOnClose=null;state.pendingSequences=[];
  state.cutscene=null;state.cutsceneQueue=[];state.panel=null;state.final=freshFinal();
  state.pendingObject=null;state.pendingRoom=null;state.pendingRoomTarget=null;
  state.pendingHooded=false;state.pendingHallucination=false;state.pendingSetPiece=null;
  state.pendingBedroomCutscene=false;state.hooded=null;state.setPiece=null;state.hallucinationEye=false;
  state.fade=0;state.fadeTarget=0;fadeGeneration++;
  $("dialogue").classList.add("hidden");$("panel").classList.add("hidden");
  state.room=typeof d.room==="string"&&rooms[d.room]?d.room:"living";
  state.story=sanitizeStory(d.story);
  state.journal=sanitizeJournal(d.journal);
  state.inventory=sanitizeInventory(d.inventory);
  state.objectFlags=sanitizeFlags(d.objectFlags);
  const entityFlags=isPlainObject(d.playerEntityFlags)?d.playerEntityFlags:{};
  for(const [k,v] of Object.entries(entityFlags))if(typeof v==="boolean")state.player.entity.flags[k]=v;
  Object.values(rooms).forEach(room=>room.objects.forEach(o=>{o.flags={...(OBJECT_DEFINITIONS[o.id]?.flags||{}),...(state.objectFlags[o.id]||{})}}));
  migrateStory(state.story,state.room);
  const safe=clampToWalkable(finiteOr(d.player?.x,480),finiteOr(d.player?.y,515));
  state.player.x=safe.x;state.player.y=safe.y;
  state.player.dir=["north","south","east","west"].includes(d.player?.dir)?d.player.dir:"south";
  state.player.path=[];state.player.moving=false;state.player.cutsceneMoving=false;state.player.idleTime=0;
  state.casual=!!(state.story.slept&&!state.story.dressed);
  state.startled=false;state.expression=null;state.wifeExpression=null;
  restoreFinalSnapshot(d.final);
  setClock(clockTextForRank(state.story.clockRank),true);
  setRoomLabel(state.room);
  state.started=state.journal.length>0;
  mergeEndingSeen();
  if(state.room==="basement"&&state.story.smokeUsed&&!state.story.endingDone){
   const cp=readCheckpoint("osussurro-basement-checkpoint");
   if(cp){applySnapshot(cp);state.started=true;save();return true}
   // Sem checkpoint (save antigo/corrompido): sintetiza o estado de
   // antes da fumaça em vez de prender o jogador no subsolo.
   state.story.smokeUsed=false;state.story.dynamitePlanted=true;state.story.hasSmokeBomb=true;
   state.story.freedWoman1=state.story.freedWoman2=state.story.freedWoman3=state.story.freedWoman4=state.story.freedWoman5=false;
   state.final=freshFinal();
   addItem("Bomba de fumaça","Uma esfera de metal pesada. Ao cair, levanta uma nuvem de fumaça — tempo comprado, não segurança.","assets/items/bomba_fumaca.png?v=20261222p31",{silent:true});
  }
  if(state.room==="basement"&&state.story.chestOpened&&!state.story.hasDynamite&&!state.story.dynamitePlanted&&!state.story.hasSmokeBomb&&!state.story.symbolDrawn&&!state.story.endingDone){
   // Baú aberto mas itens perdidos num save antigo: repõe, sem softlock.
   state.story.hasDynamite=true;state.story.hasSmokeBomb=true;
   addItem("Dinamite","Um feixe de dinamite com pavio, tirado do baú da biblioteca da casa abandonada.","assets/items/dinamite.png?v=20261222p31",{silent:true});
   addItem("Bomba de fumaça","Uma esfera de metal pesada. Ao cair, levanta uma nuvem de fumaça — tempo comprado, não segurança.","assets/items/bomba_fumaca.png?v=20261222p31",{silent:true});
  }
  if(state.story.endingDone){
   const rec=endingRecord();
   state.final.phase="epilogue";state.final.locked=true;state.final.dawn=1;state.final.ending=rec?.ending||null;
   state.final.cityTaken=!!rec?.cityTaken;state.final.cityVision=state.final.cityTaken?1:0;
   if(rec?.ending==="A"||rec?.ending==="B"||rec?.ending==="C"){
    state.final.freed=[true,true,true,true,true];
    state.final.meeting=true;state.final.cracks=0;
    const layout=SURVIVOR_MEETING[rec.ending]||SURVIVOR_MEETING.A;
    state.final.positions=layout.women.map((w,i)=>w?{x:w.x,y:w.y,moving:false,dir:"west",seated:i===4,seatAt:0}:null);
    state.final.gone=rec.ending==="B"?[false,true,true,true,true]:rec.ending==="C"?[true,false,false,false,false]:[false,false,false,false,false];
    state.final.meetingTargets={player:{...layout.player},women:layout.women.map(w=>w?{...w}:null)};
    if(state.room==="street2")$("location-label").textContent="BLACKMOOR · PERTO DO BAR";
   }
  }
  save(); // persiste a migração (versão/flags novas) já validada
  return true;
 }catch(e){console.warn("Save inválido; iniciando uma nova noite.",e);return false}
}
// Prévias removíveis (?preview=officers|pharmacist), só em memória: o save
// real nem é carregado, save() fica suprimido e o reset só reinicia a prévia.
function applyPreview(kind){
 state.preview=true;state.previewKind=kind;
 const st=state.story;
 st.leftHome=true;st.dressed=true;st.disappearanceSeen=true;st.blackLight=true;st.afterFaint=true;
 setStage("perception");
 if(kind==="officers"){
  st.policeTalked=true;state.room="police";state.player.x=560;state.player.y=505;
 }else if(kind==="street-hallucination"){
  // Prévia direta da rua tomada: Luke cruzando para a rua principal
  // (trecho 1) já às 5h, pós-encapuzado — a cutscene dispara ao abrir.
  st.hallucinationSeen=true;st.officersHeard=true;st.hasKey=true;st.hoodedSeen=true;
  state.room="street1";state.player.x=872;state.player.y=478;state.player.dir="west";
 }else if(kind.startsWith("ending-")){
  // Prévias dos finais, só em memória: A com símbolo pronto; B/C/D sem
  // símbolo, dinamite já plantada e fumaça ativa perto do desfecho.
  const letter=kind.slice(-1).toUpperCase();
  st.hallucinationSeen=true;st.officersHeard=true;st.hasKey=true;st.hoodedSeen=true;st.gateOpened=true;
  st.enteredGarden=true;st.enteredFinalHall=true;st.enteredLibrary=true;st.enteredBasement=true;st.pregnancyKnown=true;
  st.chestOpened=true;setStage("gate");
  state.room="basement";state.player.x=100;state.player.y=505;state.player.dir="east";
  state.final=freshFinal();
  if(letter==="A"){st.symbolDrawn=true;st.hasDynamite=true;st.hasSmokeBomb=true}
  else{
   st.symbolDrawn=false;st.dynamitePlanted=true;st.smokeUsed=true;
   state.final.phase="smoke";state.final.smokeDuration=34000;
   const freedN=letter==="B"?1:letter==="C"?4:2;
   for(let i=0;i<freedN;i++){state.final.freed[i]=true;state.story["freedWoman"+(i+1)]=true;
    state.final.positions[i]={x:i===0?330:WOMAN_X[i],y:512};if(i>0)state.final.gone[i]=true}
   state.final.helenaFollow=true;
   state.final.smokeEndsAt=performance.now()+(letter==="D"?12000:30000);
   if(letter==="D")state.final.smokeDuration=12000;
  }
 }else if(kind==="final-rooms"||kind==="basement"){
  // Prévia do ato final: jardim às 5h, com a chave e o símbolo, portão
  // já aberto; "basement" cai direto no subsolo, atrás da pilastra,
  // com dinamite e fumaça no bolso para ver o quadro vivo inteiro.
  st.hallucinationSeen=true;st.officersHeard=true;st.hasKey=true;st.hoodedSeen=true;st.gateOpened=true;st.symbolDrawn=true;
  st.enteredGarden=true;st.enteredFinalHall=true;st.enteredLibrary=true;st.pregnancyKnown=true;
  st.chestOpened=true;st.hasDynamite=true;st.hasSmokeBomb=true;
  setStage("gate");
  if(kind==="basement"){state.room="basement";state.player.x=100;state.player.y=505;state.player.dir="east"}
  else{state.room="garden";state.player.x=120;state.player.y=500}
 }else if(kind==="hallucination"){
  // Prévia das alucinações a partir das 4h, na porta do bar: entrar no
  // bar dispara a visão dele antes do confronto (uma vez); confrontar o
  // dono rende a chave (5h), sair mostra o encapuzado, e voltar à rua
  // principal dispara a rua tomada. Delegacia/cozinha forçadas;
  // pensão/farmácia seguem limpas.
  st.hallucinationSeen=true;st.officersHeard=true;
  state.room="street2";state.player.x=128;state.player.y=508;
 }else{
  st.pharmacistTalkedBeforeFaint=true;st.pharmacistTalked230=true;
  state.room="chemist";state.player.x=480;state.player.y=505;
 }
 setRoomLabel(state.room);
 setClock(kind==="street-hallucination"||kind==="final-rooms"||kind==="basement"||kind.startsWith("ending-")?"BLACKMOOR · 1926 · 5H DA MANHÃ":"BLACKMOOR · 1926 · 4H DA MANHÃ",true);
 setTimeout(()=>showToast(kind==="officers"?"PRÉVIA · DELEGACIA ÀS 4H · NÃO SALVA":kind==="hallucination"?"PRÉVIA · ENTRE NO BAR · NÃO SALVA":kind==="street-hallucination"?"PRÉVIA · RUA PRINCIPAL ÀS 5H · NÃO SALVA":kind==="final-rooms"?"PRÉVIA · CASA ABANDONADA ÀS 5H · NÃO SALVA":kind==="basement"?"PRÉVIA · SUBSOLO DO RITUAL · NÃO SALVA":kind.startsWith("ending-")?"PRÉVIA · FINAL "+kind.slice(-1).toUpperCase()+" · NÃO SALVA":"PRÉVIA · FARMÁCIA ÀS 4H · NÃO SALVA"),600);
}
// Recomeça a noite sem recarregar a página: zera história, flags, caderno,
// inventário e estados transitórios (startled, pendências, diálogo).
// Em prévia, só a memória é zerada e a prévia reaplicada — o save real
// não é apagado nem sobrescrito.
function resetPrologue(opts={}){
 const wasPreview=state.preview,previewKind=state.previewKind;
 state.dialogueOnClose=null;state.dialogue=null;state.dialogueQueue=[];state.pendingSequences=[];state.pendingToast=null;
 state.cutscene=null;state.cutsceneQueue=[];state.final=freshFinal();fadeGeneration++;state.hooded=null;state.pendingHooded=false;state.pendingHallucination=false;state.hallucinationEye=false;state.setPiece=null;state.pendingSetPiece=null;state.halNextRollAt={};state.traceReveal=null;state.symbolsRevealed=false;state.symbolsAlpha=0;state.batonLit=false;state.pendingBedroomCutscene=false;state.casual=false;state.startled=false;state.expression=null;state.wifeExpression=null;state.fade=0;state.fadeTarget=0;
 state.preview=false;state.previewKind=null;
 state.wifeAnim={x:480,y:512,dir:"south",mode:"idle",t:0,tx:480,ty:512,frame:0,frameT:0};
 $("dialogue").classList.add("hidden");$("dialogue-image").classList.add("hidden");closePanel();
 state.room="living";state.husband={x:532,y:478,dir:1,frame:0,frameT:0,pause:0,idleT:0};
 const p=state.player;p.x=420;p.y=515;p.dir="south";p.moving=false;p.cutsceneMoving=false;p.path=[];p.animFrame=0;p.animElapsed=0;p.idleTime=0;
 p.entity.flags={controlled:true,arrivedHome:false,slept:false,wifeGone:false,heardNoise:false,enteredBedroom:false};
 state.journal=[];state.inventory=[];state.story=freshStory();state.objectFlags={};state.started=false;state.pendingObject=null;state.pendingRoom=null;state.pendingRoomTarget=null;
 Object.values(rooms).forEach(room=>room.objects.forEach(o=>{o.flags={...(OBJECT_DEFINITIONS[o.id]?.flags||{})}}));
 setRoomLabel("living");
 setClock("BLACKMOOR · 1926 · 8 DA NOITE",true);$("chapter-card").classList.add("hidden");
 if(wasPreview){
  applyPreview(previewKind);
  openRoomWithFade(state.room);
  showToast("PRÉVIA REINICIADA · SAVE REAL INTACTO");
  return;
 }
 try{
  localStorage.removeItem("osussurro-save");
  localStorage.removeItem("osussurro-gate-checkpoint");
  localStorage.removeItem("osussurro-basement-checkpoint");
 }catch(e){console.warn("Não foi possível apagar o save:",e)}
 mergeEndingSeen(); // finais já vistos sobrevivem ao recomeço (registro p/ sequência)
 clearTimeout(state.toastTimer);$("toast").classList.remove("visible");
 openRoomWithFade("living");
 if(!opts.fresh)showToast("A NOITE RECOMEÇOU");
 startPrologue();
}
function startPrologue(){
 if(state.story.stage!=="arrival"||state.journal.length)return;
 sequence([
  ["NARRAÇÃO","Blackmoor, interior da Inglaterra. 1926. Uma noite seca e fria."],
  ["DETETIVE","Finalmente em casa."],
  ["DETETIVE","A luz está acesa. Ela ainda deve estar acordada."]
 ],()=>{state.started=true;showToast("EXPLORE A SALA E CONVERSE COM HELENA");addJournal("Blackmoor, 1926","Luke White voltou para casa depois de mais um dia de trabalho. A luz da sala estava acesa; Helena ainda estava acordada.",null,"blackmoor-1926")});
}
// Pendências de entrada (alucinação, encapuzado, cutscene do quarto) e
// abertura da cena — roda depois de carregar ou começar, nunca no menu.
function afterEnterGame(){
 if(state.story.afterFaint&&!state.story.hallucinationSeen&&(state.room==="street1"||state.room==="street2"))state.pendingHallucination=true;
 if(state.room==="bedroom"&&state.story.blackLight&&state.story.disappearanceSeen&&!state.story.afterFaint&&!state.preview)state.pendingBedroomCutscene=true;
 if(state.story.hasKey&&!state.story.hoodedSeen&&state.room==="street2")state.pendingHooded=true;
 if(!state.pendingHooded&&setPieceDue(state.room))state.pendingSetPiece=state.room;
 else if(!state.preview&&!state.pendingHooded&&rollHallucination(state.room))state.pendingSetPiece=state.room;
 if(!state.journal.length&&!state.preview)startPrologue();
 setRoomLabel(state.room);
 openRoomWithFade(state.room);
}
// ---- Menu principal (Rafael, 2026-12-23) ----
// Título "O SUSSURRO" sobre o detetive à escrivaninha mexendo nos papéis.
// Ouvir o sussurro = noite nova (confirma se já há save); Carregar =
// progresso salvo, com relógio/cômodo/data; Sair = fecha a aba se o
// navegador deixar, senão orienta. No menu, save() fica suprimido:
// fechar a aba aqui nunca sobrescreve a noite salva.
function refreshMainMenu(){
 const d=peekSave();
 const loadBtn=$("menu-load");
 loadBtn.disabled=!d;
 $("menu-save-info").textContent=saveInfoText(d);
 $("menu-confirm").classList.add("hidden");
}
function showMainMenu(){
 state.atMenu=true;closePanel();
 refreshMainMenu();
 $("main-menu").classList.remove("hidden");
}
function hideMainMenu(){
 clearEndingWhisper();
 noteActivity();
 state.atMenu=false;
 $("main-menu").classList.add("hidden");
 $("menu-message").textContent="";
}
function startNewGame(){
 hideMainMenu();
 resetPrologue({fresh:true}); // apaga save/checkpoints e abre a noite
}
function loadGameFromMenu(){
 if(!peekSave()){refreshMainMenu();return}
 state.atMenu=false;
 if(load()){hideMainMenu();afterEnterGame();showToast("NOITE CARREGADA")}
 else{showMainMenu();$("menu-message").textContent="O SAVE NÃO PÔDE SER LIDO NESTE APARELHO."}
}
function returnToMainMenu(){
 if(state.preview)return;
 if(["smoke","paralyzed","light"].includes(state.final.phase)){
  // Sair no meio da fumaça: o timer morre aqui e o Carregar volta ao
  // checkpoint do subsolo — nenhum final dispara atrás do menu.
  state.final=freshFinal();state.cutscene=null;state.cutsceneQueue=[];
  state.dialogue=null;state.dialogueQueue=[];state.pendingSequences=[];
  $("dialogue").classList.add("hidden");
  closePanel();showMainMenu();
  $("menu-message").textContent="A FUMAÇA SE PERDEU. CARREGUE PARA VOLTAR AO SUBSOLO.";
  return;
 }
 save();closePanel();showMainMenu();
}
// Inatividade (Rafael, 2026-12-23): 2 minutos sem interação ou em
// segundo plano e o jogo volta ao menu principal — abrir uma vez não
// pula o menu para sempre. O save estável fica no Carregar; o estado
// transitório não salvo (cena/diálogo/fumaça no meio) se perde, e o
// menu nunca grava por cima do save. Prévias são isentas.
const INACTIVITY_LIMIT_MS=2*60*1000;
let lastActivityAt=Date.now();
function noteActivity(){lastActivityAt=Date.now()}
function expireToMainMenu(){
 if(state.preview||state.atMenu)return false;
 // Cena única/diálogo em andamento não é apagada pela inatividade:
 // expira depois que ela termina (closeDialogue/fim de cutscene
 // zeram o relógio, então o jogador lê antes de cair no menu).
 if(state.cutscene||state.dialogue)return false;
 save(); // estado estável gravado antes de sair: sem replay de marcos
 state.final=freshFinal();
 state.dialogue=null;state.dialogueQueue=[];state.dialogueOnClose=null;state.pendingSequences=[];
 state.cutscene=null;state.cutsceneQueue=[];state.pendingObject=null;state.pendingRoom=null;state.pendingRoomTarget=null;
 state.pendingHooded=false;state.pendingHallucination=false;state.pendingSetPiece=null;state.pendingBedroomCutscene=false;
 state.hooded=null;state.setPiece=null;state.hallucinationEye=false;state.fade=0;state.fadeTarget=0;fadeGeneration++;
 stopPlayer();
 $("dialogue").classList.add("hidden");$("dialogue-image").classList.add("hidden");
 showMainMenu();
 $("menu-message").textContent=peekSave()?"A NOITE FICOU EM SILÊNCIO POR 2 MINUTOS. CARREGUE PARA CONTINUAR.":"A NOITE FICOU EM SILÊNCIO POR 2 MINUTOS.";
 noteActivity();
 return true;
}
function checkInactivity(now){
 if(state.preview||state.atMenu||state.cutscene||state.dialogue)return false;
 if((now===undefined?Date.now():now)-lastActivityAt>=INACTIVITY_LIMIT_MS)return expireToMainMenu();
 return false;
}
setInterval(()=>checkInactivity(),1000);
document.addEventListener("pointerdown",noteActivity,true);
document.addEventListener("keydown",noteActivity,true);
$("menu-new").addEventListener("click",()=>{
 if(peekSave()){$("menu-confirm").classList.remove("hidden");$("menu-message").textContent=""}
 else startNewGame();
});
$("menu-confirm-yes").addEventListener("click",startNewGame);
$("menu-confirm-no").addEventListener("click",()=>$("menu-confirm").classList.add("hidden"));
$("menu-load").addEventListener("click",loadGameFromMenu);
$("menu-exit").addEventListener("click",()=>{
 // Navegador não deixa fechar aba que ele não abriu: tenta, e se
 // continuar aqui, orienta sem apagar nada.
 try{window.close()}catch(e){}
 setTimeout(()=>{$("menu-message").textContent="FECHE A ABA PARA SAIR — A NOITE FICA SALVA NESTE APARELHO."},350);
});
fitScreen();
// Em prévia o save real nem é carregado: a sessão é só em memória e
// save()/reset não tocam no progresso salvo. Fora de prévia, o jogo
// abre no menu principal — nada carrega nem salva antes da escolha.
const previewParam=new URLSearchParams(location.search).get("preview");
if(["officers","pharmacist","hallucination","street-hallucination","final-rooms","basement","ending-a","ending-b","ending-c","ending-d"].includes(previewParam)){applyPreview(previewParam);afterEnterGame()}
else showMainMenu();
canvas.addEventListener("pointerdown",e=>{
 if(state.atMenu||state.panel||state.dialogue||state.cutscene||state.fade>0.05||state.final.locked)return;
 const r=canvas.getBoundingClientRect();let x=(e.clientX-r.left)/r.width*VIEW_W-VIEW_OFF;const y=(e.clientY-r.top)/r.height*H;
 x=Math.max(-VIEW_OFF,Math.min(W+VIEW_OFF,x));
 const room=rooms[state.room];
 // Objetos primeiro: tocar na mesa de jantar (que fica na frente da
 // porta do corredor) janta, não troca de cômodo. Portas de passagem
 // sem handler próprio são o portal, tratado logo abaixo.
 const o=nearestObject(x,y);
 if(o&&(OBJECT_EVENT_BY_ID[o.id]||o.triggers?.onInteract)){
  const target=approachPoint(o);
  if(!target){moveTo(x,y);return;}
  if(Math.hypot(state.player.x-target.x,state.player.y-target.y)<34){stopPlayer();interact(o)}
  else moveTo(target.x,target.y,o);
  return;
 }
 // Tocar na porta desenhada manda o detetive caminhar até a porta
 // (não até o ponto tocado); a troca só acontece quando ele chega.
 const portal=portalAt(x,y);
 if(portal){ensureRoomAssets(portal.to);moveTo(portal.doorX,portal.doorY,null,portal.to);return}
 if(y>=room.walk.y-4)moveTo(x,y);
});
canvas.addEventListener("contextmenu",e=>e.preventDefault());
let hiddenAt=0;
document.addEventListener("visibilitychange",()=>{
 if(document.hidden){hiddenAt=Date.now();save()}
 else{
  // Segundo plano não consome a fumaça: o prazo anda junto.
  if(hiddenAt&&state.final.phase==="smoke")state.final.smokeEndsAt+=Date.now()-hiddenAt;
  hiddenAt=0;checkInactivity();
 }
});
window.addEventListener("pagehide",save);
window.addEventListener("keydown",e=>{if(e.key==="Escape"){if(state.panel)closePanel();else if(state.dialogue)closeDialogue()}});
// Gancho de teste (?test=1): expõe o sistema de alucinações para o
// harness headless conferir chances, santuários e caderno intacto.
if(new URLSearchParams(location.search).get("test")==="1")window.__osussurroTest={state,rollHallucination,hallucinationChance,startSetPiece,changeRoom,ILLUSION_SPOTS,HAL_CHANCE,fiveAmSetPieceDue,setPieceDue,isFiveAm,streetVisionLayout,hoodedScene,updateCutscene,closeDialogue,resetPrologue,startDinner,startNight,investigateNoise,bedroomBlackLightCutscene,talkBarOwner,transitionRoom,renderFrame,sequence,save,load,interact,rooms,walkable,findPath,drawBasementTableau,cultistFrame,monsterFrame,plantDynamite,useNotebookSymbol,throwSmokeBomb,freeWoman,completeFreeWoman,updateFinal,updatePlayer,endingB,endingC,endingD,endingAExit,returnToGate,setupPharmacyMeeting,pharmacyMeetingLines,gateCollapseSteps,SURVIVOR_GARDEN,SURVIVOR_GATE,SURVIVOR_MEETING,SURVIVOR_POSES,survivorDepthScale,finishEpilogue,stepGroupToGate,stepGroupArrival,stepCollapse,drawFallSequence,COLLAPSE_BG,CULTIST_FALL,MONSTER_FALL,drawBasementHairlineCracks,freedCount,inspectBasementStairs,inspectRitualChains,openPanel,startEndingCSequence,drawFinalEffects,lightFuse,drawStreetVision,drawCityTaken,CITY_TAKEN_LAYOUT,stepCityVisionGrow,stepLukeRunCityStreet,peekSave,saveInfoText,showMainMenu,startNewGame,loadGameFromMenu,returnToMainMenu,refreshMainMenu,checkInactivity,expireToMainMenu,noteActivity,INACTIVITY_LIMIT_MS,getLastActivityAt:()=>lastActivityAt,setLastActivityAt:v=>{lastActivityAt=v},fitScreen,getView:()=>({VIEW_W,VIEW_OFF}),portalAt,moveTo,approachPoint,nearestObject,talkAttendant,overhearOfficers,talkHusband,inspectNamesList,inspectRitualCircle,inspectRitualChains,pharmacyMeetingLines,saveBasementCheckpoint,applySnapshot,inspectMembersRegister,inspectGestationRegister,barConfrontation,throwSmokeBomb,completeFreeWoman,freeWoman};
requestAnimationFrame(render);
})();