(() => {
"use strict";

const canvas=document.getElementById("game-canvas");
const ctx=canvas.getContext("2d");
const W=960,H=540,CELL=12,GRID_X0=-132,GRID_W=102,GRID_H=45;
// Tela cheia em celular deitado: o jogo lógico continua 960×540 (16:9), mas o canvas
// alarga até a proporção do aparelho (até ~20:9) e o fundo cobre a largura extra;
// o cenário jogável fica centralizado com uma margem de cada lado.
let VIEW_W=960,VIEW_OFF=0;
function fitScreen(){
 const landscape=innerWidth>=innerHeight;
 const aspect=landscape?innerWidth/Math.max(1,innerHeight):16/9;
 VIEW_W=landscape?Math.min(1200,Math.round(540*aspect)):960;
 VIEW_OFF=(VIEW_W-W)/2;
 const c=$("game-canvas");if(c&&c.width!==VIEW_W)c.width=VIEW_W;
 document.documentElement.style.setProperty("--ga",(VIEW_W/H).toFixed(4));
}
addEventListener("resize",fitScreen);addEventListener("orientationchange",()=>setTimeout(fitScreen,300));
const $=id=>document.getElementById(id);

const freshStory=()=>({
 stage:"arrival",wifeMet:false,dinnerDone:false,slept:false,soundChecked:false,
 disappearanceSeen:false,windowChecked:false,traceChecked:false,symbolChecked:false,
 drawingSeen:false,drawingCollected:false,dressed:false,policeTalked:false,blackLight:false,afterFaint:false,officersHeard:false,husbandTalked:false,ownerTalked:false,barOwnerTalked:false,girl1Talked:false,girl2Talked:false,pharmacistTalked230:false,pharmacistTalked3h:false,pharmacistMetLate:false,symbolDrawn:false,tracesStreet1:false,tracesStreet2:false,tracesBar:false,tracesHome:false,hallucinationSeen:false,barConfronted:false,hasKey:false,hoodedSeen:false,gateOpened:false,
 photos:{summer:false,wedding:false,school:false,factory:false},portrait:false,fireplace:false,clock:false,letter:false
});
const state={
 room:"living",
 player:{x:420,y:515,speed:112,dir:"south",moving:false,path:[],animFrame:0,animElapsed:0,idleTime:0},
 panel:null,dialogue:null,dialogueQueue:[],dialogueOnClose:null,
 journal:[],inventory:[],story:freshStory(),toastTimer:0,lastTime:0,
 pendingObject:null,pendingRoom:null,objectFlags:{},started:false
};

state.player.entity={id:"detective",kind:"character",properties:{role:"protagonist",age:32,occupation:"detetive particular",movement:"tap-to-walk",collisionAnchor:"feet"},flags:{controlled:true,arrivedHome:false,slept:false,wifeGone:false,heardNoise:false,enteredBedroom:false}};

const rooms={
living:{name:"A CASA · SALA DE ESTAR",walk:{x:0,y:472,w:960,h:68},walkablePolygon:[{x:0,y:472},{x:960,y:472},{x:960,y:540},{x:0,y:540}],colliders:[
{id:"armchair_footprint",ownerId:"living_armchair",type:"furniture",x:37,y:450,w:105,h:50,blocksMovement:true},
{id:"fireplace_footprint",ownerId:"fire",type:"environment",x:225,y:450,w:215,h:38,blocksMovement:true},
{id:"dining_table_footprint",ownerId:"dinner",type:"furniture",x:665,y:470,w:16,h:35,blocksMovement:true},
{id:"dining_table_far_leg",ownerId:"dinner",type:"furniture",x:875,y:470,w:16,h:35,blocksMovement:true},
{id:"bookcase_footprint",ownerId:"bookcase",type:"furniture",x:470,y:450,w:125,h:38,blocksMovement:true}
],objects:[
{id:"wife",type:"character",x:480,y:497,r:34,label:"Sua esposa",hitRadius:72,hintX:480,hintY:512,approach:{mode:"nearest_walkable",radius:76}},
{id:"fire",type:"environment",x:332,y:385,r:42,label:"Lareira",hitRadius:66,hintX:332,hintY:425,approach:{mode:"floor_front",radius:80}},
{id:"portrait",type:"wall_object",x:156,y:189,r:38,label:"Retrato na parede",hitRadius:64,hintX:156,hintY:425,approach:{mode:"floor_front",radius:90}},
{id:"photoSummer",type:"wall_object",x:672,y:189,r:42,label:"Quadro da costa",hitRadius:66,hintX:672,hintY:425,approach:{mode:"floor_front",radius:90}},
{id:"photoFactory",type:"wall_object",x:420,y:210,r:34,label:"Fotografia da fábrica",hitRadius:60,hintX:420,hintY:425,approach:{mode:"floor_front",radius:90}},
{id:"clock",type:"wall_object",x:332,y:345,r:32,label:"Relógio sobre a lareira",hitRadius:62,hintX:332,hintY:425,approach:{mode:"floor_front",radius:75}},
{id:"schoolwork",type:"surface_object",x:495,y:300,r:35,label:"Livros e papéis da escola",hitRadius:66,hintX:495,hintY:485,approach:{mode:"floor_front",radius:80}},
{id:"letter",type:"surface_object",x:570,y:300,r:24,label:"Bilhete sobre o aparador",hitRadius:54,hintX:570,hintY:485,approach:{mode:"floor_front",radius:80}},
{id:"drawing",type:"surface_object",x:670,y:400,r:26,label:"Desenho do aluno",hitRadius:58,hintX:670,hintY:495,approach:{mode:"floor_front",radius:85}},
{id:"dinner",type:"furniture",x:695,y:435,r:58,label:"Mesa de jantar",hitRadius:76,touchX:695,touchY:475,touchRadius:45,hintX:695,hintY:520,approach:{mode:"nearest_walkable",radius:135}},
{id:"bookcase",type:"furniture",x:532,y:380,r:42,label:"Cristaleira",hitRadius:68,hintX:532,hintY:425,approach:{mode:"floor_front",radius:100}},
{id:"frontDoor",type:"door",x:35,y:380,touchX:60,touchY:490,touchRect:{x:-30,y:280,w:130,h:225},r:48,label:"Porta de saída da casa",hitRadius:76,hintX:60,hintY:490,approach:{mode:"nearest_walkable",radius:40}},
{id:"hallDoor",type:"door",x:945,y:455,touchX:940,touchY:490,r:48,label:"Passagem para o corredor",hitRadius:72,hintX:920,hintY:490,approach:{mode:"nearest_walkable",radius:70}}
]},
hall:{name:"A CASA · CORREDOR",walk:{x:20,y:500,w:920,h:40},walkablePolygon:[{x:20,y:500},{x:940,y:500},{x:940,y:540},{x:20,y:540}],colliders:[],objects:[
{id:"livingDoor",type:"door",x:132,y:380,touchX:132,touchY:485,r:48,label:"Porta da sala de estar",hitRadius:76,hintX:132,hintY:485,approach:{mode:"nearest_walkable",radius:35}},
{id:"noise",type:"clue",x:480,y:345,r:48,label:"Porta da frente · investigar o ruído",hitRadius:78,hintX:480,hintY:475,approach:{mode:"floor_front",radius:90}},
{id:"bedroomDoor",type:"door",x:828,y:380,touchX:828,touchY:485,r:48,label:"Porta do quarto do casal",hitRadius:76,hintX:828,hintY:485,approach:{mode:"nearest_walkable",radius:35}}]},
bedroom:{name:"A CASA · QUARTO DO CASAL",walk:{x:0,y:472,w:960,h:68},walkablePolygon:[{x:0,y:472},{x:960,y:472},{x:960,y:540},{x:0,y:540}],colliders:[
{id:"dresser_collision",ownerId:"dresser",type:"furniture",x:125,y:450,w:200,h:62,blocksMovement:true},
{id:"bed_collision",ownerId:"bed",type:"furniture",x:368,y:455,w:255,h:44,blocksMovement:true},
{id:"bedside_collision",ownerId:"bedsideTable",type:"furniture",x:635,y:450,w:180,h:62,blocksMovement:true},
{id:"wardrobe_collision",ownerId:"wardrobe",type:"furniture",x:845,y:450,w:95,h:62,blocksMovement:true}
],objects:[
{id:"bed",type:"furniture",x:495,y:405,r:78,label:"Cama do casal",hitRadius:96,touchX:495,touchY:475,touchRadius:75,hintX:495,hintY:505,approach:{mode:"nearest_walkable",radius:110}},
{id:"window",type:"wall_object",x:770,y:216,r:50,label:"Janela",hitRadius:84,hintX:770,hintY:475,approach:{mode:"floor_front",radius:80}},
{id:"trace",type:"floor_clue",x:815,y:455,r:38,label:"Água no assoalho",hitRadius:86,touchX:815,touchY:500,touchRadius:45,hintX:815,hintY:500,approach:{mode:"nearest_walkable",radius:58}},
{id:"symbol",type:"wall_object",x:770,y:398,r:40,label:"Símbolo na parede",hitRadius:84,touchX:770,touchY:398,touchRadius:44,hintX:770,hintY:490,approach:{mode:"floor_front",radius:85}},
{id:"bedroomPainting",type:"wall_object",x:222,y:230,r:38,label:"Quadro da costa",hitRadius:66,touchRadius:30,hintX:222,hintY:475,approach:{mode:"floor_front",radius:90}},
{id:"dresser",type:"furniture",x:225,y:405,r:48,label:"Escrivaninha",hitRadius:76,hintX:225,hintY:475,approach:{mode:"floor_front",radius:70}},
{id:"bedsideTable",type:"furniture",x:750,y:405,r:34,label:"Criado-mudo e livros",hitRadius:70,hintX:750,hintY:475,approach:{mode:"floor_front",radius:65}},
{id:"uvBedroom",type:"clue",x:640,y:500,touchX:640,touchY:500,touchRect:{x:605,y:465,w:70,h:70},r:26,label:"Luz negra no quarto",hitRadius:60,touchRadius:40,hintX:640,hintY:500,approach:{mode:"nearest_walkable",radius:55}},
{id:"wardrobe",type:"furniture",x:892,y:400,r:42,label:"Guarda-roupa",hitRadius:72,touchX:892,touchY:490,touchRadius:55,touchRect:{x:838,y:300,w:112,h:212},hintX:892,hintY:490,approach:{mode:"floor_front",radius:70}},
{id:"bedroomHall",type:"door",x:35,y:350,touchX:75,touchY:485,r:42,label:"Porta para o corredor",hitRadius:78,hintX:75,hintY:485,approach:{mode:"nearest_walkable",radius:35}}
]},
street1:{name:"BLACKMOOR · A RUA",walk:{x:0,y:456,w:960,h:38},walkablePolygon:[{x:0,y:460},{x:960,y:460},{x:960,y:490},{x:0,y:490}],colliders:[],objects:[
{id:"policeDoor",type:"place",x:368,y:400,touchX:368,touchY:478,touchRect:{x:333,y:360,w:70,h:115},r:40,label:"Delegacia",hitRadius:70,touchRadius:42,hintX:368,hintY:478,approach:{mode:"nearest_walkable",radius:40}},
{id:"lodgingsDoor",type:"place",x:605,y:405,touchX:605,touchY:478,touchRect:{x:570,y:360,w:70,h:115},r:40,label:"Last Light Lodgings",hitRadius:70,touchRadius:42,hintX:605,hintY:478,approach:{mode:"nearest_walkable",radius:40}},
{id:"uvStreet1",type:"clue",x:700,y:472,touchX:700,touchY:472,touchRect:{x:665,y:437,w:70,h:70},r:26,label:"Rastros na calçada",hitRadius:60,touchRadius:40,hintX:700,hintY:472,approach:{mode:"nearest_walkable",radius:45}},
{id:"husband",type:"character",x:486,y:478,touchX:486,touchY:478,touchRect:{x:462,y:372,w:48,h:110},r:36,label:"Marido da pensão",hitRadius:64,touchRadius:40,hintX:486,hintY:478,approach:{mode:"nearest_walkable",radius:52}}
]},
street2:{name:"BLACKMOOR · A RUA, MAIS ESCURA",walk:{x:0,y:490,w:960,h:34},walkablePolygon:[{x:0,y:494},{x:960,y:494},{x:960,y:520},{x:0,y:520}],colliders:[],objects:[
{id:"barDoor",type:"place",x:128,y:405,touchX:128,touchY:508,touchRect:{x:93,y:360,w:70,h:115},r:40,label:"The Anchor",hitRadius:70,touchRadius:42,hintX:128,hintY:508,approach:{mode:"nearest_walkable",radius:40}},
{id:"chemistDoor",type:"place",x:790,y:410,touchX:790,touchY:508,touchRect:{x:755,y:360,w:70,h:115},r:40,label:"Farmácia",hitRadius:70,touchRadius:42,hintX:790,hintY:508,approach:{mode:"nearest_walkable",radius:40}},
{id:"uvStreet2",type:"clue",x:430,y:505,touchX:430,touchY:505,touchRect:{x:395,y:470,w:70,h:70},r:26,label:"Rastros na rua escura",hitRadius:60,touchRadius:40,hintX:430,hintY:505,approach:{mode:"nearest_walkable",radius:45}},
{id:"ironGate",type:"place",x:945,y:420,touchX:940,touchY:508,touchRect:{x:900,y:380,w:65,h:95},r:38,label:"Portão de ferro",hitRadius:66,touchRadius:40,hintX:940,hintY:508,approach:{mode:"nearest_walkable",radius:40}}
]},
police:{name:"BLACKMOOR · DELEGACIA",walk:{x:0,y:478,w:960,h:47},walkablePolygon:[{x:0,y:478},{x:960,y:478},{x:960,y:525},{x:0,y:525}],colliders:[
{id:"counter_footprint",ownerId:"attendant",type:"furniture",x:430,y:445,w:650,h:20,blocksMovement:true},
{id:"bench_footprint",ownerId:"bench",type:"furniture",x:70,y:452,w:235,h:12,blocksMovement:true}
],objects:[
{id:"attendant",type:"character",x:755,y:330,touchX:755,touchY:300,touchRect:{x:690,y:240,w:130,h:107},r:44,label:"Atendente da noite",hitRadius:76,touchRadius:60,hintX:755,hintY:500,approach:{mode:"floor_front",radius:70}},
{id:"baton",type:"clue",x:625,y:322,touchX:625,touchY:322,touchRect:{x:580,y:295,w:90,h:52},r:26,label:"Bastão sobre o balcão",hitRadius:60,touchRadius:40,hintX:625,hintY:500,approach:{mode:"floor_front",radius:70}},
{id:"notices",type:"wall_object",x:540,y:205,touchX:540,touchY:205,touchRect:{x:425,y:140,w:230,h:135},r:40,label:"Quadro de avisos",hitRadius:70,touchRadius:50,hintX:540,hintY:500,approach:{mode:"floor_front",radius:80}},
{id:"officers",type:"character",x:315,y:380,touchX:315,touchY:380,touchRect:{x:195,y:255,w:245,h:250},r:60,label:"Dois policiais conversando",hitRadius:90,touchRadius:70,hintX:315,hintY:505,approach:{mode:"floor_front",radius:85}},
{id:"bench",type:"furniture",x:185,y:400,touchX:185,touchY:400,touchRect:{x:65,y:330,w:245,h:135},r:40,label:"Banco da recepção",hitRadius:70,touchRadius:50,hintX:185,hintY:505,approach:{mode:"floor_front",radius:70}}
]},
lodgings:{name:"BLACKMOOR · LAST LIGHT LODGINGS",walk:{x:0,y:478,w:960,h:47},walkablePolygon:[{x:0,y:478},{x:960,y:478},{x:960,y:525},{x:0,y:525}],colliders:[
{id:"desk_footprint",ownerId:"owner",type:"furniture",x:590,y:445,w:370,h:20,blocksMovement:true},
{id:"armchair_footprint",ownerId:"tea",type:"furniture",x:245,y:450,w:135,h:14,blocksMovement:true},
{id:"tea_table_footprint",ownerId:"tea",type:"furniture",x:390,y:452,w:85,h:12,blocksMovement:true}
],objects:[
{id:"owner",type:"character",x:800,y:330,touchX:800,touchY:290,touchRect:{x:735,y:240,w:130,h:112},r:44,label:"Dona da pensão",hitRadius:76,touchRadius:60,hintX:800,hintY:500,approach:{mode:"floor_front",radius:70}},
{id:"register",type:"surface_object",x:770,y:322,touchX:770,touchY:322,touchRect:{x:700,y:298,w:140,h:52},r:26,label:"Livro de registro",hitRadius:56,touchRadius:40,hintX:770,hintY:500,approach:{mode:"floor_front",radius:70}},
{id:"tea",type:"furniture",x:430,y:390,touchX:430,touchY:390,touchRect:{x:375,y:325,w:115,h:130},r:38,label:"Poltrona e chá",hitRadius:66,touchRadius:50,hintX:430,hintY:505,approach:{mode:"floor_front",radius:70}}
]},
bar:{name:"BLACKMOOR · THE ANCHOR",walk:{x:0,y:478,w:960,h:47},walkablePolygon:[{x:0,y:478},{x:960,y:478},{x:960,y:525},{x:0,y:525}],colliders:[
{id:"bar_counter_footprint",ownerId:"barOwner",type:"furniture",x:455,y:445,w:505,h:20,blocksMovement:true},
{id:"bar_table_footprint",ownerId:"drunk",type:"furniture",x:165,y:450,w:190,h:14,blocksMovement:true}
],objects:[
{id:"barOwner",type:"character",x:720,y:330,touchX:720,touchY:300,touchRect:{x:650,y:248,w:140,h:104},r:44,label:"Dono do bar",hitRadius:76,touchRadius:60,hintX:720,hintY:500,approach:{mode:"floor_front",radius:70}},
{id:"uvBar",type:"clue",x:560,y:500,touchX:560,touchY:500,touchRect:{x:525,y:465,w:70,h:70},r:26,label:"Rastros no chão do bar",hitRadius:60,touchRadius:40,hintX:560,hintY:500,approach:{mode:"floor_front",radius:55}},
{id:"girl1",type:"character",x:838,y:400,touchX:838,touchY:400,touchRect:{x:800,y:285,w:76,h:225},r:40,label:"Garota do bar",hitRadius:70,touchRadius:55,hintX:838,hintY:505,approach:{mode:"floor_front",radius:60}},
{id:"girl2",type:"character",x:912,y:405,touchX:912,touchY:405,touchRect:{x:876,y:290,w:72,h:225},r:40,label:"Garota do bar",hitRadius:70,touchRadius:55,hintX:912,hintY:510,approach:{mode:"floor_front",radius:60}}
]},
chemist:{name:"BLACKMOOR · A FARMÁCIA",walk:{x:0,y:478,w:960,h:47},walkablePolygon:[{x:0,y:478},{x:960,y:478},{x:960,y:525},{x:0,y:525}],colliders:[
{id:"chemist_counter_footprint",ownerId:"pharmacist",type:"furniture",x:300,y:445,w:660,h:20,blocksMovement:true},
{id:"chemist_drawers_footprint",ownerId:"carboys",type:"furniture",x:80,y:445,w:210,h:20,blocksMovement:true}
],objects:[
{id:"pharmacist",type:"character",x:530,y:330,touchX:530,touchY:280,touchRect:{x:465,y:212,w:130,h:133},r:44,label:"Atendente da farmácia",hitRadius:76,touchRadius:60,hintX:530,hintY:500,approach:{mode:"floor_front",radius:70}},
{id:"carboys",type:"wall_object",x:712,y:160,touchX:712,touchY:160,touchRect:{x:635,y:105,w:155,h:110},r:40,label:"Garrafões coloridos",hitRadius:66,touchRadius:50,hintX:712,hintY:500,approach:{mode:"floor_front",radius:80}}
]}

};

// Portais de cômodo: a área de ativação cobre a abertura visual da porta e sua soleira.
// Assim, a transição não depende de acertar um hotspot minúsculo no centro da parede.
const ROOM_PORTALS={
 living:[{id:"living_to_hall",x:735,y:300,w:120,h:205,to:"hall"}],
 hall:[
  {id:"hall_to_living",x:40,y:320,w:185,h:205,to:"living"},
  {id:"hall_to_bedroom",x:735,y:320,w:185,h:205,to:"bedroom"}
 ],
 bedroom:[{id:"bedroom_to_hall",x:0,y:300,w:100,h:205,to:"hall"}],
 street1:[
  {id:"street1_home",x:0,y:320,w:70,h:190,to:"living"},
  {id:"street1_to_street2",x:890,y:320,w:70,h:190,to:"street2"}
 ],
 street2:[{id:"street2_to_street1",x:0,y:320,w:50,h:190,to:"street1"}],
 police:[{id:"police_to_street1",x:-90,y:110,w:140,h:365,to:"street1"}],
 lodgings:[{id:"lodgings_to_street1",x:-90,y:110,w:140,h:365,to:"street1"}],
 bar:[{id:"bar_to_street2",x:-90,y:110,w:140,h:365,to:"street2"}],
 chemist:[{id:"chemist_to_street2",x:-90,y:110,w:140,h:365,to:"street2"}]
};
function portalAt(x,y){
 return (ROOM_PORTALS[state.room]||[]).find(p=>{
  const x0=p.x<=145?p.x-VIEW_OFF:p.x, x1=p.x+p.w>=815?p.x+p.w+VIEW_OFF:p.x+p.w;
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
 living_sofa:{kind:"furniture",properties:{inspectable:true,blocksMovement:true,depthSorting:"y-axis"},flags:{inspected:false},colliderIds:["sofa_footprint"]},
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
function addJournal(title,text,image=null){
 if(!state.journal.some(x=>x.title===title)){
  state.journal.push({title,text,image});showToast("ANOTAÇÃO ADICIONADA AO CADERNO");save();
 }
}
function addItem(name,description,image=null){
 if(!state.inventory.some(x=>x.name===name)){state.inventory.push({name,description,image});save()}
}
function setClock(text){document.querySelector(".chapter-kicker").textContent=text}
function showToast(message){
 const el=$("toast");el.textContent=message;el.classList.add("visible");
 clearTimeout(state.toastTimer);
 state.toastTimer=setTimeout(()=>el.classList.remove("visible"),2200);
}
function say(speaker,text){state.dialogue={speaker,text};$("speaker").textContent=speaker.toUpperCase();$("dialogue-text").textContent=text;$("dialogue").classList.remove("hidden")}
function sequence(lines,onComplete=null){
 state.dialogueQueue=lines.slice(1);state.dialogueOnClose=onComplete;say(lines[0][0],lines[0][1]);
}
function showDialogueImage(src){const img=$("dialogue-image");img.src=src;img.classList.remove("hidden")}
function closeDialogue(){
 if(state.dialogueQueue.length){const line=state.dialogueQueue.shift();say(line[0],line[1]);return}
 state.dialogue=null;$("dialogue").classList.add("hidden");$("dialogue-image").classList.add("hidden");
 const done=state.dialogueOnClose;state.dialogueOnClose=null;
 if(done)done();
}
$("dialogue-next").addEventListener("click",closeDialogue);

function openPanel(name){
 if(state.dialogue)return;
 state.panel=name;
 const panel=$("panel"),title=$("panel-title"),content=$("panel-content");
 title.textContent=name==="journal"?"Caderno de investigação":name==="inventory"?"Seus pertences":"Menu";
 if(name==="journal")content.innerHTML=state.journal.length?state.journal.map(e=>entry(e.title,e.text,e.image)).join(""):'<p class="panel-copy">O caderno ainda está vazio. Observe a casa e registre o que considerar importante.</p>';
 if(name==="inventory")content.innerHTML=state.inventory.length?state.inventory.map(e=>entry(e.name,e.description,e.image)).join(""):'<p class="panel-copy">Você não está carregando nada de especial.</p>';
 if(name==="menu"){
  content.innerHTML='<p class="panel-copy">O progresso e as descobertas são salvos neste aparelho.</p><div class="panel-entry"><button id="save-now" class="text-button" style="position:static;padding:8px 0">SALVAR AGORA</button></div><div class="panel-entry"><button id="reset-game" class="text-button" style="position:static;padding:8px 0;color:#c88f7d">RECOMEÇAR A NOITE</button></div>';
  content.querySelector("#save-now").onclick=()=>{save();showToast("PROGRESSO SALVO")};
  content.querySelector("#reset-game").onclick=()=>{if(confirm("Recomeçar o prólogo e apagar o progresso salvo?"))resetPrologue()};
 }
 panel.classList.remove("hidden");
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
// Presença coerente com a história: cada objeto só existe no momento em que a narrativa o coloca em cena.
function objectInScene(o){
 if(o.id==="noise")return hasSlept()&&!state.story.soundChecked;
 if(o.id==="wife")return !hasSlept()&&!state.story.disappearanceSeen&&!state.story.dinnerDone;
 if(o.id==="trace"||o.id==="symbol")return state.story.disappearanceSeen;
 if(o.id==="drawing")return !state.story.drawingCollected;
 if(o.id==="baton")return !state.story.blackLight;
 if(o.id==="attendant")return !state.story.afterFaint;
 if(o.id==="officers")return !!state.story.afterFaint;
 if(o.id==="uvBedroom")return !!state.story.afterFaint; // sem anel jogável: o quarto é cutscene; depois, só o pensamento
 if(o.id.startsWith("uv"))return !!state.story.blackLight&&state.story.disappearanceSeen;
 return true;
}
function blocked(x,y){
 // A esposa ocupa o próprio espaço na sala: dá para circundá-la, mas não atravessá-la.
 if(state.room==="living"&&!state.story.dinnerDone&&!hasSlept()&&Math.abs(x-480)<14&&y>494&&y<520)return true;
 if(state.room==="street1"&&Math.abs(x-state.husband.x)<11&&y>466&&y<490)return true;
 if(state.room==="street2"&&Math.abs(x-338)<11&&y>494&&y<506)return true; // fumante na parede: passa na frente dele, nunca atrás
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
 // Objetos de parede usam um ponto de aproximação no piso, nunca a coordenada visual do objeto:
 // a âncora é o topo do piso, não a altura do objeto na parede.
 const floor=rooms[state.room].walk;
 const radius=o.approach?.radius??Math.max(64,o.r+30);
 const anchorY=Math.max(floor.y+12,o.y);
 const candidates=[];
 for(let i=0;i<32;i++){
  const a=i*Math.PI/16;
  const x=Math.max(floor.x+18,Math.min(floor.x+floor.w-18,o.x+Math.cos(a)*radius));
  const y=Math.max(floor.y+12,Math.min(floor.y+floor.h-12,anchorY+Math.sin(a)*radius));
  if(!walkable(x,y))continue;
  const route=findPath(state.player.x,state.player.y,x,y);
  const distance=Math.hypot(x-state.player.x,y-state.player.y);
  if(!route.length&&distance>34)continue;
  candidates.push({x,y,route,cost:route.length+distance/100});
 }
 candidates.sort((a,b)=>a.cost-b.cost);
 if(candidates.length)return candidates[0];
 // Último recurso: varrer a faixa de piso em busca da célula caminhável mais próxima do objeto.
 for(let py=floor.y+12;py<=floor.y+floor.h-12;py+=CELL){
  for(let dx=0;dx<=30;dx++){
   for(const px of [o.x+dx*CELL,o.x-dx*CELL]){
    if(px<floor.x+5||px>floor.x+floor.w-5)continue;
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
 const tx=Math.max(floor.x+5-VIEW_OFF,Math.min(floor.x+floor.w-5+VIEW_OFF,x));
 const ty=Math.max(floor.y+5,Math.min(floor.y+floor.h-5,y));
 const p=state.player,route=findPath(p.x,p.y,tx,ty);
 if(!route.length&&Math.hypot(p.x-tx,p.y-ty)>18){showToast("CAMINHO BLOQUEADO");return}
 p.path=route;p.moving=p.path.length>0;state.pendingObject=pending;state.pendingRoom=pendingRoom;
 if(!p.moving&&pendingRoom){state.pendingRoom=null;transitionRoom(pendingRoom);return}
 if(!p.moving&&pending){interact(pending);state.pendingObject=null}
}
function nearestObject(x,y){
 // Área de toque independente da área de aproximação: evitar que objetos capturem o piso ao redor.
 const radiusByType={wall_object:22,surface_object:23,environment:25,furniture:26,door:28,character:30,clue:24,floor_clue:25};
 return rooms[state.room].objects.map(o=>{
  const tx=o.touchX??o.x,ty=o.touchY??o.y;
  // Portas e móveis altos têm área de toque retangular sobre o desenho inteiro:
  // tocar no corpo da porta funciona, não só no rodapé.
  const r=o.touchRect,inRect=r&&x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h;
  return {...o,d:inRect?0:Math.hypot(x-tx,y-ty),touchRadius:o.touchRadius??radiusByType[o.type]??24};
 }).filter(o=>o.interactive&&o.d<=o.touchRadius&&objectInScene(o)).sort((a,b)=>a.d-b.d)[0];
}
function transitionRoom(to){
 // Toda travessia de porta tem um fade curto, mais rápido que os de cena.
 runCutscene([stepFade(1,3.2),stepDo(()=>changeRoom(to)),stepFade(0,3.2)]);
}
function changeRoom(to){
 const from=state.room;if(!rooms[to]||to===from)return;
 state.room=to;
 const p=state.player;p.path=[];p.moving=false;state.pendingObject=null;state.pendingRoom=null;p.dir="south";
 // Entradas posicionam o personagem ao lado da porta correspondente, não no extremo oposto do cômodo.
 const spawns={
  "living:hall":{x:110,y:520},
  "hall:living":{x:900,y:520},
  "hall:bedroom":{x:105,y:520},
  "bedroom:hall":{x:850,y:520},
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
  "chemist:street2":{x:790,y:508}
 };
 const spawn=spawns[from+":"+to]||{x:480,y:515};
 if(from==="bar"&&to==="street2"&&state.story.hasKey&&!state.story.hoodedSeen)state.pendingHooded=true;
 if(state.story.afterFaint&&!state.story.hallucinationSeen&&(to==="street1"||to==="street2"))state.pendingHallucination=true;
 const safe=clampToWalkable(spawn.x,spawn.y);p.x=safe.x;p.y=safe.y;
 $("location-label").textContent=rooms[to].name;
 const portalObject=rooms[from].objects.find(o=>o.type==="door"&&((o.id==="hallDoor"&&to==="hall")||(o.id==="livingDoor"&&to==="living")||(o.id==="bedroomDoor"&&to==="bedroom")||(o.id==="bedroomHall"&&to==="hall")));
 if(portalObject){portalObject.flags.used=true;state.objectFlags[portalObject.id]={...portalObject.flags};}
 save();
 // O sequestro só acontece enquanto ele investiga a porta da frente. Se ele
 // voltar ao quarto antes disso, ela continua lá e o quarto está normal.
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
 inspectPhotoSummer:()=>inspectPhoto("summer"),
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
 inspectBench:()=>inspectBench()
};
const OBJECT_EVENT_BY_ID={
 wife:"talkToWife",fire:"inspectFire",bookcase:"inspectBookcase",photoSummer:"inspectPhotoSummer",
 portrait:"inspectPortrait",schoolwork:"inspectSchoolwork",clock:"inspectClock",letter:"inspectLetter",drawing:"inspectDrawing",photoFactory:"inspectFactoryPhoto",
 dinner:"startDinner",bed:"startNight",noise:"investigateNoise",window:"inspectWindow",
 trace:"inspectTrace",symbol:"inspectSymbol",bedroomPainting:"inspectBedroomPainting",
 dresser:"inspectDresser",bedsideTable:"inspectBedsideTable",wardrobe:"inspectWardrobe",frontDoor:"inspectFrontDoor",
 policeDoor:"inspectPoliceDoor",lodgingsDoor:"inspectLodgingsDoor",barDoor:"inspectBarDoor",chemistDoor:"inspectChemistDoor",ironGate:"inspectIronGate",uvStreet1:"inspectUvStreet1",uvStreet2:"inspectUvStreet2",uvBar:"inspectUvBar",uvBedroom:"inspectUvBedroom",attendant:"talkAttendant",officers:"overhearOfficers",baton:"takeBaton",notices:"inspectNotices",bench:"inspectBench",husband:"talkHusband",owner:"talkOwner",register:"inspectRegister",tea:"inspectTea",barOwner:"talkBarOwner",girl1:"talkGirl1",girl2:"talkGirl2",pharmacist:"talkPharmacist",carboys:"inspectCarboys"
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
 if(!state.story.wifeMet){
  state.story.wifeMet=true;
  sequence([
   ["ESPOSA","Aí está você. Já estava começando a achar que a noite tinha levado meu detetive favorito."],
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
   ["ESPOSA","Um ano de contas pagas, meu bem. Quando a fábrica fechou as portas para você, foi a sua teimosia que manteve esta casa de pé. Não diminua isso."],
   ["DETETIVE","Foi você que manteve esta casa de pé. Eu só aprendi a procurar gatos."],
   ["ESPOSA","Então somos uma boa dupla. E você? Quer saber como foi a escola?"]
  ],()=>{
   state.player.entity.flags.arrivedHome=true;setEntityFlag("wife","introduced",true);addJournal("A chegada","Você voltou para casa depois de um dia de trabalho. Sua esposa estava esperando por você, como de costume.");
   save();showToast("VOCÊ PODE EXPLORAR A CASA");
  });
 }else if(state.story.stage==="arrival"&&!state.story.drawingSeen){
  state.story.drawingSeen=true;
  showDialogueImage("assets/items/desenho_aluno.jpg?v=20261216p1");
  sequence([
   ["ESPOSA","Eu estava corrigindo alguns exercícios. As crianças escreveram histórias sobre o mar — nenhuma delas viu o mar de verdade, então imagina o tamanho das ondas."],
   ["ESPOSA","Mas olha este desenho que um dos meus alunos fez para mim."],
   ["DETETIVE","Nossa. Que esquisito."],
   ["ESPOSA","Você não viu nada. Outro aluno desenhou algo que parecia um macaco tocando trompete."],
   ["DETETIVE","Tá. Mas esse aqui é macabro."],
   ["ESPOSA","É só um desenho, meu bem. Crianças desenham o que sonham."],
   ["DETETIVE","Então esse menino anda sonhando coisas bem estranhas."],
   ["ESPOSA","Vou deixar o desenho ali no aparador. Amanhã eu devolvo para ele, com um elogio. Crianças precisam ser elogiadas."]
  ],()=>{addJournal("O desenho do aluno","Um dos alunos da esposa fez um desenho estranho, quase macabro: uma figura alta de cabeça de polvo, tentáculos no lugar da boca, e ao lado um olho dentro de um anel de tentáculos. Ela o deixou sobre o aparador da sala.","assets/items/desenho_aluno.jpg?v=20261216p1");save()});
 }else{
  sequence([
   ["ESPOSA","Está tudo bem. Só quero aproveitar um pouco a noite com você."],
   ["DETETIVE","Então é exatamente o que faremos."]
  ]);
 }
}
function inspectPhoto(which){
 const p=state.story.photos;
 if(which==="summer"&&!p.summer){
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
 }else if(which==="wedding"&&!p.wedding){
  p.wedding=true;
  sequence([
   ["DETETIVE","Você guardou esta fotografia do casamento aqui."],
   ["ESPOSA","Naturalmente. Foi o dia em que você prometeu dançar comigo mesmo que pisasse nos meus pés."],
   ["DETETIVE","Eu cumpri a promessa."],
   ["ESPOSA","Cumpriu. E pisou nos meus pés três vezes."],
   ["DETETIVE","Duas."],
   ["ESPOSA","Tenho testemunhas."]
  ],()=>addJournal("Fotografia — o casamento","A fotografia do casamento mostra os dois ainda muito jovens. Ela escreveu no verso: “Mesmo quando você pisa nos meus pés, eu escolheria esta dança outra vez”."));
 }else if(which==="school"&&!p.school){
  p.school=true;
  sequence([
   ["DETETIVE","Esta é a sua turma?"],
   ["ESPOSA","Sim. Foi tirada no começo do ano letivo. O pequeno Thomas está escondendo um sapo atrás das costas."],
   ["DETETIVE","Ele parece muito satisfeito consigo mesmo."],
   ["ESPOSA","O sapo também. Foi o aluno mais silencioso da sala naquela manhã."],
   ["DETETIVE","Você gosta mesmo de ensinar, não é?"],
   ["ESPOSA","Gosto. Às vezes penso que uma criança só precisa que alguém tenha paciência suficiente para escutá-la."]
  ],()=>addJournal("Fotografia — a escola","Uma fotografia da esposa com seus alunos. Ela fala deles com carinho e lembra até das pequenas travessuras."));
 }else{
  const text=which==="summer"?"Uma lembrança do primeiro verão do casal, na única viagem que fizeram à costa.":which==="wedding"?"A fotografia do casamento. Uma promessa de dançar juntos, mesmo com os pés pisados.":"A esposa com sua turma de alunos. Ela guarda carinho por cada criança.";
  say("DETETIVE",text);
 }
}
function inspectFactoryPhoto(){
 const p=state.story.photos;
 if(p.factory){say("DETETIVE","A fábrica. Dezoito anos da minha vida naquela fotografia.");return}
 p.factory=true;
 if(!state.story.dinnerDone&&!state.story.disappearanceSeen){
  sequence([
   ["DETETIVE","A foto da fábrica. Eu tinha o quê, vinte anos? Carregava bobina desde os catorze e ainda parecia um menino, não parecia?"],
   ["ESPOSA","Você odiava aquela foto. Fui eu que insisti em pendurar."],
   ["DETETIVE","Quando a crise do carvão fechou os portões, eu achei que nunca mais ia trabalhar. Nem o auxílio eu consegui — nenhuma fábrica contratava, e eu não tinha como provar que estava procurando."],
   ["ESPOSA","E olha para nós agora. Não estamos ricos, mas estamos de pé. Muito melhores do que naquela época."],
   ["DETETIVE","Graças a você. Seu salário de professora segurou esta casa enquanto eu aprendia a ser detetive."],
   ["ESPOSA","Graças a nós dois, meu bem. Você só precisava de uma chance."]
  ],()=>addJournal("Fotografia — a fábrica","Ele trabalhou numa fábrica de tecidos desde os catorze anos. A crise do carvão tomou o emprego dele, e o auxílio do governo nunca veio. Foi o salário de professora dela que sustentou a casa até ele se firmar como detetive particular, há um ano."));
 }else{
  sequence([
   ["DETETIVE","A foto da fábrica. Dezoito anos carregando bobina, e a crise do carvão levou tudo num inverno."],
   ["DETETIVE","Foi ela que segurou esta casa. Eu devo tudo a ela."]
  ],()=>addJournal("Fotografia — a fábrica","Ele trabalhou numa fábrica de tecidos desde os catorze anos. A crise do carvão tomou o emprego dele, e o auxílio do governo nunca veio. Foi o salário de professora dela que sustentou a casa até ele se firmar como detetive particular, há um ano."));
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
 }else say("DETETIVE","O retrato dela. Parece que vai começar a rir a qualquer momento.");
}
function inspectFire(){
 if(!state.story.fireplace){
  state.story.fireplace=true;
  sequence([
   ["DETETIVE","O fogo está quase no fim. Ela deve ter colocado mais lenha antes de eu chegar."],
   ["DETETIVE","Há algo tranquilizador em encontrar a casa exatamente como se espera."]
  ],()=>addJournal("A lareira","A lareira foi alimentada recentemente. A casa está quente e acolhedora apesar do frio lá fora."));
 }else say("DETETIVE","As brasas ainda mantêm a sala aquecida.");
}
function inspectBookcase(){sequence([["DETETIVE","Alguns romances, um atlas e os livros que ela usa para preparar as aulas."],["DETETIVE","E ali, escondido entre eles, o manual de investigação que comprei de segunda mão quando comecei. Um ano atrás, eu não sabia nem por onde começar um caso."],["DETETIVE","Ela sempre diz que uma boa história pode levar alguém para muito longe, mesmo sem sair de casa."]],()=>addJournal("A estante","A estante reúne romances do casal, um atlas, os livros de aula da esposa — e o manual de investigação de segunda mão que ele comprou ao virar detetive particular, há um ano."));}
function inspectSchoolwork(){sequence([["DETETIVE","Os livros e as folhas que ela separou para a aula de amanhã."],["DETETIVE","Há anotações nas margens. Ela prepara cada aula com o mesmo cuidado com que organiza a casa."]],()=>addJournal("Os materiais da escola","Livros de leitura e folhas corrigidas mostram o cuidado da esposa com suas aulas."));}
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
 }else say("DETETIVE","Quatro minutos adiantado. Como sempre.");
}
function inspectLetter(){
 if(!state.story.letter){
  state.story.letter=true;
  const t="Um bilhete escrito pela esposa: “Não se esqueça do livro de leitura para minha aula de amanhã. E, por favor, não trabalhe até tarde. O jantar é melhor quando você está aqui. — Com carinho.”";
  sequence([
   ["DETETIVE","Um lembrete dela. O livro de leitura para a aula de amanhã."],
   ["DETETIVE","E um aviso para não trabalhar até tarde. Ela sabe que eu tendo a perder a hora."]
  ],()=>{addJournal("Bilhete sobre a aula","A esposa pediu que ele busque um livro de leitura para a aula seguinte e que não trabalhe até tarde.");addItem("Bilhete da esposa","Lembrete sobre o livro de leitura e o pedido para voltar cedo.");});
 }else say("DETETIVE","O livro de leitura. Não posso esquecer.");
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
  say("DETETIVE","A porta da rua. Lá fora, Blackmoor dorme — e a noite, por enquanto, é em casa.");
  return;
 }
 if(state.story.stage==="outside"){
  runCutscene([stepFade(1,3.2),stepDo(()=>changeRoom("street1")),stepFade(0,3.2)]);
  return;
 }
 if(!state.story.dressed){
  say("DETETIVE","Não posso sair assim, de roupa de dormir. Preciso me trocar antes.");
  return;
 }
 runCutscene([
  stepDialogue([
   ["DETETIVE","Ela está lá fora, em algum lugar. E quem a levou deixou um símbolo e água salgada onde não devia haver nem uma coisa nem outra."],
   ["NARRAÇÃO","Ele abre a porta para a noite seca e fria de Blackmoor."]
  ]),
  stepFade(1),
  stepDo(()=>{state.story.stage="outside";
   addJournal("A saída",state.story.drawingCollected?"Vestido e com o desenho no bolso, ele saiu de casa para investigar o desaparecimento da esposa.":"Vestido, ele saiu de casa para investigar o desaparecimento da esposa.");save();
   setClock("BLACKMOOR · 1926 · 2H30 DA MANHÃ");
   $("chapter-card").classList.remove("hidden")}),
  stepWait(2.6),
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
 ["DETETIVE","Se mais alguém desapareceu esta noite, é aqui que eu vou descobrir."]],
 ()=>{addJournal("A delegacia","A delegacia de Blackmoor, com sua lâmpada azul acesa na madrugada. O primeiro lugar a procurar por outros desaparecimentos.");transitionRoom("police")});}
function talkAttendant(){
 if(state.story.policeTalked){
  if(state.story.blackLight)say("ATENDENTE","Já registrei o seu caso, senhor. Agora, se me der licença, a noite continua.");
  else say("ATENDENTE","O senhor de novo. O registro já foi feito. Volte de manhã, como todo mundo.");
  return;
 }
 state.story.policeTalked=true;
 const lines=[
  ["DETETIVE","Boa noite. Preciso registrar um desaparecimento. Minha esposa foi levada de casa esta noite."],
  ["ATENDENTE","Mais um? Esses bêbados da noite não dão paz."],
  ["DETETIVE","Não estou bêbado. A janela estava aberta, havia água salgada no assoalho e um símbolo na parede. Ela gritou."],
  ["ATENDENTE","Água salgada. Um símbolo. O senhor andou bebendo, não andou?"],
  ["DETETIVE","Não bebi nada. Estou dizendo que levaram minha esposa."],
  ["ATENDENTE","Todo mundo que entra aqui de madrugada tem uma história. De manhã a gente verifica a sua."],
  ["DETETIVE","De manhã pode ser tarde demais."],
  ["ATENDENTE","Então o senhor que procure. Eu registro. É o que eu faço aqui."]
 ];
 if(state.story.blackLight)lines.push(["ATENDENTE","E devolva o que pegou do balcão quando terminar, ouviu?"]);
 sequence(lines,()=>{addJournal("A delegacia, por dentro","A atendente da noite não deu atenção ao relato: registrou sem acreditar em uma palavra. Ninguém vai ajudar oficialmente.");save()});
}
function takeBaton(){
 if(state.story.blackLight)return;
 state.story.blackLight=true;state.story.stage="blacklight";
 sequence([
  ["DETETIVE","Um bastão de luz negra, esquecido sobre o balcão."],
  ["DETETIVE","O manual de investigação lá de casa falava disso: luz negra revela impressões digitais e fluidos que o olho não vê."],
  ["DETETIVE","Se quem levou minha esposa deixou um rastro, é com isto que eu vou enxergar."],
  ["NARRAÇÃO","Ele pega o bastão e sai depressa, antes que alguém resolva notar."]
 ],()=>{addItem("Bastão de luz negra","Um bastão que emite luz negra: revela impressões digitais, fluidos e rastros invisíveis a olho nu.","assets/items/bastao_luz_negra.png?v=20261221p4");addJournal("Luz negra","Ele pegou o bastão de luz negra do balcão da delegacia. O manual de investigação dizia que ela revela o que o olho não vê. A noite avançou: são 3h da manhã.");setClock("BLACKMOOR · 1926 · 3H DA MANHÃ");showToast("BLACKMOOR · 3H DA MANHÃ");save()});
}
function overhearOfficers(){
 if(state.story.officersHeard){
  sequence([
   ["POLICIAL","...e nada de falar disso lá fora, ouviu?"],
   ["SARGENTO","Ouvi. Mas cinco maridos numa noite só não é coincidência."],
   ["DETETIVE","(Só mulheres grávidas. E a minha... a minha não estava. Não estava.)"]
  ]);return;
 }
 state.story.officersHeard=true;
 const lines=[
  ["DETETIVE","(A atendente sumiu. E aqueles dois, no canto... estão falando baixo demais para ser conversa de plantão.)"],
  ["POLICIAL","...o quinto marido apareceu agora há pouco. Mesma história: janela aberta, a mulher sumida da cama."],
  ["SARGENTO","E você acreditou dessa vez?"],
  ["POLICIAL","Sargento... eu fui conferir os registros. As cinco estavam grávidas. Todas."],
  ["SARGENTO","Grávidas?"],
  ["POLICIAL","Uma de sete meses, a da pensão. Outra nem a família sabia ainda — o médico confirmou depois. Só levaram mulheres grávidas, sargento. Só elas."],
  ["SARGENTO","Isso não sai desta sala. Se a cidade souber, vira pânico — e o inspetor arranca a nossa pele."],
  ["DETETIVE","(Só mulheres grávidas... Então a minha esposa não era o alvo. Não pode ter sido. Ela não estava grávida. Eu saberia. Eu... saberia, não saberia?)"]
 ];
 if(state.story.policeTalked)lines.splice(1,0,["DETETIVE","(Cinco maridos. E a atendente me tratou como um bêbado qualquer.)"]);
 sequence(lines,()=>{addJournal("Só mulheres grávidas","Ouvindo dois policiais no canto da delegacia: as cinco mulheres levadas esta noite estavam grávidas. Todas. A esposa dele, que ele saiba, não estava — e é isso que não fecha.");save()});
}
function inspectNotices(){sequence([
 ["DETETIVE","Avisos, um cartaz de procurado, coisas perdidas. Nada sobre mulheres desaparecidas."],
 ["DETETIVE","Se alguém mais desapareceu esta noite, não é aqui que eu vou saber."]],
 ()=>addJournal("O quadro de avisos","O quadro da delegacia não traz nada sobre desaparecimentos. Avisos velhos, um procurado, coisas perdidas."));}
function inspectBench(){say("DETETIVE","Um banco duro para quem espera. Esperar aqui até de manhã não é uma opção.")}
function inspectLodgingsDoor(){
 if(state.story.interacted?.lodgingsDoorSeen){transitionRoom("lodgings");return}
 state.story.interacted=state.story.interacted||{};state.story.interacted.lodgingsDoorSeen=true;
 sequence([
 ["DETETIVE","Last Light Lodgings. A última luz."],
 ["DETETIVE","Uma janela acesa a esta hora. Quem dorme numa pensão acorda com qualquer barulho — e lembra dele."]],
 ()=>{addJournal("Last Light Lodgings","A pensão da rua mantém uma luz acesa a noite inteira. Hóspedes acordados de madrugada ouvem coisas.");transitionRoom("lodgings")});}
function talkHusband(){
 if(state.story.husbandTalked){
  if(state.story.afterFaint)sequence([
   ["MARIDO","O senhor voltou. Eu continuo aqui. Andando. Se eu parar, eu penso. E se eu penso..."],
   ["DETETIVE","Continue aqui, perto da luz. Estou chegando perto de alguma coisa."],
   ["MARIDO","Traga ela de volta. Traga as duas, por favor."]]);
  else if(state.story.blackLight)sequence([
   ["MARIDO","Achou alguma coisa? Qualquer coisa?"],
   ["DETETIVE","Um rastro, talvez. Ainda não sei ler o que ele diz."],
   ["MARIDO","Então leia depressa. Por favor."]]);
  else sequence([
   ["MARIDO","Nada ainda? Eu fico aqui, andando. Não consigo ficar parado dentro daquele quarto vazio."],
   ["DETETIVE","Fique. Se alguém aparecer, o senhor vai ser o primeiro a ver."]]);
  return;
 }
 state.story.husbandTalked=true;
 sequence([
  ["DETETIVE","O senhor está bem? Está andando de um lado para o outro na calçada há um tempo."],
  ["MARIDO","Bem? Não. Não estou bem. Minha esposa... ela sumiu esta noite. Do quarto da pensão. Eu acordei e ela não estava lá."],
  ["DETETIVE","Sumiu como? A porta estava trancada?"],
  ["MARIDO","Trancada por dentro. A janela, aberta. E havia água no chão. Água salgada, eu juro. Nesta cidade, longe do mar."],
  ["DETETIVE","(Água salgada. Janela aberta. Igual ao meu quarto. Igual.)"],
  ["MARIDO","Fui à delegacia. A moça do balcão olhou para mim como se eu estivesse bêbado. Disse para voltar de manhã."],
  ["DETETIVE","Eu sei. Ela me tratou do mesmo jeito. Minha esposa também foi levada esta noite."],
  ["MARIDO","O senhor também? Então não é só comigo... Graças a Deus, não é só comigo. Quer dizer — desculpe. Não é isso que eu quis dizer."],
  ["DETETIVE","Eu entendi. O senhor mora aqui em Blackmoor?"],
  ["MARIDO","Não. Estamos só de passagem. Não conheço ninguém nesta cidade. Não sei nem por onde começar a procurar."],
  ["DETETIVE","Comece ficando aqui, perto da pensão. Se ela voltar, ou se alguém aparecer, o senhor vai ver. Eu vou procurar pela rua."],
  ["MARIDO","Voltar... O senhor acha que ela pode voltar?"],
  ["DETETIVE","Acho que a gente não pode parar de procurar. É o que eu posso prometer."]
 ],()=>{addJournal("O marido da pensão","Um hóspede de passagem da Last Light Lodgings acordou e a esposa tinha sumido do quarto: porta trancada por dentro, janela aberta, água salgada no chão. A delegacia o tratou como bêbado. Ele não conhece ninguém em Blackmoor e anda de um lado para o outro na calçada, esperando.");save()});
}
function talkOwner(){
 if(state.story.ownerTalked){
  if(state.story.afterFaint)sequence([
   ["DONA DA PENSÃO","O senhor está pálido... pior do que antes. Sente-se um pouco, pelo amor de Deus."],
   ["DETETIVE","Não posso. Mas obrigado. A luz daqui... ajuda a lembrar o que é real."],
   ["DONA DA PENSÃO","Então volte sempre que precisar lembrar, meu filho. Ela fica acesa."]]);
  else if(state.story.blackLight)sequence([
   ["DONA DA PENSÃO","Achou alguma pista, senhor? O pobre homem lá fora continua andando."],
   ["DETETIVE","Algo que brilha no escuro. Ainda estou aprendendo a olhar."],
   ["DONA DA PENSÃO","Então olhe com calma. E volte aqui se precisar de chá ou de silêncio."]]);
  else sequence([
   ["DONA DA PENSÃO","Nenhuma notícia ainda, senhor. Nem um barulho na escada. Eu teria ouvido."],
   ["DETETIVE","Continue ouvindo, por favor. É mais do que a delegacia está fazendo."]]);
  return;
 }
 state.story.ownerTalked=true;
 const lines=[
  ["DONA DA PENSÃO","Boa noite, senhor. Ou o que restou dela. O senhor viu o pobre homem lá fora?"],
  state.story.husbandTalked?["DETETIVE","Vi. Falei com ele. A esposa dele sumiu do quarto esta noite."]:["DETETIVE","Vi ele andando de um lado para o outro na calçada."],
  ["DONA DA PENSÃO","Ele acordou e ela não estava lá. Não ouvi nada, senhor. Nada. E eu tenho o sono leve — qualquer degrau que range me acorda."],
  ["DETETIVE","A minha esposa também foi levada esta noite. Da nossa casa. Janela aberta, água salgada no assoalho."],
  ["DONA DA PENSÃO","Meu Deus. Outra?... Sente-se um pouco, senhor. Tem chá quente na mesinha. O senhor está com a cara de quem não senta desde ontem."],
  ["DETETIVE","Obrigado, mas não posso parar. Preciso procurar enquanto a noite não acaba."],
  ["DONA DA PENSÃO","Então escute bem: se eu ouvir qualquer coisa — um barulho, um nome dito na rua, qualquer coisa estranha — eu mando avisar o senhor."],
  ["DONA DA PENSÃO","E esta porta fica acesa a noite inteira. Se precisar de um lugar para voltar, é aqui."],
  ["DETETIVE","A última luz."],
  ["DONA DA PENSÃO","É o que dizem. A gente mantém a lamparina acesa para quem ainda não chegou. Esta noite... para quem ainda não voltou."]
 ];
 sequence(lines,()=>{addJournal("A dona da pensão","A dona da Last Light Lodgings não ouviu nada na noite em que a hóspede sumiu — e ela tem o sono leve. Ofereceu chá, apoio e uma promessa: se ouvir qualquer coisa, avisa. A lamparina da pensão fica acesa a noite inteira.");save()});
}
function inspectRegister(){sequence([
 ["DETETIVE","O livro de registro da pensão. Poucos hóspedes esta semana."],
 ["DETETIVE","Quarto quatro: um casal de passagem, pago adiantado. A caligrafia dela é caprichada, sem pressa nenhuma. Quem escreve assim não planejava sumir."]],
 ()=>addJournal("O livro de registro","No registro da pensão, o casal do quarto quatro pagou adiantado. A letra dela, caprichada, não é de quem planejava desaparecer."));}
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
 ()=>{addJournal("The Anchor","O bar da rua, com nome de porto numa cidade do interior. Frequentado por quem só aparece depois da meia-noite.");transitionRoom("bar")});}
function talkBarOwner(){
 if(state.story.hasKey){sequence([
   ["DONO DO BAR","Já te dei o que tinha. Agora sai, e não volta."],
   ["DETETIVE","Não pretendo voltar."]]);return;}
 if(state.story.afterFaint&&state.story.officersHeard){barConfrontation();return}
 if(state.story.barOwnerTalked){
  if(state.story.afterFaint)sequence([
   ["DONO DO BAR","O senhor de novo. E com essa cara... pior que antes."],
   ["DETETIVE","Preciso saber quem esteve aqui nas últimas noites. Gente estranha. O senhor sabe de quem eu estou falando."],
   ["DONO DO BAR","Não sei de nada. E se continuar falando assim, eu chamo a polícia. Aquela que o senhor já conhece."],
   ["DETETIVE","(Ele só vai falar se eu tiver algo concreto. Algo que prove que eu sei.)"]]);
  else sequence([
   ["DONO DO BAR","Já disse: ou pede uma bebida, ou sai."],
   ["DETETIVE","Estou procurando minha esposa."],
   ["DONO DO BAR","E eu estou procurando cliente que pague. A gente nem sempre acha o que procura, não é?"]]);
  return;
 }
 state.story.barOwnerTalked=true;
 sequence([
  ["DETETIVE","Boa noite. Estou procurando minha esposa. Ela desapareceu esta noite, e eu queria saber se alguém estranho passou por aqui."],
  ["DONO DO BAR","Estranho? Aqui? O senhor olhou em volta?"],
  ["DETETIVE","Falo sério. Janela aberta, água salgada no assoalho, um símbolo na parede. Alguém levou ela."],
  ["DONO DO BAR","Água salgada. Símbolo. O senhor andou bebendo antes de entrar, foi?"],
  ["DETETIVE","Não bebi nada. Preciso de ajuda, não de piada."],
  ["DONO DO BAR","Então escuta, amigo: se você não vai pegar nenhuma bebida, você pode sair daqui."],
  ["DONO DO BAR","Ninguém aqui viu esposa de ninguém. E quem viu, não conta. É a regra da casa."],
  ["DETETIVE","(Ele sabe de alguma coisa. Ou sabe que não deve saber. Nesta noite, dá no mesmo.)"]
 ],()=>{addJournal("O dono do Anchor","O dono do bar tem carisma zero e informação nenhuma: ou pede uma bebida, ou sai. Tratou o relato como alucinação de bêbado. Ninguém no Anchor conta o que viu — é a regra da casa.");save()});
}
function talkGirl1(){
 if(state.story.girl1Talked){sequence([
  ["GAROTA","Voltou, bonitão? Mudou de ideia?"],
  ["DETETIVE","Continuo procurando minha esposa."],
  ["GAROTA","Então continua, vai. Mas se cansar de procurar sozinho... você sabe onde eu fico."]]);return;}
 state.story.girl1Talked=true;
 sequence([
  ["GAROTA","Olha só quem entrou. Sozinho, de casaco bom, com essa cara de quem perdeu alguma coisa."],
  ["DETETIVE","Perdi. Minha esposa. Ela desapareceu esta noite e estou procurando por ela."],
  ["GAROTA","Esposa? Ai, que pena... Mas ó: por umas moedas, eu faço você esquecer ela por uma hora."],
  ["DETETIVE","Não. Obrigado. Não é isso que eu vim procurar aqui."],
  ["GAROTA","Fiel até de madrugada. Que desperdício."],
  ["DETETIVE","Você viu alguém estranho por aqui nas últimas noites? Alguém que não combina com o lugar?"],
  ["GAROTA","Amor, aqui ninguém combina com lugar nenhum. Mas pergunta pro dono. Ele finge que não vê nada — e é o que melhor sabe fazer."],
  ["DETETIVE","Obrigado. Se lembrar de alguma coisa..."],
  ["GAROTA","Eu te acho. Homem fiel a gente não esquece."]
 ],()=>{addJournal("As garotas do Anchor","As garotas do bar convidaram, ele recusou: está procurando a esposa. Elas provocam, mas observam tudo — e apontaram o dono como quem finge não ver nada.");save()});
}
function talkGirl2(){
 if(state.story.girl2Talked){sequence([
  ["GAROTA","Ainda procurando ela, meu bem?"],
  ["DETETIVE","Ainda. E vou continuar até achar."],
  ["GAROTA","Sorte a dela. Azar o meu."]]);return;}
 state.story.girl2Talked=true;
 sequence([
  ["GAROTA","Você não é daqui, é? Tem cheiro de homem decente. Isso aqui estraga rápido."],
  ["DETETIVE","Moro a duas ruas daqui. Estou procurando minha esposa, ela foi levada esta noite."],
  ["GAROTA","Levada... E você veio procurar num bar? Pobrezinho. Quer companhia pra esquecer um pouco? Eu cobro barato pra homem triste."],
  ["DETETIVE","Não posso. Não quero esquecer. Quero encontrar ela."],
  ["GAROTA","Então escuta um conselho de graça: quem bebe aqui não conta o que viu. Nem pra polícia, nem pra marido desesperado."],
  ["DETETIVE","E você? Viu alguma coisa?"],
  ["GAROTA","Eu vejo tudo, meu bem. É o meu trabalho. Mas o que eu vejo, fica comigo... por enquanto."],
  ["DETETIVE","(Por enquanto. Todo mundo neste bar guarda alguma coisa.)"]
 ],()=>{addJournal("As garotas do Anchor","As garotas do bar convidaram, ele recusou: está procurando a esposa. Elas provocam, mas observam tudo — e apontaram o dono como quem finge não ver nada.");save()});
}
function inspectChemistDoor(){
 if(state.story.interacted?.chemistDoorSeen){transitionRoom("chemist");return}
 state.story.interacted=state.story.interacted||{};state.story.interacted.chemistDoorSeen=true;
 sequence([
 ["DETETIVE","A farmácia. Os garrafões coloridos brilham na vitrine como olhos abertos."],
 ["DETETIVE","Aberta a noite inteira. O atendente da madrugada vê a rua como ninguém vê de dia."]],
 ()=>{addJournal("A farmácia","A farmácia fica aberta a noite toda, os garrafões coloridos acesos na vitrine. O atendente noturno conhece a rua de madrugada.");transitionRoom("chemist")});}
function talkPharmacist(){
 const st=state.story;
 if(st.afterFaint){
  if(st.symbolDrawn){sequence([
   ["ATENDENTE","O caderno continua com o senhor? Então continue escrevendo nele. O que está escrito, aconteceu. O resto... desconfie."],
   ["DETETIVE","É o que eu tenho feito. É a única coisa que não muda quando eu olho de novo."]]);return;}
  if(!st.pharmacistTalked230){sequence([
   ["DETETIVE","Preciso falar com o senhor. Aconteceu uma coisa comigo esta noite, eu vi—"],
   ["ATENDENTE","Não. O senhor não veio aqui antes, e eu não converso com quem chega assim, do nada, com essa cara. Volte de manhã."],
   ["DETETIVE","(Ele me olha como quem já decidiu. Não vai adiantar insistir.)"]],
   ()=>addJournal("A farmácia, tarde demais","O atendente da farmácia não quis conversa. Sem ter falado com ele mais cedo na noite, não há abertura — e nenhuma ajuda virá daqui."));return;}
  sequence([
   ["DETETIVE","Eu voltei. E preciso que o senhor me ouça até o fim, porque ninguém mais vai acreditar."],
   ["DETETIVE","Eu vi coisas esta noite. No meu quarto, na rua. Coisas que somem quando eu pisco e voltam quando eu não quero. Não sei mais o que é real."],
   ["ATENDENTE","...Eu sabia. Dava para ver no seu rosto, da outra vez. O senhor andou olhando para o que não se olha."],
   ["DETETIVE","O senhor acredita em mim?"],
   ["ATENDENTE","Eu já trabalhei em circo, meu amigo. Passei anos ouvindo os ciganos contarem o que viam nas estradas, nas cidades pequenas. A maioria ria. Eu aprendi a não rir."],
   ["ATENDENTE","Me dá o seu caderno."],
   ["NARRAÇÃO","Ele pega uma pena, molha num frasco escuro e desenha na capa do caderno um símbolo de traços firmes, sem hesitar. Como quem já fez isso antes."],
   ["ATENDENTE","Pronto. Isso aí guarda o que o senhor escrever. O que estiver no caderno, aconteceu — pode confiar. O que não estiver... pode ser a noite brincando com a sua cabeça."],
   ["DETETIVE","E se eu não escrever a tempo?"],
   ["ATENDENTE","Então escreva depressa. E não perca esse caderno. Nesta cidade, esta noite, ele é a coisa mais lúcida que o senhor tem."]],
   ()=>{st.symbolDrawn=true;addJournal("O símbolo na capa do caderno","O atendente da farmácia desenhou um símbolo de proteção na capa do caderno de investigação dele. O que for registrado nele é real; o que não for, pode ser alucinação. O caderno virou o ponto de lucidez da noite.");showToast("SÍMBOLO DESENHADO NO CADERNO");save()});
  return;
 }
 if(st.blackLight){
  if(st.pharmacistTalked230&&!st.pharmacistTalked3h){
   st.pharmacistTalked3h=true;
   sequence([
    ["ATENDENTE","O senhor voltou. E está diferente. Mais tenso. Está no rosto — quem trabalha de madrugada aprende a ler rosto."],
    ["DETETIVE","Achei um rastro. Coisas que só aparecem com a luz certa. Não sei se estou chegando perto ou enlouquecendo."],
    ["ATENDENTE","As duas coisas costumam andar juntas, por aqui. Continue. Mas se começar a ver o que não devia... volte aqui. Eu vou estar acordado."]],
    ()=>{addJournal("O atendente, outra vez","O atendente da farmácia notou a tensão no rosto do detetive antes de qualquer palavra. Disse que, se ele começar a ver o que não devia, é para voltar.");save()});
  }else if(st.pharmacistTalked230){sequence([
   ["ATENDENTE","Ainda de pé, então. Bom. A noite ainda não acabou com o senhor."],
   ["DETETIVE","Ainda não."]]);}
  else{
   st.pharmacistMetLate=true;
   sequence([
    ["DETETIVE","Boa noite. Estou procurando minha esposa, ela desapareceu esta noite. O senhor viu alguma coisa estranha na rua?"],
    ["ATENDENTE","Estranha? O senhor entra aqui a esta hora, com essa cara, perguntando isso... Não. Não vi nada. E não vou ver."],
    ["DETETIVE","(Ele já decidiu não falar. Cheguei tarde para essa conversa.)"]],
    ()=>addJournal("A farmácia","O atendente noturno, tatuado até o pescoço, não quis conversa. Chegar só agora, com a noite já avançada, fechou essa porta."));}
  return;
 }
 if(st.pharmacistTalked230){sequence([
  ["ATENDENTE","Ainda procurando, então. A rua continua aí fora, igualzinha. É assim que ela engana."],
  ["DETETIVE","O senhor fala como quem já viu ela enganar alguém."],
  ["ATENDENTE","Falo como quem trabalha nela de madrugada."]]);return;}
 st.pharmacistTalked230=true;
 sequence([
  ["DETETIVE","Boa noite. Desculpe a hora. Estou procurando minha esposa — ela foi levada de casa esta noite, e eu não sei nem por onde começar."],
  ["ATENDENTE","Levada. Hm. O senhor é o primeiro que entra aqui e fala essa palavra sem rir depois."],
  ["DETETIVE","O senhor já ouviu essa palavra antes?"],
  ["ATENDENTE","Ouvi muita coisa, trabalhando de madrugada. Coisas estranhas acontecem nesta cidade à noite, meu amigo. Eu já vi vultos na rua que não eram de gente voltando para casa."],
  ["DETETIVE","Vultos. O senhor está falando sério?"],
  ["ATENDENTE","Estou falando o que eu vi. Se o senhor acredita, é problema seu — por enquanto."],
  ["ATENDENTE","...O senhor está com um cheiro estranho. Não é daqui de dentro."],
  ["DETETIVE","Que cheiro?"],
  ["ATENDENTE","Nada. Esquece. Vá procurar sua esposa. E se a noite ficar estranha demais... a farmácia fica aberta."]],
  ()=>{addJournal("O atendente da farmácia","O atendente noturno é tatuado nos antebraços e no pescoço — coisa de marinheiro ou de circo. Disse que coisas estranhas acontecem em Blackmoor à noite e que já viu vultos na rua. O detetive não acreditou. Ainda.");save()});
}
function inspectCarboys(){sequence([
 ["DETETIVE","Garrafões de vidro com líquidos verde, vermelho e azul, acesos na vitrine."],
 ["DETETIVE","De longe, parecem olhos. De perto, continuam parecendo."]],
 ()=>addJournal("Os garrafões","Os garrafões coloridos da farmácia brilham a noite inteira na vitrine, mudando de cor devagar."));}
function inspectIronGate(){
 const st=state.story;
 if(st.gateOpened){say("DETETIVE","O portão está aberto. A casa espera no escuro, e o amanhecer ainda está longe.");return}
 if(st.hasKey){
  sequence([
   ["DETETIVE","A inscrição no ferro: um polvo de tentáculos enrolados. O mesmo da chave."],
   ["NARRAÇÃO","A chave gira na fechadura como se tivesse sido feita ontem. O portão range e cede."],
   ["DETETIVE","Ela está lá dentro. Todas elas. E o que quer que tenha levado minha esposa... também."],
   ["DETETIVE","Sem arma. Sem ajuda. Só o caderno, a luz e o que eu aprendi esta noite."]],
   ()=>{st.gateOpened=true;st.stage="gate";addJournal("O portão aberto","A chave do polvo abriu o portão da casa abandonada. O trecho final da noite começa: das 5h ao amanhecer.");showToast("O TRECHO FINAL · ATÉ O AMANHECER");save()});
  return;
 }
 sequence([
 ["DETETIVE","Um portão de ferro, e atrás dele uma casa que a escuridão não deixa ver."],
 ["DETETIVE","Trancado. E com uma inscrição no metal que eu não reconheço. Não é um portão comum."]],
 ()=>addJournal("O portão","No fim da rua, um portão de ferro trancado guarda uma casa abandonada quase invisível no escuro. Há uma inscrição estranha no metal."));}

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
 if(st.drawingSeen)lines.push(["DETETIVE","(E há uma marca menor, repetida: um olho cercado de tentáculos. O símbolo do desenho. Eles marcam o caminho.)"]);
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
 if(st.pharmacistTalked230)lines.push(["DETETIVE","(Vultos na rua, ele disse. O atendente da farmácia não estava exagerando.)"]);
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
 sequence(lines,()=>{addJournal("Rastros no Anchor","Dentro do bar, a luz negra revela marcas por todo o assoalho, junto ao balcão e à porta dos fundos. Não foi uma passagem: foi frequência.");save()});
}
function inspectUvBedroom(){
 // Depois do desmaio, tocar no quarto só traz o pensamento — sem anel, sem
 // repetir a cena. Antes disso, quem dispara é a entrada no quarto.
 const st=state.story;
 if(!st.afterFaint)return;
 say("DETETIVE",st.symbolDrawn?"Os desenhos continuam nas paredes, fracos, como tinta que só aparece com a luz certa. Confiro o caderno: o que escrevi continua lá. É nisso que eu confio agora.":"Os desenhos continuam nas paredes, fracos. Ou eu parei de enxergá-los direito. Não sei mais distinguir o que vi do que a noite me mostrou.");
}
// Cutscene do marco das 3h (direção do Rafa): ele chega ao quarto com a luz
// negra, acende, os desenhos aparecem nas paredes, ele desmaia, fade out, e
// acorda às 4h com os desenhos ainda no quarto. Não é jogável.
function bedroomBlackLightCutscene(){
 const st=state.story;
 if(!st.blackLight||!st.disappearanceSeen||st.afterFaint||state.room!=="bedroom")return;
 state.pendingBedroomCutscene=false;
 state.player.path=[];state.player.moving=false;state.pendingObject=null;state.pendingRoom=null;
 runCutscene([
  stepWalkDetective(500,518),
  stepDo(()=>{state.player.dir="north"}),
  stepDialogue([
   ["DETETIVE","Se o rastro estava na rua e no bar, aqui em casa ele deve estar..."],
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
   st.tracesHome=true;st.afterFaint=true;st.stage="perception";
   st.interacted=st.interacted||{};st.interacted.uvBedroom=true;
   state.player.x=560;state.player.y=520;state.player.dir="south";state.player.path=[];state.player.moving=false;
   setClock("BLACKMOOR · 1926 · 4H DA MANHÃ");
   addJournal("O quarto cheio de desenhos","Com a luz negra, o quarto do casal se revelou coberto de desenhos — paredes, teto, cabeceira. Eles estiveram ali muitas vezes. A descarga o derrubou: ele desmaiou e acordou com a noite avançada. São 4h da manhã, e os desenhos continuam no quarto, fracos.");save()}),
  stepDialogue([["NARRAÇÃO","Ele acorda no assoalho, com a boca seca e o coração disparado. A casa está quieta. Quieta demais."]]),
  stepFade(0,.8),
  stepDialogue([
   ["DETETIVE","Quanto tempo eu fiquei apagado? ...Quatro da manhã. Perdi uma hora."],
   ["DETETIVE","E os desenhos... continuam aqui. Fracos, nas paredes. Então não foi imaginação."],
   ["DETETIVE","Preciso de respostas. E preciso delas agora."]]),
  stepDo(()=>showToast("BLACKMOOR · 4H DA MANHÃ"))
 ]);
}
function barConfrontation(){
 const st=state.story;
 sequence([
  ["NARRAÇÃO","Ele entra no bar diferente: pálido, olhos fundos, sem a educação das outras visitas."],
  ["DETETIVE","Quem esteve aqui nas últimas noites? Gente estranha. Que não bebe, não conversa, não olha para ninguém."],
  ["DONO DO BAR","Já disse que não sei de—"],
  ["NARRAÇÃO","A mão dele bate no balcão com força. Copos tremem. O bar inteiro fica em silêncio."],
  ["DETETIVE","Minha esposa foi levada. Outras mulheres também. E o chão deste bar está coberto de marcas que só aparecem com a luz certa. Eu vi. Então não minta para mim."],
  ["DONO DO BAR","...Está bem. Está bem! Um grupo estranho. Capuzes, sempre em silêncio, pagando em moedas velhas. Vieram algumas noites e pararam de vir."],
  ["DONO DO BAR","Deixaram uma coisa para trás, debaixo do balcão. Eu ia jogar fora. Toma. Não quero isso aqui."],
  ["NARRAÇÃO","Uma chave pesada, de ferro escuro. No cabo, gravado em relevo, um polvo de tentáculos enrolados."],
  ["DETETIVE","Um polvo. Como o desenho. Como os símbolos."],
  ["DONO DO BAR","Agora sai daqui. E não volta. Se eles souberem que eu falei... sai."]],
  ()=>{st.barConfronted=true;st.hasKey=true;st.stage="key";
   addItem("Chave do polvo","Uma chave pesada de ferro escuro, deixada no bar por um grupo estranho de capuzes. No cabo, um polvo gravado em relevo.","assets/items/chave_polvo.png?v=20261221p15");
   addJournal("A chave do polvo","Confrontado, o dono do Anchor entregou o que um grupo estranho de capuzes deixou no bar: uma chave de ferro escuro com um polvo gravado no cabo. A noite avançou: são 5h da manhã.");
   setClock("BLACKMOOR · 1926 · 5H DA MANHÃ");showToast("BLACKMOOR · 5H DA MANHÃ");save()});
}
function hoodedScene(){
 const st=state.story;if(st.hoodedSeen)return;st.hoodedSeen=true;
 state.hooded={x:430,y:508,frame:0,frameT:0};
 runCutscene([
  stepDialogue([["NARRAÇÃO","Ao sair do bar, ele vê: no meio da rua escura, uma figura encapuzada atravessa a calçada sem pressa."]]),
  stepHoodedWalk(930),
  stepDialogue([
   ["DETETIVE","Ele entrou pelo portão da casa abandonada. Como quem volta para casa."],
   ["DETETIVE","E a inscrição no ferro... é o mesmo polvo da chave."]]),
  stepDo(()=>{addJournal("A figura encapuzada","Ao sair do bar com a chave, uma figura encapuzada atravessou a rua e entrou pelo portão da casa abandonada. A inscrição no portão é o mesmo polvo gravado na chave.");save();showToast("O PORTÃO, NO FIM DA RUA")})
 ]);
}
function stepHoodedWalk(tx){return dt=>{const hd=state.hooded;if(!hd)return true;
 hd.x+=52*dt;hd.frameT+=dt;if(hd.frameT>0.16){hd.frameT=0;hd.frame=(hd.frame+1)%4}
 if(hd.x>=tx){state.hooded=null;return true}return false}}

function inspectDrawing(){
 showDialogueImage("assets/items/desenho_aluno.jpg?v=20261216p1");
 if(state.story.disappearanceSeen){
  const sawSymbol=state.story.symbolChecked;
  const lines=[
   ["DETETIVE","O desenho do aluno dela. Continua aqui, sobre o aparador."]
  ];
  if(sawSymbol)lines.push(["DETETIVE","Aquele símbolo... Eu já vi isso hoje. Na parede do quarto."],
   ["DETETIVE","Preciso levar isto comigo. É a única ligação que eu tenho."]);
  else lines.push(["DETETIVE","Depois do que aconteceu esta noite, não consigo olhar para isto como um desenho qualquer. Vou levar comigo."]);
  sequence(lines,()=>{state.story.drawingSeen=true;state.story.drawingCollected=true;addItem("Desenho do aluno",sawSymbol?"O desenho macabro que um aluno entregou à esposa: uma figura alta de cabeça de polvo e, ao lado, um olho dentro de um anel de tentáculos. O símbolo é o mesmo encontrado na parede do quarto.":"O desenho macabro que um aluno entregou à esposa: uma figura alta de cabeça de polvo e, ao lado, um olho dentro de um anel de tentáculos.","assets/items/desenho_aluno.jpg?v=20261216p1");addJournal("O desenho, outra vez",sawSymbol?"O olho cercado de tentáculos no desenho do aluno é o mesmo símbolo marcado na parede do quarto na noite do desaparecimento. O detetive guardou o desenho no caderno.":"O detetive guardou o desenho do aluno no caderno. Depois do desaparecimento, ele não parece mais um desenho qualquer.","assets/items/desenho_aluno.jpg?v=20261216p1");save()});
  return;
 }
 if(!state.story.drawingSeen){
  state.story.drawingSeen=true;
  if(!wifeInLivingRoom()){
   sequence([
    ["DETETIVE","Um desenho de um dos alunos dela, sobre o aparador. Que símbolo estranho..."],
    ["DETETIVE","Macabro, eu diria. Ela deve ter deixado aqui para devolver amanhã."]
   ],()=>{addJournal("O desenho do aluno","Um dos alunos da esposa fez um desenho estranho, quase macabro: uma figura alta de cabeça de polvo, tentáculos no lugar da boca, e ao lado um olho dentro de um anel de tentáculos. Ela o deixou sobre o aparador da sala.","assets/items/desenho_aluno.jpg?v=20261216p1");save()});
   return;
  }
  sequence([
   ["DETETIVE","Que desenho é esse?"],
   ["ESPOSA","Um dos meus alunos fez para mim. Esquisito, não é?"],
   ["DETETIVE","Macabro, eu diria."],
   ["ESPOSA","Você não viu nada. Outro desenhou um macaco tocando trompete."]
  ],()=>{addJournal("O desenho do aluno","Um dos alunos da esposa fez um desenho estranho, quase macabro: uma figura alta de cabeça de polvo, tentáculos no lugar da boca, e ao lado um olho dentro de um anel de tentáculos. Ela o deixou sobre o aparador da sala.","assets/items/desenho_aluno.jpg?v=20261216p1");save()});
 }else say("DETETIVE","O desenho do aluno dela. Continua me incomodando, sem eu saber por quê.");
}
function startDinner(){
 if(state.story.dinnerDone){say("DETETIVE","A mesa ainda guarda o calor da refeição. Foi bom ter passado a noite com ela.");return}
 if(!state.story.wifeMet){
  sequence([["ESPOSA","Antes do jantar, venha me dar um beijo. Você mal chegou e já está examinando a sala como se fosse uma cena de crime."],["DETETIVE","É um hábito difícil de abandonar."]],()=>{state.story.wifeMet=true;save()});
  return;
 }
 // Sem encenação por enquanto: a conversa, um fade com a lembrança
 // do jantar, e a sala já sem ela — foi para o quarto.
 runCutscene([
  stepDialogue([
   ["ESPOSA","O jantar está pronto. Eu estava esperando você terminar sua investigação da sala."],
   ["DETETIVE","Não sabia que havia um prazo."],
   ["ESPOSA","Há. A comida não fica quente para sempre."],
   ["DETETIVE","Então não devemos deixar que se perca."],
   ["ESPOSA","Fiz ensopado. A senhora Bell trouxe batatas do mercado e me deu mais do que eu poderia usar sozinha."],
   ["DETETIVE","A senhora Bell continua tentando alimentar a rua inteira?"],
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
  stepDo(()=>{state.wifeAnim.mode="hidden";
   state.story.dinnerDone=true;state.story.stage="afterDinner";setClock("BLACKMOOR · 1926 · 10 DA NOITE");setEntityFlag("dinner","mealCompleted",true);
   addJournal("O jantar","Durante o jantar, o casal conversou sobre a escola, a vizinhança e os pequenos planos para o dia seguinte. A esposa pediu que ele buscasse um livro para a aula.");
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
   ["ESPOSA","Não se esqueça. Boa noite."],
   ["DETETIVE","Boa noite."]
  ]),
  stepFade(1),
  stepDialogue([["NARRAÇÃO","A casa adormece aos poucos. Lá fora, a noite está seca e silenciosa."]]),
  stepDo(()=>{state.casual=true;state.startled=true;state.wifeAnim.mode="idle";state.wifeAnim.x=662;state.wifeAnim.y=512;
   state.player.x=495;state.player.y=522;state.player.dir="south";state.player.path=[];state.player.moving=false;
   state.story.slept=true;state.story.stage="noise";setClock("BLACKMOOR · 1926 · 2H DA MANHÃ");
   state.player.entity.flags.slept=true;state.player.entity.flags.heardNoise=true;
   addJournal("O ruído da madrugada","Um barulho vindo do corredor despertou você. Sua esposa ainda estava ao seu lado quando você se levantou.");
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
  ["DETETIVE","Veio da porta ao fundo do corredor. As portas laterais dão para a sala e para o nosso quarto."],
  ["DETETIVE","A tranca está no lugar. Não parece que alguém entrou."],
  ["DETETIVE","Talvez tenha sido o vento. Esta casa estala quando a temperatura cai."],
  ["NARRAÇÃO","Então, atrás dele, um som abafado vem do quarto — madeira batendo, tecido arrastando, algo caindo no assoalho."],
  ["NARRAÇÃO","E um grito. O grito dela, cortado no meio."],
  ["DETETIVE","Querida?!"]
 ],()=>{
  state.story.soundChecked=true;state.story.stage="return";state.player.entity.flags.wifeGone=true;
  addJournal("A porta da frente","A porta está trancada por dentro. Não há sinal evidente de arrombamento. Foi então que um segundo ruído veio do quarto — e o grito dela.");
  save();showToast("CORRA PARA O QUARTO · SAÍDA À DIREITA");
 });
}
function revealDisappearance(){
 if(state.story.disappearanceSeen)return;
 state.story.disappearanceSeen=true;setEntityFlag("wife","disappearanceObserved",true);state.story.stage="missing";
 sequence([
  ["NARRAÇÃO","Você volta pelo corredor o mais rápido que consegue. O silêncio que se segue é pior que o ruído."],
  ["DETETIVE","Querida?!"],
  ["DETETIVE","...Não."],
  ["DETETIVE","Ela gritou. Eu ouvi ela gritar."],
  ["DETETIVE","O lado dela está vazio."],
  ["DETETIVE","O lençol está amarrotado. Ela estava aqui há pouco..."],
  ["DETETIVE","Querida?"],
  ["DETETIVE","A janela. Eu me lembro de ter fechado a janela."],
  ["DETETIVE","Não há ninguém no corredor. A porta da frente continua trancada."],
  ["NARRAÇÃO","Uma corrente de ar frio atravessa o quarto. A cortina se ergue devagar diante da janela aberta."],
  ["DETETIVE","Não... Onde você está?"],
  ["NARRAÇÃO","Pela primeira vez naquela noite, o silêncio da casa parece responder."]
 ],()=>{
  addJournal("O desaparecimento","Depois de investigar o ruído junto à porta da frente, você voltou ao quarto. A cama estava vazia, a janela aberta e sua esposa havia desaparecido. A porta da frente permanecia trancada.");
  save();showToast("EXAMINE OS VESTÍGIOS NO QUARTO");
 });
}
function inspectWindow(){
 if(!state.story.disappearanceSeen){say("DETETIVE","A janela está fechada. A noite lá fora está seca e quieta.");return}
 if(!state.story.windowChecked){
  state.story.windowChecked=true;
  sequence([
   ["DETETIVE","A trava não está quebrada. Não há marcas de ferramenta."],
   ["DETETIVE","Mas eu tenho certeza de que fechei esta janela."],
   ["DETETIVE","O parapeito está molhado... mas não choveu. De onde veio esta água?"]
  ],()=>{addJournal("A janela aberta","A janela estava fechada antes de dormir. A trava não apresenta sinais de arrombamento. Há umidade salgada no parapeito.");addItem("Fragmento de tecido úmido","Um pequeno fiapo preso à madeira do parapeito. Está frio e cheira a maresia.");checkPrologueEnd()});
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
   ["DETETIVE","Um olho cercado de tentáculos, marcado na parede. Está úmido ao toque, como se tivesse sido desenhado com água... água salgada."]
  ];
  if(state.story.drawingSeen)lines.push(["DETETIVE","Espera. Eu conheço este símbolo. É o mesmo do desenho que o aluno dela fez. O desenho macabro, no aparador da sala."]);
  else lines.push(["DETETIVE","Não reconheço este símbolo. Mas alguém o deixou aqui de propósito."]);
  sequence(lines,()=>{addJournal("O símbolo na parede","Um símbolo foi marcado na parede do quarto, úmido como o rastro no assoalho."+(state.story.drawingSeen?" É o mesmo símbolo do desenho que um aluno entregou à esposa naquela tarde.":""));checkPrologueEnd()});
 }else say("DETETIVE","O símbolo continua na parede. Preciso descobrir o que ele significa.");
}
function inspectBedroomPainting(){sequence([["DETETIVE","Um quadro do mar. Ela comprou numa feira, anos atrás — disse que era o mar mais perto que Blackmoor já teve."],["DETETIVE","Ela sempre quis morar perto da costa. Um dia, quem sabe."]],()=>addJournal("O quadro do quarto","Uma pequena paisagem do mar pendurada no quarto. Blackmoor fica longe da costa; o quadro é o jeito dela de ter o mar por perto."));}
function inspectDresser(){
 if(state.story.disappearanceSeen){sequence([["DETETIVE","A cômoda dela. As coisas dela continuam aqui — escova, pequenos frascos, papéis dobrados."],["DETETIVE","Quem entrou neste quarto não veio procurar objetos."]],()=>addJournal("A cômoda","Os pertences da esposa permanecem na cômoda. Quem entrou no quarto não parecia procurar objetos."));return}
 sequence([["DETETIVE","A cômoda dela. As coisas estão organizadas como sempre: escova, pequenos frascos e papéis dobrados."],["DETETIVE","Não há sinal de que alguém tenha remexido nas gavetas."]],()=>addJournal("A cômoda","A cômoda permanece organizada. Não há sinais evidentes de que tenha sido aberta às pressas."));
}
function inspectBedsideTable(){sequence([["DETETIVE","O livro que ela estava lendo ficou ao lado da lamparina. A página está marcada."],["DETETIVE","Acho que ela pretendia continuar amanhã."]],()=>addJournal("O criado-mudo","Um livro permanece ao lado da lamparina, com a página marcada. A esposa provavelmente estava lendo antes de dormir."));}
function checkPrologueEnd(){
 if(state.story.windowChecked&&state.story.traceChecked&&state.story.symbolChecked&&state.story.stage!=="prologueComplete"){
  state.story.stage="prologueComplete";
  sequence([
   ["NARRAÇÃO","Você registra cada detalhe. A janela aberta. A água salgada. O símbolo na parede."],
   ["DETETIVE","A porta estava trancada. Não há sinais de invasão. E ela simplesmente desapareceu."],
   ["DETETIVE","Não tenho arma, não tenho treinamento, não tenho nem um caso grande no currículo. Só tenho isto: três pistas que não deveriam existir."],
   ["DETETIVE","Vou encontrá-la. Não importa o que aconteceu aqui."],
   ["NARRAÇÃO","Naquela madrugada, a busca por sua esposa começou. E Blackmoor deixou de parecer a cidade tranquila que você conhecia."]
  ],()=>{addJournal("O desaparecimento","A esposa desapareceu sem explicação. A investigação começa com três elementos: uma janela aberta, água salgada no assoalho e um símbolo marcado na parede."+(state.story.drawingSeen?" O símbolo é o mesmo do desenho do aluno.":""));save();showToast("A INVESTIGAÇÃO COMEÇA")});
 }
}

const sceneBackgrounds={living:new Image(),hall:new Image(),bedroomBefore:new Image(),bedroomAfter:new Image(),street1:new Image(),street2:new Image(),police:new Image(),lodgings:new Image(),bar:new Image(),chemist:new Image()};
const sceneFiles={living:"living-room-1926.jpg",hall:"hallway-1926.jpg",bedroomBefore:"bedroom-before-disappearance.jpg",bedroomAfter:"bedroom-after-disappearance.jpg",street1:"street-1-1926.jpg",street2:"street-2-1926.jpg",police:"police-1926.jpg",lodgings:"lodgings-1926.jpg",bar:"bar-1926.jpg",chemist:"chemist-1926.jpg"};
Object.entries(sceneBackgrounds).forEach(([key,img])=>{
 img.onload=()=>console.info("Cenário carregado:",key,img.naturalWidth+"×"+img.naturalHeight);
 img.onerror=()=>console.error("Falha ao carregar cenário:",key,"assets/scenes/"+sceneFiles[key]);
 img.src="assets/scenes/"+sceneFiles[key]+"?v="+(key==="chemist"?"20261221p12":(key==="bar"?"20261221p7":(key==="lodgings"?"20261221p5":(key==="police"?"20261221p2":"20261220p1"))));
});
// Máscara do "C" do The Anchor, extraída dos pixels acesos da própria letra
// no fundo: o escurecimento cai só sobre o glifo, sem bola nem quadrado.
const ANCHOR_C_OFF=new Image(),ANCHOR_C_GLOW=new Image();
ANCHOR_C_OFF.src="assets/scenes/anchor-c-off.png?v=20261221p1";
ANCHOR_C_GLOW.src="assets/scenes/anchor-c-glow.png?v=20261221p1";
// Atendente da delegacia e a frente do balcão (recorte do próprio fundo,
// desenhado sobre ela para ela ficar atrás do balcão de verdade).
const ATTENDANT_IMG=new Image();ATTENDANT_IMG.src="assets/source/character-frames/attendant/idle-01.png?v=20261221p2";
// Atendente mexendo em papéis e os dois policiais das 4h: ciclos calmos de 4 quadros.
const ATTENDANT_PAPERS=[],OFFICER1_TALK=[],OFFICER2_TALK=[];
for(let i=1;i<=4;i++){
 const a=new Image();a.src="assets/source/character-frames/attendant/papers-0"+i+".png?v=20261221p3";ATTENDANT_PAPERS.push(a);
 const o1=new Image();o1.src="assets/source/character-frames/officer1/talk-0"+i+".png?v=20261221p3";OFFICER1_TALK.push(o1);
 const o2=new Image();o2.src="assets/source/character-frames/officer2/talk-0"+i+".png?v=20261221p3";OFFICER2_TALK.push(o2);
}
function attendantFrame(t){const c=t%12;if(c<3)return 0;if(c<4.2)return 1;if(c<7)return 3;if(c<8.6)return 2;return 0}
function officer1Frame(t){const c=t%7;if(c<1.8)return 0;if(c<3.4)return 2;if(c<5)return 1;return 3}
function officer2Frame(t){const c=(t+2.5)%8;if(c<2.4)return 0;if(c<3.6)return 1;if(c<5.6)return 0;if(c<6.8)return 2;return 3}
const POLICE_COUNTER_IMG=new Image();POLICE_COUNTER_IMG.src="assets/scenes/police-counter.png?v=20261221p14";
// Marido da pensão andando na calçada e dona da pensão em repouso calmo.
const HUSBAND_WALK=[],HUSBAND_IDLE=[],OWNER_IDLE=[];
for(let i=1;i<=6;i++){const a=new Image();a.src="assets/source/character-frames/husband/walk-0"+i+".png?v=20261221p6";HUSBAND_WALK.push(a)}
for(let i=1;i<=4;i++){const a=new Image();a.src="assets/source/character-frames/husband/idle-0"+i+".png?v=20261221p6";HUSBAND_IDLE.push(a)}
for(let i=1;i<=4;i++){const a=new Image();a.src="assets/source/character-frames/owner/idle-0"+i+".png?v=20261221p5";OWNER_IDLE.push(a)}
const LODGINGS_DESK_IMG=new Image();LODGINGS_DESK_IMG.src="assets/scenes/lodgings-desk.png?v=20261221p14";
function ownerFrame(t){const c=t%14;if(c<4.5)return 0;if(c<7)return 1;if(c<9.5)return 0;if(c<11.5)return 2;if(c<12.8)return 3;return 0}
// Bar: dono atrás do balcão, duas garotas, o bêbado sentado e o fumante da rua.
const BAROWNER_IDLE=[],GIRL1_IDLE=[],GIRL2_IDLE=[],SMOKER_IDLE=[],DRUNK_IDLE=[];
for(let i=1;i<=4;i++){
 const a=new Image();a.src="assets/source/character-frames/barowner/idle-0"+i+".png?v=20261221p7";BAROWNER_IDLE.push(a);
 const b=new Image();b.src="assets/source/character-frames/girl1/idle-0"+i+".png?v=20261221p7";GIRL1_IDLE.push(b);
 const c=new Image();c.src="assets/source/character-frames/girl2/idle-0"+i+".png?v=20261221p7";GIRL2_IDLE.push(c);
 const d=new Image();d.src="assets/source/character-frames/smoker/idle-0"+i+".png?v=20261221p7";SMOKER_IDLE.push(d);
 const e=new Image();e.src="assets/source/character-frames/drunk/idle-0"+i+".png?v=20261221p7";DRUNK_IDLE.push(e);
}
const BAR_COUNTER_IMG=new Image();BAR_COUNTER_IMG.src="assets/scenes/bar-counter.png?v=20261221p14";
const BAR_BOX_IMG=new Image();BAR_BOX_IMG.src="assets/scenes/bar-box.png?v=20261221p10";
const BAR_GLASS_IMG=new Image();BAR_GLASS_IMG.src="assets/scenes/bar-glass.png?v=20261221p11";
function barOwnerFrame(t){const c=t%13;if(c<4)return 0;if(c<5.6)return 1;if(c<8.5)return 0;if(c<10.5)return 2;return 3}
function girl1Frame(t){const c=t%9;if(c<2.6)return 0;if(c<4)return 1;if(c<6.2)return 2;if(c<7.4)return 3;return 0}
function girl2Frame(t){const c=(t+3)%10;if(c<2.8)return 0;if(c<5)return 1;if(c<7.2)return 2;if(c<8.6)return 3;return 1}
function smokerFrame(t){const c=t%11;if(c<4)return 0;if(c<5.4)return 1;if(c<8)return 2;if(c<9.6)return 3;return 0}
function drunkFrame(t){const c=t%12;if(c<3.5)return 0;if(c<5)return 1;if(c<7.5)return 0;if(c<9.5)return 2;return 3}
// Farmácia: atendente tatuado mexendo nas coisas do balcão.
const PHARMACIST_IDLE=[];
for(let i=1;i<=4;i++){const a=new Image();a.src="assets/source/character-frames/pharmacist/idle-0"+i+".png?v=20261221p12";PHARMACIST_IDLE.push(a)}
const CHEMIST_COUNTER_IMG=new Image();CHEMIST_COUNTER_IMG.src="assets/scenes/chemist-counter.png?v=20261221p14";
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
   hb.x+=hb.dir*38*dt;hb.frameT+=dt;
   if(hb.frameT>0.12){hb.frameT=0;hb.frame=(hb.frame+1)%6}
   if(hb.x>=562){hb.x=562;hb.dir=-1;hb.pause=3.2;hb.idleT=0}
   if(hb.x<=502){hb.x=502;hb.dir=1;hb.pause=3.2;hb.idleT=0}
  }
 }
 if(obj){obj.x=hb.x;obj.touchX=hb.x;obj.hintX=hb.x;obj.touchRect={x:hb.x-24,y:372,w:48,h:110}}
}
// Bastão de luz negra: asset separado sobre o balcão, removido ao ser pego.
const BATON_IMG=new Image();BATON_IMG.src="assets/items/bastao_luz_negra.png?v=20261221p4";
const CHARACTER_FRAMES={detective:{},wife:{}};
const CHARACTER_DIRECTIONS=["north","south","east","west"];
const CHARACTER_FRAME_COUNTS={detective:{north:8,south:8,east:6,west:6},wife:{north:4,south:4,east:4,west:4}};
for(const character of ["detective","wife"]){
 for(const dir of CHARACTER_DIRECTIONS){
  CHARACTER_FRAMES[character][dir]=[];
  for(let frame=1;frame<=CHARACTER_FRAME_COUNTS[character][dir];frame++){
   const img=new Image();
   img.onload=()=>console.info("Frame carregado:",character,dir,frame,img.naturalWidth+"×"+img.naturalHeight);
   img.onerror=()=>console.warn("Falha no frame:",character,dir,frame);
   img.src="assets/source/character-frames/"+character+"/"+dir+"-"+String(frame).padStart(2,"0")+".png?v=20261210p1";
   CHARACTER_FRAMES[character][dir].push(img);
  }
 }
}
// Repouso do detetive: 4 quadros de respiração e 1 de pegar o livro, usados quando ele fica parado.
const IDLE_FRAMES=[],BOOK_FRAME=new Image();
for(let frame=1;frame<=4;frame++){
 const img=new Image();
 img.onerror=()=>console.warn("Falha no frame de repouso:",frame);
 img.src="assets/source/character-frames/detective/idle-"+String(frame).padStart(2,"0")+".png?v=20261211p1";
 IDLE_FRAMES.push(img);
}
BOOK_FRAME.onerror=()=>console.warn("Falha no frame do livro");
BOOK_FRAME.src="assets/source/character-frames/detective/book-01.png?v=20261211p1";
function idleImage(){
 const t=state.player.idleTime;
 // Depois de 5s parado, ele pega o livro por 2,5s e guarda; repete a cada 15s parado.
 if(t>=10&&((t-10)%10)<2.5)return BOOK_FRAME;
 return IDLE_FRAMES[Math.floor(t/0.45)%4]||IDLE_FRAMES[0];
}
const WIFE_IDLE=[],WIFE_PAJAMA=[],SEATED_IMAGES={},CASUAL_IMAGES={};
["idle","startled","walk-1","walk-2","walk-3","walk-4"].forEach(k=>{const img=new Image();img.src="assets/source/character-frames/detective/casual-"+k+".png?v=20261216p1";CASUAL_IMAGES[k]=img});
for(let i=1;i<=6;i++){const img=new Image();img.src="assets/source/character-frames/wife/idle-0"+i+".png?v=20261216p1";WIFE_IDLE.push(img)}
for(let i=1;i<=4;i++){const img=new Image();img.src="assets/source/character-frames/wife/pajama-"+i+".png?v=20261216p2";WIFE_PAJAMA.push(img)}
["detective","wife"].forEach(k=>{const img=new Image();img.src="assets/source/character-frames/"+k+"/seated.png?v=20261216p3";SEATED_IMAGES[k]=img});
const FURNITURE_IMAGES={};
const FURNITURE_FILES=["sofa","poltrona","lareira","mesa_jantar","cristaleira","tapete","cama_casal","guarda_roupa","escrivaninha","mesa_cabeceira","cama_desarrumada","escrivaninha_pos","mesa_cabeceira_lamparina_apagada","tapete_dobrado","foto_fabrica","simbolo_parede","porta","cama_dormindo"];
FURNITURE_FILES.forEach(id=>{const img=new Image();img.onload=()=>console.info("Móvel carregado:",id);img.onerror=()=>console.warn("Falha ao carregar móvel:",id);img.src="assets/interiors/furniture/"+id+".png?v=20261216p2";FURNITURE_IMAGES[id]=img;});
const SCENE_PROPS={
 living:[
  {id:"living_rug",asset:"tapete",x:150,y:540,w:660,h:58,layer:"floor"},
  {id:"living_armchair",asset:"poltrona",x:30,y:520,w:118,h:142},
  {id:"fire",asset:"lareira",x:210,y:492,w:245,h:205},
  {id:"bookcase",asset:"cristaleira",x:455,y:492,w:155,h:215},
  {id:"dinner",asset:"mesa_jantar",x:620,y:512,w:280,h:165},
  {id:"photoFactory",asset:"foto_fabrica",x:385,y:254,w:70,h:89},
  ,{id:"livingDoorProp",asset:"porta",x:730,y:482,w:118,h:195,sortY:460},
  {id:"frontDoorProp",asset:"porta",x:-24,y:482,w:118,h:195,sortY:460}
 ],
 hall:[],
 bedroom:[
  {id:"bedroom_rug",asset:"tapete",assetAfter:"tapete_dobrado",x:190,y:540,w:580,h:58,layer:"floor"},
  {id:"dresser",asset:"escrivaninha",assetAfter:"escrivaninha_pos",x:110,y:530,w:230,h:150},
  {id:"bed",asset:"cama_casal",assetAfter:"cama_desarrumada",x:355,y:518,w:280,h:160},
  {id:"bedsideTable",asset:"mesa_cabeceira",assetAfter:"mesa_cabeceira_lamparina_apagada",x:685,y:530,w:135,h:105},
  {id:"wallSymbol",asset:"simbolo_parede",x:728,y:440,w:84,h:84},
  {id:"bedroomDoorProp",asset:"porta",x:-24,y:482,w:118,h:195,sortY:460},
  {id:"wardrobe",asset:"guarda_roupa",x:838,y:512,w:108,h:208}
 ]
};
const SCENE_PROP_DEFINITIONS={
 living_rug:{kind:"decoration",properties:{inspectable:false,depthSorting:"y-axis"},flags:{}},
 living_sofa:{kind:"furniture",properties:{usable:true,blocksMovement:true,depthSorting:"y-axis"},flags:{inspected:false},colliderIds:["sofa_footprint"]},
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
 const img=sceneBackgrounds[key];
 if(img&&img.complete&&img.naturalWidth){
  // Cenários largos (20:9) centrados: no computador 16:9 aparece o centro
  // da sala; no celular deitado a sala inteira, sem bordas nem esticar.
  const dw=H*img.naturalWidth/img.naturalHeight;
  ctx.drawImage(img,(VIEW_W-dw)/2,0,dw,H);
 }else{ctx.fillStyle="#211f1d";ctx.fillRect(0,0,VIEW_W,H)}
}
function updatePlayer(dt){
 const p=state.player;
 if(p.moving&&p.path.length){
  const target=p.path[0],dx=target.x-p.x,dy=target.y-p.y,d=Math.hypot(dx,dy),step=p.speed*dt;
  if(d<=step+1){p.x=target.x;p.y=target.y;p.path.shift()}else{p.x+=dx/d*step;p.y+=dy/d*step}
  p.moving=p.path.length>0;
  if(!p.moving&&state.pendingRoom){const to=state.pendingRoom;state.pendingRoom=null;transitionRoom(to);return}
  if(!p.moving&&state.pendingObject){const targetObject=state.pendingObject;state.pendingObject=null;interact(targetObject)}
  p.dir=Math.abs(dx)>Math.abs(dy)?(dx>0?"east":"west"):(dy>0?"south":"north");
  if(p.moving){const frameInterval=(p.dir==="east"||p.dir==="west")?0.12:0.09;p.animElapsed+=dt;while(p.animElapsed>=frameInterval){p.animElapsed-=frameInterval;p.animFrame=(p.animFrame+1)%CHARACTER_FRAME_COUNTS.detective[p.dir];}}
 }
 // O tempo parado conta sempre que ele não está andando (antes, só contava dentro do passo).
 if(p.moving){p.idleTime=0}else{p.animFrame=0;p.animElapsed=0;p.idleTime+=dt;}
 if(!walkable(p.x,p.y)){const safe=clampToWalkable(p.x,p.y);p.x=safe.x;p.y=safe.y;p.path=[];p.moving=false;state.pendingObject=null;state.pendingRoom=null}
}
// Escala do detetive por cenário, medida contra as portas desenhadas:
// casa porta ~195px e ele 174; rua trecho 1 portas ~111px, trecho 2 ~165px
// (a câmera do trecho 2 é mais perto). Sem isso ele era maior que as portas.
function detectiveScale(){return state.room==="street1"?.60:(state.room==="street2"?.85:(state.room==="police"?1.35:(state.room==="lodgings"||state.room==="bar"||state.room==="chemist"?1.28:1)))}
function drawCharacterEntity(kind,dir,frame,x,y,depth){
 if(kind==="detective")depth*=detectiveScale();
 const h=(kind==="detective"?174:166)*depth;
 ctx.save();ctx.fillStyle="#0b1010aa";ctx.beginPath();ctx.ellipse(x,y,15*depth,5*depth,0,0,Math.PI*2);ctx.fill();ctx.restore();
 drawDirectionalSprite(kind,dir,frame,x,y,h);
}

// --- Animações de cena: esposa viva, jantar sentado, dormir com fade ---
state.wifeAnim={x:480,y:512,dir:"south",mode:"idle",t:0,tx:480,ty:512,frame:0,frameT:0};
state.cutscene=null;state.casual=false;state.fade=0;state.fadeTarget=0;state.sleeping=false;state.seated=false;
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
function runCutscene(steps){state.cutscene={steps,index:0}}
function stepWalkWife(tx,ty){return dt=>{const w=state.wifeAnim;w.mode="walk";
 const dx=tx-w.x,dy=ty-w.y,d=Math.hypot(dx,dy);
 if(d<4){w.x=tx;w.y=ty;w.mode="idle";w.dir="south";return true}
 const sp=95*dt;w.x+=dx/d*Math.min(sp,d);w.y+=dy/d*Math.min(sp,d);
 w.dir=Math.abs(dx)>Math.abs(dy)?(dx>0?"east":"west"):(dy>0?"south":"north");
 w.frameT+=dt;if(w.frameT>0.16){w.frameT=0;w.frame=(w.frame+1)%4}
 return false}}
function stepWalkDetective(tx,ty){let started=false;return dt=>{const p=state.player;
 if(!started){started=true;p.path=findPath(p.x,p.y,tx,ty);p.moving=p.path.length>0}
 return !p.moving}}
function stepFade(target,rate=1.4){return dt=>{state.fadeTarget=target;
 const dir=target>state.fade?1:-1;state.fade=Math.max(0,Math.min(1,state.fade+dir*dt*rate));
 return Math.abs(state.fade-target)<0.02}}
function stepWait(sec){let t=0;return dt=>{t+=dt;return t>=sec}}
function stepSymbols(target,rate=.45){return dt=>{const dir=target>state.symbolsAlpha?1:-1;
 state.symbolsAlpha=Math.max(0,Math.min(1,state.symbolsAlpha+dir*dt*rate));
 return Math.abs(state.symbolsAlpha-target)<0.02}}
function stepDo(fn){return ()=>{fn();return true}}
function stepDialogue(lines){let started=false,done=false;return ()=>{
 if(!started){started=true;sequence(lines,()=>{done=true})}
 return done}}
function updateCutscene(dt){
 state.wifeAnim.t+=dt;
 if(state.fadeTarget!==state.fade&&!state.cutscene){
  const dir=state.fadeTarget>state.fade?1:-1;
  state.fade=Math.max(0,Math.min(1,state.fade+dir*dt*1.4));}
 if(!state.cutscene)return;
 const step=state.cutscene.steps[state.cutscene.index];
 if(step&&step(dt)){state.cutscene.index++;
  if(state.cutscene.index>=state.cutscene.steps.length)state.cutscene=null}
}
function drawSeated(kind,x,y){
 const img=SEATED_IMAGES[kind];if(!img||!img.complete||!img.naturalWidth)return;
 const h=186,wd=h*(img.naturalWidth/img.naturalHeight);
 ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(img,x-wd/2,y-h,wd,h);ctx.restore();
}
function drawSceneEntities(t){
 const p=state.player,floorTop=rooms[state.room].walk.y;
 const depth=.94+Math.max(0,Math.min(1,(p.y-floorTop)/Math.max(1,540-floorTop)))*.20;
 const entities=[];
 (SCENE_PROPS[state.room]||[]).forEach(prop=>{
  if(prop.id==="wallSymbol"&&!state.story.disappearanceSeen)return;
  entities.push({sortY:prop.layer==="floor"?0:(prop.sortY??((prop.y??0)-18)),draw:()=>{
  const assetId=(state.room==="bedroom"&&state.story.disappearanceSeen&&prop.assetAfter)?prop.assetAfter:prop.asset;
  if(prop.id==="bed"&&state.sleeping){
   const img=FURNITURE_IMAGES["cama_dormindo"];
   if(img&&img.complete&&img.naturalWidth){ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(img,prop.x,prop.y-prop.h,prop.w,prop.h);ctx.restore()}
   return;
  }
  const img=FURNITURE_IMAGES[assetId];if(!img||!img.complete||!img.naturalWidth)return;
  ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(img,prop.x,prop.y-prop.h,prop.w,prop.h);ctx.restore();
 }});});
 // A esposa está num cômodo só: sala antes do jantar, quarto depois dele,
 // e some do quarto só no momento em que ele sai para o corredor.
 const wifeRoom=state.story.disappearanceSeen||state.player.entity.flags.wifeGone?null:(hasSlept()?"bedroom":(state.story.dinnerDone?"bedroom":"living"));
 const w=state.wifeAnim;
 if(state.room==="police"){
  if(state.story.afterFaint){
   // 4h: a atendente sumiu; dois policiais conversam no canto, longe do balcão.
   const drawOfficer=(frames,frame,x)=>{
    const img=frames[frame];if(!img||!img.complete||!img.naturalWidth)return;
    const breathe=1+Math.sin(t/1000*1.1+x)*0.003,h=240*breathe,wd=h*(img.naturalWidth/img.naturalHeight);
    ctx.save();ctx.fillStyle="#0b1010aa";ctx.beginPath();ctx.ellipse(x,503,20,6,0,0,Math.PI*2);ctx.fill();ctx.restore();
    ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(img,x-wd/2,503-h,wd,h);ctx.restore();
   };
   entities.push({sortY:502,draw:()=>drawOfficer(OFFICER2_TALK,officer2Frame(t/1000),262)});
   entities.push({sortY:503,draw:()=>drawOfficer(OFFICER1_TALK,officer1Frame(t/1000),368)});
  }else{
  // Atendente atrás do balcão, mexendo em papéis; de vez em quando levanta o olhar, desdenhosa.
  entities.push({sortY:455,draw:()=>{
   const img=ATTENDANT_PAPERS[attendantFrame(t/1000)]||ATTENDANT_IMG;if(!img.complete||!img.naturalWidth)return;
   const breathe=1+Math.sin(t/1000*1.2)*0.003,h=238*breathe,wd=h*(img.naturalWidth/img.naturalHeight);
   ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(img,755-wd/2,478-h,wd,h);ctx.restore();
  }});
  }
  entities.push({sortY:456,draw:()=>{
   const img=POLICE_COUNTER_IMG;if(!img.complete||!img.naturalWidth)return;
   ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(img,420,320,660,170);ctx.restore();
   if(!state.story.blackLight&&BATON_IMG.complete&&BATON_IMG.naturalWidth){ // o bastão esquecido sobre o balcão (asset próprio)
    const pulse=.35+.2*Math.sin(t/300);
    ctx.save();ctx.fillStyle="rgba(150,110,255,"+pulse+")";ctx.beginPath();ctx.ellipse(592,322,16,9,0,0,Math.PI*2);ctx.fill();ctx.restore();
    ctx.save();ctx.translate(625,324);ctx.rotate(-.05);ctx.imageSmoothingEnabled=false;
    const bw=84,bh=bw*(BATON_IMG.naturalHeight/BATON_IMG.naturalWidth);
    ctx.drawImage(BATON_IMG,-bw/2,-bh/2,bw,bh);ctx.restore();
   }
  }});
 }
 if(state.room==="street1"){
  const hb=state.husband;
  entities.push({sortY:hb.y,draw:()=>{
   // nas pontas ele repousa: respira de cabeça baixa, mão na testa, olha em volta
   const resting=hb.pause>0;
   const idleIdx=hb.idleT<1.1?0:(hb.idleT<1.9?1:(hb.idleT<2.7?2:3));
   const img=resting?HUSBAND_IDLE[idleIdx]:HUSBAND_WALK[hb.frame];
   if(!img||!img.complete||!img.naturalWidth)return;
   const breathe=resting?1+Math.sin(hb.idleT*2.2)*0.006:1;
   const h=104*breathe,wd=h*(img.naturalWidth/img.naturalHeight);
   ctx.save();ctx.fillStyle="#0b1010aa";ctx.beginPath();ctx.ellipse(hb.x,hb.y,13,4,0,0,Math.PI*2);ctx.fill();ctx.restore();
   ctx.save();ctx.imageSmoothingEnabled=false;
   if(!resting&&hb.dir<0){ctx.translate(hb.x,hb.y);ctx.scale(-1,1);ctx.drawImage(img,-wd/2,-h,wd,h)}
   else ctx.drawImage(img,hb.x-wd/2,hb.y-h,wd,h);
   ctx.restore();
  }});
 }
 if(state.room==="street2"){
  // O fumante encostado na parede ao lado do bar: só ambiente, sem interação.
  entities.push({sortY:508,draw:()=>{
   const img=SMOKER_IDLE[smokerFrame(t/1000)];if(!img||!img.complete||!img.naturalWidth)return;
   const breathe=1+Math.sin(t/1000*1.15)*0.003,h=150*breathe,wd=h*(img.naturalWidth/img.naturalHeight);
   ctx.save();ctx.fillStyle="#0b1010aa";ctx.beginPath();ctx.ellipse(338,508,14,4,0,0,Math.PI*2);ctx.fill();ctx.restore();
   ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(img,338-wd/2,508-h,wd,h);ctx.restore();
   // fio de fumaça subindo do cigarro
   const s=t/1000;ctx.save();
   for(let i=0;i<3;i++){const ph=(s*.35+i/3)%1;
    ctx.fillStyle="rgba(200,205,215,"+(0.16*(1-ph))+")";
    ctx.beginPath();ctx.arc(356+Math.sin(ph*7+i)*4,392-ph*34,2.5+ph*5,0,Math.PI*2);ctx.fill();}
   ctx.restore();
  }});
 }
 if(state.room==="street2"&&state.hooded){
  const hd=state.hooded;
  entities.push({sortY:hd.y,draw:()=>{
   const img=HOODED_WALK[hd.frame];if(!img||!img.complete||!img.naturalWidth)return;
   const h=152,wd=h*(img.naturalWidth/img.naturalHeight);
   ctx.save();ctx.fillStyle="#0b1010aa";ctx.beginPath();ctx.ellipse(hd.x,hd.y,15,5,0,0,Math.PI*2);ctx.fill();ctx.restore();
   ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(img,hd.x-wd/2,hd.y-h,wd,h);ctx.restore();
  }});
 }
 if(state.room==="bar"){
  const drawNpc=(frames,frame,x,baseY,h,sortY,noShadow)=>entities.push({sortY:sortY??baseY,draw:()=>{
   const img=frames[frame];if(!img||!img.complete||!img.naturalWidth)return;
   const breathe=1+Math.sin(t/1000*1.2+x)*0.003,hh=h*breathe,wd=hh*(img.naturalWidth/img.naturalHeight);
   if(!noShadow){ctx.save();ctx.fillStyle="#0b1010aa";ctx.beginPath();ctx.ellipse(x,baseY,16,5,0,0,Math.PI*2);ctx.fill();ctx.restore();}
   ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(img,x-wd/2,baseY-hh,wd,hh);ctx.restore();
  }});
  drawNpc(DRUNK_IDLE,drunkFrame(t/1000),302,482,176,481); // sentado à mesa, sem interação
  // Dono mais ao fundo e um pouco menor (224px, base y456, abaixado mais 4px
  // pra alinhar com o balcão): o recorte do
  // balcão inclui o tampo (desde y318), então a superfície, a caixa e o copo
  // ficam na frente da barriga dele — ele lê atrás do balcão, não na frente.
  drawNpc(BAROWNER_IDLE,barOwnerFrame(t/1000),720,468,220,455,true);
  entities.push({sortY:456,draw:()=>{ // tampo + frente do balcão sobre o dono
   const img=BAR_COUNTER_IMG;if(!img.complete||!img.naturalWidth)return;
   ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(img,470,318,490,172);ctx.restore();
  }});
  entities.push({sortY:457,draw:()=>{ // caixa sobre o balcão, na frente do dono
   const img=BAR_BOX_IMG;if(!img.complete||!img.naturalWidth)return;
   ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(img,725,300,65,40);ctx.restore();
  }});
  entities.push({sortY:458,draw:()=>{ // copo sobre o balcão, na frente do dono
   const img=BAR_GLASS_IMG;if(!img.complete||!img.naturalWidth)return;
   ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(img,691,301.5,18,33.5);ctx.restore();
  }});
  // As duas juntas, à direita do dono, encostadas no balcão.
  drawNpc(GIRL1_IDLE,girl1Frame(t/1000),838,508,218);
  drawNpc(GIRL2_IDLE,girl2Frame(t/1000),912,512,218);
 }
 if(state.room==="chemist"){
  // Atendente atrás do balcão mexendo nas coisas; o recorte do balcão inclui
  // o tampo inteiro (desde y318) e todos os objetos sobre ele — balança,
  // almofariz, frascos, lamparina — na frente do corpo dele, nos 4 quadros.
  entities.push({sortY:455,draw:()=>{
   const img=PHARMACIST_IDLE[pharmacistFrame(t/1000)];if(!img||!img.complete||!img.naturalWidth)return;
   const breathe=1+Math.sin(t/1000*1.15)*0.003,h=240*breathe,wd=h*(img.naturalWidth/img.naturalHeight);
   ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(img,530-wd/2,460-h,wd,h);ctx.restore();
  }});
  entities.push({sortY:456,draw:()=>{
   const img=CHEMIST_COUNTER_IMG;if(!img.complete||!img.naturalWidth)return;
   ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(img,288,318,540,177);ctx.restore();
  }});
 }
 if(state.room==="lodgings"){
  entities.push({sortY:455,draw:()=>{
   const img=OWNER_IDLE[ownerFrame(t/1000)];if(!img||!img.complete||!img.naturalWidth)return;
   const breathe=1+Math.sin(t/1000*1.1)*0.003,h=240*breathe,wd=h*(img.naturalWidth/img.naturalHeight);
   ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(img,800-wd/2,480-h,wd,h);ctx.restore();
  }});
  entities.push({sortY:456,draw:()=>{
   const img=LODGINGS_DESK_IMG;if(!img.complete||!img.naturalWidth)return;
   ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(img,590,317.5,490,172.5);ctx.restore();
  }});
 }
 if(state.seated){
  entities.push({sortY:515,draw:()=>drawSeated("detective",678,514)});
  entities.push({sortY:515,draw:()=>drawSeated("wife",855,514)});
 }else if(wifeRoom===state.room&&!state.sleeping){
  if(w.mode==="hidden"&&!state.cutscene)w.mode="idle"; // ela já está no quarto esperando
  if(w.mode==="idle"&&!state.cutscene){ // posição de repouso por cômodo
   if(state.room==="living"&&!state.story.dinnerDone){w.x=480;w.y=512}
   if(state.room==="bedroom"){w.x=662;w.y=512}
  }
  entities.push({sortY:w.y,draw:()=>{
   if(w.mode==="walk")drawCharacterEntity("wife",w.dir,w.frame,w.x,w.y,1);
   else{
    const pajama=state.room==="bedroom"&&state.story.dinnerDone;
    const img=pajama?WIFE_PAJAMA[wifePajamaFrame(w.t)]:WIFE_IDLE[wifeIdleFrame(w.t)];
    if(img&&img.complete&&img.naturalWidth){const breathe=1+Math.sin(w.t*1.5)*0.004;const h=166*breathe,wd=h*(img.naturalWidth/img.naturalHeight);
     ctx.save();ctx.fillStyle="#0b1010aa";ctx.beginPath();ctx.ellipse(w.x,w.y,15,5,0,0,Math.PI*2);ctx.fill();ctx.restore();
     ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(img,w.x-wd/2,w.y-h,wd,h);ctx.restore();}
    else drawCharacterEntity("wife","south",0,w.x,w.y,1);
   }}});
 }
 if(state.seated||state.sleeping){/* sentado à mesa ou dormindo: sprite próprio */}
 else if((state.casual||hasSlept())&&!state.story.dressed){
  entities.push({sortY:p.y,draw:()=>{
   let img=CASUAL_IMAGES[state.startled&&!p.moving?"startled":"idle"],flip=false;
   if(p.moving){state.startled=false;if(p.dir==="east"||p.dir==="west"){img=CASUAL_IMAGES["walk-"+(p.animFrame%4+1)];flip=p.dir==="west"}}
   if(!img||!img.complete||!img.naturalWidth)return;
   const h=174*depth*detectiveScale(),wd=h*(img.naturalWidth/img.naturalHeight);
   ctx.save();ctx.fillStyle="#0b1010aa";ctx.beginPath();ctx.ellipse(p.x,p.y,15*depth,5*depth,0,0,Math.PI*2);ctx.fill();ctx.restore();
   ctx.save();ctx.imageSmoothingEnabled=false;
   if(flip){ctx.translate(p.x,p.y);ctx.scale(-1,1);ctx.drawImage(img,-wd/2,-h,wd,h)}
   else ctx.drawImage(img,p.x-wd/2,p.y-h,wd,h);
   ctx.restore();
  }});
 }
 else if(!p.moving){
  const img=idleImage(),h=174*depth*detectiveScale();
  entities.push({sortY:p.y,draw:()=>{
   if(img&&img.complete&&img.naturalWidth&&img.naturalHeight){
    const w=h*(img.naturalWidth/img.naturalHeight);
    ctx.save();ctx.fillStyle="#0b1010aa";ctx.beginPath();ctx.ellipse(p.x,p.y,15*depth,5*depth,0,0,Math.PI*2);ctx.fill();ctx.restore();
    ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(img,p.x-w/2,p.y-h,w,h);ctx.restore();
   }else drawCharacterEntity("detective",p.dir,0,p.x,p.y,depth);
  }});
 }else entities.push({sortY:p.y,draw:()=>drawCharacterEntity("detective",p.dir,p.animFrame,p.x,p.y,depth)});
 entities.sort((a,b)=>a.sortY-b.sortY);entities.forEach(e=>e.draw());
}
// Sinalizador suave, por cima de tudo: uma luzinha pulsando sobre o ponto quando ele se
// aproxima, só na primeira vez — depois de interagir, a luz não volta. A luz fica sobre o
// objeto em si (janela, foto, relógio), não no chão em frente a ele.
function drawGlows(t){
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
 if(state.room==="street1"){
  signGlow(282,94,156,34,"rgba(90,160,255,A)",.16+.02*Math.sin(s*1.3)); // POLICE, firme
  signGlow(482,262,248,40,"rgba(255,180,90,A)",.13+.02*Math.sin(s*1.1+2)); // Última Luz, quente e estável
 }else if(state.room==="street2"){
  // Bar: pisca de forma irregular; a letra do meio fica quase sempre apagada.
  const bucket=Math.floor(s*11),rand=Math.abs(Math.sin(bucket*127.1)*43758.5453)%1;
  const flicker=rand<.16?.25:(rand<.3?.55:1);
  signGlow(-100,232,270,52,"rgba(255,190,100,A)",.15*flicker);
  const letterOn=rand<.07; // de vez em quando a letra tenta acender
  // Só o glifo do "C" apaga: máscara extraída da própria letra acesa no
  // fundo (x47,5–62,5, y252,5–271 no espaço 960), centrada nela.
  const cImg=letterOn?ANCHOR_C_GLOW:ANCHOR_C_OFF;
  if(cImg.complete&&cImg.naturalWidth){
   ctx.save();ctx.globalAlpha=letterOn?.55:.96;
   if(letterOn)ctx.globalCompositeOperation="lighter";
   ctx.drawImage(cImg,44,247.5,22,31.5);ctx.restore();
  }
  // Farmácia: a cor dos garrafões e do letreiro deriva devagar.
  const hue=(s*14)%360;
  signGlow(606,266,240,46,"hsla("+hue+",80%,65%,A)",.10+.04*Math.sin(s*2));
  signGlow(620,344,128,48,"hsla("+((hue+140)%360)+",85%,60%,A)",.12+.05*Math.sin(s*2+1.5));
 }
}

const HOODED_WALK=[];
for(let i=1;i<=4;i++){const a=new Image();a.src="assets/source/character-frames/hooded/walk-0"+i+".png?v=20261221p15";HOODED_WALK.push(a)}
// Ponto de luz negra: anel violeta pulsante sobre o rastro, só com o bastão.
function drawUvPoints(t){
 if(!state.story.blackLight)return;
 rooms[state.room].objects.filter(o=>o.id.startsWith("uv")&&o.id!=="uvBedroom").forEach(o=>{
  const used=state.story.interacted?.[o.id];
  const pulse=.45+.3*Math.sin((t||0)/280);
  ctx.save();
  ctx.strokeStyle="rgba(170,130,255,"+(used?.35:pulse)+")";ctx.lineWidth=2;
  ctx.beginPath();ctx.ellipse(o.x,o.y,17,7,0,0,Math.PI*2);ctx.stroke();
  ctx.fillStyle="rgba(200,170,255,"+(used?.4:.9)+")";
  ctx.beginPath();ctx.arc(o.x,o.y-2,3,0,Math.PI*2);ctx.fill();
  ctx.restore();
 });
}
function drawEyeSymbol(x,y,r,alpha){
 ctx.save();ctx.strokeStyle="rgba(190,150,255,"+alpha+")";ctx.lineWidth=2;
 ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.stroke();
 ctx.beginPath();ctx.arc(x,y,r*.38,0,Math.PI*2);ctx.stroke();
 for(let i=0;i<5;i++){const a=i/5*Math.PI*2+.5;
  ctx.beginPath();ctx.arc(x+Math.cos(a)*r*1.25,y+Math.sin(a)*r*1.25,r*.32,a,a+2.2);ctx.stroke();}
 ctx.restore();
}
function drawTraces(t){
 const now=performance.now();
 if(state.room==="bedroom"&&(state.symbolsRevealed||(state.story.afterFaint&&state.story.tracesHome))){
  // Na cutscene os desenhos acendem com a luz negra (symbolsAlpha); depois
  // do desmaio eles ficam no quarto, fracos, de forma permanente.
  const base=state.symbolsRevealed?state.symbolsAlpha:.20;
  const pulse=base*(.75+.25*Math.sin((t||0)/200));
  const spots=[[90,120,20],[180,90,24],[330,150,26],[450,100,20],[540,190,28],[880,140,24],[900,300,20],[120,330,22],[300,320,24],[470,300,20],[560,330,18],[400,230,18]];
  spots.forEach(([x,y,r],i)=>drawEyeSymbol(x,y,r,Math.max(0,pulse*(0.7+0.3*Math.sin((t||0)/300+i)))));
  ctx.save();ctx.fillStyle="rgba(120,80,220,"+(.12*base)+")";ctx.fillRect(0,0,960,540);ctx.restore();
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
 const fade=Math.min(1,(tr.until-now)/1500),pulse=(.6+.3*Math.sin((t||0)/240))*fade;
 const paths={street1:[[560,478],[620,474],[680,472],[745,470],[815,468]],street2:[[300,512],[370,508],[430,505],[540,506],[660,507],[790,508],[900,508]],bar:[[300,512],[400,508],[500,504],[600,502],[700,500],[800,502]]};
 (paths[state.room]||[]).forEach(([x,y],i)=>{
  ctx.save();ctx.fillStyle="rgba(175,140,255,"+(pulse*.8)+")";
  ctx.beginPath();ctx.ellipse(x,y,13,4.5,-.3,0,Math.PI*2);ctx.fill();ctx.restore();
  if(i%2===0)drawEyeSymbol(x+16,y-14,7,pulse*.8);
 });
}
function hallucinationScene(){
 const st=state.story;if(st.hallucinationSeen)return;st.hallucinationSeen=true;
 const lines=[
  ["NARRAÇÃO","No escuro entre dois postes, algo se abre. Um olho. Grande demais, calmo demais, olhando direto para ele."],
  ["DETETIVE","...Não. Não, não."],
  ["NARRAÇÃO","Ele pisca. O escuro volta a ser só escuro."]];
 if(st.symbolDrawn)lines.push(["DETETIVE","O caderno. Confere o caderno... Não escrevi nada sobre um olho. Então não aconteceu. Não aconteceu."]);
 else lines.push(["DETETIVE","(Não estava lá. Não podia estar. Eu não escrevi nada sobre isso, e o que não está no caderno... não aconteceu. Não é?)"]);
 sequence(lines,()=>save());
}
function render(t){
 const dt=Math.min(.04,(t-state.lastTime)/1000||0);updateCutscene(dt);updateHusband(dt);updatePlayer(dt);drawRoom(t);
 ctx.save();ctx.translate(VIEW_OFF,0);drawSignAnimations(t);drawSceneEntities(t);drawTraces(t);drawUvPoints(t);drawGlows(t);ctx.restore();
 if(state.pendingBedroomCutscene&&!state.cutscene&&!state.dialogue&&state.room==="bedroom")bedroomBlackLightCutscene();
 if(state.pendingHooded&&!state.cutscene&&!state.dialogue){state.pendingHooded=false;hoodedScene()}
 if(state.pendingHallucination&&!state.cutscene&&!state.dialogue&&!state.pendingHooded){state.pendingHallucination=false;hallucinationScene()}
 if(state.fade>0){ctx.save();ctx.fillStyle="rgba(2,3,6,"+state.fade+")";ctx.fillRect(0,0,VIEW_W,H);ctx.restore()}
 state.lastTime=t;requestAnimationFrame(render);
}
function save(){
 if(state.preview)return; // prévia dos policiais: nunca grava por cima do save real
 const data={room:state.room,player:{x:state.player.x,y:state.player.y},journal:state.journal,inventory:state.inventory,story:state.story,objectFlags:state.objectFlags,playerEntityFlags:state.player.entity.flags};
 try{localStorage.setItem("osussurro-save",JSON.stringify(data))}catch(e){showToast("NÃO FOI POSSÍVEL SALVAR NESTE NAVEGADOR")}
}
function load(){
 try{
  const d=JSON.parse(localStorage.getItem("osussurro-save"));if(!d)return false;
  if(rooms[d.room])state.room=d.room;
  if(!d.story){
   state.room="living";state.player.x=480;state.player.y=515;
   state.journal=[];state.inventory=[];state.story=freshStory();
   $("location-label").textContent=rooms.living.name;
   localStorage.removeItem("osussurro-save");
   return false;
  }
  const st=d.story||{};
  setClock(st.hasKey?"BLACKMOOR · 1926 · 5H DA MANHÃ":(st.afterFaint?"BLACKMOOR · 1926 · 4H DA MANHÃ":(st.blackLight?"BLACKMOOR · 1926 · 3H DA MANHÃ":(st.stage==="outside"?"BLACKMOOR · 1926 · 2H30 DA MANHÃ":(st.slept?"BLACKMOOR · 1926 · 2H DA MANHÃ":(st.dinnerDone?"BLACKMOOR · 1926 · 10 DA NOITE":"BLACKMOOR · 1926 · 8 DA NOITE"))))));
  const safe=clampToWalkable(d.player?.x??480,d.player?.y??515);
  state.player.x=safe.x;state.player.y=safe.y;
  state.journal=d.journal??[];state.inventory=d.inventory??[];state.objectFlags=d.objectFlags??{};state.player.entity.flags={...state.player.entity.flags,...(d.playerEntityFlags||{})};Object.values(rooms).forEach(room=>room.objects.forEach(o=>{o.flags={...(o.flags||{}),...(state.objectFlags[o.id]||{})}}));
  state.story={...freshStory(),...(d.story??{}),photos:{...freshStory().photos,...(d.story?.photos??{})}};
  $("location-label").textContent=rooms[state.room].name;
  return true;
 }catch(e){console.warn("Save inválido; iniciando novo prólogo.",e);return false}
}
// Recomeça o prólogo sem recarregar a página: zera a história, as flags do
// detetive e de cada objeto, o caderno, o inventário e o save, e volta o
// jogador para a sala de estar no ponto de chegada.
function resetPrologue(){
 state.dialogueOnClose=null;state.dialogue=null;state.dialogueQueue=[];
 state.cutscene=null;state.hooded=null;state.pendingHooded=false;state.pendingHallucination=false;state.traceReveal=null;state.symbolsRevealed=false;state.symbolsAlpha=0;state.batonLit=false;state.pendingBedroomCutscene=false;state.seated=false;state.sleeping=false;state.casual=false;state.fade=0;state.fadeTarget=0;
 state.wifeAnim={x:480,y:512,dir:"south",mode:"idle",t:0,tx:480,ty:512,frame:0,frameT:0};
 $("dialogue").classList.add("hidden");closePanel();
 state.room="living";state.husband={x:532,y:478,dir:1,frame:0,frameT:0,pause:0,idleT:0};
 const p=state.player;p.x=420;p.y=515;p.dir="south";p.moving=false;p.path=[];p.animFrame=0;p.animElapsed=0;p.idleTime=0;
 p.entity.flags={controlled:true,arrivedHome:false,slept:false,wifeGone:false,heardNoise:false,enteredBedroom:false};
 state.journal=[];state.inventory=[];state.story=freshStory();state.objectFlags={};state.started=false;state.pendingObject=null;state.pendingRoom=null;
 Object.values(rooms).forEach(room=>room.objects.forEach(o=>{o.flags={}}));
 $("location-label").textContent=rooms.living.name;
 localStorage.removeItem("osussurro-save");
 setClock("BLACKMOOR · 1926 · 8 DA NOITE");$("chapter-card").classList.add("hidden");showToast("A NOITE RECOMEÇOU");
 startPrologue();
}
function startPrologue(){
 if(state.story.stage!=="arrival"||state.journal.length)return;
 sequence([
  ["NARRAÇÃO","Blackmoor, interior da Inglaterra. 1926. Uma noite seca e fria."],
  ["DETETIVE","Finalmente em casa."],
  ["DETETIVE","A luz está acesa. Ela ainda deve estar acordada."]
 ],()=>{state.started=true;showToast("EXPLORE A SALA E CONVERSE COM SUA ESPOSA");addJournal("Blackmoor, 1926","Você voltou para casa depois de mais um dia de trabalho. Sua esposa ainda está acordada. Blackmoor fica longe do mar — e naquela noite, não choveu.")});
}
fitScreen();
load();
// Prévia removível da cena das 4h (policiais), só em memória: ?preview=officers
if(new URLSearchParams(location.search).get("preview")==="officers"){
 state.preview=true;state.story.afterFaint=true;state.story.blackLight=true;state.story.policeTalked=true;
 state.room="police";state.player.x=560;state.player.y=505;
 $("location-label").textContent=rooms.police.name;
 setClock("BLACKMOOR · 1926 · 4H DA MANHÃ");
 setTimeout(()=>showToast("PRÉVIA · DELEGACIA ÀS 4H"),600);
}
// Prévia removível da cena das 4h na farmácia (símbolo de proteção), só em
// memória: ?preview=pharmacist — como se ele tivesse falado às 2h30 e voltado
// depois do desmaio. Nunca grava por cima do save real (save() suprimido).
if(new URLSearchParams(location.search).get("preview")==="pharmacist"){
 state.preview=true;state.story.afterFaint=true;state.story.blackLight=true;state.story.pharmacistTalked230=true;
 state.room="chemist";state.player.x=480;state.player.y=505;
 $("location-label").textContent=rooms.chemist.name;
 setClock("BLACKMOOR · 1926 · 4H DA MANHÃ");
 setTimeout(()=>showToast("PRÉVIA · FARMÁCIA ÀS 4H"),600);
}
if(state.story.afterFaint&&!state.story.hallucinationSeen&&(state.room==="street1"||state.room==="street2"))state.pendingHallucination=true;
if(state.room==="bedroom"&&state.story.blackLight&&state.story.disappearanceSeen&&!state.story.afterFaint&&!state.preview)state.pendingBedroomCutscene=true;
if(state.story.hasKey&&!state.story.hoodedSeen&&state.room==="street2")state.pendingHooded=true;
if(!state.journal.length&&!state.preview)startPrologue();
canvas.addEventListener("pointerdown",e=>{
 if(state.panel||state.dialogue||state.cutscene)return;
 const r=canvas.getBoundingClientRect();let x=(e.clientX-r.left)/r.width*VIEW_W-VIEW_OFF;const y=(e.clientY-r.top)/r.height*H;
 x=Math.max(-VIEW_OFF,Math.min(W+VIEW_OFF,x));
 // Tocar na saída manda o detetive caminhar até o ponto tocado;
 // a troca de cômodo só acontece quando ele chega à porta.
 const portal=portalAt(x,y);
 if(portal){
  const floor=rooms[state.room].walk;
  const ty=Math.max(floor.y+10,Math.min(floor.y+floor.h-10,y));
  moveTo(x,ty,null,portal.to);
  return;
 }
 const room=rooms[state.room];
 // Só objetos com área de toque pequena podem capturar o toque. O restante do piso é sempre navegação.
 const o=nearestObject(x,y);
 if(o){
  const target=approachPoint(o);
  if(!target){moveTo(x,y);return;}
  if(Math.hypot(state.player.x-target.x,state.player.y-target.y)<34)interact(o);
  else moveTo(target.x,target.y,o);
  return;
 }
 if(y>=room.walk.y-4)moveTo(x,y);
});
canvas.addEventListener("contextmenu",e=>e.preventDefault());
document.addEventListener("visibilitychange",()=>{if(document.hidden)save()});
window.addEventListener("pagehide",save);
window.addEventListener("keydown",e=>{if(e.key==="Escape"){closePanel();if(state.dialogue)closeDialogue()}});
requestAnimationFrame(render);
})();