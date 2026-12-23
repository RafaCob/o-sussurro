/* ============================================================================
   O SUSSURRO — Save, prévias, reset, menu principal, inatividade e boot
   ----------------------------------------------------------------------------
   Save valida/migra campo a campo. Prévia (?preview=) é só memória e nunca toca o save real. Menu nunca grava por cima da noite salva.

   ORDEM DE CARGA: este arquivo é um script clássico (sem módulos) e depende
   dos anteriores na ordem numerada do index.html. Não reordenar sem testar:
   const/let de topo são compartilhados entre os arquivos na ordem de carga.
   Mapa completo de manutenção: README.md.
   ============================================================================ */
"use strict";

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

/* --------------------------------------------------------------------------
   SAVE: gravar, validar, migrar e carregar
   -------------------------------------------------------------------------- */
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
 try{localStorage.setItem(STORAGE_KEYS.save,JSON.stringify(data));return true}catch(e){showToast("NÃO FOI POSSÍVEL SALVAR NESTE NAVEGADOR");return false}
}
// Espia o save sem carregar (menu principal): só conta como noite salva
// se houver progresso de verdade — um save vazio de chegada não habilita
// "Carregar" nem pede confirmação para começar.
function peekSave(){
 try{
  const raw=localStorage.getItem(STORAGE_KEYS.save);if(!raw)return null;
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
  const raw=localStorage.getItem(STORAGE_KEYS.save);if(!raw)return false;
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
   const cp=readCheckpoint(STORAGE_KEYS.basementCheckpoint);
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
   state.final.phase="smoke";state.final.smokeDuration=CONFIG.smokeDurationMs;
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
  localStorage.removeItem(STORAGE_KEYS.save);
  localStorage.removeItem(STORAGE_KEYS.gateCheckpoint);
  localStorage.removeItem(STORAGE_KEYS.basementCheckpoint);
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

/* --------------------------------------------------------------------------
   MENU PRINCIPAL, INATIVIDADE E BOOT
   -------------------------------------------------------------------------- */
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
if(new URLSearchParams(location.search).get("test")==="1")window.__osussurroTest={state,rollHallucination,hallucinationChance,startSetPiece,changeRoom,ILLUSION_SPOTS,HAL_CHANCE,fiveAmSetPieceDue,setPieceDue,isFiveAm,streetVisionLayout,hoodedScene,updateCutscene,closeDialogue,resetPrologue,startDinner,startNight,investigateNoise,bedroomBlackLightCutscene,talkBarOwner,transitionRoom,renderFrame,sequence,save,load,interact,rooms,walkable,findPath,drawBasementTableau,cultistFrame,monsterFrame,plantDynamite,useNotebookSymbol,throwSmokeBomb,freeWoman,completeFreeWoman,updateFinal,updatePlayer,endingB,endingC,endingD,endingAExit,returnToGate,setupPharmacyMeeting,pharmacyMeetingLines,gateCollapseSteps,SURVIVOR_GARDEN,SURVIVOR_GATE,SURVIVOR_MEETING,SURVIVOR_POSES,survivorDepthScale,finishEpilogue,stepGroupToGate,stepGroupArrival,stepCollapse,drawFallSequence,COLLAPSE_BG,CULTIST_FALL,MONSTER_FALL,drawBasementHairlineCracks,freedCount,inspectBasementStairs,inspectRitualChains,openPanel,startEndingCSequence,drawFinalEffects,lightFuse,drawStreetVision,drawCityTaken,CITY_TAKEN_LAYOUT,stepCityVisionGrow,stepLukeRunCityStreet,peekSave,saveInfoText,showMainMenu,startNewGame,loadGameFromMenu,returnToMainMenu,refreshMainMenu,checkInactivity,expireToMainMenu,noteActivity,INACTIVITY_LIMIT_MS,getLastActivityAt:()=>lastActivityAt,setLastActivityAt:v=>{lastActivityAt=v},fitScreen,getView:()=>({VIEW_W,VIEW_OFF}),portalAt,moveTo,approachPoint,nearestObject,talkAttendant,overhearOfficers,talkHusband,inspectNamesList,inspectRitualCircle,saveBasementCheckpoint,applySnapshot,inspectMembersRegister,inspectGestationRegister,barConfrontation,freeWoman};

requestAnimationFrame(render);
