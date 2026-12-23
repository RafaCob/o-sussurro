/* ============================================================================
   O SUSSURRO — Estado da história, cômodos, portais e objetos interativos
   ----------------------------------------------------------------------------
   freshStory/state são a fonte única de verdade. rooms guarda nome, faixa caminhável, colisores e hotspots; coordenadas são dos pés do Luke.

   ORDEM DE CARGA: este arquivo é um script clássico (sem módulos) e depende
   dos anteriores na ordem numerada do index.html. Não reordenar sem testar:
   const/let de topo são compartilhados entre os arquivos na ordem de carga.
   Mapa completo de manutenção: README.md.
   ============================================================================ */
"use strict";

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
 player:{x:420,y:515,speed:CONFIG.playerSpeed,dir:"south",moving:false,cutsceneMoving:false,path:[],animFrame:0,animElapsed:0,idleTime:0},
 panel:null,dialogue:null,dialogueQueue:[],dialogueOnClose:null,pendingSequences:[],pendingToast:null,
 journal:[],inventory:[],story:freshStory(),toastTimer:0,lastTime:0,
 pendingObject:null,pendingRoom:null,pendingRoomTarget:null,objectFlags:{},started:false,preview:false,previewKind:null,startled:false,atMenu:false
};

// Estado transitório do ato final (não vai para o save durante a fumaça):
// fase da cena, mulheres libertadas e suas posições, inimigos, portal,
// fumaça/luz/rachaduras/amanhecer para o desenho.
function freshFinal(){return{phase:"hidden",freed:[false,false,false,false,false],positions:[null,null,null,null,null],gone:[false,false,false,false,false],freeing:null,smokeEndsAt:0,smokeDuration:CONFIG.smokeDurationMs,enemies:"ritual",portal:"open",light:0,cracks:0,dawn:0,shake:0,tremor:0,dust:0,enemyFallStart:0,flash:0,fleeArmed:false,circleSmokeArmed:false,endingCStarted:false,ending:null,cityTaken:false,cityVision:0,locked:false,collapse:0,meeting:false,meetingTargets:null,helenaFollow:false,helenaMoving:false,fuseLit:false}}
state.final=freshFinal();
state.player.entity={id:"detective",kind:"character",properties:{role:"protagonist",age:32,occupation:"detetive particular",movement:"tap-to-walk",collisionAnchor:"feet"},flags:{controlled:true,arrivedHome:false,slept:false,wifeGone:false,heardNoise:false,enteredBedroom:false}};


/* --------------------------------------------------------------------------
   CÔMODOS: geometria, colisores e hotspots (coordenadas 960×540)
   -------------------------------------------------------------------------- */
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

/* --------------------------------------------------------------------------
   PORTAIS: área de ativação = abertura visual da porta
   -------------------------------------------------------------------------- */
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
