(() => {
"use strict";
const canvas=document.getElementById("game-canvas"),ctx=canvas.getContext("2d");
const W=960,H=540,CELL=20,GRID_W=48,GRID_H=27;
const $=id=>document.getElementById(id);
const state={room:"living",player:{x:480,y:420,tx:480,ty:420,speed:112,dir:"south",moving:false,path:[]},panel:null,dialogue:null,dialogueQueue:[],journal:[],inventory:[],flags:{wifeMet:false,letterRead:false},toastTimer:0,lastTime:0,noise:0,pendingObject:null};
const room={
living:{name:"A CASA · SALA DE ESTAR",floor:"#51483d",walk:{x:120,y:250,w:720,h:250},obstacles:[{x:360,y:330,w:240,h:80},{x:160,y:265,w:125,h:72},{x:700,y:260,w:105,h:80}],objects:[
{id:"fire",x:190,y:205,r:42,label:"Lareira",title:"O fogo ainda está aceso",text:"As últimas brasas mantêm a sala aquecida. O cheiro de lenha é familiar. Por um instante, a chuva lá fora parece distante."},
{id:"portrait",x:475,y:145,r:35,label:"Retrato",title:"Uma fotografia de vocês dois",text:"A fotografia foi tirada no verão passado. Ela sorri para a câmera; você parece desconfortável diante da lente. No verso, a caligrafia dela: “Nosso primeiro verão em Blackmoor.”"},
{id:"letter",x:760,y:360,r:30,label:"Bilhete",title:"Um bilhete sobre a mesa",text:"“Não se esqueça de buscar o livro de leitura para minha aula de amanhã. E volte cedo. — Com carinho.” A letra é da sua esposa.",clue:"Bilhete da esposa"},
{id:"clock",x:800,y:185,r:30,label:"Relógio",title:"O relógio de parede",text:"O velho relógio adianta quase quatro minutos. Ela sempre diz que isso é melhor do que chegar atrasado."},
{id:"door",x:870,y:275,r:48,label:"Porta do corredor",title:"Corredor",text:"A porta leva ao corredor que conecta os cômodos da casa.",door:true}
]},
hall:{name:"A CASA · CORREDOR",floor:"#4c4237",walk:{x:260,y:215,w:440,h:285},obstacles:[{x:315,y:220,w:100,h:60},{x:560,y:220,w:90,h:65}],objects:[
{id:"bedroom",x:700,y:280,r:52,label:"Quarto",title:"Quarto do casal",text:"O quarto está silencioso. A porta está entreaberta.",door:true,to:"bedroom"},
{id:"livingdoor",x:260,y:280,r:48,label:"Sala de estar",title:"Voltar à sala",text:"A sala permanece iluminada pela lareira.",door:true,to:"living"}
]},
bedroom:{name:"A CASA · QUARTO",floor:"#4c4237",walk:{x:130,y:245,w:700,h:255},obstacles:[{x:350,y:270,w:270,h:135},{x:160,y:270,w:110,h:80}],objects:[
{id:"bed",x:485,y:340,r:58,label:"Cama",title:"A cama ainda está arrumada",text:"O lado dela está intacto. Você sente um desconforto que não consegue explicar."},
{id:"window",x:760,y:180,r:36,label:"Janela",title:"A janela",text:"A chuva escorre pelo vidro. Lá fora, a neblina cobre quase toda a rua."},
{id:"hallway",x:130,y:285,r:48,label:"Corredor",title:"Voltar ao corredor",text:"O corredor está logo ali.",door:true,to:"hall"}
]}
};
function addJournal(title,text){if(!state.journal.some(x=>x.title===title)){state.journal.push({title,text});showToast("ANOTAÇÃO ADICIONADA AO CADERNO")}}
function showToast(message){const el=$("toast");el.textContent=message;el.classList.add("visible");clearTimeout(state.toastTimer);state.toastTimer=setTimeout(()=>el.classList.remove("visible"),2100)}
function say(speaker,text,queue=[]){state.dialogue={speaker,text};state.dialogueQueue=queue;$("speaker").textContent=speaker.toUpperCase();$("dialogue-text").textContent=text;$("dialogue").classList.remove("hidden");}
function closeDialogue(){if(state.dialogueQueue.length){const n=state.dialogueQueue.shift();say(n.speaker,n.text);return}state.dialogue=null;$("dialogue").classList.add("hidden")}
$("dialogue-next").addEventListener("click",closeDialogue);
function openPanel(name){if(state.dialogue)return;state.panel=name;const panel=$("panel"),title=$("panel-title"),content=$("panel-content");title.textContent=name==="journal"?"Caderno":name==="inventory"?"Bolso":"Menu";
if(name==="journal"){content.innerHTML=state.journal.length?state.journal.map(e=>entry(e.title,e.text)).join(""):'<p class="panel-copy">Ainda não há anotações. Observe a casa com atenção; nem tudo precisa ser importante.</p>'}
if(name==="inventory"){content.innerHTML=state.inventory.length?state.inventory.map(e=>entry(e.name,e.description)).join(""):'<p class="panel-copy">Seus bolsos estão vazios.</p>'}
if(name==="menu"){content.innerHTML='<p class="panel-copy">O progresso é salvo automaticamente neste aparelho.</p><div class="panel-entry"><button id="save-now" class="text-button" style="position:static;padding:8px 0">SALVAR AGORA</button></div><div class="panel-entry"><button id="reset-game" class="text-button" style="position:static;padding:8px 0;color:#c88f7d">RECOMEÇAR PRÓLOGO</button></div>';content.querySelector("#save-now").onclick=()=>{save();showToast("PROGRESSO SALVO")};content.querySelector("#reset-game").onclick=()=>{if(confirm("Recomeçar o prólogo e apagar o progresso salvo?")){localStorage.removeItem("osussurro-save");location.reload()}}}
panel.classList.remove("hidden")}
function entry(t,d){return '<div class="panel-entry"><strong>'+escapeHTML(t)+'</strong><p>'+escapeHTML(d)+'</p></div>'}
function escapeHTML(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function closePanel(){state.panel=null;$("panel").classList.add("hidden")}
$("panel-close").addEventListener("click",closePanel);
document.querySelectorAll(".hud-button").forEach(b=>b.addEventListener("click",()=>{const n=b.dataset.panel;if(state.panel===n)closePanel();else{closePanel();openPanel(n)}}));
function insideWalk(x,y){const a=room[state.room].walk;return x>=a.x&&x<=a.x+a.w&&y>=a.y&&y<=a.y+a.h}
function blocked(x,y){return room[state.room].obstacles.some(o=>x>o.x-13&&x<o.x+o.w+13&&y>o.y-10&&y<o.y+o.h+7)}
function walkable(x,y){return insideWalk(x,y)&&!blocked(x,y)}
function cell(x,y){return {x:Math.max(0,Math.min(GRID_W-1,Math.floor(x/CELL))),y:Math.max(0,Math.min(GRID_H-1,Math.floor(y/CELL)))}}
function center(c){return {x:c.x*CELL+CELL/2,y:c.y*CELL+CELL/2}}
function findPath(sx,sy,ex,ey){
 const start=cell(sx,sy),goal=cell(ex,ey),key=c=>c.x+","+c.y;
 const nearest=c=>{if(walkable(...Object.values(center(c))))return c;for(let r=1;r<8;r++)for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++){const n={x:c.x+x,y:c.y+y};if(n.x>=0&&n.x<GRID_W&&n.y>=0&&n.y<GRID_H&&walkable(center(n).x,center(n).y))return n}return start};
 const s=nearest(start),g=nearest(goal),open=[s],came=new Map(),gScore=new Map([[key(s),0]]),fScore=new Map([[key(s),Math.abs(s.x-g.x)+Math.abs(s.y-g.y)]]),closed=new Set();
 while(open.length){open.sort((a,b)=>(fScore.get(key(a))??1e9)-(fScore.get(key(b))??1e9));const cur=open.shift(),ck=key(cur);if(ck===key(g)){const out=[cur];let k=ck;while(came.has(k)){const p=came.get(k);out.unshift(p);k=key(p)}return out.slice(1).map(center)}
 closed.add(ck);
 for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const n={x:cur.x+dx,y:cur.y+dy},nk=key(n);if(n.x<0||n.x>=GRID_W||n.y<0||n.y>=GRID_H||closed.has(nk))continue;const p=center(n);if(!walkable(p.x,p.y))continue;if(dx&&dy&&(!walkable(center({x:cur.x+dx,y:cur.y}).x,center({x:cur.x+dx,y:cur.y}).y)||!walkable(center({x:cur.x,y:cur.y+dy}).x,center({x:cur.x,y:cur.y+dy}).y)))continue;
 const tentative=(gScore.get(ck)??1e9)+(dx&&dy?1.414:1);if(tentative<(gScore.get(nk)??1e9)){came.set(nk,cur);gScore.set(nk,tentative);fScore.set(nk,tentative+Math.hypot(n.x-g.x,n.y-g.y));if(!open.some(q=>key(q)===nk))open.push(n)}
 }}return []
}
function moveTo(x,y,pending=null){if(!walkable(x,y)){showToast("NÃO HÁ ESPAÇO PARA PASSAR");return}const p=state.player;p.path=findPath(p.x,p.y,x,y);p.moving=p.path.length>0;state.pendingObject=pending;if(p.moving){p.tx=x;p.ty=y}else if(pending){interact(pending);state.pendingObject=null}}
function nearestObject(x,y){return room[state.room].objects.map(o=>({...o,d:Math.hypot(x-o.x,y-o.y)})).filter(o=>o.d<Math.max(31,o.r*.9)).sort((a,b)=>a.d-b.d)[0]}
function interact(o){if(o.door){if(o.to){changeRoom(o.to,o.id);return}say("DETETIVE",o.text);return}
say("DETETIVE",o.text);if(o.id==="letter"&&!state.flags.letterRead){state.flags.letterRead=true;addJournal(o.title,o.text);state.inventory.push({name:"Bilhete da esposa",description:"Um lembrete carinhoso sobre o livro de leitura para a aula de amanhã."});save()}if(o.id==="portrait")addJournal(o.title,o.text);if(o.id==="clock")addJournal(o.title,o.text)}
function changeRoom(to,from){state.room=to;const p=state.player;p.x=to==="living"?840:to==="hall"?to==="bedroom"?170:780:170;p.y=to==="living"?300:300;p.path=[];p.moving=false;$("location-label").textContent=room[to].name;showToast(room[to].name);save()}
canvas.addEventListener("pointerdown",e=>{if(state.panel||state.dialogue)return;const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*W,y=(e.clientY-r.top)/r.height*H;const o=nearestObject(x,y);if(o){const p=state.player;if(Math.hypot(p.x-o.x,p.y-o.y)<100)interact(o);else moveTo(o.x+(p.x<o.x?-48:48),o.y+30,o);return}state.pendingObject=null;moveTo(x,y)});
const spriteFiles={
 settee:"06_burgundy_settee.png",chair:"05_wingback_chair.png",table:"07_oval_coffee_table.png",
 bookcase:"12_crooked_bookcase.png",portrait:"09_haunted_portrait.png",clock:"11_grandfather_clock.png",
 rug:"22_tattered_rug.png",candelabrum:"03_brass_candelabrum.png",fireplaceScreen:"24_fireplace_screen.png"
};
const sprites={};
for(const [key,file] of Object.entries(spriteFiles)){
 const img=new Image();img.src="assets/interiors/haunted-parlor/sprites/"+file;sprites[key]=img;
}
const furniture=[
 {key:"clock",x:300,y:300,w:64,lift:112},
 {key:"portrait",x:480,y:190,w:66,lift:0},
 {key:"bookcase",x:812,y:340,w:105,lift:0},
 {key:"settee",x:450,y:392,w:190,lift:0},
 {key:"chair",x:650,y:425,w:94,lift:0},
 {key:"table",x:690,y:445,w:158,lift:0},
 {key:"rug",x:570,y:490,w:245,lift:0},
 {key:"candelabrum",x:300,y:465,w:48,lift:0},
 {key:"fireplaceScreen",x:194,y:305,w:92,lift:0}
];
function drawSprite(item){
 const img=sprites[item.key];if(!img||!img.complete||!img.naturalWidth)return false;
 const h=item.w*img.naturalHeight/img.naturalWidth;
 ctx.drawImage(img,item.x-item.w/2,item.y-h+8-item.lift,item.w,h);
 return true;
}
function drawFurniture(behind){
 furniture.filter(item=>(item.y<state.player.y)===behind).forEach(drawSprite);
}
function drawRoom(){
 const r=room[state.room];ctx.clearRect(0,0,W,H);
 const grad=ctx.createLinearGradient(0,0,0,H);grad.addColorStop(0,"#1b292b");grad.addColorStop(.43,"#35423e");grad.addColorStop(1,"#171d1b");ctx.fillStyle=grad;ctx.fillRect(0,0,W,H);
 // Parede verde-oliva envelhecida, com lambris e molduras discretas.
 ctx.fillStyle="#3d463d";ctx.fillRect(70,65,820,245);
 for(let x=82;x<890;x+=102){
   ctx.fillStyle="#4b5145";ctx.fillRect(x,78,3,220);
   ctx.strokeStyle="#28332e";ctx.lineWidth=3;ctx.strokeRect(x+7,91,82,176);
   ctx.strokeStyle="#68705d";ctx.lineWidth=1;ctx.strokeRect(x+11,95,74,168);
 }
 ctx.fillStyle="#756149";ctx.fillRect(70,302,820,13);ctx.fillStyle="#211f1b";ctx.fillRect(70,315,820,4);
 for(let x=90;x<880;x+=34)for(let y=95;y<290;y+=34){ctx.fillStyle="#b6a47a18";ctx.fillRect(x,y,2,2)}
 // Assoalho escuro de madeira, com perspectiva e marcas de uso.
 ctx.fillStyle="#514033";ctx.beginPath();ctx.moveTo(70,316);ctx.lineTo(890,316);ctx.lineTo(960,540);ctx.lineTo(0,540);ctx.closePath();ctx.fill();
 ctx.save();ctx.beginPath();ctx.moveTo(70,316);ctx.lineTo(890,316);ctx.lineTo(960,540);ctx.lineTo(0,540);ctx.closePath();ctx.clip();
 for(let y=340;y<540;y+=32){ctx.strokeStyle="#211d19";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(960,y);ctx.stroke()}
 for(let x=-200;x<1200;x+=110){ctx.strokeStyle="#30251e";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(480+(x-480)*.32,316);ctx.lineTo(x,540);ctx.stroke()}
 ctx.restore();
 // Janela chuvosa.
 ctx.fillStyle="#171f20";ctx.fillRect(600,90,145,150);ctx.fillStyle="#263e45";ctx.fillRect(608,98,129,134);ctx.fillStyle="#71808422";ctx.fillRect(608,98,129,134);ctx.strokeStyle="#75664e";ctx.lineWidth=9;ctx.strokeRect(600,90,145,150);ctx.fillRect(670,94,5,140);ctx.fillRect(605,160,135,5);
 for(let i=0;i<30;i++){const x=610+(i*37)%124,y=100+(i*53)%125;ctx.strokeStyle="#a5b6b355";ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-4,y+13);ctx.stroke()}
 // Lareira: estrutura original, combinada com os objetos pintados do pacote.
 ctx.fillStyle="#65513c";ctx.fillRect(125,170,140,140);ctx.fillStyle="#201b18";ctx.fillRect(147,205,96,93);ctx.fillStyle="#9b6841";ctx.fillRect(130,164,130,12);ctx.fillRect(130,300,130,10);
 ctx.fillStyle="#b66d38";ctx.beginPath();ctx.moveTo(175,288);ctx.quadraticCurveTo(160,254,190,225);ctx.quadraticCurveTo(190,254,211,234);ctx.quadraticCurveTo(234,271,207,290);ctx.fill();ctx.fillStyle="#e6b66b";ctx.beginPath();ctx.moveTo(191,289);ctx.quadraticCurveTo(181,263,203,248);ctx.quadraticCurveTo(198,272,215,279);ctx.fill();
 // Porta e luz ambiente.
 ctx.fillStyle="#251e18";ctx.fillRect(835,205,65,112);ctx.fillStyle="#624b35";ctx.fillRect(841,211,53,101);ctx.strokeStyle="#a28a62";ctx.strokeRect(849,220,37,80);ctx.fillStyle="#c3a46a";ctx.beginPath();ctx.arc(883,267,3,0,Math.PI*2);ctx.fill();
 const glow=ctx.createRadialGradient(195,265,15,195,265,310);glow.addColorStop(0,"#d59a4a2b");glow.addColorStop(1,"#d59a4a00");ctx.fillStyle=glow;ctx.fillRect(0,0,W,H);
 // Os pontos de interação continuam independentes da arte decorativa.
 r.objects.forEach(o=>{const d=Math.hypot(state.player.x-o.x,state.player.y-o.y);if(d<118){ctx.fillStyle="#e0c99e";ctx.font="12px Georgia";ctx.textAlign="center";ctx.shadowColor="#000";ctx.shadowBlur=5;ctx.fillText(o.label,o.x,o.y-o.r-8);ctx.shadowBlur=0}});
}
function drawPlayer(dt){
 const p=state.player;
 if(p.moving&&p.path.length){let target=p.path[0],dx=target.x-p.x,dy=target.y-p.y,d=Math.hypot(dx,dy),step=p.speed*dt;if(d<=step+1){p.x=target.x;p.y=target.y;p.path.shift()}else{p.x+=dx/d*step;p.y+=dy/d*step}p.moving=p.path.length>0;if(!p.moving&&state.pendingObject){const targetObject=state.pendingObject;state.pendingObject=null;interact(targetObject)}p.dir=Math.abs(dx)>Math.abs(dy)?(dx>0?"east":"west"):(dy>0?"south":"north")}
 const depth=Math.max(.78,Math.min(1.08,.78+(p.y-250)/1250)),w=20*depth,h=38*depth;
 ctx.save();ctx.translate(p.x,p.y);ctx.scale(depth,depth);
 ctx.fillStyle="#0b1010aa";ctx.beginPath();ctx.ellipse(0,0,14,5,0,0,Math.PI*2);ctx.fill();
 // provisional silhouette until approved detective sheet is supplied
 ctx.fillStyle="#252d2c";ctx.fillRect(-8,-31,16,22);ctx.fillStyle="#4d5149";ctx.fillRect(-7,-37,14,10);ctx.fillStyle="#171b1a";ctx.fillRect(-8,-9,6,10);ctx.fillRect(2,-9,6,10);ctx.fillStyle="#b49a73";ctx.fillRect(-5,-34,10,5);ctx.fillStyle="#31261f";ctx.fillRect(-8,-39,16,4);ctx.restore();
}
function render(t){const dt=Math.min(.04,(t-state.lastTime)/1000||0);state.lastTime=t;drawRoom();drawFurniture(true);drawPlayer(dt);drawFurniture(false);requestAnimationFrame(render)}
function save(){const data={room:state.room,player:{x:state.player.x,y:state.player.y},journal:state.journal,inventory:state.inventory,flags:state.flags};try{localStorage.setItem("osussurro-save",JSON.stringify(data))}catch(e){showToast("NÃO FOI POSSÍVEL SALVAR NESTE NAVEGADOR")}}
function load(){try{const d=JSON.parse(localStorage.getItem("osussurro-save"));if(!d)return;if(room[d.room]){state.room=d.room;state.player.x=d.player?.x??480;state.player.y=d.player?.y??420;state.journal=d.journal??[];state.inventory=d.inventory??[];state.flags={...state.flags,...d.flags};$("location-label").textContent=room[state.room].name}}catch(e){console.warn("Save inválido; iniciando novo jogo.",e)}}
load();
if(!state.journal.length){state.journal.push({title:"Chegada a casa",text:"Você voltou para casa em Blackmoor. A chuva acompanha o fim da tarde."})}
canvas.addEventListener("contextmenu",e=>e.preventDefault());
document.addEventListener("visibilitychange",()=>{if(document.hidden)save()});
window.addEventListener("pagehide",save);
window.addEventListener("keydown",e=>{if(e.key==="Escape"){closePanel();closeDialogue()}});
requestAnimationFrame(render);
})();