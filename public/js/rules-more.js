"use strict";
// ===== 6 REGRAS 3D ADICIONAIS (TOTAL 18 REGRAS INTERATIVAS) =====
// Futebol: Lei da Vantagem (Lei 5) + Goleiro/Recuo (Lei 12)
// Basquete: Drible Duplo/Condução (Regra 24) + Bola de Volta/8s (Regras 28 & 30)
// Vôlei: Regras do Saque (Regra 12) + Bloqueio & Invasão por Cima (Regra 14)

(function (global) {
  const U = () => global.ToonUtils;

  const MORE_RULES = [
    // FUTEBOL #5: LEI DA VANTAGEM
    {
      id: "fb-vantagem",
      sport: "football",
      sportLabel: "Futebol",
      law: "Lei 5 · IFAB",
      title: "Lei da Vantagem e Cartão Retardado",
      subtitle: "Quando seguir o jogo, quando voltar a falta e quando dar o cartão depois",
      duration: 7.5,
      checkpoints: [
        { t: 1.4, label: "Falta Sofrida" },
        { t: 2.8, label: "Continuação / Gol" },
        { t: 5.0, label: "Cartão Retardado" },
      ],
      cameras: [
        { id: "tactical", label: "Visão do Meio", cam: [10, 18, -16, 30, 1.5, 0, 48] },
        { id: "ref", label: "Ângulo do Árbitro", cam: [18, 6, 12, 30, 2, 0, 46] },
      ],
      variants: [
        {
          id: "adv-goal",
          label: "Vantagem Concretizada (Segue + Amarelo)",
          badge: "VANTAGEM",
          badgeType: "ok",
          desc: "O atacante sofre a falta, mas mantém a posse com chance clara. O árbitro faz o gesto de vantagem, deixa o ataque concluir e só dá o cartão amarelo quando a bola para!",
        },
        {
          id: "adv-pullback",
          label: "Não Concretizou (Volta a Falta)",
          badge: "VOLTA A FALTA",
          badgeType: "warn",
          desc: "Se nos segundos seguintes o ataque perde o controle e a vantagem não se confirma, o árbitro apita e volta a falta no ponto original!",
        },
        {
          id: "adv-red",
          label: "Falta para Vermelho (Para na Hora)",
          badge: "PARA O JOGO",
          badgeType: "x",
          desc: "Em falta para Cartão Vermelho (jogo brusco grave ou conduta violenta), NÃO se dá vantagem — a menos que haja chance clara e imediata de gol!",
        },
      ],
      keyPoints: [
        "Dar vantagem NÃO significa perdoar a falta disciplinar: o cartão amarelo é aplicado na próxima parada de jogo.",
        "Se a vantagem não se concretiza nos primeiros 2 a 3 segundos, o árbitro pode voltar e marcar a falta.",
        "Se o infrator que merecia amarelo participa de novo cortando um contra-ataque após vantagem, é para o jogo imediato.",
      ],
      commonMistake:
        "Achar que 'se deu vantagem, não tem mais cartão'. O cartão amarelo pela falta temerária ou tática sai assim que a bola sai de jogo!",
      quiz: {
        question:
          "Um zagueiro dá um carrinho duro (para amarelo), mas o atacante pula e continua livre com a bola. O árbitro dá vantagem e o lance termina em escanteio. E o cartão?",
        options: [
          "Não pode mais dar cartão porque o jogo seguiu",
          "O árbitro aplica o Cartão Amarelo agora, antes da cobrança do escanteio",
          "Só dá advertência verbal",
        ],
        correct: 1,
        explanation:
          "Correto! Pela Lei 5 e 12, a punição disciplinar (cartão) é apenas adiada para a próxima parada de jogo.",
      },
      render(eng, t, variantId, cam) {
        const { hx, lerp, clamp } = U();
        const green = hx("#22c55e"),
          yellow = hx("#facc15"),
          red = hx("#ff2e4d");
        const baseCam = cam || [10, 18, -16, 30, 1.5, 0, 48];
        eng.beginFrame(t, variantId === "adv-goal" && t > 4.2 ? 0.9 : 0.3, baseCam, "football");

        const foulT = 1.4;
        const ax = t < foulT ? lerp(18, 25, t / foulT) : variantId === "adv-red" ? 25 : lerp(25, 38, clamp((t - foulT) / 2.6));
        eng.player({
          x: ax,
          z: 0,
          yaw: Math.PI / 2,
          team: "Y",
          skin: 1,
          sw: t < foulT || variantId === "adv-goal" ? Math.sin(t * 10) * 0.65 : 0,
          lean: variantId === "adv-red" && t > foulT ? 1.15 : 0,
          ring: [variantId === "adv-goal" ? green : variantId === "adv-pullback" ? yellow : red, 0.9],
        });

        // Companheiro livre na frente
        eng.player({ x: 38, z: -4, yaw: Math.PI / 2, team: "Y", skin: 2 });
        // Infrator
        eng.player({ x: 24.2, z: 1.3, yaw: Math.PI / 2, team: "B", skin: 3 });
        // Zagueiro extra que rouba a bola no cenário adv-pullback
        if (variantId === "adv-pullback") {
          eng.player({ x: lerp(36, 33, clamp((t - 2.2) / 1.2)), z: 0.4, yaw: -Math.PI / 2, team: "B", skin: 4 });
        }

        // Árbitro
        const showAdvArms = t > 1.6 && t < 3.8 && variantId !== "adv-red";
        const showCard = (variantId === "adv-goal" && t > 4.8) || (variantId === "adv-red" && t > 2.4);
        eng.player({
          x: 22,
          z: 8,
          yaw: Math.PI * 0.75,
          team: "REF",
          armL: showAdvArms ? Math.PI * 0.55 : 0.1,
          armR: showCard ? Math.PI * 0.85 : showAdvArms ? Math.PI * 0.55 : 0.1,
          card: showCard ? (variantId === "adv-red" ? "red" : "yellow") : undefined,
          mouth: (variantId === "adv-pullback" && t > 3.5) || (variantId === "adv-red" && t > 1.7) ? 1 : 0,
        });

        let bx = ax + 0.9,
          bz = 0;
        if (variantId === "adv-pullback" && t > 3.2) bx = 32.2;
        eng.ballDraw(bx, 0.5, bz, t * 12, 0.52, "football");
        eng.flushT();
        eng.composite();

        const pRef = eng.proj(22, 4.3, 8);
        if (pRef && t > 1.7) {
          const msg =
            variantId === "adv-goal"
              ? t > 4.8
                ? "BOLA PAROU · AMARELO APLICADO!"
                : "SEGUE O JOGO! (VANTAGEM)"
              : variantId === "adv-pullback"
              ? t > 3.5
                ? "PERDEU A BOLA · VOLTA A FALTA!"
                : "AGUARDANDO VANTAGEM..."
              : "FALTA GRAVE · PARA E VERMELHO!";
          eng.pill(pRef[0], pRef[1], msg, {
            sz: 19,
            bg: variantId === "adv-red" ? "#ff2e4d" : variantId === "adv-pullback" && t > 3.5 ? "#ffd21f" : "#fff",
            fg: variantId === "adv-red" ? "#fff" : "#111",
            icon: variantId === "adv-red" ? "x" : "ok",
          });
        }
        eng.endFrame(
          t,
          variantId === "adv-goal"
            ? "Árbitro dá *vantagem* com os braços à frente e aplica o *amarelo depois*!"
            : variantId === "adv-pullback"
            ? "Se o ataque *perde a posse* logo após a falta, o árbitro *volta a falta*!"
            : "Falta de *cartão vermelho*: para o jogo *imediatamente*!"
        );
      },
    },

    // FUTEBOL #6: GOLEIRO - RECUO E TEMPO DE POSSE
    {
      id: "fb-goleiro",
      sport: "football",
      sportLabel: "Futebol",
      law: "Lei 12 · IFAB",
      title: "Recuo ao Goleiro e Tempo na Mão",
      subtitle: "Quando o goleiro pode ou não pegar com as mãos e limite de posse",
      duration: 7.0,
      checkpoints: [
        { t: 1.5, label: "Passe de Recuo" },
        { t: 3.5, label: "Ação do Goleiro" },
      ],
      cameras: [
        { id: "area", label: "Visão da Área", cam: [26, 14, -14, 46, 1.5, 0, 48] },
        { id: "gk", label: "Perto do Goleiro", cam: [38, 5, 8, 49, 1.6, 0, 44] },
      ],
      variants: [
        {
          id: "foot-backpass",
          label: "Recuo com o Pé (Proibido Pegar!)",
          badge: "TIRO INDIRETO",
          badgeType: "x",
          desc: "Se um companheiro recua a bola intencionalmente com o pé (ou direto de lateral), o goleiro NÃO pode tocar com as mãos. Tiro livre indireto onde tocou!",
        },
        {
          id: "head-backpass",
          label: "Recuo de Cabeça/Peito (Legal)",
          badge: "PODE PEGAR",
          badgeType: "ok",
          desc: "Passe de cabeça, peito ou joelho para o goleiro permite que ele segure com as mãos normalmente — desde que não seja truque antidesportivo!",
        },
        {
          id: "gk-delay",
          label: "Segurar Demais na Mão (Falta)",
          badge: "CERA · INFRAÇÃO",
          badgeType: "warn",
          desc: "O goleiro não pode ficar segurando a bola nas mãos por tempo excessivo (regra clássica dos 6 segundos / nova diretriz de 8s com escanteio).",
        },
      ],
      keyPoints: [
        "Recuo intencional com o pé ou direto de arremesso lateral: goleiro só pode jogar com os pés.",
        "Se o goleiro pegar com a mão mesmo assim: Tiro Livre Indireto dentro da área (sem cartão amarelo, exceto se impedir gol!).",
        "Levantar a bola de propósito com o pé para recuar de cabeça configura conduta antidesportiva (amarelo + tiro indireto).",
      ],
      commonMistake:
        "Achar que recuo ao goleiro dá pênalti! Recuo com o pé pego com a mão dá sempre TIRO LIVRE INDIRETO no local do toque (ou na linha da pequena área).",
      quiz: {
        question:
          "Um lateral esquerdo cobra o arremesso lateral direto para as mãos do próprio goleiro, que segura a bola dentro da área. O que marca o árbitro?",
        options: [
          "Pênalti para o adversário",
          "Tiro livre indireto no local onde o goleiro pegou a bola",
          "Nada — lateral não conta como recuo",
        ],
        correct: 1,
        explanation:
          "Correto! Tanto o passe intencional com o pé quanto o arremesso lateral direto para o goleiro proíbem o uso das mãos: tiro livre indireto!",
      },
      render(eng, t, variantId, cam) {
        const { hx, lerp, sst, clamp } = U();
        const red = hx("#ff2e4d"),
          green = hx("#22c55e"),
          yellow = hx("#ffd21f");
        const baseCam = cam || [26, 14, -14, 46, 1.5, 0, 48];
        eng.beginFrame(t, 0.3, baseCam, "football");

        const gkX = 49.5;
        if (variantId === "gk-delay") {
          const timer = Math.min(8.5, t * 1.4);
          const over = timer >= 6.0;
          eng.player({
            x: gkX,
            z: 0,
            yaw: -Math.PI / 2,
            team: "K",
            glove: true,
            skin: 2,
            armL: 0.75,
            armR: 0.75,
            ring: [over ? red : yellow, 0.95],
          });
          eng.player({ x: 40, z: 7, yaw: Math.PI * 0.2, team: "REF", mouth: over ? 1 : 0, armR: over ? Math.PI * 0.75 : 0.1 });
          eng.ballDraw(gkX - 0.7, 1.55, 0, 0, 0.52, "football");
          eng.flushT();
          eng.composite();
          const p = eng.proj(gkX, 4.4, 0);
          if (p) {
            eng.pill(p[0], p[1], over ? `${timer.toFixed(1)}s · DEMOROU!` : `POSSE NA MÃO: ${timer.toFixed(1)}s`, {
              sz: 20,
              bg: over ? "#ff2e4d" : "#ffd21f",
              fg: over ? "#fff" : "#111",
              icon: over ? "x" : undefined,
            });
          }
          eng.endFrame(t, "Goleiro *segurando demais* a bola nas mãos: infração por *retardar o jogo*!");
          return;
        }

        const isFoot = variantId === "foot-backpass";
        const passT = 1.5,
          catchT = 3.2;
        const fly = clamp((t - passT) / (catchT - passT));

        // Zagueiro recuando
        eng.player({
          x: 37,
          z: 4,
          yaw: Math.PI * 0.65,
          team: "B",
          skin: 3,
          kick: isFoot && t > 1.1 && t < 1.8 ? lerp(0.8, -1.1, sst((t - 1.1) / 0.35)) : 0,
          lean: !isFoot && t > 1.1 && t < 1.7 ? 0.35 : 0,
        });

        // Goleiro pega com as mãos
        const caught = t >= catchT;
        eng.player({
          x: gkX,
          z: 0,
          yaw: -Math.PI / 2,
          team: "K",
          glove: true,
          skin: 0,
          armL: caught ? 0.8 : 0.2,
          armR: caught ? 0.8 : 0.2,
          tg: caught ? { arms: [isFoot ? red : green, 0.65] } : undefined,
          ring: [isFoot ? red : green, 0.9],
        });

        eng.player({
          x: 41,
          z: -7,
          yaw: Math.PI * 0.3,
          team: "REF",
          mouth: isFoot && caught ? 1 : 0,
          armR: isFoot && caught ? Math.PI * 0.9 : 0.1,
        });

        const bx = t < passT ? 37.8 : lerp(37.8, gkX - 0.7, fly);
        const bz = t < passT ? 3.5 : lerp(3.5, 0, fly);
        const by = t < passT ? (isFoot ? 0.5 : 2.3) : isFoot ? lerp(0.5, 1.5, fly) : 2.3 + 1.1 * 4 * fly * (1 - fly);
        eng.ballDraw(bx, by, bz, t * 10, 0.52, "football");
        eng.flushT();
        eng.composite();

        const p = eng.proj(gkX, 4.5, 0);
        if (p && caught) {
          eng.pill(p[0], p[1], isFoot ? "RECUO DE PÉ · TIRO INDIRETO!" : "RECUO DE CABEÇA · LEGAL!", {
            sz: 19,
            bg: isFoot ? "#ff2e4d" : "#fff",
            fg: isFoot ? "#fff" : "#111",
            icon: isFoot ? "x" : "ok",
          });
        }
        eng.endFrame(
          t,
          isFoot
            ? "Recuo intencional *com o pé*: goleiro pegou com a mão = *tiro livre indireto*!"
            : "Recuo *de cabeça ou peito*: goleiro pode *segurar normalmente*!"
        );
      },
    },

    // BASQUETE #5: DRIBLE DUPLO E CONDUÇÃO
    {
      id: "bb-double-dribble",
      sport: "basketball",
      sportLabel: "Basquete",
      law: "Regra 24 · FIBA",
      title: "Drible Duplo e Condução",
      subtitle: "Quando o drible termina e por que não pode colocar a mão por baixo",
      duration: 6.5,
      checkpoints: [
        { t: 1.5, label: "Fim do 1º Drible" },
        { t: 3.4, label: "Violação" },
      ],
      cameras: [
        { id: "front", label: "Visão Frontal", cam: [1, 4.5, 9, 4, 1.6, 0, 44] },
        { id: "side", label: "Lateral da Mão", cam: [5, 3.8, -8, 4, 1.6, 0, 44] },
      ],
      variants: [
        {
          id: "double",
          label: "Drible Duplo (Violação)",
          badge: "DRIBLE DUPLO",
          badgeType: "x",
          desc: "O jogador dribla, segura a bola com as duas mãos (encerrando o drible) e depois torna a quicar a bola no chão — violação!",
        },
        {
          id: "carrying",
          label: "Condução / Palming (Violação)",
          badge: "CONDUÇÃO",
          badgeType: "x",
          desc: "Colocar a mão POR BAIXO da bola durante o drible, fazendo ela descansar na palma antes de quicar de novo, é condução!",
        },
        {
          id: "clean",
          label: "Drible Contínuo (Legal)",
          badge: "DRIBLE LEGAL",
          badgeType: "ok",
          desc: "Empurrar a bola para o chão com a mão na parte superior/lateral sem segurar com as duas mãos nem parar o movimento.",
        },
      ],
      keyPoints: [
        "Um drible termina no instante em que você toca a bola com as duas mãos juntas ou a deixa descansar em uma mão.",
        "Após encerrar o drible, você só pode passar ou arremessar — nunca iniciar um segundo drible (exceto se tocar em outro jogador ou no aro).",
        "Trocar a bola de uma mão para outra sem segurar (crossover) é 100% legal.",
      ],
      commonMistake:
        "Achar que 'fintar sem tocar com a outra mão' é sempre legal. Se a palma ficar por baixo segurando a bola, já é condução (carrying)!",
      quiz: {
        question:
          "Um jogador para o drible segurando a bola com as duas mãos, tenta arremessar, a bola bate na mão do defensor (sem sair) e volta para ele. Ele pode driblar de novo?",
        options: [
          "Não, nunca pode driblar de novo",
          "Sim! Como houve toque de um adversário que fez perder o controle momentâneo, um novo drible é permitido",
          "Só se ele pedir tempo",
        ],
        correct: 1,
        explanation:
          "Exato! O toque de um adversário encerra o controle anterior, permitindo que o jogador recupere e inicie um novo drible!",
      },
      render(eng, t, variantId, cam) {
        const { hx, lerp, clamp } = U();
        const red = hx("#ff2e4d"),
          green = hx("#22c55e");
        const baseCam = cam || [1, 4.5, 9, 4, 1.6, 0, 44];
        eng.beginFrame(t, 0.3, baseCam, "basketball");

        const px = lerp(1.5, 6.0, clamp(t / 5.0));
        const violTime = variantId === "double" ? 3.4 : variantId === "carrying" ? 2.4 : 99;
        const isViol = t >= violTime;

        const twoHandsPause = variantId === "double" && t > 1.5 && t < 2.8;
        eng.player({
          x: px,
          z: 0,
          yaw: Math.PI / 2,
          team: "B1",
          skin: 1,
          sc: 1.25,
          sw: twoHandsPause ? 0 : Math.sin(t * 7) * 0.55,
          armL: twoHandsPause ? 0.9 : 0.2,
          armR: twoHandsPause ? 0.9 : 0.65,
          tg: isViol ? { arms: [red, 0.65] } : undefined,
          ring: [isViol ? red : green, 0.9],
        });
        eng.player({ x: 8, z: 5, yaw: -Math.PI * 0.7, team: "REF", mouth: isViol ? 1 : 0, armR: isViol ? Math.PI * 0.8 : 0.1 });

        const bx = px + 0.65;
        const by = twoHandsPause ? 1.65 : 0.45 + Math.abs(Math.sin(t * 6.5)) * 1.15;
        eng.ballDraw(bx, by, 0.35, t * 8, 0.42, "basketball");
        eng.flushT();
        eng.composite();

        const p = eng.proj(px, 4.3, 0);
        if (p) {
          const lbl =
            variantId === "clean"
              ? "DRIBLE CONTÍNUO · LEGAL"
              : twoHandsPause
              ? "SEGUROU COM AS 2 MÃOS"
              : isViol
              ? variantId === "double"
                ? "DRIBLOU DE NOVO · VIOLAÇÃO!"
                : "MÃO POR BAIXO · CONDUÇÃO!"
              : "DRIBLANDO...";
          eng.pill(p[0], p[1], lbl, {
            sz: 19,
            bg: isViol ? "#ff2e4d" : twoHandsPause ? "#ffd21f" : "#fff",
            fg: isViol ? "#fff" : "#111",
            icon: isViol ? "x" : variantId === "clean" ? "ok" : undefined,
          });
        }
        eng.endFrame(
          t,
          variantId === "double"
            ? "Segurou a bola com *duas mãos* e voltou a quicar: *drible duplo*!"
            : variantId === "carrying"
            ? "Mão *por baixo da bola* apoiando na palma: violação de *condução*!"
            : "Mão sempre por *cima/lado* da bola sem pausar: *drible legal*!"
        );
      },
    },

    // BASQUETE #6: BOLA DE VOLTA E 8 SEGUNDOS
    {
      id: "bb-backcourt",
      sport: "basketball",
      sportLabel: "Basquete",
      law: "Regras 28 & 30 · FIBA",
      title: "8 Segundos e Bola de Volta",
      subtitle: "Tempo para cruzar o meio da quadra e proibição de recuar à defesa",
      duration: 7.0,
      checkpoints: [
        { t: 1.5, label: "Meio da Quadra" },
        { t: 3.5, label: "Cruzou / Recuou" },
      ],
      cameras: [
        { id: "mid", label: "Linha Central", cam: [-2, 11, 13, 0, 1, 0, 48] },
        { id: "top", label: "Vista Superior", cam: [0, 18, 0.3, 0, 0, 0, 52] },
      ],
      variants: [
        {
          id: "backcourt-pass",
          label: "Voltou à Quadra de Defesa (Falta)",
          badge: "BOLA DE VOLTA",
          badgeType: "x",
          desc: "Depois que a bola e o atacante entram na quadra de ataque (além da linha central), o ataque não pode mais passá-la ou driblar de volta para sua defesa!",
        },
        {
          id: "eight-sec",
          label: "Estouro dos 8 Segundos (Violação)",
          badge: "8 SEGUNDOS",
          badgeType: "x",
          desc: "A equipe com posse na própria quadra de defesa tem no máximo 8 segundos para fazer a bola cruzar completamente para a quadra de ataque.",
        },
        {
          id: "deflection-legal",
          label: "Desvio do Defensor (Pode Pegar!)",
          badge: "DESVIO · LEGAL",
          badgeType: "ok",
          desc: "Se a bola volta para a quadra de defesa porque um ADVERSÁRIO tocou/desviou nela por último, o atacante pode recuperá-la legalmente!",
        },
      ],
      keyPoints: [
        "A linha central faz parte da quadra de DEFESA! Para sair dos 8s e estar no ataque, a bola e os dois pés precisam cruzar a linha.",
        "Se o jogador tem um pé na quadra de ataque e outro na linha central, ele ainda NÃO entrou no ataque.",
        "Se um defensor desvia o passe para trás, não é bola de volta.",
      ],
      commonMistake:
        "Achar que pisar na linha central já garante o ataque. Pela regra, a linha do meio pertence à quadra de defesa!",
      quiz: {
        question:
          "O armador já está na quadra de ataque, dá um passe que bate na perna do defensor e a bola rola de volta para a quadra de defesa. Ele pode correr e pegá-la?",
        options: [
          "Não, nunca pode voltar",
          "Sim! Como o último toque foi do adversário, não é violação de bola de volta",
          "Só se faltar menos de 5 segundos",
        ],
        correct: 1,
        explanation:
          "Correto! Bola de volta só ocorre quando o último toque antes de cruzar de volta foi da própria equipe atacante.",
      },
      render(eng, t, variantId, cam) {
        const { hx, lerp, clamp } = U();
        const red = hx("#ff2e4d"),
          green = hx("#22c55e"),
          cyan = hx("#19d3ff");
        const baseCam = cam || [-2, 11, 13, 0, 1, 0, 48];
        eng.beginFrame(t, 0.3, baseCam, "basketball");

        // Destacar linha central (x = 0)
        eng.wall(0, -7.5, 7.5, 2.2, cyan, 1, 0.25);

        if (variantId === "eight-sec") {
          const sec = Math.min(9.0, 4.5 + t * 0.75);
          const over = sec >= 8.0;
          eng.player({ x: -3.0, z: 0, yaw: Math.PI / 2, team: "B1", skin: 1, sc: 1.25, ring: [over ? red : hx("#ffd21f"), 0.9] });
          eng.player({ x: -1.0, z: 0.3, yaw: -Math.PI / 2, team: "B2", skin: 3, sc: 1.25 });
          eng.player({ x: 0, z: 8.2, yaw: Math.PI, team: "REF", mouth: over ? 1 : 0, armR: over ? Math.PI * 0.8 : 0.1 });
          eng.ballDraw(-2.4, 0.5 + Math.abs(Math.sin(t * 7)) * 0.8, 0, t * 8, 0.42, "basketball");
          eng.flushT();
          eng.composite();
          const p = eng.proj(-3, 4.3, 0);
          if (p) eng.pill(p[0], p[1], over ? `${sec.toFixed(1)}s · ESTOUROU 8s!` : `NO CAMPO DEFESA: ${sec.toFixed(1)}s`, { sz: 19, bg: over ? "#ff2e4d" : "#ffd21f", fg: over ? "#fff" : "#111", icon: over ? "x" : undefined });
          eng.endFrame(t, "Máximo de *8 segundos* para cruzar a *linha central* rumo ao ataque!");
          return;
        }

        const isDefl = variantId === "deflection-legal";
        const passT = 2.0;
        const k = clamp((t - passT) / 1.8);
        eng.player({ x: 3.2, z: -2.0, yaw: -Math.PI * 0.65, team: "B1", skin: 1, sc: 1.25 });
        eng.player({ x: -3.5, z: 1.0, yaw: Math.PI / 2, team: "B1", skin: 2, sc: 1.25, ring: [isDefl ? green : red, 0.9] });
        if (isDefl) eng.player({ x: 1.2, z: -0.8, yaw: -Math.PI / 2, team: "B2", skin: 0, sc: 1.25 });

        const bx = t < passT ? 2.6 : lerp(2.6, -2.9, k);
        const bz = t < passT ? -1.8 : lerp(-1.8, 1.0, k);
        eng.ballDraw(bx, 1.2, bz, t * 10, 0.42, "basketball");
        eng.flushT();
        eng.composite();

        const p = eng.proj(-3.5, 4.3, 1.0);
        if (p && t > 3.2) {
          eng.pill(p[0], p[1], isDefl ? "DESVIOU NO DEFENSOR · LEGAL!" : "VOLTOU AO CAMPO DE DEFESA · FALTA!", {
            sz: 19,
            bg: isDefl ? "#fff" : "#ff2e4d",
            fg: isDefl ? "#111" : "#fff",
            icon: isDefl ? "ok" : "x",
          });
        }
        eng.endFrame(
          t,
          isDefl
            ? "Adversário *desviou* a bola para trás: atacante pode *recuperar legalmente*!"
            : "Já no ataque, passar ou driblar de volta para a defesa é *bola de volta*!"
        );
      },
    },

    // VÔLEI #5: REGRAS DO SAQUE
    {
      id: "vb-saque",
      sport: "volleyball",
      sportLabel: "Vôlei",
      law: "Regra 12 · FIVB",
      title: "Regras do Saque e Queima",
      subtitle: "8 segundos, invasão na linha de fundo e soltar a bola sem bater",
      duration: 6.5,
      checkpoints: [
        { t: 1.4, label: "Lançamento" },
        { t: 2.8, label: "Golpe / Linha" },
      ],
      cameras: [
        { id: "line", label: "Linha de Fundo", cam: [-11, 3.8, 7.5, -9, 1.2, 2, 42] },
        { id: "court", label: "Visão do Saque", cam: [-15, 6.5, 5, 0, 2, 0, 48] },
      ],
      variants: [
        {
          id: "legal-serve",
          label: "Saque em Salto Válido",
          badge: "SAQUE VÁLIDO",
          badgeType: "ok",
          desc: "O sacador impulsiona ATRÁS da linha de fundo, golpeia a bola no ar e pode até cair dentro da quadra após o golpe!",
        },
        {
          id: "foot-fault",
          label: "Pisou na Linha (Queima!)",
          badge: "QUEIMA · FALTA",
          badgeType: "x",
          desc: "Pisar SOBRE a linha de fundo (ou dentro da quadra) no instante do golpe — ou no impulso do saque em salto — é falta de saque!",
        },
        {
          id: "drop-toss",
          label: "Soltou Sem Bater (Não Pode Repetir!)",
          badge: "FALTA! (FIVB)",
          badgeType: "x",
          desc: "Atenção à regra oficial: após lançar a bola para o saque, se você deixá-la cair no chão sem golpear, É FALTA (não pode mais repetir o lançamento!).",
        },
      ],
      keyPoints: [
        "O sacador tem até 8 segundos após o apito do 1º árbitro para golpear a bola.",
        "Se lançar a bola para sacar e não bater (deixar cair ou segurar de volta), é falta imediata na regra FIVB adulta!",
        "No saque em suspensão (viagem), pode aterrissar dentro da quadra, desde que o último toque no chão antes do golpe tenha sido fora.",
      ],
      commonMistake:
        "Achar que 'deixar o lançamento ruim cair sem tocar' permite sacar de novo. Pela regra atual da FIVB, só se permite UMA tentativa de lançamento por saque!",
      quiz: {
        question:
          "O sacador lança a bola para o alto, percebe que o lançamento saiu torto e deixa a bola cair no chão sem encostar nela. O que o árbitro marca?",
        options: [
          "Permite repetir o lançamento mais uma vez",
          "Ponto e saque para o adversário! Só existe uma tentativa após o lançamento",
          "Dá apenas advertência verbal",
        ],
        correct: 1,
        explanation:
          "Exato! Pela Regra 12.4.4 da FIVB, após o apito, o jogador tem apenas uma tentativa de lançamento/execução.",
      },
      render(eng, t, variantId, cam) {
        const { hx, lerp, clamp } = U();
        const green = hx("#22c55e"),
          red = hx("#ff2e4d");
        const baseCam = cam || [-11, 3.8, 7.5, -9, 1.2, 2, 42];
        eng.beginFrame(t, 0.3, baseCam, "volleyball");

        // Destacar linha de fundo em x = -9
        eng.wall(-9, -4.5, 4.5, 1.4, variantId === "foot-fault" ? red : green, 1, 0.28);

        if (variantId === "drop-toss") {
          const dropT = 2.6;
          eng.player({ x: -10.0, z: 2.0, yaw: Math.PI / 2, team: "V1", skin: 1, ring: [t > dropT ? red : hx("#ffd21f"), 0.9] });
          const by = t < 1.2 ? 1.5 : t < dropT ? 1.5 + 2.5 * Math.sin(((t - 1.2) / (dropT - 1.2)) * Math.PI) : 0.34;
          eng.ballDraw(-9.5, by, 2.0, t * 5, 0.34, "volleyball");
          eng.flushT();
          eng.composite();
          const p = eng.proj(-10.0, 3.8, 2.0);
          if (p && t > dropT) eng.pill(p[0], p[1], "DEIXOU CAIR · FALTA DE SAQUE!", { sz: 19, bg: "#ff2e4d", fg: "#fff", icon: "x" });
          eng.endFrame(t, "Lançou e *deixou cair* sem golpear: pela regra oficial é *falta*!");
          return;
        }

        const isFault = variantId === "foot-fault";
        const sx = isFault ? -8.9 : lerp(-10.5, -8.3, clamp((t - 1.8) / 1.5));
        const jump = !isFault && t > 1.8 && t < 3.4 ? Math.sin(((t - 1.8) / 1.6) * Math.PI) * 1.15 : 0;
        eng.player({
          x: sx,
          z: 2.0,
          y: jump,
          yaw: Math.PI / 2,
          team: "V1",
          skin: 2,
          armR: t > 2.2 ? Math.PI * 0.85 : 0.2,
          tg: isFault && t > 2.2 ? { feet: [red, 0.7] } : undefined,
          ring: [isFault ? red : green, 0.95],
        });

        let bx = sx + 0.5,
          by = 1.6 + jump;
        if (t > 2.5 && !isFault) {
          const k = clamp((t - 2.5) / 1.8);
          bx = lerp(sx + 0.5, 5.5, k);
          by = lerp(3.1, 1.2, k) + 1.5 * 4 * k * (1 - k);
        }
        eng.ballDraw(bx, by, 2.0, t * 14, 0.34, "volleyball");
        eng.flushT();
        eng.composite();

        const p = eng.proj(sx, 3.8 + jump, 2.0);
        if (p && t > 2.1) {
          eng.pill(p[0], p[1], isFault ? "PISOU NA LINHA · QUEIMA!" : "IMPULSO ATRÁS DA LINHA · VÁLIDO!", {
            sz: 19,
            bg: isFault ? "#ff2e4d" : "#fff",
            fg: isFault ? "#fff" : "#111",
            icon: isFault ? "x" : "ok",
          });
        }
        eng.endFrame(
          t,
          isFault
            ? "Pisar *sobre a linha de fundo* no momento do golpe: *queima (falta)*!"
            : "Decolou *atrás da linha* e caiu dentro após bater: *saque viagem legal*!"
        );
      },
    },

    // VÔLEI #6: BLOQUEIO DE SAQUE E INVASÃO POR CIMA
    {
      id: "vb-bloqueio",
      sport: "volleyball",
      sportLabel: "Vôlei",
      law: "Regra 14 · FIVB",
      title: "Bloqueio, Saque e Invasão por Cima",
      subtitle: "Proibição de bloquear o saque e quando pode passar as mãos além da rede",
      duration: 6.5,
      checkpoints: [
        { t: 1.5, label: "Salto na Rede" },
        { t: 3.0, label: "Contato na Bola" },
      ],
      cameras: [
        { id: "net", label: "Altura da Borda", cam: [0, 3.8, 7.5, 0, 2.5, 0, 42] },
        { id: "side", label: "Visão Lateral", cam: [-5, 5.5, 8.5, 0, 2.2, 0, 46] },
      ],
      variants: [
        {
          id: "over-attack",
          label: "Mãos Além da Rede no Ataque (Legal)",
          badge: "INVASÃO LEGAL",
          badgeType: "ok",
          desc: "No bloqueio, é PERMITIDO passar as mãos para o lado adversário por cima da rede — desde que o adversário já tenha feito o golpe de ataque!",
        },
        {
          id: "block-serve",
          label: "Bloquear o Saque (Proibido!)",
          badge: "FALTA!",
          badgeType: "x",
          desc: "É estritamente PROIBIDO bloquear (ou atacar acima da borda da rede) uma bola vinda diretamente do saque adversário!",
        },
        {
          id: "libero-block",
          label: "Líbero Tentando Bloquear (Falta)",
          badge: "LÍBERO · FALTA",
          badgeType: "x",
          desc: "O Líbero não pode bloquear NEM sequer tentar bloquear (saltar junto à rede com as mãos acima da borda)!",
        },
      ],
      keyPoints: [
        "Você não pode invadir por cima da rede ANTES do adversário tocar no ataque (seria interferência).",
        "Após o golpe de ataque adversário (ou no 3º toque deles), fechar o bloqueio invadindo por cima é ótimo e legal.",
        "Bloquear o saque é sempre proibido na quadra.",
      ],
      commonMistake:
        "Achar que passar os braços para o outro lado por cima da rede é falta. No bloqueio contra ataque adversário, fechar o espaço invadindo por cima é permitido e essencial!",
      quiz: {
        question:
          "O levantador adversário está fazendo o 2º toque ainda para o próprio ponteiro atacar, e o central bloqueador já passa a mão por cima da rede e encosta na bola antes do atacante. É legal?",
        options: [
          "Sim, bloqueio sempre pode invadir por cima",
          "Não! Como o adversário não executou o ataque ainda, é falta de invasão por cima",
          "Só é falta se tocar na rede",
        ],
        correct: 1,
        explanation:
          "Correto! Só é permitido tocar a bola no espaço adversário no bloqueio APÓS o golpe de ataque (ou quando não houver mais possibilidade de ataque deles).",
      },
      render(eng, t, variantId, cam) {
        const { hx, lerp, clamp } = U();
        const green = hx("#22c55e"),
          red = hx("#ff2e4d");
        const baseCam = cam || [0, 3.8, 7.5, 0, 2.5, 0, 42];
        eng.beginFrame(t, 0.3, baseCam, "volleyball");

        const jump = Math.max(0, Math.sin(clamp((t - 1.2) / 2.2) * Math.PI)) * 1.25;
        const isLegal = variantId === "over-attack";
        const isLib = variantId === "libero-block";

        // Bloqueador no lado esquerdo (x = -0.6)
        eng.player({
          x: -0.6,
          z: 0,
          y: jump,
          yaw: Math.PI / 2,
          team: isLib ? "LIB" : "V1",
          skin: 1,
          armL: Math.PI * 0.9,
          armR: Math.PI * 0.9,
          lean: isLegal ? 0.25 : 0.1,
          ring: [isLegal ? green : red, 0.95],
        });

        if (isLegal) {
          eng.player({ x: 1.2, z: 0, y: jump * 0.85, yaw: -Math.PI / 2, team: "V2", skin: 3, armR: Math.PI * 0.8 });
        }

        const bx = isLegal ? lerp(1.2, -0.3, clamp(t / 2.3)) : lerp(8.5, -0.3, clamp(t / 2.3));
        const by = 2.8 + Math.sin(clamp(t / 2.3) * Math.PI) * 0.6;
        eng.ballDraw(bx, by, 0, t * 10, 0.34, "volleyball");
        eng.flushT();
        eng.composite();

        const p = eng.proj(-0.6, 4.0 + jump, 0);
        if (p && t > 2.0) {
          eng.pill(
            p[0],
            p[1],
            isLegal
              ? "BLOQUEIO INVADINDO NO ATAQUE · LEGAL!"
              : isLib
              ? "LÍBERO NÃO PODE BLOQUEAR!"
              : "PROIBIDO BLOQUEAR SAQUE!",
            {
              sz: 19,
              bg: isLegal ? "#fff" : "#ff2e4d",
              fg: isLegal ? "#111" : "#fff",
              icon: isLegal ? "ok" : "x",
            }
          );
        }
        eng.endFrame(
          t,
          isLegal
            ? "Após o golpe de *ataque*, o bloqueio pode *invadir por cima da rede*!"
            : isLib
            ? "*Líbero* não pode bloquear nem *tentar bloquear*!"
            : "É *proibido bloquear* uma bola vinda diretamente do *saque*!"
        );
      },
    },
  ];

  if (global.RULES_DATA) {
    global.RULES_DATA = global.RULES_DATA.concat(MORE_RULES);
  }
})(window);
