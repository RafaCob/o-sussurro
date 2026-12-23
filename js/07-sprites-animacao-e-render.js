/* ============================================================================
   O SUSSURRO — Sprites, animação, entidades e renderização das cenas
   ----------------------------------------------------------------------------
   NPC atrás de balcão usa recorte-silhueta do próprio balcão. Quedas são quadros desenhados, nunca sprite encolhendo/girando.

   ORDEM DE CARGA: este arquivo é um script clássico (sem módulos) e depende
   dos anteriores na ordem numerada do index.html. Não reordenar sem testar:
   const/let de topo são compartilhados entre os arquivos na ordem de carga.
   Mapa completo de manutenção: README.md.
   ============================================================================ */
"use strict";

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

/* --------------------------------------------------------------------------
   CUTSCENES: passos encadeados, input travado, elenco restaurado
   -------------------------------------------------------------------------- */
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

/* --------------------------------------------------------------------------
   ENTIDADES DA CENA: profundidade, balcões e personagens
   -------------------------------------------------------------------------- */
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
