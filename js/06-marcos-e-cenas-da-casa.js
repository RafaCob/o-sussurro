/* ============================================================================
   O SUSSURRO — Marcos da noite e cenas da casa
   ----------------------------------------------------------------------------
   3h rastros, 4h percepção, 5h chave/portão; abertura, jantar/dormir atrás de fade, desaparecimento e cozinha comum.

   ORDEM DE CARGA: este arquivo é um script clássico (sem módulos) e depende
   dos anteriores na ordem numerada do index.html. Não reordenar sem testar:
   const/let de topo são compartilhados entre os arquivos na ordem de carga.
   Mapa completo de manutenção: README.md.
   ============================================================================ */
"use strict";

// --- Eventos por marco: 3h rastros, 4h percepção, 5h chave e portão ---
// A luz negra revela rastros onde a criatura passou. O brilho fica alguns
// segundos na tela; o que ele significa depende do que já está no caderno.
function revealTraces(room){state.traceReveal={room,until:performance.now()+CONFIG.traceRevealMs}}
function inspectUvStreet1(){
 const st=state.story;revealTraces("street1");
 if(st.tracesStreet1){say("DETETIVE","Os rastros continuam aqui, brilhando fraco na calçada. Seguem para o lado mais escuro da rua.");return}
 st.tracesStreet1=true;
 const lines=[
  ["NARRAÇÃO","Ele ergue o bastão. A luz negra varre a calçada — e a calçada responde."],
  ["DETETIVE","Marcas. Úmidas, arrastadas, brilhando onde não devia haver nada. Não são pegadas de gente."],
  ["DETETIVE","Vêm da direção das casas... e seguem para o fim da rua, onde a luz dos postes acaba."]];
 if(st.husbandTalked)lines.push(["DETETIVE","(O marido da pensão disse: janela aberta, água salgada. O que passou pela casa dele passou por aqui também.)"]);
 if(st.drawingSeen)lines.push(["DETETIVE","(E há uma marca menor, repetida: um olho cercado por cinco tentáculos. O símbolo do desenho. Eles marcam o caminho.)"]);
 if(!st.afterFaint)lines.push(["DETETIVE","(Se o rastro está na rua, em casa ele deve estar também. Preciso voltar ao meu quarto com esta luz e olhar onde ela dormia.)"]);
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
 if(st.pharmacistTalkedBeforeFaint)lines.push(["DETETIVE","(Vultos na rua, ele disse. O atendente da farmácia não estava exagerando.)"]);
 if(!st.afterFaint)lines.push(["DETETIVE","(Mas antes do bar e do portão: em casa, no meu quarto, esta luz ainda não olhou. É lá que ela foi levada.)"]);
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
 if(!st.afterFaint)lines.push(["DETETIVE","(E em casa? Se eles frequentam este bar, o que deixaram no meu quarto eu ainda não vi com esta luz. Preciso voltar para casa.)"]);
 sequence(lines,()=>{addJournal("Rastros no Anchor","Dentro do bar, a luz negra revela marcas por todo o assoalho, junto ao balcão e à porta dos fundos. Não foi uma passagem: foi frequência.");save()});
}
function inspectUvBedroom(){
 // Depois do desmaio, tocar no quarto só traz o pensamento — sem anel, sem
 // repetir a cena. Antes disso, quem dispara é a entrada no quarto.
 const st=state.story;
 if(!st.afterFaint)return;
 say("DETETIVE","Os desenhos continuam nas paredes, fracos, como tinta que só aparece com a luz certa. Eles estiveram aqui. Muitas vezes.");
}
// Cutscene do marco das 3h (direção do Rafa): ele chega ao quarto com a luz
// negra, acende, os desenhos aparecem nas paredes, ele desmaia, fade out, e
// acorda às 4h com os desenhos ainda no quarto. Não é jogável.
function bedroomBlackLightCutscene(){
 const st=state.story;
 if(!st.blackLight||!st.disappearanceSeen||st.afterFaint||state.room!=="bedroom")return;
 state.pendingBedroomCutscene=false;
 state.player.path=[];state.player.moving=false;state.pendingObject=null;state.pendingRoom=null;state.pendingRoomTarget=null;
 runCutscene([
  stepWalkDetective(500,518),
  stepDo(()=>{state.player.dir="north"}),
  stepDialogue([
   ["DETETIVE",(st.tracesBar?"Se o rastro estava na rua e até no chão do bar, aqui em casa ele deve estar...":(st.tracesStreet1||st.tracesStreet2)?"Se o rastro estava na rua, aqui em casa ele deve estar...":"É aqui que ela foi levada. Se esta luz mostra alguma coisa, é neste quarto.")],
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
   st.tracesHome=true;st.afterFaint=true;setStage("perception");
   st.interacted=st.interacted||{};st.interacted.uvBedroom=true;
   state.player.x=560;state.player.y=520;state.player.dir="south";state.player.path=[];state.player.moving=false;
   setClock("BLACKMOOR · 1926 · 4H DA MANHÃ");
   addJournal("O quarto cheio de desenhos","Com a luz negra, o quarto do casal se revelou coberto de desenhos — paredes, teto, cabeceira. Eles estiveram ali muitas vezes. Um zumbido e um cheiro de maré o derrubaram: ele desmaiou e acordou com a noite avançada. São 4h da manhã, e os desenhos continuam no quarto, fracos.");save()}),
  stepDialogue([["NARRAÇÃO","Ele acorda no assoalho, com a boca seca e o coração disparado. A casa está quieta. Quieta demais."]]),
  stepFade(0,.8),
  stepDialogue([
   ["DETETIVE","Quanto tempo eu fiquei apagado? ...Quatro da manhã. Perdi uma hora."],
   ["DETETIVE","E os desenhos... continuam aqui. Fracos, nas paredes. Então não foi imaginação."],
   ["DETETIVE","A esta hora a delegacia troca de turno. Se há policiais de verdade e respostas nesta cidade, é lá. Agora."]]),
  stepDo(()=>{setExpression("exhausted",40);showToast("BLACKMOOR · 4H DA MANHÃ")})
 ]);
}
function barConfrontation(){
 const st=state.story;setExpression("determined",45);
 const visitedBefore=st.barOwnerTalked||st.girl1Talked||st.girl2Talked||st.tracesBar;
 const lines=[
  ["NARRAÇÃO",visitedBefore?"Ele entra no bar diferente das outras visitas: pálido, olhos fundos, sem a educação de antes.":"Ele entra no bar pela primeira vez esta noite — pálido, olhos fundos, sem nenhuma educação para gastar."],
  ["DETETIVE","Quem esteve aqui nas últimas noites? Gente estranha. Que não bebe, não conversa, não olha para ninguém."],
  ["DONO DO BAR","Já disse que não sei de—"],
  ["NARRAÇÃO","A mão dele bate no balcão com força. Copos tremem. O bar inteiro fica em silêncio."],
  ["DETETIVE","Minha esposa foi levada esta noite. E eu ouvi, na delegacia, o que os policiais não querem que a cidade saiba: nas noites passadas, três mulheres sumiram da cama do mesmo jeito. Três — e esta noite já são duas."]]
 if(st.tracesBar)lines.push(["DETETIVE","E o chão deste bar está coberto de marcas que só aparecem com a luz certa. Eu vi, com os meus olhos. Então não minta para mim."]);
 if(st.drawingSeen&&st.symbolChecked)lines.push(["DETETIVE","Há um símbolo nisto tudo: um olho cercado por cinco tentáculos. Está no desenho de uma criança e estava na parede do meu quarto. O senhor já viu esse símbolo aqui dentro, não viu?"]);
 else if(st.drawingSeen)lines.push(["DETETIVE","Há um desenho de criança nesta história: um olho cercado por cinco tentáculos. O senhor já viu esse símbolo aqui dentro, não viu?"]);
 else if(st.symbolChecked)lines.push(["DETETIVE","Há um símbolo marcado na parede do meu quarto: um olho cercado por cinco tentáculos. O senhor já viu esse símbolo aqui dentro, não viu?"]);
 if(!st.tracesBar&&!st.drawingSeen&&!st.symbolChecked)lines.push(["DETETIVE","Se o senhor prefere, eu volto com os policiais que estão de plantão agora — e conto a eles onde a conversa deve começar."]);
 if(st.barProofHint)lines.push(["DETETIVE","(Era isto que faltava: algo concreto. Agora ele sabe que eu sei.)"]);
 lines.push(
  ["DONO DO BAR","...Está bem. Está bem! Um grupo estranho. Capuzes, sempre em silêncio, pagando em moedas velhas. Vieram algumas noites e pararam de vir."],
  ["DONO DO BAR","Deixaram uma coisa para trás, debaixo do balcão. Eu ia jogar fora. Toma. Não quero isso aqui."],
  ["NARRAÇÃO","Ele remexe debaixo do balcão por um tempo que parece não acabar. Lá fora, a rua vai ficando menos escura."],
  ["NARRAÇÃO","Uma chave pesada, de ferro escuro. No cabo, gravado em relevo, um polvo de tentáculos enrolados."],
  ["DETETIVE",st.drawingSeen?"Um polvo. Como os tentáculos do desenho. Como os símbolos.":"Um polvo gravado no cabo. Quem deixa uma chave assim para trás?"],
  ["DONO DO BAR","Agora sai daqui. E não volta. Se eles souberem que eu falei... sai."],
  ["DETETIVE","(Cinco da manhã. A noite está acabando — e eu ainda não a encontrei.)"]);
 sequence(lines,
  ()=>{st.barConfronted=true;st.hasKey=true;setStage("key");
   addItem("Chave do polvo","Uma chave pesada de ferro escuro, deixada no bar por um grupo estranho de capuzes. No cabo, um polvo gravado em relevo.","assets/items/chave_polvo.png?v=20261221p15");
   addJournal("A chave do polvo","Confrontado com o que ele sabia, o dono do Anchor entregou o que um grupo estranho de capuzes deixou no bar: uma chave de ferro escuro com um polvo gravado no cabo. A noite avançou: são 5h da manhã.",null,"chave-polvo");
   setClock("BLACKMOOR · 1926 · 5H DA MANHÃ");showToast("BLACKMOOR · 5H DA MANHÃ");save()});
}
function hoodedScene(){
 const st=state.story;if(st.hoodedSeen)return;
 // Sai da porta da farmácia (x790): caminhada curta e rápida até o portão
 // (~2s), um segundo parado junto ao ferro e fade out. Rápido de perceber,
 // sem atravessar a rua inteira vindo do nada.
 state.hooded={x:790,y:508,frame:0,frameT:0,alpha:1};
 runCutscene([
  stepDialogue([["NARRAÇÃO","A porta da farmácia se abre. Uma figura encapuzada sai e vai direto para o fim da rua, sem olhar para trás."]]),
  stepHoodedWalk(905),
  stepWait(1),
  stepHoodedFade(),
  stepDialogue([
   ["DETETIVE","Ele entrou pelo portão da casa abandonada. Como quem volta para casa."],
   ["DETETIVE","E a inscrição no ferro... é o mesmo polvo da chave."]]),
  stepDo(()=>{st.hoodedSeen=true;state.hooded=null;addJournal("A figura encapuzada","Ao sair do bar com a chave, Luke viu uma figura encapuzada sair da farmácia e ir direto ao portão da casa abandonada, sumindo no escuro junto ao ferro. A inscrição no portão é o mesmo polvo gravado na chave.",null,"figura-encapuzada");save();showToast("O PORTÃO, NO FIM DA RUA");
   // O ritual começou. A visão da rua tomada espera a primeira aparição
   // dele na rua principal (trecho 1) — aqui no trecho 2 ela não dispara.
   if(setPieceDue(state.room))state.pendingSetPiece=state.room;})
 ]);
}
function stepHoodedWalk(tx){return dt=>{const hd=state.hooded;if(!hd)return true;
 hd.x=Math.min(tx,hd.x+60*dt);hd.frameT+=dt;if(hd.frameT>0.13){hd.frameT=0;hd.frame=(hd.frame+1)%4}
 return hd.x>=tx}}
