/* ============================================================================
   O SUSSURRO — Transições de cômodo e interações: casa, rua e interiores
   ----------------------------------------------------------------------------
   Toda porta cruza atrás de fade e só após caminhar até ela. Diálogos variam só com pistas realmente vistas (informação é poder).

   ORDEM DE CARGA: este arquivo é um script clássico (sem módulos) e depende
   dos anteriores na ordem numerada do index.html. Não reordenar sem testar:
   const/let de topo são compartilhados entre os arquivos na ordem de carga.
   Mapa completo de manutenção: README.md.
   ============================================================================ */
"use strict";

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

/* --------------------------------------------------------------------------
   DESPACHO DE INTERAÇÕES: objeto → função de diálogo/ação
   -------------------------------------------------------------------------- */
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

/* --------------------------------------------------------------------------
   INTERIORES DA RUA: delegacia, pensão, bar e farmácia
   -------------------------------------------------------------------------- */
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

