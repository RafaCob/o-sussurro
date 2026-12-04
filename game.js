(() => {
"use strict";

const canvas=document.getElementById("game-canvas");
const ctx=canvas.getContext("2d");
const W=960,H=540,CELL=20,GRID_W=48,GRID_H=27;
const $=id=>document.getElementById(id);

const freshStory=()=>({
 stage:"arrival",wifeMet:false,dinnerDone:false,slept:false,soundChecked:false,
 disappearanceSeen:false,windowChecked:false,traceChecked:false,symbolChecked:false,
 photos:{summer:false,wedding:false,school:false},fireplace:false,clock:false,letter:false
});
const state={
 room:"living",
 player:{x:480,y:430,speed:112,dir:"south",moving:false,path:[]},
 panel:null,dialogue:null,dialogueQueue:[],dialogueOnClose:null,
 journal:[],inventory:[],story:freshStory(),toastTimer:0,lastTime:0,
 pendingObject:null,started:false
};

const rooms={
 living:{
  name:"A CASA · SALA DE ESTAR",
  walk:{x:70,y:316,w:820,h:224},
  walkablePolygon:[{x:70,y:316},{x:890,y:316},{x:960,y:540},{x:0,y:540}],
  colliders:[
   {id:"sofa_collision",type:"furniture",x:350,y:330,w:245,h:82,blocksMovement:true},
   {id:"fireplace_collision",type:"furniture",x:145,y:285,w:140,h:50,blocksMovement:true},
   {id:"bookcase_collision",type:"furniture",x:790,y:260,w:75,h:85,blocksMovement:true}
  ],
  objects:[
   {id:"wife",type:"character",x:650,y:365,r:48,label:"Sua esposa"},
   {id:"fire",type:"environment",x:190,y:205,r:42,label:"Lareira"},
   {id:"photoSummer",type:"wall_object",x:475,y:145,r:25,label:"Fotografia · verão"},
   {id:"photoWedding",type:"wall_object",x:370,y:145,r:25,label:"Fotografia · casamento"},
   {id:"photoSchool",type:"wall_object",x:575,y:145,r:25,label:"Fotografia · escola"},
   {id:"clock",type:"wall_object",x:300,y:188,r:34,label:"Relógio"},
   {id:"letter",type:"surface_object",x:760,y:360,r:30,label:"Bilhete"},
   {id:"dinner",type:"furniture",x:690,y:455,r:55,label:"Mesa de jantar"},
   {id:"hallDoor",type:"door",x:870,y:275,r:48,label:"Porta do corredor"}
  ]
 },
 hall:{
  name:"A CASA · CORREDOR",
  walk:{x:230,y:316,w:500,h:204},
  walkablePolygon:[{x:230,y:316},{x:730,y:316},{x:790,y:540},{x:170,y:540}],
  colliders:[
   {id:"hall_left_furniture",type:"furniture",x:300,y:220,w:110,h:65,blocksMovement:true},
   {id:"hall_right_furniture",type:"furniture",x:555,y:220,w:110,h:65,blocksMovement:true}
  ],
  objects:[
   {id:"bedroomDoor",type:"door",x:700,y:300,r:52,label:"Quarto",hitRadius:62},
   {id:"livingDoor",type:"door",x:260,y:300,r:48,label:"Sala de estar",hitRadius:62},
   {id:"noise",type:"clue",x:480,y:275,r:62,label:"Porta da frente · investigar o ruído",hitRadius:76}
  ]
 },
 bedroom:{
  name:"A CASA · QUARTO DO CASAL",
  walk:{x:115,y:316,w:745,h:224},
  walkablePolygon:[{x:115,y:316},{x:860,y:316},{x:930,y:540},{x:45,y:540}],
  colliders:[
   {id:"bed_collision",type:"furniture",x:350,y:280,w:270,h:135,blocksMovement:true},
   {id:"bedside_collision",type:"furniture",x:145,y:275,w:115,h:85,blocksMovement:true}
  ],
  objects:[
   {id:"bed",type:"furniture",x:485,y:390,r:58,label:"Cama"},
   {id:"window",type:"wall_object",x:760,y:180,r:42,label:"Janela",hitRadius:72},
   {id:"trace",type:"floor_clue",x:675,y:455,r:35,label:"Rastro no chão",hitRadius:78},
   {id:"symbol",type:"wall_object",x:590,y:250,r:32,label:"Símbolo na parede",hitRadius:76},
   {id:"bedroomHall",type:"door",x:130,y:300,r:48,label:"Corredor"}
  ]
 }
};
// Cada hotspot conserva seus metadados no próprio registro; o padrão de aproximação é calculado por categoria.
Object.values(rooms).forEach(room=>room.objects.forEach(o=>{
 o.interactive=true;
 o.blocksMovement=false;
 o.approach=o.approach||{mode:o.type==="wall_object"?"floor_front":"nearest_walkable",radius:Math.max(64,o.r+30)};
}));

function addJournal(title,text){
 if(!state.journal.some(x=>x.title===title)){
  state.journal.push({title,text});showToast("ANOTAÇÃO ADICIONADA AO CADERNO");save();
 }
}
function addItem(name,description){
 if(!state.inventory.some(x=>x.name===name)){state.inventory.push({name,description});save()}
}
function showToast(message){
 const el=$("toast");el.textContent=message;el.classList.add("visible");
 clearTimeout(state.toastTimer);
 state.toastTimer=setTimeout(()=>el.classList.remove("visible"),2200);
}
function say(speaker,text){state.dialogue={speaker,text};$("speaker").textContent=speaker.toUpperCase();$("dialogue-text").textContent=text;$("dialogue").classList.remove("hidden")}
function sequence(lines,onComplete=null){
 state.dialogueQueue=lines.slice(1);state.dialogueOnClose=onComplete;say(lines[0][0],lines[0][1]);
}
function closeDialogue(){
 if(state.dialogueQueue.length){const line=state.dialogueQueue.shift();say(line[0],line[1]);return}
 state.dialogue=null;$("dialogue").classList.add("hidden");
 const done=state.dialogueOnClose;state.dialogueOnClose=null;
 if(done)done();
}
$("dialogue-next").addEventListener("click",closeDialogue);

function openPanel(name){
 if(state.dialogue)return;
 state.panel=name;
 const panel=$("panel"),title=$("panel-title"),content=$("panel-content");
 title.textContent=name==="journal"?"Caderno de investigação":name==="inventory"?"Seus pertences":"Menu";
 if(name==="journal")content.innerHTML=state.journal.length?state.journal.map(e=>entry(e.title,e.text)).join(""):'<p class="panel-copy">O caderno ainda está vazio. Observe a casa e registre o que considerar importante.</p>';
 if(name==="inventory")content.innerHTML=state.inventory.length?state.inventory.map(e=>entry(e.name,e.description)).join(""):'<p class="panel-copy">Você não está carregando nada de especial.</p>';
 if(name==="menu"){
  content.innerHTML='<p class="panel-copy">O progresso e as descobertas são salvos neste aparelho.</p><div class="panel-entry"><button id="save-now" class="text-button" style="position:static;padding:8px 0">SALVAR AGORA</button></div><div class="panel-entry"><button id="reset-game" class="text-button" style="position:static;padding:8px 0;color:#c88f7d">RECOMEÇAR PRÓLOGO</button></div>';
  content.querySelector("#save-now").onclick=()=>{save();showToast("PROGRESSO SALVO")};
  content.querySelector("#reset-game").onclick=()=>{if(confirm("Recomeçar o prólogo e apagar o progresso salvo?")){localStorage.removeItem("osussurro-save");location.reload()}};
 }
 panel.classList.remove("hidden");
}
function entry(t,d){return '<div class="panel-entry"><strong>'+escapeHTML(t)+'</strong><p>'+escapeHTML(d)+'</p></div>'}
function escapeHTML(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function closePanel(){state.panel=null;$("panel").classList.add("hidden")}
$("panel-close").addEventListener("click",closePanel);
document.querySelectorAll(".hud-button").forEach(b=>b.addEventListener("click",()=>{
 const n=b.dataset.panel;if(state.panel===n)closePanel();else{closePanel();openPanel(n)}
}));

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
 if(x<a.x+10||x>a.x+a.w-10||y<a.y+10||y>a.y+a.h-10)return false;
 return !room.walkablePolygon||pointInPolygon(x,y,room.walkablePolygon);
}
function blocked(x,y){
 return rooms[state.room].colliders.some(o=>o.blocksMovement&&
  x>o.x-14&&x<o.x+o.w+14&&y>o.y-11&&y<o.y+o.h+8);
}
function walkable(x,y){return x>=10&&x<=W-10&&y>=10&&y<=H-10&&insideWalk(x,y)&&!blocked(x,y)}
function clampToWalkable(x,y){
 const room=rooms[state.room],a=room.walk;
 let px=Math.max(a.x+12,Math.min(a.x+a.w-12,x));
 let py=Math.max(a.y+12,Math.min(a.y+a.h-12,y));
 if(walkable(px,py))return{x:px,y:py};
 for(let radius=1;radius<18;radius++){
  for(let dy=-radius;dy<=radius;dy++)for(let dx=-radius;dx<=radius;dx++){
   const nx=px+dx*CELL,ny=py+dy*CELL;
   if(walkable(nx,ny))return{x:nx,y:ny};
  }
 }
 return{x:480,y:430};
}
function cell(x,y){return{x:Math.max(0,Math.min(GRID_W-1,Math.floor(x/CELL))),y:Math.max(0,Math.min(GRID_H-1,Math.floor(y/CELL)))}}
function center(c){return{x:c.x*CELL+CELL/2,y:c.y*CELL+CELL/2}}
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
 // Objetos de parede usam um ponto de aproximação no piso, nunca a coordenada visual do objeto.
 const floor=rooms[state.room].walk;
 const radius=o.approach?.radius??Math.max(64,o.r+30);
 const candidates=[];
 for(let i=0;i<32;i++){
  const a=i*Math.PI/16;
  const x=Math.max(floor.x+18,Math.min(floor.x+floor.w-18,o.x+Math.cos(a)*radius));
  const y=Math.max(floor.y+12,Math.min(floor.y+floor.h-12,o.y+Math.sin(a)*radius));
  if(!walkable(x,y))continue;
  const route=findPath(state.player.x,state.player.y,x,y);
  const distance=Math.hypot(x-state.player.x,y-state.player.y);
  if(!route.length&&distance>34)continue;
  candidates.push({x,y,route,cost:route.length+distance/100});
 }
 candidates.sort((a,b)=>a.cost-b.cost);
 if(candidates.length)return candidates[0];
 // Último recurso: procurar uma célula caminhável próxima, em vez de enviar o personagem contra a parede.
 for(let r=1;r<12;r++){
  for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++){
   const px=o.x+x*CELL,py=Math.max(floor.y+12,Math.min(floor.y+floor.h-12,o.y+y*CELL));
   if(walkable(px,py)){
    const route=findPath(state.player.x,state.player.y,px,py);
    if(route.length||Math.hypot(px-state.player.x,py-state.player.y)<=34)return{x:px,y:py,route};
   }
  }
 }
 return null;
}
function moveTo(x,y,pending=null){
 if(!walkable(x,y)){showToast("NÃO HÁ ESPAÇO PARA PASSAR");return}
 const p=state.player,route=findPath(p.x,p.y,x,y);
 if(!route.length&&Math.hypot(p.x-x,p.y-y)>28){showToast("NÃO HÁ UM CAMINHO LIVRE ATÉ AÍ");return}
 p.path=route;p.moving=p.path.length>0;state.pendingObject=pending;
 if(!p.moving&&pending){interact(pending);state.pendingObject=null}
}
function nearestObject(x,y){
 // O alvo de toque é maior que o desenho: essencial em telas pequenas e para pistas discretas.
 return rooms[state.room].objects.map(o=>({...o,d:Math.hypot(x-o.x,y-o.y)}))
  .filter(o=>o.d<Math.max(o.hitRadius??0, o.r+18, 42)).sort((a,b)=>a.d-b.d)[0];
}
function changeRoom(to){
 state.room=to;const p=state.player;p.path=[];p.moving=false;state.pendingObject=null;
 if(to==="living"){p.x=820;p.y=390}
 if(to==="hall"){p.x=480;p.y=430}
 if(to==="bedroom"){p.x=180;p.y=400}
 const safe=clampToWalkable(p.x,p.y);p.x=safe.x;p.y=safe.y;
 $("location-label").textContent=rooms[to].name;save();
 if(to==="bedroom"&&state.story.soundChecked&&!state.story.disappearanceSeen)revealDisappearance();
}
function interact(o){
 switch(o.id){
  case "wife":talkToWife();break;
  case "fire":inspectFire();break;
  case "photoSummer":inspectPhoto("summer");break;
  case "photoWedding":inspectPhoto("wedding");break;
  case "photoSchool":inspectPhoto("school");break;
  case "clock":inspectClock();break;
  case "letter":inspectLetter();break;
  case "dinner":startDinner();break;
  case "hallDoor":changeRoom("hall");break;
  case "livingDoor":changeRoom("living");break;
  case "bedroomDoor":changeRoom("bedroom");break;
  case "bedroomHall":changeRoom("hall");break;
  case "bed":startNight();break;
  case "noise":investigateNoise();break;
  case "window":inspectWindow();break;
  case "trace":inspectTrace();break;
  case "symbol":inspectSymbol();break;
 }
}

