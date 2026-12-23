/* ============================================================================
   O SUSSURRO — Ato final e os quatro finais
   ----------------------------------------------------------------------------
   Sem combate: símbolo do caderno (A) ou fumaça como relógio (B/C/D). Dinamite é pré-requisito da fumaça; sem save durante a fumaça.

   ORDEM DE CARGA: este arquivo é um script clássico (sem módulos) e depende
   dos anteriores na ordem numerada do index.html. Não reordenar sem testar:
   const/let de topo são compartilhados entre os arquivos na ordem de carga.
   Mapa completo de manutenção: README.md.
   ============================================================================ */
"use strict";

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
 storeCheckpoint(STORAGE_KEYS.gateCheckpoint,data);
}
function saveBasementCheckpoint(){
 if(state.preview||state.story.endingDone)return;
 state.story.finalCheckpoint=true;
 storeCheckpoint(STORAGE_KEYS.basementCheckpoint,captureSnapshot("basement",100,505));
}
function endingRecord(){
 try{const r=JSON.parse(localStorage.getItem(STORAGE_KEYS.ending)||"null");return isPlainObject(r)?r:null}catch(e){return null}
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
 let data=readCheckpoint(STORAGE_KEYS.gateCheckpoint);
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

/* --------------------------------------------------------------------------
   MECÂNICA DO ATO FINAL: dinamite, símbolo, fumaça e correntes
   -------------------------------------------------------------------------- */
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
 state.final.phase="smoke";state.final.fleeArmed=false;state.final.smokeDuration=state.previewKind==="ending-d"?CONFIG.previewSmokeDurationMs:CONFIG.smokeDurationMs;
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
 if(!state.preview){try{localStorage.setItem(STORAGE_KEYS.ending,JSON.stringify(record))}catch(e){}}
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
function lightFuse(){const f=state.final;f.fuseLit=true}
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

/* --------------------------------------------------------------------------
   OS QUATRO FINAIS: A símbolo · B só Helena · C sacrifício · D fuga
   -------------------------------------------------------------------------- */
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

