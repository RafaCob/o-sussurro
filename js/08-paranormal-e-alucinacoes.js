/* ============================================================================
   O SUSSURRO — Camada paranormal, alucinações, efeitos e render final
   ----------------------------------------------------------------------------
   Sprites pixel-art originais; tentáculos ambientes sempre do chão. Pensão/farmácia são santuários; alucinação nunca entra no caderno.

   ORDEM DE CARGA: este arquivo é um script clássico (sem módulos) e depende
   dos anteriores na ordem numerada do index.html. Não reordenar sem testar:
   const/let de topo são compartilhados entre os arquivos na ordem de carga.
   Mapa completo de manutenção: README.md.
   ============================================================================ */
"use strict";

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

/* --------------------------------------------------------------------------
   VISÕES GRANDES: rua tomada, bar tomado e cidade tomada (D)
   -------------------------------------------------------------------------- */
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

/* --------------------------------------------------------------------------
   RENDER: ordem de desenho de um quadro
   -------------------------------------------------------------------------- */
// Faixa de diálogo (Rafael, 23/12): com diálogo aberto a CENA sobe de leve
// (transição suave), reservando a faixa inferior para o texto — personagem
// nenhum fica atrás das falas. Com imagem do desenho, sobe um pouco mais.
let dialogueSceneShift=0;
function renderFrame(t){
 const dt=Math.min(.04,(t-state.lastTime)/1000||0);updateCutscene(dt);updateHusband(dt);updatePlayer(dt);updateFinal(dt);
 const dialogueOpen=!!state.dialogue&&!$("dialogue").classList.contains("hidden");
 const dialogueImageOpen=dialogueOpen&&!$("dialogue-image").classList.contains("hidden");
 const shiftTarget=dialogueOpen?(dialogueImageOpen?96:68):0;
 dialogueSceneShift+=(shiftTarget-dialogueSceneShift)*Math.min(1,dt*7);
 if(Math.abs(shiftTarget-dialogueSceneShift)<0.2)dialogueSceneShift=shiftTarget;
 ctx.fillStyle="#101718";ctx.fillRect(0,0,VIEW_W,H);
 ctx.save();ctx.translate(0,-dialogueSceneShift);
 const tremor=Math.max(state.final.tremor||0,(state.final.shake||0)*.8);
 if(tremor>0.01)ctx.translate(Math.sin(t*.055)*7*tremor+Math.sin(t*.131)*3*tremor,Math.cos(t*.047)*5*tremor+Math.sin(t*.097)*2*tremor);
 drawRoom(t);
 ctx.save();ctx.translate(VIEW_OFF,0);drawSignAnimations(t);drawWetTrail(t);drawCityTaken(t);drawTraces(t);drawUvPoints(t);drawSceneEntities(t);drawGlows(t);drawEdgeHints(t);ctx.restore(); // rastros/glifos atrás do Luke, nunca por cima dele
 drawPostFaintDarkness();ctx.save();ctx.translate(VIEW_OFF,0);drawIllusions(t);drawSetPiece(t);ctx.restore();drawHallucinationEye(t);drawFinalEffects(t);
 ctx.restore();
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