function talkToWife(){
 if(!state.story.wifeMet){
  state.story.wifeMet=true;
  sequence([
   ["ESPOSA","Aí está você. Já estava começando a achar que a chuva tinha levado meu detetive favorito."],
   ["DETETIVE","A chuva tentou. Mas descobriu que eu sou mais teimoso do que pareço."],
   ["ESPOSA","Isso eu posso confirmar. Seu casaco está encharcado. Pendure-o perto da lareira antes que transforme a casa numa poça."],
   ["DETETIVE","Boa noite para você também."],
   ["ESPOSA","Boa noite. Venha cá."],
   ["ESPOSA","Foi um dia difícil? Você está com aquela expressão de quem passou horas ouvindo pessoas dizerem que não sabem de nada."],
   ["DETETIVE","Um homem perdeu uma carteira, outro perdeu a paciência e uma senhora jurou que o vizinho roubou seu gato. No fim, o gato estava dormindo dentro do armário dela."],
   ["ESPOSA","Um caso complexo. Espero que tenha cobrado honorários à altura."],
   ["DETETIVE","O gato não quis dar depoimento."],
   ["ESPOSA","Então teremos de aceitar que o mistério ficará sem solução."],
   ["DETETIVE","Por enquanto, sim. E você? Como foi a escola?"]
  ],()=>{
   addJournal("A chegada","Você voltou para casa depois de um dia de trabalho. Sua esposa estava esperando por você, como de costume.");
   save();showToast("VOCÊ PODE EXPLORAR A CASA");
  });
 }else if(state.story.stage==="arrival"){
  sequence([
   ["ESPOSA","Eu estava corrigindo alguns exercícios. As crianças escreveram histórias sobre o mar. Uma delas terminou com um peixe que queria ser carteiro."],
   ["DETETIVE","E conseguiu o emprego?"],
   ["ESPOSA","Foi promovido a capitão do correio. A turma inteira ficou muito orgulhosa."],
   ["DETETIVE","Parece uma carreira mais promissora do que a minha."],
   ["ESPOSA","Você faz um trabalho importante. Mesmo quando o caso é um gato dentro de um armário."]
  ]);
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
  sequence([
   ["DETETIVE","Nosso primeiro verão em Blackmoor. O vento quase levou o chapéu dela naquele dia."],
   ["ESPOSA","E você correu atrás dele pela metade da praia. Ainda tenho areia daquele passeio dentro de uma caixa, em algum lugar."],
   ["DETETIVE","Você disse que era uma lembrança romântica."],
   ["ESPOSA","Era. Principalmente porque você voltou com o chapéu e sem um sapato."]
  ],()=>addJournal("Fotografia — o primeiro verão","A fotografia registra um passeio à beira-mar. No verso, a esposa escreveu: “Nosso primeiro verão em Blackmoor”. O casal parece genuinamente feliz."));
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
  const text=which==="summer"?"Uma lembrança do primeiro verão do casal em Blackmoor.":which==="wedding"?"A fotografia do casamento. Uma promessa de dançar juntos, mesmo com os pés pisados.":"A esposa com sua turma de alunos. Ela guarda carinho por cada criança.";
  say("DETETIVE",text);
 }
}
function inspectFire(){
 if(!state.story.fireplace){
  state.story.fireplace=true;
  sequence([
   ["DETETIVE","O fogo está quase no fim. Ela deve ter colocado mais lenha antes de eu chegar."],
   ["DETETIVE","Há algo tranquilizador em encontrar a casa exatamente como se espera."]
  ],()=>addJournal("A lareira","A lareira foi alimentada recentemente. A casa está quente e acolhedora apesar da chuva."));
 }else say("DETETIVE","As brasas ainda mantêm a sala aquecida.");
}
function inspectClock(){
 if(!state.story.clock){
  state.story.clock=true;
  sequence([
   ["DETETIVE","O relógio continua adiantado quatro minutos."],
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
function startDinner(){
 if(state.story.dinnerDone){say("DETETIVE","A mesa ainda guarda o calor da refeição. Foi bom ter passado a noite com ela.");return}
 if(!state.story.wifeMet){
  sequence([["ESPOSA","Antes do jantar, venha me dar um beijo. Você mal chegou e já está examinando a sala como se fosse uma cena de crime."],["DETETIVE","É um hábito difícil de abandonar."]],()=>{state.story.wifeMet=true;save()});
  return;
 }
 sequence([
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
 ],()=>{
  state.story.dinnerDone=true;state.story.stage="afterDinner";
  addJournal("O jantar","Durante o jantar, o casal conversou sobre a escola, a vizinhança e os pequenos planos para o dia seguinte. A esposa pediu que ele buscasse um livro para a aula.");
  save();showToast("A NOITE CONTINUA");
 });
}
function startNight(){
 if(state.story.stage!=="afterDinner"&&!state.story.slept){
  say("DETETIVE","Ainda não é hora de dormir. A noite mal começou.");return;
 }
 if(state.story.slept){say("DETETIVE","O quarto está silencioso.");return}
 sequence([
  ["ESPOSA","Foi um dia comprido."],
  ["DETETIVE","Foi. Mas agora estou em casa."],
  ["ESPOSA","Amanhã podemos caminhar até o cais, se a chuva der uma trégua."],
  ["DETETIVE","E depois buscar o livro para sua aula."],
  ["ESPOSA","Não se esqueça. Boa noite."],
  ["DETETIVE","Boa noite."],
  ["NARRAÇÃO","A casa adormece aos poucos. A chuva continua batendo nas vidraças."],
  ["NARRAÇÃO","Algum tempo depois, um ruído seco atravessa o silêncio. Como madeira batendo contra madeira."],
  ["DETETIVE","...Você ouviu isso?"]
 ],()=>{
  state.story.slept=true;state.story.stage="noise";
  addJournal("O ruído da madrugada","Um barulho vindo do corredor despertou você. Sua esposa ainda estava ao seu lado quando você se levantou.");
  save();showToast("INVESTIGUE A PORTA AO FUNDO DO CORREDOR");
 });
}
function investigateNoise(){
 if(state.story.stage!=="noise"){say("DETETIVE","O corredor está quieto.");return}
 sequence([
  ["DETETIVE","Veio da porta ao fundo do corredor. As portas laterais dão para a sala e para o nosso quarto."],
  ["DETETIVE","A tranca está no lugar. Não parece que alguém entrou."],
  ["DETETIVE","Talvez tenha sido o vento. Esta casa estala quando a temperatura cai."],
  ["DETETIVE","É melhor voltar. Não quero acordá-la por nada."]
 ],()=>{
  state.story.soundChecked=true;state.story.stage="return";
  addJournal("A porta da frente","A porta está trancada por dentro. Não há sinal evidente de arrombamento, embora o ruído tenha vindo daquela direção.");
  save();showToast("VOLTE AO QUARTO · SAÍDA À DIREITA");
 });
}
function revealDisappearance(){
 if(state.story.disappearanceSeen)return;
 state.story.disappearanceSeen=true;state.story.stage="missing";
 sequence([
  ["NARRAÇÃO","Você atravessa o corredor depressa, mas tenta não fazer barulho. A casa continua mergulhada no silêncio."],
  ["DETETIVE","Querida? Já voltei."],
  ["DETETIVE","...Não."],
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
  save();showToast("EXAMINE AS TRÊS PISTAS NO QUARTO");
 });
}
function inspectWindow(){
 if(!state.story.disappearanceSeen){say("DETETIVE","A janela está fechada. A chuva ainda cai lá fora.");return}
 if(!state.story.windowChecked){
  state.story.windowChecked=true;
  sequence([
   ["DETETIVE","A trava não está quebrada. Não há marcas de ferramenta."],
   ["DETETIVE","Mas eu tenho certeza de que fechei esta janela."],
   ["DETETIVE","O parapeito está molhado... e isso não parece água da chuva."]
  ],()=>{addJournal("A janela aberta","A janela estava fechada antes de dormir. A trava não apresenta sinais de arrombamento. Há umidade salgada no parapeito.");addItem("Fragmento de tecido úmido","Um pequeno fiapo preso à madeira do parapeito. Está frio e cheira a maresia.");checkPrologueEnd()});
 }else say("DETETIVE","A janela continua aberta. O cheiro de maresia é forte demais para esta altura da rua.");
}
function inspectTrace(){
 if(!state.story.disappearanceSeen){say("DETETIVE","O chão está seco.");return}
 if(!state.story.traceChecked){
  state.story.traceChecked=true;
  sequence([
   ["DETETIVE","Água no assoalho. Uma trilha fina, como se algo molhado tivesse sido arrastado."],
   ["DETETIVE","É água salgada. Consigo sentir o cheiro."],
   ["DETETIVE","Mas não há pegadas. Nem as dela."]
  ],()=>{addJournal("O rastro no assoalho","Uma trilha úmida atravessa parte do quarto. A água tem cheiro de sal, como a água do mar. Não há pegadas nítidas.");checkPrologueEnd()});
 }else say("DETETIVE","A água salgada ainda está no assoalho. Não consigo entender como chegou aqui.");
}
function inspectSymbol(){
 if(!state.story.disappearanceSeen){say("DETETIVE","A parede está como sempre esteve.");return}
 if(!state.story.symbolChecked){
  state.story.symbolChecked=true;
  sequence([
   ["DETETIVE","O que é isso?"],
   ["DETETIVE","Não me lembro de ter visto esta marca antes."],
   ["DETETIVE","Não parece um desenho feito às pressas. As linhas são firmes... deliberadas."],
   ["DETETIVE","Preciso registrar isso. Talvez alguém saiba o que significa."]
  ],()=>{addJournal("O símbolo desconhecido","Uma marca estranha apareceu na parede do quarto. As linhas parecem deliberadas, mas você não reconhece o desenho. O símbolo foi registrado no caderno.");addItem("Desenho do símbolo","Um registro feito às pressas da marca encontrada na parede do quarto.");checkPrologueEnd()});
 }else say("DETETIVE","O símbolo não me diz nada. Ainda.");
}
function checkPrologueEnd(){
 if(state.story.windowChecked&&state.story.traceChecked&&state.story.symbolChecked&&state.story.stage!=="prologueComplete"){
  state.story.stage="prologueComplete";
  sequence([
   ["NARRAÇÃO","Você registra cada detalhe. A janela. A água salgada. A marca na parede."],
   ["DETETIVE","A porta estava trancada. Não há sinais de invasão. E ela simplesmente desapareceu."],
   ["DETETIVE","Vou encontrá-la. Não importa o que aconteceu aqui."],
   ["NARRAÇÃO","Naquela madrugada, a busca por sua esposa começou. E Blackmoor deixou de parecer a cidade tranquila que você conhecia."]
  ],()=>{addJournal("Fim do prólogo","A esposa desapareceu sem explicação. A investigação começa com três elementos: uma janela aberta, água salgada e um símbolo desconhecido.");save();showToast("PRÓLOGO CONCLUÍDO · A INVESTIGAÇÃO COMEÇA")});
 }
}

function drawBaseRoom(){
 const grad=ctx.createLinearGradient(0,0,0,H);
 grad.addColorStop(0,"#1b292b");grad.addColorStop(.43,"#35423e");grad.addColorStop(1,"#171d1b");
 ctx.fillStyle=grad;ctx.fillRect(0,0,W,H);
 ctx.fillStyle="#3d463d";ctx.fillRect(70,65,820,245);
 for(let x=82;x<890;x+=102){
  ctx.fillStyle="#4b5145";ctx.fillRect(x,78,3,220);
  ctx.strokeStyle="#28332e";ctx.lineWidth=3;ctx.strokeRect(x+7,91,82,176);
  ctx.strokeStyle="#68705d";ctx.lineWidth=1;ctx.strokeRect(x+11,95,74,168);
 }
 ctx.fillStyle="#756149";ctx.fillRect(70,302,820,13);ctx.fillStyle="#211f1b";ctx.fillRect(70,315,820,4);
 for(let x=90;x<880;x+=34)for(let y=95;y<290;y+=34){ctx.fillStyle="#b6a47a18";ctx.fillRect(x,y,2,2)}
 ctx.fillStyle="#514033";ctx.beginPath();ctx.moveTo(70,316);ctx.lineTo(890,316);ctx.lineTo(960,540);ctx.lineTo(0,540);ctx.closePath();ctx.fill();
 ctx.save();ctx.beginPath();ctx.moveTo(70,316);ctx.lineTo(890,316);ctx.lineTo(960,540);ctx.lineTo(0,540);ctx.closePath();ctx.clip();
 for(let y=340;y<540;y+=32){ctx.strokeStyle="#211d19";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(960,y);ctx.stroke()}
 for(let x=-200;x<1200;x+=110){ctx.strokeStyle="#30251e";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(480+(x-480)*.32,316);ctx.lineTo(x,540);ctx.stroke()}
 ctx.restore();
 ctx.fillStyle="#171f20";ctx.fillRect(600,90,145,150);ctx.fillStyle="#263e45";ctx.fillRect(608,98,129,134);
 ctx.strokeStyle="#75664e";ctx.lineWidth=9;ctx.strokeRect(600,90,145,150);ctx.fillRect(670,94,5,140);ctx.fillRect(605,160,135,5);
 for(let i=0;i<30;i++){const x=610+(i*37)%124,y=100+(i*53)%125;ctx.strokeStyle="#a5b6b355";ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-4,y+13);ctx.stroke()}
 ctx.fillStyle="#65513c";ctx.fillRect(125,170,140,140);ctx.fillStyle="#201b18";ctx.fillRect(147,205,96,93);
 ctx.fillStyle="#9b6841";ctx.fillRect(130,164,130,12);ctx.fillRect(130,300,130,10);
 ctx.fillStyle="#b66d38";ctx.beginPath();ctx.moveTo(175,288);ctx.quadraticCurveTo(160,254,190,225);ctx.quadraticCurveTo(190,254,211,234);ctx.quadraticCurveTo(234,271,207,290);ctx.fill();
 ctx.fillStyle="#e6b66b";ctx.beginPath();ctx.moveTo(191,289);ctx.quadraticCurveTo(181,263,203,248);ctx.quadraticCurveTo(198,272,215,279);ctx.fill();
 ctx.fillStyle="#251e18";ctx.fillRect(835,205,65,112);ctx.fillStyle="#624b35";ctx.fillRect(841,211,53,101);
 ctx.strokeStyle="#a28a62";ctx.strokeRect(849,220,37,80);
 const glow=ctx.createRadialGradient(195,265,15,195,265,310);glow.addColorStop(0,"#d59a4a2b");glow.addColorStop(1,"#d59a4a00");ctx.fillStyle=glow;ctx.fillRect(0,0,W,H);
}
const spriteFiles={
 settee:"06_burgundy_settee.png",chair:"05_wingback_chair.png",table:"07_oval_coffee_table.png",
 bookcase:"12_crooked_bookcase.png",portrait:"09_haunted_portrait.png",clock:"11_grandfather_clock.png",
 rug:"22_tattered_rug.png",candelabrum:"03_brass_candelabrum.png",fireplaceScreen:"24_fireplace_screen.png"
};
const sprites={};
const detectiveAtlas=new Image(),wifeAtlas=new Image();
let detectiveAtlasReady=null,wifeAtlasReady=null;
const CHARACTER_FRAME_W=48,CHARACTER_FRAME_H=90;
function prepareCharacterAtlas(image){
 const canvas=document.createElement("canvas");
 canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;
 const c=canvas.getContext("2d",{willReadFrequently:true});
 c.imageSmoothingEnabled=false;c.drawImage(image,0,0);
 // Remove matte escuro por conectividade, não por cor global: contornos e roupas
 // pretas permanecem porque só pixels escuros ligados às bordas de cada quadro saem.
 const frameCount=Math.floor(canvas.width/CHARACTER_FRAME_W);
 for(let frame=0;frame<frameCount;frame++){
  const x0=frame*CHARACTER_FRAME_W;
  const pixels=c.getImageData(x0,0,CHARACTER_FRAME_W,CHARACTER_FRAME_H);
  const d=pixels.data,seen=new Uint8Array(CHARACTER_FRAME_W*CHARACTER_FRAME_H);
  const queue=[];
  const isMatte=(idx)=>{
   const k=idx*4,r=d[k],g=d[k+1],b=d[k+2];
   return d[k+3]>0 && Math.max(r,g,b)<42 && Math.max(r,g,b)-Math.min(r,g,b)<18;
  };
  const add=(x,y)=>{
   if(x<0||y<0||x>=CHARACTER_FRAME_W||y>=CHARACTER_FRAME_H)return;
   const idx=y*CHARACTER_FRAME_W+x;
   if(!seen[idx]&&isMatte(idx)){seen[idx]=1;queue.push(idx)}
  };
  for(let x=0;x<CHARACTER_FRAME_W;x++){add(x,0);add(x,CHARACTER_FRAME_H-1)}
  for(let y=0;y<CHARACTER_FRAME_H;y++){add(0,y);add(CHARACTER_FRAME_W-1,y)}
  for(let q=0;q<queue.length;q++){
   const idx=queue[q],x=idx%CHARACTER_FRAME_W,y=(idx/CHARACTER_FRAME_W)|0;
   d[idx*4+3]=0;add(x-1,y);add(x+1,y);add(x,y-1);add(x,y+1);
  }
  c.putImageData(pixels,x0,0);
 }
 return canvas;
}
detectiveAtlas.onload=()=>{detectiveAtlasReady=prepareCharacterAtlas(detectiveAtlas);console.info("Sprites do protagonista carregados",detectiveAtlas.naturalWidth,detectiveAtlas.naturalHeight);};
wifeAtlas.onload=()=>{wifeAtlasReady=prepareCharacterAtlas(wifeAtlas);console.info("Sprites da esposa carregados",wifeAtlas.naturalWidth,wifeAtlas.naturalHeight);};
detectiveAtlas.onerror=()=>console.warn("Não foi possível carregar assets/characters/detective_atlas.png");
wifeAtlas.onerror=()=>console.warn("Não foi possível carregar assets/characters/wife_atlas.png");
detectiveAtlas.src="assets/characters/detective_atlas.png?v=20261205";
wifeAtlas.src="assets/characters/wife_atlas.png?v=20261205";
function drawCharacter(imageRow,frame,x,y,width,height,flip=false){
 const atlas=imageRow===1?wifeAtlasReady:detectiveAtlasReady;
 if(!atlas)return false;
 const sx=frame*CHARACTER_FRAME_W;
 ctx.save();ctx.imageSmoothingEnabled=false;
 if(flip){ctx.translate(x,y);ctx.scale(-1,1);ctx.drawImage(atlas,sx,0,CHARACTER_FRAME_W,CHARACTER_FRAME_H,-width/2,-height,width,height)}
 else ctx.drawImage(atlas,sx,0,CHARACTER_FRAME_W,CHARACTER_FRAME_H,x-width/2,y-height,width,height);
 ctx.restore();return true;
}
for(const [key,file] of Object.entries(spriteFiles)){const img=new Image();img.src="assets/interiors/haunted-parlor/sprites/"+file;sprites[key]=img}
// Entidades visuais da sala. A colisão é declarada separadamente em rooms.living.colliders.
const furniture=[
 {id:"clock_sprite",type:"wall_prop",key:"clock",x:300,y:300,w:64,lift:112,depthLayer:"wall"},
 {id:"portrait_sprite",type:"wall_prop",key:"portrait",x:475,y:190,w:66,lift:0,depthLayer:"wall"},
 {id:"bookcase_sprite",type:"furniture",key:"bookcase",x:812,y:340,w:105,lift:0,depthLayer:"foreground"},
 {id:"settee_sprite",type:"furniture",key:"settee",x:450,y:392,w:190,lift:0,depthLayer:"foreground"},
 {id:"chair_sprite",type:"furniture",key:"chair",x:650,y:425,w:94,lift:0,depthLayer:"foreground"},
 {id:"table_sprite",type:"furniture",key:"table",x:690,y:455,w:158,lift:0,depthLayer:"foreground"},
 {id:"rug_sprite",type:"floor_decor",key:"rug",x:570,y:490,w:245,lift:0,depthLayer:"floor"},
 {id:"candelabrum_sprite",type:"prop",key:"candelabrum",x:300,y:465,w:48,lift:0,depthLayer:"foreground"},
 {id:"fireplace_screen_sprite",type:"furniture",key:"fireplaceScreen",x:194,y:305,w:92,lift:0,depthLayer:"foreground"}
];
function drawSprite(item){
 const img=sprites[item.key];if(!img||!img.complete||!img.naturalWidth)return;
 const h=item.w*img.naturalHeight/img.naturalWidth;
 ctx.drawImage(img,item.x-item.w/2,item.y-h+8-item.lift,item.w,h);
}
function drawFurniture(behind){
 furniture.filter(item=>(item.depthLayer==="wall"||item.depthLayer==="floor")?behind:(item.y<state.player.y)===behind).forEach(drawSprite)
}
function drawFrame(x,y,w,h,kind){
 ctx.fillStyle="#8a704d";ctx.fillRect(x-w/2,y-h,w,h);ctx.fillStyle="#1c2928";ctx.fillRect(x-w/2+5,y-h+5,w-10,h-10);
 if(kind==="summer"){ctx.fillStyle="#647b72";ctx.fillRect(x-w/2+8,y-h+8,w-16,h-16);ctx.fillStyle="#c7a67a";ctx.beginPath();ctx.arc(x,y-h/2,8,0,Math.PI*2);ctx.fill()}
 if(kind==="wedding"){ctx.fillStyle="#9b8572";ctx.fillRect(x-w/2+8,y-h+8,w-16,h-16);ctx.fillStyle="#e0d1b9";ctx.fillRect(x-8,y-h+15,16,h-24)}
 if(kind==="school"){ctx.fillStyle="#687a68";ctx.fillRect(x-w/2+8,y-h+8,w-16,h-16);for(let i=0;i<4;i++){ctx.fillStyle="#d0b38a";ctx.beginPath();ctx.arc(x-14+i*9,y-h/2,3,0,Math.PI*2);ctx.fill()}}
}
function drawWife(){
 if(state.story.disappearanceSeen||state.room!=="living")return;
 const x=650,y=365;
 ctx.fillStyle="#080d0dcc";ctx.beginPath();ctx.ellipse(x,y,17,6,0,0,Math.PI*2);ctx.fill();
 if(!drawCharacter(1,0,x,y,48,90)){
  ctx.save();ctx.translate(x,y);
  ctx.fillStyle="#59413a";ctx.beginPath();ctx.ellipse(0,-18,13,19,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle="#bda17e";ctx.beginPath();ctx.arc(0,-40,9,0,Math.PI*2);ctx.fill();
  ctx.restore();
 }
}
function drawBedroom(){
 if(state.room!=="bedroom")return;
 // Parede, piso e mobiliário têm silhuetas separadas para que as pistas não se confundam com a cama.
 ctx.fillStyle="#302c29";ctx.fillRect(70,65,820,245);
 ctx.fillStyle="#51483d";ctx.fillRect(70,302,820,13);
 ctx.fillStyle="#514033";ctx.beginPath();ctx.moveTo(115,316);ctx.lineTo(860,316);ctx.lineTo(930,540);ctx.lineTo(45,540);ctx.closePath();ctx.fill();
 ctx.save();ctx.beginPath();ctx.moveTo(115,316);ctx.lineTo(860,316);ctx.lineTo(930,540);ctx.lineTo(45,540);ctx.closePath();ctx.clip();
 for(let y=342;y<540;y+=34){ctx.strokeStyle="#2a211d";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(960,y);ctx.stroke()}
 for(let x=-100;x<1100;x+=115){ctx.strokeStyle="#392b24";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(480+(x-480)*.3,316);ctx.lineTo(x,540);ctx.stroke()}
 ctx.restore();
 // Cama e mesa de cabeceira: volumes baixos e contrastados, sem cobrir os pontos investigáveis.
 ctx.fillStyle="#251e1b";ctx.fillRect(330,305,310,118);
 ctx.fillStyle="#795c48";ctx.fillRect(350,280,270,112);
 ctx.fillStyle="#c0b39a";ctx.fillRect(365,287,95,34);ctx.fillRect(485,287,110,34);
 ctx.fillStyle="#51423b";ctx.fillRect(350,365,270,26);
 ctx.fillStyle="#6b5140";ctx.fillRect(140,270,110,90);ctx.fillStyle="#927656";ctx.fillRect(145,265,100,12);
 // Antes do desaparecimento, a esposa permanece visivelmente deitada. Ao voltar, a cama fica vazia.
 if(!state.story.disappearanceSeen&&state.story.slept){
  ctx.fillStyle="#342b28";ctx.beginPath();ctx.ellipse(505,344,54,23,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle="#bda17e";ctx.beginPath();ctx.arc(555,333,12,0,Math.PI*2);ctx.fill();
  ctx.fillStyle="#49362f";ctx.beginPath();ctx.arc(555,328,13,Math.PI,Math.PI*2);ctx.fill();
  ctx.fillStyle="#c6b49a";ctx.fillRect(470,327,75,27);
 }
 // Janela: moldura aberta, folhas afastadas e luz fria entrando.
 if(state.story.disappearanceSeen){
  ctx.fillStyle="#101a20";ctx.fillRect(730,100,65,125);
  ctx.fillStyle="#9aa69e";ctx.fillRect(715,95,9,135);ctx.fillRect(800,95,9,135);
  ctx.strokeStyle="#b6a47a";ctx.lineWidth=4;ctx.strokeRect(715,90,90,150);
  ctx.strokeStyle="#a8b8b477";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(590,250);ctx.lineTo(610,235);ctx.lineTo(625,252);ctx.lineTo(610,268);ctx.closePath();ctx.stroke();
  ctx.fillStyle="#7d9b9b88";ctx.beginPath();ctx.ellipse(675,455,48,12,0,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle="#a9c4c0aa";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(635,455);ctx.quadraticCurveTo(655,440,675,455);ctx.quadraticCurveTo(700,470,720,450);ctx.stroke();
 }else{
  ctx.fillStyle="#3d302a";ctx.fillRect(715,90,90,145);ctx.strokeStyle="#8b775b";ctx.lineWidth=6;ctx.strokeRect(715,90,90,145);
 }
 // Após a descoberta, pistas recebem pequenos sinais visuais que ajudam a localizar os alvos de toque.
 if(state.story.disappearanceSeen){
  [[760,180],[590,250],[675,455]].forEach(([x,y])=>{
   ctx.strokeStyle="#d8c18b99";ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(x,y,17,0,Math.PI*2);ctx.stroke();
   ctx.fillStyle="#e2c98f";ctx.beginPath();ctx.arc(x,y,3,0,Math.PI*2);ctx.fill();
  });
 }
}
function drawHall(){
 if(state.room!=="hall")return;
 // Corredor em perspectiva: a porta da frente fica ao fundo; sala e quarto são saídas laterais.
 ctx.fillStyle="#252b28";ctx.fillRect(0,0,W,H);
 ctx.fillStyle="#3d4038";ctx.fillRect(70,55,820,260);
 ctx.fillStyle="#211f1b";ctx.fillRect(70,300,820,18);
 ctx.fillStyle="#514033";ctx.beginPath();ctx.moveTo(230,316);ctx.lineTo(730,316);ctx.lineTo(790,540);ctx.lineTo(170,540);ctx.closePath();ctx.fill();
 ctx.save();ctx.beginPath();ctx.moveTo(230,316);ctx.lineTo(730,316);ctx.lineTo(790,540);ctx.lineTo(170,540);ctx.closePath();ctx.clip();
 // Passadeira central conduz o olhar até a porta da frente.
 ctx.fillStyle="#59463a";ctx.beginPath();ctx.moveTo(405,318);ctx.lineTo(555,318);ctx.lineTo(625,540);ctx.lineTo(335,540);ctx.closePath();ctx.fill();
 ctx.strokeStyle="#9a805b";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(420,320);ctx.lineTo(355,540);ctx.moveTo(540,320);ctx.lineTo(605,540);ctx.stroke();
 for(let y=350;y<540;y+=38){ctx.strokeStyle="#382c25";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(330,y);ctx.lineTo(630,y);ctx.stroke()}
 ctx.restore();
 // Porta da frente, central e iluminada por uma fresta fria.
 ctx.fillStyle="#d8c49a";ctx.font="bold 12px Arial";ctx.textAlign="center";ctx.fillText("PORTA DA FRENTE",480,105);
 ctx.fillStyle="#171c1b";ctx.fillRect(420,115,120,190);
 ctx.fillStyle="#594632";ctx.fillRect(430,125,100,180);
 ctx.strokeStyle="#a58a60";ctx.lineWidth=5;ctx.strokeRect(430,125,100,180);
 ctx.strokeStyle="#806747";ctx.lineWidth=2;ctx.strokeRect(440,138,80,72);ctx.strokeRect(440,220,80,70);
 ctx.fillStyle="#d1b77e";ctx.beginPath();ctx.arc(510,220,4,0,Math.PI*2);ctx.fill();
 ctx.fillStyle="#8fa6a2";ctx.fillRect(525,145,3,140);
 // Saída esquerda: sala de estar.
 ctx.fillStyle="#171c1b";ctx.fillRect(90,175,150,145);ctx.fillStyle="#67533d";ctx.fillRect(105,185,120,135);
 ctx.strokeStyle="#a58a60";ctx.lineWidth=4;ctx.strokeRect(105,185,120,135);
 ctx.fillStyle="#d8c49a";ctx.font="bold 13px Arial";ctx.textAlign="center";ctx.fillText("SALA",165,165);
 // Saída direita: quarto do casal.
 ctx.fillStyle="#171c1b";ctx.fillRect(720,175,150,145);ctx.fillStyle="#67533d";ctx.fillRect(735,185,120,135);
 ctx.strokeStyle="#a58a60";ctx.lineWidth=4;ctx.strokeRect(735,185,120,135);
 ctx.fillStyle="#d8c49a";ctx.fillText("QUARTO",795,165);
 // Luz e sombras reforçam a profundidade e o eixo para a porta da frente.
 const pool=ctx.createRadialGradient(480,300,10,480,300,250);pool.addColorStop(0,"#d0b17a20");pool.addColorStop(1,"#d0b17a00");ctx.fillStyle=pool;ctx.fillRect(0,0,W,H);
}
function drawPlayer(dt){
 const p=state.player;
 if(p.moving&&p.path.length){
  const target=p.path[0],dx=target.x-p.x,dy=target.y-p.y,d=Math.hypot(dx,dy),step=p.speed*dt;
  if(d<=step+1){p.x=target.x;p.y=target.y;p.path.shift()}else{p.x+=dx/d*step;p.y+=dy/d*step}
  p.moving=p.path.length>0;
  if(!p.moving&&state.pendingObject){const targetObject=state.pendingObject;state.pendingObject=null;interact(targetObject)}
  p.dir=Math.abs(dx)>Math.abs(dy)?(dx>0?"east":"west"):(dy>0?"south":"north");
 }
 if(!walkable(p.x,p.y)){const safe=clampToWalkable(p.x,p.y);p.x=safe.x;p.y=safe.y;p.path=[];p.moving=false;state.pendingObject=null}
 const depth=Math.max(.78,Math.min(1.08,.78+(p.y-330)/900));
 const width=46*depth,height=88*depth;
 ctx.save();ctx.fillStyle="#0b1010aa";ctx.beginPath();ctx.ellipse(p.x,p.y,14*depth,5*depth,0,0,Math.PI*2);ctx.fill();ctx.restore();
 const frame=p.moving?2+(Math.floor(performance.now()/145)%4):(p.dir==="east"||p.dir==="west"?1:0);
 if(!drawCharacter(0,frame,p.x,p.y,width,height,p.dir==="west")){
  ctx.save();ctx.translate(p.x,p.y);ctx.scale(depth,depth);
  ctx.fillStyle="#252d2c";ctx.fillRect(-8,-31,16,22);ctx.fillStyle="#4d5149";ctx.fillRect(-7,-37,14,10);
  ctx.fillStyle="#171b1a";ctx.fillRect(-8,-9,6,10);ctx.fillRect(2,-9,6,10);
  ctx.fillStyle="#b49a73";ctx.fillRect(-5,-34,10,5);ctx.fillStyle="#31261f";ctx.fillRect(-8,-39,16,4);
  ctx.restore();
 }
}
function drawRoom(){
 ctx.clearRect(0,0,W,H);drawBaseRoom();
 if(state.room==="living"){
  drawFrame(475,190,54,68,"summer");drawFrame(370,190,54,68,"wedding");drawFrame(575,190,54,68,"school");
  drawWife();
 }else if(state.room==="hall")drawHall();
 else if(state.room==="bedroom")drawBedroom();
 rooms[state.room].objects.forEach(o=>{
  const d=Math.hypot(state.player.x-o.x,state.player.y-o.y);
  if(d<120){ctx.fillStyle="#e0c99e";ctx.font="12px Georgia";ctx.textAlign="center";ctx.shadowColor="#000";ctx.shadowBlur=5;ctx.fillText(o.label,o.x,o.y-o.r-8);ctx.shadowBlur=0}
 });
}
function render(t){
 const dt=Math.min(.04,(t-state.lastTime)/1000||0);state.lastTime=t;
 drawRoom();
 if(state.room==="living")drawFurniture(true);
 drawPlayer(dt);
 if(state.room==="living")drawFurniture(false);
 requestAnimationFrame(render);
}
function save(){
 const data={room:state.room,player:{x:state.player.x,y:state.player.y},journal:state.journal,inventory:state.inventory,story:state.story};
 try{localStorage.setItem("osussurro-save",JSON.stringify(data))}catch(e){showToast("NÃO FOI POSSÍVEL SALVAR NESTE NAVEGADOR")}
}
function load(){
 try{
  const d=JSON.parse(localStorage.getItem("osussurro-save"));if(!d)return false;
  if(rooms[d.room])state.room=d.room;
  if(!d.story){
   state.room="living";state.player.x=480;state.player.y=430;
   state.journal=[];state.inventory=[];state.story=freshStory();
   $("location-label").textContent=rooms.living.name;
   localStorage.removeItem("osussurro-save");
   return false;
  }
  const safe=clampToWalkable(d.player?.x??480,d.player?.y??430);
  state.player.x=safe.x;state.player.y=safe.y;
  state.journal=d.journal??[];state.inventory=d.inventory??[];
  state.story={...freshStory(),...(d.story??{}),photos:{...freshStory().photos,...(d.story?.photos??{})}};
  $("location-label").textContent=rooms[state.room].name;
  return true;
 }catch(e){console.warn("Save inválido; iniciando novo prólogo.",e);return false}
}
function startPrologue(){
 if(state.story.stage!=="arrival"||state.journal.length)return;
 sequence([
  ["NARRAÇÃO","Blackmoor, Inglaterra. 1926. A chuva acompanha o fim de mais um dia."],
  ["NARRAÇÃO","Você passou as últimas horas seguindo pistas de um caso pequeno. Nada que merecesse ser lembrado. Nada que não pudesse esperar até amanhã."],
  ["DETETIVE","Finalmente em casa."],
  ["DETETIVE","A luz está acesa. Ela ainda deve estar acordada."]
 ],()=>{state.started=true;showToast("EXPLORE A SALA E CONVERSE COM SUA ESPOSA");addJournal("Blackmoor, 1926","Depois de um dia de trabalho como detetive particular, você voltou para casa. Sua esposa ainda está acordada.")});
}
load();
if(!state.journal.length)startPrologue();
canvas.addEventListener("pointerdown",e=>{
 if(state.panel||state.dialogue)return;
 const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*W,y=(e.clientY-r.top)/r.height*H;
 const o=nearestObject(x,y);
 if(o){
  const target=approachPoint(o);
  if(!target){showToast("NÃO HÁ UM CAMINHO LIVRE ATÉ ESTE OBJETO");return}
  if(Math.hypot(state.player.x-target.x,state.player.y-target.y)<34)interact(o);
  else moveTo(target.x,target.y,o);
  return;
 }
 moveTo(x,y);
});
canvas.addEventListener("contextmenu",e=>e.preventDefault());
document.addEventListener("visibilitychange",()=>{if(document.hidden)save()});
window.addEventListener("pagehide",save);
window.addEventListener("keydown",e=>{if(e.key==="Escape"){closePanel();if(state.dialogue)closeDialogue()}});
requestAnimationFrame(render);
})();