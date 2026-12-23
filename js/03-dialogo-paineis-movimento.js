/* ============================================================================
   O SUSSURRO — Caderno, relógio, diálogo, painéis, HUD e movimento
   ----------------------------------------------------------------------------
   Recompensa de diálogo é atômica no início. Movimento usa grade + A*; toque no objeto inteiro, aproximação no piso desenhado.

   ORDEM DE CARGA: este arquivo é um script clássico (sem módulos) e depende
   dos anteriores na ordem numerada do index.html. Não reordenar sem testar:
   const/let de topo são compartilhados entre os arquivos na ordem de carga.
   Mapa completo de manutenção: README.md.
   ============================================================================ */
"use strict";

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
// Diálogo compacto (Rafael, 23/12): no máximo DUAS linhas por vez. Falas
// longas são paginadas por palavra — tocar avança a página antes de passar
// para a próxima fala, sem truncar texto. O teto de caracteres é calculado
// para a faixa inferior em qualquer formato (16:9, wide e 4:3).
function dialoguePages(text){
 const words=String(text).trim().split(/\s+/).filter(Boolean);
 if(!words.length)return [""];
 const pages=[];let page="";
 for(const word of words){
  const next=page?page+" "+word:word;
  if(page&&next.length>118){pages.push(page);page=word}else page=next;
 }
 if(page)pages.push(page);
 return pages;
}
function showDialogueLine(speaker,text){
 const pages=dialoguePages(text);
 state.dialogue={speaker,text,pages:pages.slice(1)};
 $("speaker").textContent=speaker.toUpperCase();
 $("dialogue-text").textContent=pages[0];
 $("dialogue").classList.remove("hidden");
}
function say(speaker,text){
 // say() solto durante um diálogo entra na fila, nunca sobrescreve a
 // sequência atual (queue/onClose dela sobrevivem).
 if(state.dialogue){state.pendingSequences.push({lines:[[speaker,text]],onComplete:null});return}
 showDialogueLine(speaker,text);
}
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
 // Primeiro consome as páginas da fala atual (máx. 2 linhas por página);
 // só depois avança para a próxima fala da sequência.
 if(state.dialogue&&state.dialogue.pages&&state.dialogue.pages.length){
  $("dialogue-text").textContent=state.dialogue.pages.shift();return;
 }
 if(state.dialogueQueue.length){const line=state.dialogueQueue.shift();showDialogueLine(line[0],line[1]);return}
 state.dialogue=null;$("dialogue").classList.add("hidden");$("dialogue-image").classList.add("hidden");
 const done=state.dialogueOnClose;state.dialogueOnClose=null;
 if(done)done();
 if(!state.dialogue&&state.pendingSequences.length){
  const next=state.pendingSequences.shift();
  state.dialogueQueue=next.lines.slice(1);state.dialogueOnClose=next.onComplete;
  if(next.image)showDialogueImage(next.image);
  showDialogueLine(next.lines[0][0],next.lines[0][1]);
  return;
 }
 if(!state.dialogue&&state.pendingToast){const toast=state.pendingToast;state.pendingToast=null;showToast(toast)}
}
// Um único handler: tocar em qualquer ponto do bloco (inclusive no
// CONTINUAR e no seu alvo invisível) avança uma vez só — sem avanço duplo
// pelo clique borbulhando do botão para a faixa.
$("dialogue").addEventListener("click",closeDialogue);


/* --------------------------------------------------------------------------
   PAINÉIS: caderno, bolso e menu (HUD)
   -------------------------------------------------------------------------- */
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

/* --------------------------------------------------------------------------
   MOVIMENTO: grade, A* e aproximação no piso
   -------------------------------------------------------------------------- */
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