function stepHoodedFade(){return dt=>{const hd=state.hooded;if(!hd)return true;
 hd.alpha=Math.max(0,hd.alpha-dt/0.8);return hd.alpha<=0}}

function inspectDrawing(){
 if(state.story.disappearanceSeen){
  const sawSymbol=state.story.symbolChecked;
  const lines=[
   ["DETETIVE","O desenho da criança dela. Continua aqui, sobre o aparador."]
  ];
  if(sawSymbol)lines.push(["DETETIVE","Aquele olho cercado por cinco tentáculos... Eu já vi isso hoje. Na parede do quarto."],
   ["DETETIVE","Preciso levar isto comigo, no bolso. É a única ligação que eu tenho."]);
  else lines.push(["DETETIVE","Depois do que aconteceu esta noite, não consigo olhar para isto como um desenho qualquer. Vou dobrar e guardar no bolso."]);
  sequence(lines,()=>{state.story.drawingSeen=true;state.story.drawingCollected=true;addItem("Desenho da criança",sawSymbol?"O desenho macabro que uma criança da turma entregou à esposa: uma figura alta de cabeça de polvo e, ao lado, um olho dentro de um anel de cinco tentáculos. O símbolo é o mesmo encontrado na parede do quarto.":"O desenho macabro que uma criança da turma entregou à esposa: uma figura alta de cabeça de polvo e, ao lado, um olho dentro de um anel de cinco tentáculos.","assets/items/desenho_aluno.jpg?v=20261216p1");addJournal("O desenho, outra vez",sawSymbol?"O olho cercado por cinco tentáculos no desenho da criança é o mesmo símbolo marcado na parede do quarto na noite do desaparecimento. O detetive dobrou o desenho e guardou no bolso, anotando no caderno o que ele mostra.":"O detetive dobrou o desenho da criança e guardou no bolso. Depois do desaparecimento, ele não parece mais um desenho qualquer.","assets/items/desenho_aluno.jpg?v=20261216p1");save()},{image:"assets/items/desenho_aluno.jpg?v=20261216p1"});
  return;
 }
 if(!state.story.drawingSeen){
  state.story.drawingSeen=true;
  if(!wifeInLivingRoom()){
   sequence([
    ["DETETIVE","Um desenho de uma das crianças da turma dela, sobre o aparador. Que símbolo estranho..."],
    ["DETETIVE","Macabro, eu diria. Ela deve ter deixado aqui para devolver amanhã."]
   ],()=>{addJournal("O desenho da criança","Uma criança da turma da esposa fez um desenho estranho, quase macabro: uma figura alta de cabeça de polvo, tentáculos no lugar da boca, e ao lado um olho dentro de um anel de cinco tentáculos. Ela o deixou sobre o aparador da sala.","assets/items/desenho_aluno.jpg?v=20261216p1");save()},{image:"assets/items/desenho_aluno.jpg?v=20261216p1"});
   return;
  }
  sequence([
   ["DETETIVE","Que desenho é esse?"],
   ["ESPOSA","Uma das crianças da minha turma fez para mim. Esquisito, não é?"],
   ["DETETIVE","Macabro, eu diria."],
   ["ESPOSA","Você não viu nada. Outra criança desenhou um macaco tocando trompete."]
  ],()=>{addJournal("O desenho da criança","Uma criança da turma da esposa fez um desenho estranho, quase macabro: uma figura alta de cabeça de polvo, tentáculos no lugar da boca, e ao lado um olho dentro de um anel de cinco tentáculos. Ela o deixou sobre o aparador da sala.","assets/items/desenho_aluno.jpg?v=20261216p1");save()},{image:"assets/items/desenho_aluno.jpg?v=20261216p1"});
 }else say("DETETIVE","O desenho da criança dela. Continua me incomodando, sem eu saber por quê.");
}
function startDinner(){
 if(state.story.dinnerDone){say("DETETIVE","A mesa ainda guarda o calor da refeição. Foi bom ter passado a noite com ela.");return}
 if(!state.story.wifeMet){
  sequence([["ESPOSA","Antes do jantar, venha me dar um beijo. Você mal chegou e já está examinando a sala como se fosse uma cena de crime."],["DETETIVE","É um hábito difícil de abandonar."]],()=>{state.story.wifeMet=true;save()});
  return;
 }
 // Sem encenação por enquanto: a conversa, um fade com a lembrança
 // do jantar, e a sala já sem ela — foi para o quarto.
 setWifeExpression("warm",20);
 runCutscene([
  stepDialogue([
   ["ESPOSA","Luke, o jantar está pronto. Eu estava esperando você terminar sua investigação da sala."],
   ["DETETIVE","Não sabia que havia um prazo."],
   ["ESPOSA","Há. A comida não fica quente para sempre."],
   ["DETETIVE","Então não devemos deixar que se perca."],
   ["ESPOSA","Fiz ensopado. Uma vizinha trouxe batatas do mercado e me deu mais do que eu poderia usar sozinha."],
   ["DETETIVE","Ela continua tentando alimentar a rua inteira?"],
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
  stepDo(()=>{state.wifeAnim.mode="hidden";state.wifeExpression=null;
   state.story.dinnerDone=true;setStage("afterDinner");setClock("BLACKMOOR · 1926 · 10 DA NOITE");setEntityFlag("dinner","mealCompleted",true);
   addJournal("O jantar","Durante o jantar, Luke e Helena conversaram sobre a escola, a vizinhança e os pequenos planos para o dia seguinte. A esposa pediu que ele buscasse um livro para a aula.");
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
   ["ESPOSA","Não se esqueça. Boa noite, Luke."],
   ["DETETIVE","Boa noite, Helena."]
  ]),
  stepFade(1),
  stepDialogue([["NARRAÇÃO","A casa adormece aos poucos. Lá fora, a noite está seca e silenciosa."]]),
  stepDo(()=>{state.casual=true;state.startled=true;setWifeExpression("startled",25);state.wifeAnim.mode="idle";state.wifeAnim.x=662;state.wifeAnim.y=512;
   state.player.x=495;state.player.y=522;state.player.dir="south";state.player.path=[];state.player.moving=false;
   state.story.slept=true;setStage("noise");setClock("BLACKMOOR · 1926 · 2H DA MANHÃ");
   state.player.entity.flags.slept=true;state.player.entity.flags.heardNoise=true;
   addJournal("O ruído da madrugada","Um barulho vindo do corredor o despertou. A esposa ainda estava ao lado dele quando ele se levantou.");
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
  ["DETETIVE","Veio da porta da cozinha, no meio do corredor. Atrás dela fica a porta do quintal. A porta da rua fica na sala, do outro lado da casa."],
  ["DETETIVE","A porta da cozinha está fechada, e a do quintal, trancada por dentro. Não parece que alguém entrou por aqui."],
  ["DETETIVE","Talvez tenha sido o vento. Esta casa estala quando a temperatura cai."],
  ["NARRAÇÃO","Então, atrás dele, um som abafado vem do quarto — madeira batendo, tecido arrastando, algo caindo no assoalho."],
  ["NARRAÇÃO","E um grito. O grito dela, cortado no meio."],
  ["DETETIVE","Helena?!"]
 ],()=>{
  state.story.soundChecked=true;setExpression("fear",25);setStage("return");state.player.entity.flags.wifeGone=true;
  addJournal("A porta do fundo","A porta do fundo do corredor, a do quintal, está trancada por dentro. Não há sinal evidente de arrombamento. Foi então que um segundo ruído veio do quarto — e o grito dela.");
  save();showToast("CORRA PARA O QUARTO · SAÍDA À DIREITA");
 });
}
function revealDisappearance(){
 if(state.story.disappearanceSeen)return;
 setExpression("grief",30);
 state.story.disappearanceSeen=true;setEntityFlag("wife","disappearanceObserved",true);setStage("missing");
 sequence([
  ["NARRAÇÃO","Ele volta pelo corredor o mais rápido que consegue. O silêncio que se segue é pior que o ruído."],
  ["DETETIVE","Helena?!"],
  ["DETETIVE","...Não."],
  ["DETETIVE","Ela gritou. Eu ouvi ela gritar."],
  ["DETETIVE","O lado dela está vazio."],
  ["DETETIVE","O lençol está amarrotado. Ela estava aqui há pouco..."],
  ["DETETIVE","Helena?"],
  ["DETETIVE","A janela. Eu me lembro de ter fechado a janela."],
  ["DETETIVE","Não há ninguém no corredor. A porta do fundo continua trancada por dentro — e a da rua também."],
  ["NARRAÇÃO","Uma corrente de ar frio entra pela janela aberta um palmo. As cortinas, amarradas, não se mexem. O parapeito está úmido, e o quadro na parede, um pouco torto."],
  ["DETETIVE","Não... Onde você está?"],
  ["NARRAÇÃO","Pela primeira vez naquela noite, o silêncio da casa parece responder."]
 ],()=>{
  addJournal("O desaparecimento","Depois de investigar o ruído junto à porta do fundo do corredor, ele voltou ao quarto. A cama estava vazia, a janela aberta um palmo e a esposa havia desaparecido. A porta do fundo e a porta da rua permaneciam trancadas por dentro.",null,"o-desaparecimento");
  save();showToast("EXAMINE OS VESTÍGIOS NO QUARTO");
 });
}

function inspectWetTrail(){
 if(!state.story.disappearanceSeen){say("DETETIVE","O assoalho está seco.");return}
 const st=state.story;
 if(st.wetTrailChecked){say("DETETIVE","O rastro continua ali: da janela até a cama, e da cama de volta à janela. Entrou e saiu pelo mesmo lugar.");return}
 st.wetTrailChecked=true;
 const lines=[
  ["DETETIVE","Espera. No assoalho, um rastro molhado. Marcas arrastadas, uma atrás da outra."],
  ["DETETIVE","Vem da janela até a cama dela... e volta da cama até a janela. O mesmo caminho, nos dois sentidos."],
  ["DETETIVE","O que quer que tenha entrado, entrou pela janela, foi até ela e saiu pela janela. Sem usar a porta. Sem deixar pegada de gente."]];
 if(st.traceChecked)lines.push(["DETETIVE","É a mesma água salgada. Sal, em Blackmoor, longe do mar."]);
 if(st.symbolChecked)lines.push(["DETETIVE","E deixou o símbolo na parede, como uma assinatura."]);
 sequence(lines,()=>{addJournal("O rastro molhado","Um rastro de marcas molhadas e arrastadas vai da janela até a cama de Helena e volta da cama à janela: o que entrou, saiu pelo mesmo lugar, sem usar a porta e sem deixar pegadas humanas.",null,"rastro-molhado");save()});
}
// Cozinha: só vida comum, nada sobrenatural — o peso dela é ser normal.
function kitchenWife(){return wifeInLivingRoom()&&state.story.wifeMet}
function inspectKitchenStove(){
 if(kitchenWife()){sequence([
  ["DETETIVE","O fogão ainda está morno. O ensopado é daqui, então."],
  ["ESPOSA","Luke? Se for mexer no fogão, cuidado com a chaleira. Ela já me queimou duas vezes esta semana."],
  ["DETETIVE","Anotado. A chaleira é a única coisa perigosa desta casa."],
  ["ESPOSA","Por enquanto."]],
  ()=>addJournal("A cozinha","O fogão a lenha ainda estava morno do jantar. Helena avisou, da sala, para ele ter cuidado com a chaleira."));return}
 if(state.story.disappearanceSeen){sequence([
  ["DETETIVE","O fogão esfriou. A chaleira continua no lugar, esperando um chá que ninguém vai fazer."],
  ["DETETIVE","Ela me avisou da chaleira hoje à noite. Hoje."]],
  ()=>addJournal("A cozinha, depois","O fogão esfriou e a chaleira ficou no lugar. A cozinha continua exatamente como Helena a deixou."));return}
 say("DETETIVE","O fogão a lenha, ainda morno. A casa inteira cheira ao jantar dela.");
}
function inspectKitchenTable(){
 if(kitchenWife()){sequence([
  ["DETETIVE","A mesa da cozinha, com o avental dela dobrado na cadeira."],
  ["ESPOSA","Não senta aí com o casaco de rua, Luke. Você sempre esquece."],
  ["DETETIVE","Eu não ia sentar. Estava só... investigando."],
  ["ESPOSA","Investigando a minha cozinha. O jantar é na sala, detetive."]],
  ()=>addJournal("A mesa da cozinha","O avental de Helena dobrado na cadeira, a mesa posta para o dia seguinte. A vida comum dos dois, em cada objeto."));return}
 if(state.story.disappearanceSeen){sequence([
  ["DETETIVE","O avental dela, dobrado na cadeira. A mesa pronta para um amanhã que não veio."],
  ["DETETIVE","Vou trazer ela de volta para esta mesa."]],
  ()=>addJournal("A mesa da cozinha","O avental de Helena continua dobrado na cadeira da cozinha, esperando o dia seguinte."));return}
 say("DETETIVE","A mesa da cozinha. O avental dela dobrado na cadeira, como sempre.");
}
function inspectKitchenSink(){
 if(kitchenWife()){sequence([
  ["DETETIVE","Louça lavada e empilhada. Você fez tudo sozinha de novo."],
  ["ESPOSA","Da sala eu ouço você se oferecendo para ajudar, Luke. É um som raro."],
  ["DETETIVE","Amanhã eu lavo. Prometo tentar."],
  ["ESPOSA","Amanhã, então. Vou cobrar."]],
  ()=>addJournal("A pia","A louça do jantar já estava lavada e empilhada. Helena fazia a casa funcionar sem fazer barulho."));return}
 if(state.story.disappearanceSeen){say("DETETIVE","A louça continua empilhada, seca. Ninguém tocou em nada aqui. Quem levou Helena não passou pela cozinha.");return}
 say("DETETIVE","A pia e a louça empilhada. Tudo no lugar, como ela gosta.");
}
function inspectKitchenShelf(){
 if(kitchenWife()){sequence([
  ["DETETIVE","Pratos, xícaras, os potes de tempero com a letra dela nos rótulos."],
  ["ESPOSA","Não mexe nos potes, Luke. Da última vez você trocou o sal pelo açúcar."],
  ["DETETIVE","Foi uma vez. Um chá só."],
  ["ESPOSA","Um chá inesquecível."]],
  ()=>addJournal("A prateleira","Potes de tempero com rótulos escritos à mão por Helena. A cozinha inteira tem a letra dela."));return}
 if(state.story.disappearanceSeen){say("DETETIVE","Os potes com a letra dela nos rótulos. Sal, açúcar, chá. A mão dela em cada um.");return}
 say("DETETIVE","Pratos e potes de tempero, cada rótulo com a letra dela.");
}
function inspectWindow(){
 if(!state.story.disappearanceSeen){say("DETETIVE","A janela está fechada. A noite lá fora está seca e quieta.");return}
 if(!state.story.windowChecked){
  state.story.windowChecked=true;
  sequence([
   ["DETETIVE","A trava não está quebrada. Não há marcas de ferramenta."],
   ["DETETIVE","Mas eu tenho certeza de que fechei esta janela."],
   ["DETETIVE","O parapeito está molhado... mas não choveu. De onde veio esta água?"]
  ],()=>{addJournal("A janela aberta","A janela estava fechada antes de dormir. A trava não apresenta sinais de arrombamento. Há umidade no parapeito.",null,"janela-aberta");checkPrologueEnd()});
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
   ["DETETIVE","Um olho cercado por cinco tentáculos enrolados, marcado na parede. Está úmido ao toque, como se tivesse sido desenhado com água... água salgada."]
  ];
  if(state.story.drawingSeen)lines.push(["DETETIVE","Espera. Eu conheço este símbolo. É o mesmo do desenho que a criança da turma dela fez. O desenho macabro, no aparador da sala."]);
  else lines.push(["DETETIVE","Não reconheço este símbolo. Mas alguém o deixou aqui de propósito."]);
  sequence(lines,()=>{addJournal("O símbolo na parede","Um símbolo foi marcado na parede do quarto, úmido como o rastro no assoalho."+(state.story.drawingSeen?" É o mesmo símbolo do desenho que uma criança da turma entregou à esposa naquela tarde.":""));checkPrologueEnd()});
 }else say("DETETIVE","O símbolo continua na parede. Preciso descobrir o que ele significa.");
}
function inspectBedroomPainting(){sequence([["DETETIVE","Um quadro do mar. Ela comprou numa feira, anos atrás — disse que era o mar mais perto que Blackmoor já teve."],["DETETIVE","Ela sempre quis morar perto da costa. Um dia, quem sabe."]],()=>addJournal("O quadro do quarto","Uma pequena paisagem do mar pendurada no quarto. Blackmoor fica longe da costa; o quadro é o jeito dela de ter o mar por perto."));}
function inspectDresser(){
 if(state.story.disappearanceSeen){sequence([["DETETIVE","A cômoda dela. As coisas dela continuam aqui — escova, pequenos frascos, papéis dobrados."],["DETETIVE","Quem entrou neste quarto não veio procurar objetos."]],()=>addJournal("A cômoda, depois","Os pertences da esposa permanecem na cômoda. Quem entrou no quarto não parecia procurar objetos.",null,"comoda-depois"));return}
 sequence([["DETETIVE","A cômoda dela. As coisas estão organizadas como sempre: escova, pequenos frascos e papéis dobrados."],["DETETIVE","Não há sinal de que alguém tenha remexido nas gavetas."]],()=>addJournal("A cômoda","A cômoda permanece organizada. Não há sinais evidentes de que tenha sido aberta às pressas."));
}
function inspectBedsideTable(){sequence([["DETETIVE","O livro que ela estava lendo ficou ao lado da lamparina. A página está marcada."],["DETETIVE","Acho que ela pretendia continuar amanhã."]],()=>addJournal("O criado-mudo","Um livro permanece ao lado da lamparina, com a página marcada. A esposa provavelmente estava lendo antes de dormir."));}
function checkPrologueEnd(){
 // Pistas do quarto conferidas tarde (já saiu de casa / já tem o bastão)
 // não regridem o stage nem replayam o fecho da abertura.
 if(state.story.windowChecked&&state.story.traceChecked&&state.story.symbolChecked&&STAGE_ORDER[state.story.stage]<STAGE_ORDER.prologueComplete){
  setStage("prologueComplete");
  sequence([
   ["NARRAÇÃO","Ele registra cada detalhe no caderno. A janela aberta. A água salgada. O símbolo na parede."],
   ["DETETIVE","A porta estava trancada. Não há sinais de invasão. E ela simplesmente desapareceu."],
   ["DETETIVE","Não tenho arma, não tenho treinamento, não tenho nem um caso grande no currículo. Só tenho isto: três pistas que não deveriam existir."],
   ["DETETIVE","Vou encontrá-la. Não importa o que aconteceu aqui."],
   ["NARRAÇÃO","Naquela madrugada, a busca pela esposa começou. E Blackmoor deixou de parecer a cidade tranquila que ele conhecia."]
  ],()=>{addJournal("O desaparecimento — as três pistas","A esposa desapareceu sem explicação. A investigação começa com três elementos: uma janela aberta, água salgada no assoalho e um símbolo marcado na parede."+(state.story.drawingSeen?" O símbolo é o mesmo do desenho da criança.":""),null,"desaparecimento-tres-pistas");save();showToast("A INVESTIGAÇÃO COMEÇA")});
 }
}

const sceneFiles={living:"living-room-1926.jpg",hall:"hallway-1926.jpg",bedroomBefore:"bedroom-before-disappearance.jpg",bedroomAfter:"bedroom-after-disappearance.jpg",street1:"street-1-1926.jpg",street2:"street-2-1926.jpg",police:"police-1926.jpg",lodgings:"lodgings-1926.jpg",bar:"bar-1926.jpg",chemist:"chemist-1926.jpg",kitchen:"kitchen-1926.jpg",garden:"garden-1926.jpg",finalHall:"final-hall-1926.jpg",library:"library-1926.jpg",basement:"basement-1926.jpg"};
const sceneBackgrounds={};
Object.entries(sceneFiles).forEach(([key,file])=>{
 sceneBackgrounds[key]=lazyImage("assets/scenes/"+file+"?v="+(key==="basement"?"20261222p34":(["garden","finalHall","library"].includes(key)?"20261222p31":key==="kitchen"?"20261222p23":(key==="chemist"?"20261221p12":(key==="bar"?"20261223p49":(key==="lodgings"?"20261221p5":(key==="police"?"20261221p2":"20261220p1")))))),[key]);
});
