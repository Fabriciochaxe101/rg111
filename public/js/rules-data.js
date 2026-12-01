"use strict";
// ===== BANCO DE REGRAS 3D INTERATIVAS — FUTEBOL, BASQUETE E VOLEI =====
// Cada regra define câmeras, variantes interativas, checkpoint no lance-chave, explicação e quiz.

(function (global) {
  const U = () => global.ToonUtils;

  // Helper: interpola trajetória parabólica entre p0 e p1
  function arcPts(p0, p1, peak, steps) {
    const pts = [];
    for (let i = 1; i <= steps; i++) {
      const k = i / (steps + 1);
      pts.push([
        U().lerp(p0[0], p1[0], k),
        U().lerp(p0[1], p1[1], k) + peak * 4 * k * (1 - k),
        U().lerp(p0[2], p1[2], k),
        0.55,
      ]);
    }
    return pts;
  }

  const RULES = [
    // =========================================================================
    // FUTEBOL
    // =========================================================================
    {
      id: "fb-impedimento",
      sport: "football",
      sportLabel: "Futebol",
      law: "Lei 11 · IFAB",
      title: "Impedimento na Prática",
      subtitle: "Momento exato do passe, penúltimo defensor e exceções",
      duration: 8.5,
      checkpoints: [
        { t: 1.5, label: "Momento do Passe" },
        { t: 3.8, label: "Análise das Linhas" },
        { t: 6.2, label: "Desfecho" },
      ],
      cameras: [
        { id: "tactical", label: "Câmera Tática", cam: [8, 30, -14, 34, 1, 0, 48] },
        { id: "line", label: "Visão do Bandeirinha", cam: [33, 6.5, -24, 33, 1.5, 4, 42] },
        { id: "aerial", label: "Vista Aérea", cam: [28, 56, 0.5, 32, 0, 0, 50] },
        { id: "attack", label: "Atrás do Ataque", cam: [8, 12, -2, 38, 1.5, 1, 52] },
      ],
      variants: [
        {
          id: "offside",
          label: "Impedimento (Falta)",
          badge: "FALTA",
          badgeType: "x",
          desc: "No instante do passe, o atacante amarelo está mais perto da linha de fundo do que a bola e o penúltimo defensor, e participa tocando na bola.",
        },
        {
          id: "aligned",
          label: "Alinhado (Legal)",
          badge: "LEGAL",
          badgeType: "ok",
          desc: "Estar na mesma linha do penúltimo defensor coloca o atacante em condição legal de jogo. Empate favorece o ataque!",
        },
        {
          id: "behind-ball",
          label: "Atrás da Bola (Legal)",
          badge: "LEGAL",
          badgeType: "ok",
          desc: "Mesmo à frente de todos os zagueiros, se o atacante está atrás da linha da bola no momento do passe, não há impedimento.",
        },
        {
          id: "throw-in",
          label: "Direto de Lateral (Legal)",
          badge: "EXCEÇÃO",
          badgeType: "ok",
          desc: "Não existe impedimento quando a bola vem diretamente de arremesso lateral, escanteio ou tiro de meta.",
        },
        {
          id: "arms",
          label: "Braços Não Contam",
          badge: "DETALHE",
          badgeType: "ok",
          desc: "Apenas cabeça, tronco e pés contam para a linha do impedimento. Mãos e braços (inclusive do goleiro) são ignorados.",
        },
      ],
      keyPoints: [
        "O que vale é sempre o primeiro contato do companheiro no passe — não quando a bola chega.",
        "Estar em posição de impedimento NÃO é infração até o jogador participar do lance ou atrapalhar um adversário.",
        "Goleiro quase sempre é o último defensor; por isso a referência é o penúltimo defensor (último jogador de linha).",
        "Não existe impedimento no campo de defesa nem em tiro de meta, lateral ou escanteio.",
      ],
      commonMistake:
        "Muita gente acha que o braço estendido apontando onde quer a bola deixa o atacante impedido. Pela regra, apenas partes do corpo com as quais se pode fazer gol legal (cabeça, tronco, pernas/pés) contam!",
      quiz: {
        question:
          "Um atacante está 2 metros à frente do último zagueiro, mas recebe a bola diretamente de um arremesso lateral. O que o árbitro deve marcar?",
        options: [
          "Impedimento, pois ele estava à frente do penúltimo defensor",
          "Nada — segue o jogo, pois não há impedimento em lateral",
          "Tiro livre indireto contra o ataque por vantagem posicional",
        ],
        correct: 1,
        explanation:
          "Correto! Pela Lei 11, não existe infração de impedimento se o jogador recebe a bola diretamente de um tiro de meta, escanteio ou arremesso lateral.",
      },
      render(eng, t, variantId, cam) {
        const { hx, lerp, sst, eob, clamp } = U();
        const red = hx("#ff2e4d"),
          cyan = hx("#19d3ff"),
          green = hx("#22c55e");

        if (variantId === "arms") {
          const closeCam = cam || [33, 3.6, 8.5, 33, 2.2, 0, 44];
          eng.beginFrame(t, 0.35, closeCam, "football");
          // Linha do defensor em x=33
          eng.wall(33, -10, 10, 3.6, red, 1, 0.28);
          // Defensor
          eng.player({ x: 33, z: -2.2, yaw: -Math.PI / 2, team: "B", skin: 3, hair: "#111" });
          // Atacante com tronco em 32.3, mas braço estendido pra frente (>33)
          eng.player({
            x: 32.2,
            z: 1.5,
            yaw: Math.PI / 2,
            team: "Y",
            skin: 1,
            hair: "#111",
            armR: -1.45,
            armL: 0.25,
            lean: 0.08,
            tg: {
              arms: [red, 0.55 + 0.25 * Math.sin(t * 10)],
              head: [green, 0.35],
              body: [green, 0.35],
            },
            ring: [green, 0.85],
          });
          eng.ballDraw(26, 0.5, 1.5, t * 4, 0.52, "football");
          eng.flushT();
          eng.composite();

          const pArm = eng.proj(33.4, 2.3, 1.5);
          if (pArm) eng.pill(pArm[0], pArm[1] - 32, "BRAÇO NÃO CONTA", { sz: 20, bg: "#ff2e4d", fg: "#fff", icon: "x" });
          const pBody = eng.proj(32.0, 3.8, 1.5);
          if (pBody) eng.pill(pBody[0], pBody[1], "TRONCO ATRÁS · LEGAL", { sz: 20, bg: "#fff", icon: "ok" });
          eng.endFrame(t, "Mãos e *braços* não contam; só *cabeça, corpo e pés*.");
          return;
        }

        if (variantId === "throw-in") {
          const throwCam = cam || [24, 15, -16, 35, 1.5, -24, 48];
          eng.beginFrame(t, 0.5, throwCam, "football");
          const kt = 2.0;
          const k = clamp((t - kt) / 1.4);
          const th = sst((t - 1.2) / 0.5);
          eng.player({
            x: 30,
            z: -33.5,
            yaw: 0,
            team: "Y",
            skin: 3,
            hair: "#5a3825",
            armL: lerp(Math.PI, Math.PI * 0.35, th),
            armR: lerp(Math.PI, Math.PI * 0.35, th),
            lean: 0.22 * th,
          });
          // Zagueiros bem atrás do atacante!
          eng.player({ x: 35, z: -18, yaw: -Math.PI / 2, team: "B", skin: 2, hair: "#111" });
          eng.player({ x: 34, z: -23, yaw: -Math.PI / 2, team: "B", skin: 4, hair: "#222" });
          // Atacante bem adiantado!
          const ax = 41 + Math.max(0, t - 3.4) * 1.4;
          eng.player({
            x: ax,
            z: -25,
            yaw: Math.PI / 2,
            team: "Y",
            skin: 1,
            hair: "#111",
            sw: t > 3.4 ? Math.sin(t * 11) * 0.7 : 0,
            ring: [green, 0.95],
          });
          eng.wall(35, -34, -10, 3.0, red, clamp(t / 1.0), 0.22);

          const bx = t < kt ? 30 : lerp(30, 41, k);
          const bz = t < kt ? -33.5 : lerp(-33.5, -25, k);
          const by = t < kt ? 3.5 : Math.max(0.5, 3.5 + 2.5 * 4 * k * (1 - k) - 3.0 * k);
          eng.ballDraw(bx, by, bz, t * 8, 0.52, "football");
          eng.flushT();
          eng.composite();

          const pA = eng.proj(ax, 5.2, -25);
          if (pA && t > 1.8) eng.pill(pA[0], pA[1], "SEM IMPEDIMENTO!", { sz: 22, bg: "#fff", icon: "ok" });
          const pT = eng.proj(30, 5.0, -33.5);
          if (pT) eng.pill(pT[0], pT[1], "ARREMESSO LATERAL", { sz: 19, bg: "#ffd21f" });
          eng.endFrame(t, "Bola vinda direto de *lateral* (ou tiro de meta/escanteio): *segue o jogo*!");
          return;
        }

        // Standard formation variants: offside, aligned, behind-ball
        const baseCam = cam || [8, 30, -14, 34, 1, 0, 48];
        eng.beginFrame(t, t > 5.5 && variantId !== "offside" ? 0.9 : 0.35, baseCam, "football");

        const passT = 1.5;
        const fly = clamp((t - passT) / 1.8);
        const post = Math.max(0, t - 3.3);

        // Passador
        const pKick = t > 1.15 && t < 1.8 ? lerp(0.85, -1.2, sst((t - 1.15) / 0.35)) : 0;
        const pX = variantId === "behind-ball" ? 28 + Math.min(2, t * 0.4) : 19.5;
        eng.player({ x: pX, z: -3, yaw: Math.PI / 2, team: "Y", skin: 3, hair: "#5a3825", kick: pKick });

        // Defensores (penúltimo em x=33)
        eng.player({ x: 31, z: -7, yaw: -Math.PI / 2, team: "B", skin: 2, hair: "#111" });
        eng.player({
          x: 33,
          z: 5.5,
          yaw: -Math.PI / 2,
          team: "B",
          skin: 4,
          hair: "#222",
          ring: [hx("#ffffff"), 0.85],
        });
        eng.player({ x: 50.3, z: 0, yaw: -Math.PI / 2, team: "K", glove: true, skin: 0, hair: "#222" });

        // Atacante alvo
        let ax0 = 36.5;
        if (variantId === "aligned") ax0 = 33.0;
        if (variantId === "behind-ball") ax0 = 26.2;

        const ax = t < passT ? ax0 : ax0 + fly * 3.5 + (variantId !== "offside" ? post * 2.5 : 0);
        const az = 3.0;
        const isLegal = variantId !== "offside";

        eng.player({
          x: ax,
          z: az,
          yaw: Math.PI / 2,
          team: "Y",
          skin: 1,
          hair: "#111",
          sw: t > passT ? Math.sin(t * 10) * 0.65 : 0,
          ring: [isLegal ? green : red, 0.95],
          tg: !isLegal && t > 1.5 ? { body: [red, 0.35], head: [red, 0.35] } : undefined,
        });

        // Bandeirinha na lateral
        const raiseFlag = !isLegal && t > 3.6;
        eng.player({
          x: 33,
          z: -34,
          yaw: 0,
          team: "AR",
          skin: 2,
          hair: "#111",
          flag: true,
          armR: raiseFlag ? Math.PI * 0.92 : 0.15,
          sc: 1.35,
        });

        // Árbitro
        eng.player({
          x: 24,
          z: 10,
          yaw: Math.PI * 0.35,
          team: "REF",
          skin: 0,
          armR: raiseFlag ? Math.PI * 0.72 : 0.1,
          mouth: raiseFlag ? 1 : 0,
        });

        // Paredes de linha no momento do passe
        const lineXBall = variantId === "behind-ball" ? pX + 0.9 : 20.4;
        eng.wall(lineXBall, -16, 16, 2.8, cyan, clamp(t / 1.1), 0.25);
        eng.wall(33, -16, 16, 3.1, red, clamp((t - 0.3) / 1.1), 0.3);

        // Bola
        let bx = pX + 0.9,
          bz = -3,
          by = 0.5;
        if (t >= passT) {
          const targetX = ax0 + 3.2;
          bx = lerp(pX + 0.9, targetX, fly);
          bz = lerp(-3, az, fly);
          by = 0.5 + 2.2 * 4 * fly * (1 - fly);
          if (fly >= 1 && isLegal) {
            bx = targetX + post * 4.5;
            bz = lerp(az, 0, clamp(post / 1.5));
          }
        }
        eng.ballDraw(bx, by, bz, t * 14, 0.52, "football");

        if (t > passT && t < passT + 1.2) {
          const d = t - passT;
          eng.draw(
            U().P.tor,
            new (U().X)().t(pX + 0.9, 0.25, -3).s(0.6 + d * 4.5).m,
            cyan,
            { a: clamp(1 - d * 1.1), u: 1 }
          );
        }

        eng.flushT();
        eng.composite();

        // Rótulos 2D projetados
        const pDef = eng.proj(33, 4.8, 5.5);
        if (pDef) eng.pill(pDef[0], pDef[1], "PENÚLTIMO DEFENSOR", { sz: 18, bg: "#fff" });

        const pAtt = eng.proj(ax, 5.4, az);
        if (pAtt) {
          if (variantId === "offside") {
            eng.pill(pAtt[0], pAtt[1], t > 3.5 ? "TOCOU NA BOLA · FALTA!" : "POSIÇÃO DE IMPEDIMENTO", {
              sz: 20,
              bg: "#ff2e4d",
              fg: "#fff",
              icon: t > 3.5 ? "x" : undefined,
            });
          } else if (variantId === "aligned") {
            eng.pill(pAtt[0], pAtt[1], "MESMA LINHA · LEGAL", { sz: 20, bg: "#fff", icon: "ok" });
          } else {
            eng.pill(pAtt[0], pAtt[1], "ATRÁS DA BOLA · LEGAL", { sz: 20, bg: "#fff", icon: "ok" });
          }
        }

        const cap =
          variantId === "offside"
            ? "À frente da *bola* e do *penúltimo defensor* no passe: ao participar, é *falta*!"
            : variantId === "aligned"
            ? "*Alinhado* com o penúltimo defensor: atacante está em *condição legal*!"
            : "Atrás da *linha da bola* no instante do passe: *não existe impedimento*!";
        eng.endFrame(t, cap);
      },
    },

    {
      id: "fb-mao",
      sport: "football",
      sportLabel: "Futebol",
      law: "Lei 12 · IFAB",
      title: "Mão na Bola e Gol com a Mão",
      subtitle: "Posição natural vs. antinatural e regra do gol direto",
      duration: 7.5,
      checkpoints: [
        { t: 1.5, label: "Chute" },
        { t: 2.5, label: "Contato no Braço" },
        { t: 4.5, label: "Decisão do Árbitro" },
      ],
      cameras: [
        { id: "front", label: "Visão Frontal", cam: [32, 4.5, 9, 41, 2.2, 0, 46] },
        { id: "penalty", label: "Ângulo da Área", cam: [26, 16, -12, 44, 1, 0, 48] },
        { id: "side", label: "Perfil Lateral", cam: [41, 3.5, -11, 41, 2.1, 0, 44] },
      ],
      variants: [
        {
          id: "unnatural",
          label: "Braço Aberto (Pênalti)",
          badge: "PÊNALTI",
          badgeType: "x",
          desc: "Defensor abre os braços de forma antinatural, ampliando a área corporal e bloqueando o chute dentro da área.",
        },
        {
          id: "natural",
          label: "Braço Colado (Legal)",
          badge: "SEGUE",
          badgeType: "ok",
          desc: "Braço junto ao corpo em posição natural para o movimento. Mesmo tocando, não é infração.",
        },
        {
          id: "goal-hand",
          label: "Gol com a Mão (Anulado)",
          badge: "ANULADO",
          badgeType: "x",
          desc: "Se a bola entra no gol diretamente da mão/braço do atacante — mesmo sem querer — o gol é SEMPRE anulado.",
        },
      ],
      keyPoints: [
        "Ampliar o corpo de forma antinatural (braços abertos ou acima do ombro) gera infração.",
        "Braço colado ao corpo ou em movimento biomecânico natural não é falta.",
        "Toque de mão acidental do atacante seguido imediatamente de gol: gol anulado sem exceção.",
      ],
      commonMistake:
        "Achar que 'não teve intenção' sempre anula a falta, ou que mão acidental antes do gol vale. Mesmo sem intenção, braço antinatural é falta, e gol direto de mão é sempre anulado!",
      quiz: {
        question:
          "A bola bate acidentalmente no braço colado ao corpo do atacante e entra direto no gol. O que marca o árbitro?",
        options: [
          "Gol válido, porque foi sem intenção e o braço estava colado",
          "Gol anulado — marca tiro livre direto para a defesa",
          "Pênalti a favor do atacante",
        ],
        correct: 1,
        explanation:
          "Exato! Pela Lei 12, marcar gol diretamente com a mão ou braço — mesmo acidentalmente — é sempre infração.",
      },
      render(eng, t, variantId, cam) {
        const { hx, lerp, sst, clamp } = U();
        const red = hx("#ff2e4d"),
          green = hx("#22c55e");
        const baseCam = cam || [32, 4.5, 9, 41, 2.2, 0, 46];
        eng.beginFrame(t, 0.4, baseCam, "football");

        const kt = 1.5,
          hitT = 2.5;
        if (variantId === "goal-hand") {
          // Atacante finaliza e bola desvia na própria mão/braço e entra no gol
          const k = clamp((t - kt) / 1.0);
          eng.player({
            x: 44,
            z: 0,
            yaw: Math.PI / 2,
            team: "Y",
            skin: 1,
            armR: -1.1,
            armZ: 0.75,
            tg: t > hitT ? { arms: [red, 0.7] } : undefined,
            ring: [red, 0.9],
          });
          eng.player({ x: 50.5, z: 1.5, yaw: -Math.PI / 2, team: "K", glove: true, skin: 0 });
          eng.player({
            x: 38,
            z: -5,
            yaw: Math.PI * 0.4,
            team: "REF",
            mouth: t > 3.5 ? 1 : 0,
            armR: t > 3.5 ? Math.PI * 0.8 : 0.1,
          });
          const bx = t < kt ? 40 : t < hitT ? lerp(40, 44.6, clamp((t - kt) / (hitT - kt))) : lerp(44.6, 53.5, clamp((t - hitT) / 1.1));
          const by = t < kt ? 0.5 : lerp(0.5, 2.1, clamp((t - kt) / 1.0));
          eng.ballDraw(bx, by, 0.4, t * 14, 0.52, "football");
          eng.flushT();
          eng.composite();
          const p = eng.proj(44, 4.6, 0);
          if (p && t > hitT) eng.pill(p[0], p[1], "GOL COM A MÃO · ANULADO", { sz: 20, bg: "#ff2e4d", fg: "#fff", icon: "x" });
          eng.endFrame(t, "Gol direto da *mão ou braço* do atacante é *sempre anulado*, mesmo sem querer!");
          return;
        }

        const isFoul = variantId === "unnatural";
        // Atacante chuta de fora da área
        eng.player({
          x: 33,
          z: 0,
          yaw: Math.PI / 2,
          team: "Y",
          skin: 2,
          kick: t > 1.1 && t < 1.8 ? lerp(0.9, -1.2, sst((t - 1.1) / 0.35)) : 0,
        });
        // Defensor dentro da área
        eng.player({
          x: 41.5,
          z: 0,
          yaw: -Math.PI / 2,
          team: "B",
          skin: 0,
          armZ: isFoul ? 1.25 : 0.08,
          armL: isFoul ? 0.35 : 0.1,
          armR: isFoul ? 0.35 : 0.1,
          tg: t > hitT ? { arms: [isFoul ? red : green, 0.65] } : undefined,
          ring: [isFoul ? red : green, 0.9],
        });
        // Árbitro
        eng.player({
          x: 36,
          z: -8,
          yaw: Math.PI * 0.25,
          team: "REF",
          mouth: isFoul && t > 3.2 ? 1 : 0,
          armR: isFoul && t > 3.2 ? Math.PI * 0.65 : 0.1,
        });
        eng.player({ x: 50.5, z: 0, yaw: -Math.PI / 2, team: "K", glove: true, skin: 2 });

        // Bola
        const fly = clamp((t - kt) / (hitT - kt));
        let bx = 34,
          by = 0.5,
          bz = 0;
        if (t >= kt && t < hitT) {
          bx = lerp(34, 41.0, fly);
          by = lerp(0.5, 2.0, fly);
          bz = isFoul ? lerp(0, 0.75, fly) : 0.15;
        } else if (t >= hitT) {
          const d = clamp((t - hitT) / 1.2);
          bx = lerp(41.0, 38.5, d);
          by = Math.max(0.5, 2.0 - 1.5 * d * d);
          bz = isFoul ? lerp(0.75, 2.2, d) : lerp(0.15, 2.5, d);
        }
        eng.ballDraw(bx, by, bz, t * 15, 0.52, "football");
        eng.flushT();
        eng.composite();

        const p = eng.proj(41.5, 4.7, 0);
        if (p && t > hitT) {
          eng.pill(p[0], p[1], isFoul ? "BRAÇO ANTINATURAL · PÊNALTI!" : "POSIÇÃO NATURAL · SEGUE!", {
            sz: 20,
            bg: isFoul ? "#ff2e4d" : "#fff",
            fg: isFoul ? "#fff" : "#111",
            icon: isFoul ? "x" : "ok",
          });
        }
        eng.endFrame(
          t,
          isFoul
            ? "Braço aberto *ampliando o corpo*: bloqueio antinatural é *pênalti*!"
            : "Braço *colado ao corpo* em posição natural: *segue o jogo*!"
        );
      },
    },

    {
      id: "fb-dogso",
      sport: "football",
      sportLabel: "Futebol",
      law: "Lei 12 · IFAB",
      title: "Último Homem (DOGSO)",
      subtitle: "Quando dá Cartão Vermelho e quando cai para Amarelo",
      duration: 7.5,
      checkpoints: [
        { t: 1.8, label: "Falta Tática" },
        { t: 4.0, label: "Cartão Aplicado" },
      ],
      cameras: [
        { id: "tactical", label: "Visão da Área", cam: [22, 18, -16, 42, 1.5, 0, 46] },
        { id: "ref", label: "Ângulo do Árbitro", cam: [30, 5.5, 11, 41, 2, 0, 44] },
      ],
      variants: [
        {
          id: "outside-red",
          label: "Fora da Área (Vermelho)",
          badge: "VERMELHO",
          badgeType: "x",
          desc: "Impedir chance clara de gol com falta fora da área resulta sempre em Cartão Vermelho direto + falta.",
        },
        {
          id: "inside-yellow",
          label: "Dentro c/ Disputa (Amarelo)",
          badge: "AMARELO + PÊNALTI",
          badgeType: "warn",
          desc: "Dentro da área, se o defensor tentou disputar a bola, evita-se a 'dupla punição': marca pênalti e dá Cartão Amarelo!",
        },
        {
          id: "push-red",
          label: "Empurrão Dentro (Vermelho)",
          badge: "VERMELHO + PÊNALTI",
          badgeType: "x",
          desc: "Empurrar ou puxar sem nenhuma tentativa de jogar a bola dentro da área mantém o Cartão Vermelho + pênalti.",
        },
      ],
      keyPoints: [
        "DOGSO significa negar uma oportunidade clara e manifesta de gol.",
        "Fora da área: sempre Cartão Vermelho direto.",
        "Dentro da área tentando disputar a bola: Pênalti + Cartão Amarelo (sem dupla punição).",
        "Dentro da área puxando/empurrando sem disputa: Pênalti + Cartão Vermelho.",
      ],
      commonMistake:
        "Achar que toda falta de último homem dentro da área é vermelho. Se houve tentativa genuína de disputar a bola, a regra reduz para Amarelo + Pênalti.",
      quiz: {
        question:
          "O zagueiro dá um carrinho tentando alcançar a bola dentro da área, derruba o atacante que ia livre para o gol. Qual a punição?",
        options: [
          "Pênalti e Cartão Vermelho direto",
          "Pênalti e Cartão Amarelo (tentou disputar a bola)",
          "Apenas tiro livre indireto",
        ],
        correct: 1,
        explanation:
          "Perfeito! Dentro da área, quando há tentativa genuína de jogar a bola, a regra evita a dupla punição aplicando Pênalti + Amarelo.",
      },
      render(eng, t, variantId, cam) {
        const { hx, lerp, sst, clamp } = U();
        const red = hx("#ff2e4d"),
          yellow = hx("#facc15");
        const baseCam = cam || [22, 18, -16, 42, 1.5, 0, 46];
        eng.beginFrame(t, 0.35, baseCam, "football");

        const foulX = variantId === "outside-red" ? 33 : 42.5;
        const foulT = 1.8;
        const kRun = clamp(t / foulT);
        const fallen = t > foulT ? sst((t - foulT) / 0.45) : 0;

        // Linha da grande área destaque (x = 36)
        eng.wall(36, -20, 20, 1.8, hx("#ffffff"), 1, 0.16);

        const ax = lerp(foulX - 7, foulX, kRun);
        eng.player({
          x: ax,
          z: 0,
          yaw: Math.PI / 2,
          team: "Y",
          skin: 1,
          sw: t < foulT ? Math.sin(t * 12) * 0.8 : 0,
          lean: fallen * 1.15,
          y: -fallen * 0.4,
          ring: [red, 0.9],
        });

        const dx = lerp(foulX - 7.5, foulX - 1.1, kRun);
        eng.player({
          x: dx,
          z: -1.1,
          yaw: Math.PI / 2,
          team: "B",
          skin: 3,
          sw: t < foulT ? Math.sin(t * 12) * 0.8 : 0,
          armR: variantId === "push-red" ? -1.1 : 0.2,
          lean: variantId !== "push-red" && t > 1.3 ? -0.45 : 0,
        });

        eng.player({ x: 50.5, z: 0, yaw: -Math.PI / 2, team: "K", glove: true, skin: 2 });

        // Árbitro aplica cartão
        const showCard = t > 3.2;
        const cardType = variantId === "inside-yellow" ? "yellow" : "red";
        eng.player({
          x: foulX - 3.5,
          z: 5.5,
          yaw: Math.PI * 0.85,
          team: "REF",
          skin: 0,
          armR: showCard ? Math.PI * 0.85 : 0.2,
          card: showCard ? cardType : undefined,
          mouth: showCard ? 1 : 0,
        });

        eng.ballDraw(ax + 1.0 + fallen * 2.5, 0.5, 0, t * 10, 0.52, "football");
        eng.flushT();
        eng.composite();

        const p = eng.proj(foulX, 4.8, 0);
        if (p && showCard) {
          if (variantId === "outside-red") {
            eng.pill(p[0], p[1], "FORA DA ÁREA · VERMELHO!", { sz: 20, bg: "#ff2e4d", fg: "#fff", icon: "x" });
          } else if (variantId === "inside-yellow") {
            eng.pill(p[0], p[1], "DISPUTA NA ÁREA · AMARELO + PÊNALTI", { sz: 19, bg: "#ffd21f", fg: "#111" });
          } else {
            eng.pill(p[0], p[1], "SEM DISPUTA · VERMELHO + PÊNALTI", { sz: 19, bg: "#ff2e4d", fg: "#fff", icon: "x" });
          }
        }
        eng.endFrame(
          t,
          variantId === "inside-yellow"
            ? "Dentro da área *tentando disputar a bola*: *Amarelo + Pênalti* (sem dupla punição)."
            : variantId === "outside-red"
            ? "Falta do *último homem* fora da área: *Cartão Vermelho direto*!"
            : "Empurrar ou puxar *sem tentar jogar a bola*: *Vermelho + Pênalti*!"
        );
      },
    },

    {
      id: "fb-penalti",
      sport: "football",
      sportLabel: "Futebol",
      law: "Lei 14 · IFAB",
      title: "Pênalti: Goleiro e Invasão",
      subtitle: "Pé na linha do gol, paradinha e invasão na grande área",
      duration: 7.5,
      checkpoints: [
        { t: 1.5, label: "Corrida" },
        { t: 2.5, label: "Momento do Chute" },
        { t: 4.2, label: "Verificação" },
      ],
      cameras: [
        { id: "behind", label: "Atrás do Batedor", cam: [32, 5.5, 0, 52, 1.5, 0, 50] },
        { id: "goalline", label: "Linha do Gol", cam: [52.5, 4.5, -13, 51, 1.5, 0, 44] },
        { id: "box", label: "Borda da Área", cam: [31, 18, -15, 44, 1, 0, 48] },
      ],
      variants: [
        {
          id: "legal",
          label: "Pé na Linha (Válido)",
          badge: "VÁLIDO",
          badgeType: "ok",
          desc: "Goleiro mantém ao menos um pé sobre a linha do gol até o instante do chute. Cobrança e defesa válidas!",
        },
        {
          id: "gk-early",
          label: "Goleiro Adiantado (Volta)",
          badge: "REPETIR",
          badgeType: "x",
          desc: "Se o goleiro tira os dois pés da linha antes do chute e defende o pênalti, a cobrança deve ser repetida (+ amarelo se reincidente).",
        },
        {
          id: "encroach",
          label: "Invasão na Área",
          badge: "INVASÃO",
          badgeType: "warn",
          desc: "Jogadores devem ficar fora da área e da meia-lua até o chute. Invasão que interfere no rebote anula a jogada!",
        },
      ],
      keyPoints: [
        "O goleiro precisa ter pelo menos um pé em contato com (ou sobre) a linha do gol no momento do chute.",
        "Paradinha na corrida é permitida; paradinha depois de completar a corrida (ameaçar chutar parado) dá amarelo e tiro livre indireto.",
        "Se o goleiro se adianta e a bola vai para fora sem toque dele, em regra não se repete (só se defender).",
      ],
      commonMistake:
        "Achar que o goleiro precisa ficar com os DOIS pés cravados na linha. Basta UM pé sobre a linha no momento do contato com a bola.",
      quiz: {
        question:
          "O goleiro dá um passo à frente, fica com os dois pés fora da linha antes do chute e espalma a bola. O que acontece?",
        options: [
          "Segue o jogo normalmente (rebote)",
          "O árbitro manda voltar a cobrança do pênalti",
          "É marcado gol automático para o ataque",
        ],
        correct: 1,
        explanation:
          "Correto! Como o goleiro se adiantou antes do chute e impactou o lance defendendo, a cobrança deve ser repetida.",
      },
      render(eng, t, variantId, cam) {
        const { hx, lerp, sst, clamp } = U();
        const green = hx("#22c55e"),
          red = hx("#ff2e4d");
        const baseCam = cam || [32, 5.5, 0, 52, 1.5, 0, 50];
        eng.beginFrame(t, variantId === "legal" && t > 3.2 ? 0.9 : 0.3, baseCam, "football");

        const kickT = 2.5;
        const run = clamp(t / kickT);
        const sx = lerp(37.5, 41.0, run);
        eng.player({
          x: sx,
          z: 0,
          yaw: Math.PI / 2,
          team: "Y",
          skin: 1,
          sw: t < kickT ? Math.sin(t * 10) * 0.6 : 0,
          kick: t > kickT - 0.3 && t < kickT + 0.4 ? lerp(0.8, -1.2, sst((t - kickT + 0.3) / 0.35)) : 0,
        });

        // Goleiro
        const gkAd = variantId === "gk-early";
        const gkX = gkAd ? lerp(52.3, 50.2, clamp((t - 1.5) / 0.8)) : 52.3;
        const dive = t > kickT ? clamp((t - kickT) / 0.4) : 0;
        eng.player({
          x: gkX,
          z: lerp(0, -2.4, dive),
          yaw: -Math.PI / 2,
          team: "K",
          glove: true,
          skin: 2,
          armZ: 0.9,
          armL: Math.PI * 0.55,
          armR: Math.PI * 0.55,
          lean: -0.8 * dive,
          ring: [gkAd ? red : green, 0.9],
        });

        // Outros jogadores na borda da área (x = 36)
        const inv = variantId === "encroach";
        const invX = inv ? lerp(35.8, 39.2, clamp((t - 1.2) / 1.0)) : 35.4;
        eng.player({ x: invX, z: -9, yaw: Math.PI / 2, team: "B", skin: 3, ring: inv ? [red, 0.95] : undefined });
        eng.player({ x: 35.4, z: 9, yaw: Math.PI / 2, team: "Y", skin: 4 });

        // Linha do gol destacada
        eng.wall(52.5, -4, 4, 0.5, green, 1, 0.45);
        if (inv) eng.wall(36, -14, 14, 1.5, red, 1, 0.25);

        // Bola na marca do pênalti (x = 41.5)
        let bx = 41.5,
          by = 0.5,
          bz = 0;
        if (t > kickT) {
          const k = clamp((t - kickT) / 0.5);
          if (gkAd) {
            bx = lerp(41.5, 50.0, k);
            bz = lerp(0, -2.2, k);
            by = 0.5 + k * 0.9;
          } else {
            bx = lerp(41.5, 53.5, k);
            bz = lerp(0, 2.2, k);
            by = 0.5 + k * 1.1;
          }
        }
        eng.ballDraw(bx, by, bz, t * 14, 0.52, "football");
        eng.flushT();
        eng.composite();

        const pGK = eng.proj(gkX, 4.3, lerp(0, -2.4, dive));
        if (pGK && t > 2.2) {
          eng.pill(pGK[0], pGK[1], gkAd ? "2 PÉS FORA · VOLTA!" : "PÉ NA LINHA · VÁLIDO", {
            sz: 19,
            bg: gkAd ? "#ff2e4d" : "#fff",
            fg: gkAd ? "#fff" : "#111",
            icon: gkAd ? "x" : "ok",
          });
        }
        if (inv && t > 2.0) {
          const pI = eng.proj(invX, 4.3, -9);
          if (pI) eng.pill(pI[0], pI[1], "INVASÃO NA ÁREA!", { sz: 19, bg: "#ffd21f" });
        }
        eng.endFrame(
          t,
          gkAd
            ? "Goleiro *saiu da linha* antes do chute e defendeu: *repete a cobrança*!"
            : inv
            ? "Jogadores *invadiram a área* antes do chute: infração de *invasão*!"
            : "Pelo menos *um pé na linha* no momento do chute: cobrança *100% válida*!"
        );
      },
    },

    // =========================================================================
    // BASQUETE
    // =========================================================================
    {
      id: "bb-3seg",
      sport: "basketball",
      sportLabel: "Basquete",
      law: "Regra 26 · FIBA",
      title: "3 Segundos no Garrafão",
      subtitle: "Quando o cronômetro conta, quando zera e exceção de arremesso",
      duration: 7.0,
      checkpoints: [
        { t: 1.5, label: "Entrada no Garrafão" },
        { t: 3.5, label: "Limite dos 3s" },
        { t: 5.5, label: "Marcação" },
      ],
      cameras: [
        { id: "key", label: "Visão do Garrafão", cam: [2, 8.5, 11, 10.5, 1.5, 0, 46] },
        { id: "top", label: "Vista Superior", cam: [9.5, 16, 0.2, 10.5, 0, 0, 50] },
        { id: "baseline", label: "Linha de Fundo", cam: [16, 5.5, -8, 10.5, 1.8, 0, 48] },
      ],
      variants: [
        {
          id: "violation",
          label: "Estouro de 3s (Violação)",
          badge: "VIOLAÇÃO",
          badgeType: "x",
          desc: "Atacante com controle de bola da equipe permanece mais de 3 segundos seguidos dentro da área restritiva (garrafão).",
        },
        {
          id: "exit-reset",
          label: "Saiu a Tempo (Zera)",
          badge: "ZEROU",
          badgeType: "ok",
          desc: "Ao colocar OS DOIS PÉS fora do garrafão antes de estourar os 3 segundos, a contagem zera completamente.",
        },
        {
          id: "shot-attempt",
          label: "Arremesso em Andamento",
          badge: "LEGAL",
          badgeType: "ok",
          desc: "Se a equipe está tentando arremessar (ou a bola está no ar para a cesta), a contagem de 3s é tolerada.",
        },
      ],
      keyPoints: [
        "Só vale quando a equipe está no ataque com controle de bola vivo em quadra.",
        "Para zerar os 3 segundos, o jogador precisa tirar AMBOS os pés do garrafão (inclusive das linhas que o delimitam).",
        "A linha do garrafão faz parte do garrafão!",
      ],
      commonMistake:
        "Achar que basta tirar um pé para fora do garrafão para zerar os 3 segundos. Os DOIS pés precisam estar completamente fora (sem pisar na linha)!",
      quiz: {
        question:
          "Um atacante está há 2,5 segundos no garrafão, coloca o pé esquerdo para fora mas mantém o direito pisando na linha azul. O cronômetro zera?",
        options: [
          "Sim, basta um pé fora",
          "Não! A linha faz parte do garrafão; precisa tirar os dois pés",
          "Sim, desde que não esteja com a bola",
        ],
        correct: 1,
        explanation:
          "Correto! Para sair do garrafão e zerar a contagem, é obrigatório colocar os dois pés completamente fora da área pintada e da linha.",
      },
      render(eng, t, variantId, cam) {
        const { hx, lerp, sst, clamp } = U();
        const red = hx("#ff2e4d"),
          green = hx("#22c55e"),
          yellow = hx("#ffd21f");
        const baseCam = cam || [2, 8.5, 11, 10.5, 1.5, 0, 46];
        eng.beginFrame(t, 0.35, baseCam, "basketball");

        // Garrafão: x de 8.2 a 14, z de -2.45 a +2.45 -> centro x=11.1, w=5.8, d=4.9
        let timer = Math.max(0, t - 1.0);
        let ax = 10.6,
          az = 0.8;
        let inKey = t >= 1.0;

        if (variantId === "exit-reset") {
          if (t >= 3.2 && t < 4.7) {
            const k = sst((t - 3.2) / 0.5);
            az = lerp(0.8, 3.3, k);
            inKey = az < 2.45;
            if (!inKey) timer = 0;
          } else if (t >= 4.7) {
            const k = sst((t - 4.7) / 0.5);
            az = lerp(3.3, 1.0, k);
            timer = Math.max(0, t - 5.0);
          }
        } else if (variantId === "shot-attempt") {
          if (t > 3.5) timer = 2.5;
        }

        const isViol = variantId === "violation" && timer >= 3.0;
        const zoneCol = isViol ? red : inKey ? yellow : green;
        eng.zoneHighlight(11.1, 0, 5.8, 4.9, zoneCol, isViol ? 0.52 : 0.28);

        // Armador com bola no perímetro (x=5.8, z=-4.5)
        const shootT = 3.5;
        eng.player({
          x: 6.2,
          z: -4.2,
          yaw: Math.PI * 0.35,
          team: "B1",
          skin: 1,
          sc: 1.25,
          armL: variantId === "shot-attempt" && t > 3.4 ? Math.PI * 0.85 : 0.2,
          armR: variantId === "shot-attempt" && t > 3.4 ? Math.PI * 0.85 : 0.2,
          y: variantId === "shot-attempt" && t > 3.4 && t < 4.2 ? 0.65 * Math.sin(((t - 3.4) / 0.8) * Math.PI) : 0,
        });

        // Pivô dentro do garrafão
        eng.player({
          x: ax,
          z: az,
          yaw: -Math.PI * 0.7,
          team: "B1",
          skin: 2,
          sc: 1.32,
          ring: [isViol ? red : inKey ? yellow : green, 0.95],
        });

        // Marcador
        eng.player({ x: 11.8, z: -0.6, yaw: -Math.PI * 0.3, team: "B2", skin: 0, sc: 1.28 });

        // Árbitro na linha de fundo
        eng.player({
          x: 14.8,
          z: 4.5,
          yaw: -Math.PI * 0.75,
          team: "REF",
          skin: 3,
          armR: isViol ? Math.PI * 0.8 : 0.1,
          mouth: isViol ? 1 : 0,
        });

        // Bola
        let bx = 6.6,
          by = 1.2 + Math.abs(Math.sin(t * 7)) * 0.7,
          bz = -3.8;
        if (variantId === "shot-attempt" && t > shootT) {
          const k = clamp((t - shootT) / 1.3);
          bx = lerp(6.6, 12.42, k);
          bz = lerp(-3.8, 0, k);
          by = 2.6 + 2.8 * 4 * k * (1 - k) + k * 0.5;
        }
        eng.ballDraw(bx, by, bz, t * 10, 0.42, "basketball");
        eng.flushT();
        eng.composite();

        const pA = eng.proj(ax, 4.4, az);
        if (pA) {
          const txt = isViol
            ? "3.0s+ · VIOLAÇÃO!"
            : variantId === "exit-reset" && !inKey
            ? "SAIU · ZEROU (0.0s)"
            : variantId === "shot-attempt" && t > 3.5
            ? "ARREMESSO · TOLERADO"
            : `NO GARRAFÃO: ${timer.toFixed(1)}s`;
          eng.pill(pA[0], pA[1], txt, {
            sz: 21,
            bg: isViol ? "#ff2e4d" : !inKey ? "#fff" : "#ffd21f",
            fg: isViol ? "#fff" : "#111",
            icon: isViol ? "x" : !inKey || (variantId === "shot-attempt" && t > 3.5) ? "ok" : undefined,
          });
        }
        eng.endFrame(
          t,
          variantId === "violation"
            ? "Mais de *3 segundos seguidos* no garrafão com bola da equipe: *violação*!"
            : variantId === "exit-reset"
            ? "Colocou os *dois pés fora* do garrafão antes de 3s: contagem *zera*!"
            : "Durante *tentativa de arremesso*, os 3 segundos são *tolerados*!"
        );
      },
    },

    {
      id: "bb-passos",
      sport: "basketball",
      sportLabel: "Basquete",
      law: "Regra 25 · FIBA",
      title: "Andada e Passo Zero",
      subtitle: "Como contar Passo Zero, Passo 1, Passo 2 e pé de pivô",
      duration: 7.5,
      checkpoints: [
        { t: 1.2, label: "Domínio (Passo 0)" },
        { t: 2.6, label: "Passo 1 e 2" },
        { t: 4.5, label: "Finalização / Falta" },
      ],
      cameras: [
        { id: "side", label: "Visão Lateral (Pés)", cam: [6.5, 4.8, 9.5, 8.2, 1.0, 0, 44] },
        { id: "front", label: "Frente da Cesta", cam: [14.5, 5.5, 5.5, 7.5, 1.4, 0, 48] },
      ],
      variants: [
        {
          id: "zero-step",
          label: "Passo Zero + 2 (Legal)",
          badge: "LEGAL",
          badgeType: "ok",
          desc: "O pé no chão no instante em que o jogador segura a bola em movimento é o Passo Zero. Depois dele, ainda pode dar 1 e 2 passos!",
        },
        {
          id: "travel-3",
          label: "3 Passos (Andada)",
          badge: "ANDADA",
          badgeType: "x",
          desc: "Após controlar a bola e já tendo o pé de apoio definido, dar um 3º passo sem soltar a bola é violação de andada.",
        },
        {
          id: "pivot-lift",
          label: "Levantou Pé de Pivô",
          badge: "ANDADA",
          badgeType: "x",
          desc: "Parado com a bola, se você levanta o pé de pivô do chão ANTES de soltar a bola para iniciar o drible, é andada!",
        },
      ],
      keyPoints: [
        "Passo Zero só existe quando o jogador recebe ou recolhe o drible EM MOVIMENTO.",
        "Parado e recebendo a bola: o primeiro pé que fica fixo vira o pé de pivô.",
        "Para iniciar um drible, a bola precisa sair da mão ANTES do pé de pivô sair do chão.",
      ],
      commonMistake:
        "Contar o pé que já está no chão quando a mão segura a bola como 'Passo 1'. Pela regra FIBA/NBA moderna, esse é o Passo Zero!",
      quiz: {
        question:
          "Um jogador em velocidade segura o drible exatamente enquanto o pé direito está apoiado no chão. Quantos passos ele ainda pode dar para bandejar?",
        options: [
          "Apenas mais 1 passo",
          "Mais 2 passos (esquerdo = 1, direito = 2)",
          "Nenhum — precisa parar imediatamente",
        ],
        correct: 1,
        explanation:
          "Isso mesmo! O pé apoiado no momento do controle em movimento é o Passo Zero; depois vêm o Passo 1 e o Passo 2.",
      },
      render(eng, t, variantId, cam) {
        const { hx, lerp, clamp } = U();
        const green = hx("#22c55e"),
          red = hx("#ff2e4d"),
          cyan = hx("#19d3ff");
        const baseCam = cam || [6.5, 4.8, 9.5, 8.2, 1.0, 0, 44];
        eng.beginFrame(t, 0.3, baseCam, "basketball");

        if (variantId === "pivot-lift") {
          const liftT = 2.6;
          const lifted = t > liftT;
          const yLift = lifted ? Math.min(0.4, (t - liftT) * 0.6) : 0;
          eng.zoneHighlight(6.0, 0, 1.2, 1.2, lifted ? red : green, 0.4);
          eng.player({
            x: 6.0,
            z: 0,
            y: yLift,
            yaw: Math.PI / 2,
            team: "B1",
            skin: 2,
            sc: 1.25,
            tg: lifted ? { feet: [red, 0.65] } : undefined,
            ring: [lifted ? red : green, 0.95],
          });
          eng.player({ x: 10.5, z: 4.8, yaw: -Math.PI * 0.7, team: "REF", mouth: lifted ? 1 : 0, armR: lifted ? Math.PI * 0.8 : 0.1 });
          eng.ballDraw(6.6, 1.7 + yLift, 0.35, 0, 0.42, "basketball");
          eng.flushT();
          eng.composite();
          const p = eng.proj(6.0, 4.1, 0);
          if (p) {
            eng.pill(p[0], p[1], lifted ? "LEVANTOU PIVÔ ANTES DO DRIBLE · ANDADA!" : "PÉ DE PIVÔ FIXO", {
              sz: 19,
              bg: lifted ? "#ff2e4d" : "#ffd21f",
              fg: lifted ? "#fff" : "#111",
              icon: lifted ? "x" : undefined,
            });
          }
          eng.endFrame(t, "Para driblar, a bola deve sair da mão *antes* de levantar o *pé de pivô*!");
          return;
        }

        const isTravel = variantId === "travel-3";
        const k = clamp(t / 4.8);
        const px = lerp(3.5, 11.2, k);
        const jump = !isTravel && t > 3.6 && t < 4.8 ? Math.sin(((t - 3.6) / 1.2) * Math.PI) * 1.1 : 0;

        // Marcadores de passos no chão
        const marks = isTravel
          ? [
              { t: 1.2, x: 5.5, label: "1º PASSO", col: green },
              { t: 2.3, x: 7.4, label: "2º PASSO", col: green },
              { t: 3.4, x: 9.3, label: "3º PASSO!", col: red },
            ]
          : [
              { t: 1.2, x: 5.5, label: "PASSO 0", col: cyan },
              { t: 2.3, x: 7.4, label: "PASSO 1", col: green },
              { t: 3.4, x: 9.3, label: "PASSO 2", col: green },
            ];

        for (const m of marks) {
          if (t >= m.t) {
            eng.zoneHighlight(m.x, 0, 0.9, 0.9, m.col, 0.48);
          }
        }

        const viol = isTravel && t >= 3.4;
        eng.player({
          x: px,
          z: 0,
          y: jump,
          yaw: Math.PI / 2,
          team: "B1",
          skin: 1,
          sc: 1.25,
          sw: Math.sin(t * 8) * 0.7,
          armR: !isTravel && t > 3.6 ? Math.PI * 0.88 : 0.25,
          ring: [viol ? red : green, 0.9],
        });
        eng.player({ x: 13.5, z: 4.8, yaw: -Math.PI * 0.75, team: "REF", mouth: viol ? 1 : 0, armR: viol ? Math.PI * 0.8 : 0.1 });

        let bx = px + 0.65,
          by = 1.65 + jump,
          bz = 0.2;
        if (!isTravel && t > 4.2) {
          const sk = clamp((t - 4.2) / 0.8);
          bx = lerp(px + 0.65, 12.42, sk);
          by = lerp(2.7, 3.05, sk) + 0.8 * 4 * sk * (1 - sk);
        }
        eng.ballDraw(bx, by, bz, t * 8, 0.42, "basketball");
        eng.flushT();
        eng.composite();

        for (const m of marks) {
          if (t >= m.t) {
            const pm = eng.proj(m.x, 0.6, 0);
            if (pm) {
              eng.pill(pm[0], pm[1] + 24, m.label, {
                sz: 17,
                bg: m.col === red ? "#ff2e4d" : m.col === cyan ? "#19d3ff" : "#fff",
                fg: m.col === red ? "#fff" : "#111",
                icon: m.col === red ? "x" : "ok",
              });
            }
          }
        }
        eng.endFrame(
          t,
          isTravel
            ? "Deu *3 passos completos* com a bola controlada: *violação de andada*!"
            : "*Passo Zero* no controle em movimento + *Passo 1* + *Passo 2*: bandeja *100% legal*!"
        );
      },
    },

    {
      id: "bb-24s",
      sport: "basketball",
      sportLabel: "Basquete",
      law: "Regra 29 · FIBA",
      title: "Relógio de 24 Segundos",
      subtitle: "Posse máxima, reset de 14s no aro e bola solta antes do zero",
      duration: 7.0,
      checkpoints: [
        { t: 1.5, label: "Contagem Regressiva" },
        { t: 3.5, label: "Arremesso / Aro" },
        { t: 5.5, label: "Decisão do Relógio" },
      ],
      cameras: [
        { id: "court", label: "Meia Quadra + Tabela", cam: [-2, 9.5, 11, 11, 2.6, 0, 48] },
        { id: "rim", label: "Zoom no Aro e Relógio", cam: [6, 5.5, 5.5, 12.6, 3.5, 0, 42] },
      ],
      variants: [
        {
          id: "expired",
          label: "Estouro dos 24s (Violação)",
          badge: "00 · VIOLAÇÃO",
          badgeType: "x",
          desc: "O cronômetro de 24 segundos chega a zero antes que a bola deixe a mão do arremessador (ou sem tocar no aro).",
        },
        {
          id: "reset14",
          label: "Bateu no Aro (Reset 14s)",
          badge: "RESET 14s",
          badgeType: "ok",
          desc: "Após o arremesso tocar no aro, se o mesmo time pega o rebote ofensivo, o relógio reinicia para 14 segundos (não 24!).",
        },
        {
          id: "buzzer",
          label: "Soltou Antes do Zero (Vale)",
          badge: "CESTA VÁLIDA",
          badgeType: "ok",
          desc: "Se a bola sai da mão do arremessador com 0.3s no relógio e entra depois do sinal soar, a cesta é totalmente válida!",
        },
      ],
      keyPoints: [
        "Cada posse tem 24 segundos para finalizar tocando no aro.",
        "Rebote ofensivo após toque no aro dá 14 segundos adicionais (regra FIBA/NBA).",
        "O que importa é quando a bola sai da mão do jogador, não quando cai na cesta.",
      ],
      commonMistake:
        "Pensar que bater na tabela (sem tocar no aro) reinicia o relógio. Só o contato com o ARO reinicia a posse para 14s!",
      quiz: {
        question:
          "Faltando 3 segundos no relógio de posse, o atacante arremessa, a bola bate só na tabela (sem tocar no aro) e volta para o mesmo time. O relógio reinicia?",
        options: [
          "Sim, reinicia para 24 segundos",
          "Sim, reinicia para 14 segundos",
          "Não! Tocar só na tabela não reseta o relógio",
        ],
        correct: 2,
        explanation:
          "Exato! O relógio só reinicia para 14s quando a bola toca no ARO (ou entra na cesta). Tabela apenas não reseta.",
      },
      render(eng, t, variantId, cam) {
        const { hx, lerp, clamp } = U();
        const red = hx("#ff2e4d"),
          green = hx("#22c55e");
        const baseCam = cam || [-2, 9.5, 11, 11, 2.6, 0, 48];
        eng.beginFrame(t, variantId === "buzzer" && t > 4.8 ? 1.0 : 0.3, baseCam, "basketball");

        let clockSec = Math.max(0, 4.0 - t);
        if (variantId === "reset14" && t > 3.8) clockSec = 14.0 - (t - 3.8);

        // Jogador arremessador em x=6.2
        const shootT = 2.6;
        const shot = t > shootT;
        eng.player({
          x: 6.2,
          z: 1.5,
          yaw: Math.PI * 0.45,
          team: "B1",
          skin: 1,
          sc: 1.25,
          y: shot && t < 3.4 ? Math.sin(((t - shootT) / 0.8) * Math.PI) * 0.75 : 0,
          armL: shot && t < 3.6 ? Math.PI * 0.85 : 0.2,
          armR: shot && t < 3.6 ? Math.PI * 0.85 : 0.2,
        });
        eng.player({ x: 8.5, z: -1.5, yaw: -Math.PI * 0.5, team: "B2", skin: 3, sc: 1.25 });
        if (variantId === "reset14") {
          eng.player({ x: 10.6, z: -1.2, yaw: Math.PI * 0.4, team: "B1", skin: 2, sc: 1.28, ring: [green, 0.9] });
        }

        // Bola
        let bx = 6.7,
          by = 1.6,
          bz = 1.5;
        if (variantId === "expired") {
          // Hesitou e só arremessou depois do zero (t=4.4)
          if (t > 4.4) {
            const k = clamp((t - 4.4) / 1.1);
            bx = lerp(6.7, 12.42, k);
            bz = lerp(1.5, 0, k);
            by = 2.5 + 2.4 * 4 * k * (1 - k);
          }
        } else if (variantId === "reset14") {
          if (t > shootT && t <= 3.8) {
            const k = clamp((t - shootT) / 1.2);
            bx = lerp(6.7, 12.42, k);
            bz = lerp(1.5, 0, k);
            by = 2.5 + 2.6 * 4 * k * (1 - k) + k * 0.5;
          } else if (t > 3.8) {
            const k = clamp((t - 3.8) / 1.0);
            bx = lerp(12.42, 10.8, k);
            bz = lerp(0, -1.2, k);
            by = lerp(3.1, 1.8, k);
          }
        } else if (variantId === "buzzer") {
          // Solta aos 3.5s (relógio = 0.5s) e cai na cesta aos 4.8s (relógio = 0.0)
          if (t > 3.5 && t <= 4.8) {
            const k = clamp((t - 3.5) / 1.3);
            bx = lerp(6.7, 12.42, k);
            bz = lerp(1.5, 0, k);
            by = 2.6 + 2.8 * 4 * k * (1 - k) + k * 0.4;
          } else if (t > 4.8) {
            const k = clamp((t - 4.8) / 0.6);
            bx = 12.42;
            bz = 0;
            by = lerp(3.05, 0.45, k);
          }
        }
        eng.ballDraw(bx, by, bz, t * 12, 0.42, "basketball");
        eng.flushT();
        eng.composite();

        // Shot clock 2D badge projetado acima da tabela!
        const pClk = eng.proj(13.15, 4.9, 0);
        if (pClk) {
          const isZero = clockSec <= 0.05;
          const label = variantId === "reset14" && t > 3.8 ? `RESET: ${clockSec.toFixed(1)}s` : `24s: ${clockSec.toFixed(1)}s`;
          eng.pill(pClk[0], pClk[1], label, {
            sz: 23,
            bg: isZero && variantId === "expired" ? "#ff2e4d" : variantId === "reset14" && t > 3.8 ? "#16a34a" : "#111827",
            fg: "#ffd21f",
          });
        }

        if (variantId === "expired" && clockSec <= 0.05) {
          eng.bigText("ESTOUROU 24s!", eng.W / 2, eng.H * 0.22, 46, { fg: "#ff2e4d" });
        } else if (variantId === "buzzer" && t > 4.8) {
          eng.bigText("VALEU!", eng.W / 2, eng.H * 0.22, 54, { fg: "#22c55e" });
        }

        eng.endFrame(
          t,
          variantId === "expired"
            ? "Soltou a bola *depois* do relógio zerar: *violação de 24 segundos*!"
            : variantId === "reset14"
            ? "Bola *tocou no aro* + rebote ofensivo: relógio reinicia para *14 segundos*!"
            : "Soltou da mão *antes do zero*: mesmo caindo depois, a *cesta vale*!"
        );
      },
    },

    {
      id: "bb-goaltending",
      sport: "basketball",
      sportLabel: "Basquete",
      law: "Regra 31 · FIBA",
      title: "Goaltending (Interferência)",
      subtitle: "Diferença entre toco legal na subida e falta na descida",
      duration: 6.5,
      checkpoints: [
        { t: 1.4, label: "Subida" },
        { t: 2.3, label: "Ponto Mais Alto" },
        { t: 3.1, label: "Descida / Aro" },
      ],
      cameras: [
        { id: "side", label: "Perfil da Parábola", cam: [9.0, 4.2, 8.5, 9.5, 3.2, 0, 44] },
        { id: "rim", label: "Frente ao Aro", cam: [6.5, 4.8, 3.5, 12.4, 3.2, 0, 44] },
      ],
      variants: [
        {
          id: "legal-block",
          label: "Toco na Subida (Legal)",
          badge: "TOCO LEGAL",
          badgeType: "ok",
          desc: "Enquanto a bola está em trajetória ascendente em direção ao aro, o defensor pode dar toco limpo!",
        },
        {
          id: "goaltending",
          label: "Toco na Descida (Falta)",
          badge: "GOALTENDING",
          badgeType: "x",
          desc: "Depois que a bola atinge o ponto mais alto e começa a descer rumo ao aro, tocar nela é Goaltending: os pontos são validados!",
        },
        {
          id: "cylinder",
          label: "Mexeu no Aro/Tabela",
          badge: "INTERFERÊNCIA",
          badgeType: "x",
          desc: "Bater na tabela ou puxar o aro enquanto a bola está sobre o cilindro imaginário valida a cesta automaticamente.",
        },
      ],
      keyPoints: [
        "Na subida da bola: toco limpo é 100% permitido.",
        "Na descida após o ápice da parábola: é Goaltending — cesta validada para o ataque!",
        "Se o atacante toca na bola dentro do cilindro do aro, a cesta é anulada (Basket Interference).",
      ],
      commonMistake:
        "Confundir a bola caindo livremente com 'bola longe do aro'. Se está descendo com chance de entrar (e não bateu ainda no aro), é Goaltending.",
      quiz: {
        question:
          "Após um arremesso de 3 pontos, a bola atinge o ponto mais alto, começa a descer e o pivô adversário dá um tapa nela antes do aro. O que ocorre?",
        options: [
          "Toco normal, segue o jogo",
          "Goaltending — são validados 3 pontos para o ataque",
          "Falta técnica contra o defensor e posse mantida",
        ],
        correct: 1,
        explanation:
          "Exato! Como o arremesso era de 3 pontos e houve Goaltending na trajetória descendente, a equipe atacante ganha os 3 pontos.",
      },
      render(eng, t, variantId, cam) {
        const { hx, lerp, clamp } = U();
        const green = hx("#22c55e"),
          red = hx("#ff2e4d"),
          cyan = hx("#19d3ff");
        const baseCam = cam || [9.0, 4.2, 8.5, 9.5, 3.2, 0, 44];
        eng.beginFrame(t, 0.3, baseCam, "basketball");

        const p0 = [6.4, 2.3, 0],
          p1 = [12.42, 3.05, 0],
          peak = 3.2;
        const kHit = variantId === "legal-block" ? 0.34 : variantId === "goaltending" ? 0.72 : 0.96;
        const dur = 2.6;
        const shotT = 0.8;
        const kRaw = clamp((t - shotT) / dur);

        // Trajetória de pontos para aprendizado visual!
        const upPts = arcPts(p0, [9.41, 2.67 + peak, 0], 0.8, 6);
        const downPts = arcPts([9.41, 2.67 + peak, 0], p1, 0.8, 6);
        eng.arcTrail(upPts, cyan, 0.12);
        eng.arcTrail(downPts, red, 0.12);

        // Arremessador
        eng.player({ x: 6.0, z: 0, yaw: Math.PI / 2, team: "B1", skin: 1, sc: 1.25, armR: Math.PI * 0.75 });

        // Defensor saltando no ponto exato
        const defX = variantId === "legal-block" ? 8.6 : variantId === "goaltending" ? 10.9 : 12.1;
        const hitTime = shotT + kHit * dur;
        const jump = Math.max(0, Math.sin(clamp((t - (hitTime - 0.5)) / 1.0) * Math.PI)) * 1.45;
        eng.player({
          x: defX,
          z: 0.4,
          y: jump,
          yaw: -Math.PI / 2,
          team: "B2",
          skin: 3,
          sc: 1.3,
          armL: Math.PI * 0.9,
          armR: Math.PI * 0.9,
          ring: [variantId === "legal-block" ? green : red, 0.9],
        });

        let k = Math.min(kRaw, kHit);
        let bx = lerp(p0[0], p1[0], k),
          by = lerp(p0[1], p1[1], k) + peak * 4 * k * (1 - k),
          bz = 0;
        if (kRaw > kHit) {
          const d = clamp((t - hitTime) / 1.0);
          bx = lerp(bx, bx - 2.2, d);
          by = Math.max(0.42, by - 4.0 * d * d);
          bz = lerp(0, 2.4, d);
        }
        eng.ballDraw(bx, by, bz, t * 10, 0.42, "basketball");
        eng.flushT();
        eng.composite();

        const pDef = eng.proj(defX, 4.3 + jump, 0.4);
        if (pDef && t > hitTime - 0.1) {
          eng.pill(
            pDef[0],
            pDef[1],
            variantId === "legal-block"
              ? "NA SUBIDA · TOCO LEGAL!"
              : variantId === "goaltending"
              ? "NA DESCIDA · GOALTENDING!"
              : "BATEU NO ARO · CESTA VÁLIDA!",
            {
              sz: 20,
              bg: variantId === "legal-block" ? "#fff" : "#ff2e4d",
              fg: variantId === "legal-block" ? "#111" : "#fff",
              icon: variantId === "legal-block" ? "ok" : "x",
            }
          );
        }
        eng.endFrame(
          t,
          variantId === "legal-block"
            ? "Bola na *trajetória ascendente*: toco *100% permitido*!"
            : "Bola *descendo* rumo ao aro (ou toque na tabela/aro): *cesta validada*!"
        );
      },
    },

    // =========================================================================
    // VÔLEI
    // =========================================================================
    {
      id: "vb-rede",
      sport: "volleyball",
      sportLabel: "Vôlei",
      law: "Regra 11 · FIVB",
      title: "Toque na Rede e Invasão",
      subtitle: "Fita superior, antena e invasão por baixo na linha central",
      duration: 6.5,
      checkpoints: [
        { t: 1.2, label: "Salto / Aproximação" },
        { t: 2.5, label: "Contato / Linha" },
      ],
      cameras: [
        { id: "net", label: "Lateral da Rede", cam: [0.5, 4.2, 8.5, 0, 1.8, 0, 44] },
        { id: "floor", label: "Zoom na Linha Central", cam: [-3.5, 3.2, 6.2, 0, 0.6, 0, 42] },
        { id: "ref", label: "Visão do Árbitro", cam: [0.2, 4.8, -8.5, 0, 1.6, 0, 48] },
      ],
      variants: [
        {
          id: "net-touch",
          label: "Toque na Rede / Antena (Falta)",
          badge: "FALTA NA REDE",
          badgeType: "x",
          desc: "Tocar na rede entre as antenas (ou nas próprias antenas) durante a ação de jogar a bola é falta imediata.",
        },
        {
          id: "under-foul",
          label: "Invasão Total por Baixo (Falta)",
          badge: "INVASÃO",
          badgeType: "x",
          desc: "Passar o(s) pé(s) completamente para o lado adversário além da linha central (ou atrapalhar a jogada) é falta.",
        },
        {
          id: "line-legal",
          label: "Pé na Linha Central (Legal)",
          badge: "LANCE LEGAL",
          badgeType: "ok",
          desc: "É permitido tocar a quadra adversária com o pé, desde que alguma parte do pé permaneça sobre a linha central e não atrapalhe o oponente.",
        },
      ],
      keyPoints: [
        "Desde a atualização da FIVB, qualquer toque na rede entre as antenas durante a ação de jogar a bola é falta.",
        "Na linha central, um pé pode cruzar parcialmente desde que parte dele toque a projeção da linha central.",
        "Tocar o lado adversário com a mão sem atrapalhar é permitido se for após o ataque, mas jamais passar o corpo todo.",
      ],
      commonMistake:
        "Achar que 'encostar na linha central' já é invasão. A linha central pertence a ambos os lados — só é falta quando o pé inteiro cruza completamente!",
      quiz: {
        question:
          "Após aterrissar do bloqueio, o pé direito do central fica metade na quadra adversária e o calcanhar sobre a linha central, sem encostar no oponente. É falta?",
        options: [
          "Sim, qualquer parte do pé do outro lado é invasão",
          "Não! Como parte do pé permanece sobre a linha central e não atrapalhou, é legal",
          "Sim, dá cartão amarelo automático",
        ],
        correct: 1,
        explanation:
          "Correto! Pela Regra 11.2, penetrar na quadra adversária com o(s) pé(s) é permitido desde que parte do pé permaneça sobre ou em contato com a linha central.",
      },
      render(eng, t, variantId, cam) {
        const { hx, lerp, clamp } = U();
        const red = hx("#ff2e4d"),
          green = hx("#22c55e");
        const baseCam = cam || [0.5, 4.2, 8.5, 0, 1.8, 0, 44];
        eng.beginFrame(t, 0.3, baseCam, "volleyball");

        if (variantId === "net-touch") {
          const hitT = 2.2;
          const jump = Math.max(0, Math.sin(clamp((t - 1.0) / 2.4) * Math.PI)) * 1.4;
          const touched = t > hitT;
          // Atacante salta muito perto da rede (x = -0.45)
          eng.player({
            x: -0.55,
            z: 0,
            y: jump,
            yaw: Math.PI / 2,
            team: "V1",
            skin: 1,
            armR: Math.PI * 0.85,
            armL: Math.PI * 0.65,
            tg: touched ? { arms: [red, 0.7] } : undefined,
            ring: [touched ? red : hx("#ffd21f"), 0.9],
          });
          eng.player({ x: 0.9, z: 0.4, y: jump * 0.8, yaw: -Math.PI / 2, team: "V2", skin: 3, armL: Math.PI * 0.9, armR: Math.PI * 0.9 });
          if (touched) eng.wall(0, -4.5, 4.5, 2.5, red, 1, 0.28);
          eng.ballDraw(-0.2, 2.9 + jump * 0.5, 0, t * 10, 0.34, "volleyball");
          eng.flushT();
          eng.composite();
          const p = eng.proj(-0.55, 3.8 + jump, 0);
          if (p && touched) eng.pill(p[0], p[1], "TOCOU NA REDE · FALTA!", { sz: 20, bg: "#ff2e4d", fg: "#fff", icon: "x" });
          eng.endFrame(t, "Tocar na *rede* ou na *antena* durante a jogada: *ponto do adversário*!");
          return;
        }

        const isFoul = variantId === "under-foul";
        const cross = clamp((t - 1.2) / 1.4);
        const px = isFoul ? lerp(-1.2, 0.75, cross) : lerp(-1.2, 0.18, cross);
        eng.zoneHighlight(0, 0, 0.4, 9.0, isFoul ? red : green, 0.35);

        eng.player({
          x: px,
          z: 0,
          yaw: Math.PI / 2,
          team: "V1",
          skin: 2,
          tg: t > 2.2 ? { feet: [isFoul ? red : green, 0.7] } : undefined,
          ring: [isFoul ? red : green, 0.95],
        });
        eng.player({ x: 2.2, z: 0.8, yaw: -Math.PI / 2, team: "V2", skin: 0 });
        eng.ballDraw(1.5, 2.4 + Math.sin(t * 3) * 0.3, 0, t * 6, 0.34, "volleyball");
        eng.flushT();
        eng.composite();

        const p = eng.proj(px, 3.8, 0);
        if (p && t > 2.0) {
          eng.pill(p[0], p[1], isFoul ? "CRUZOU TOTALMENTE · INVASÃO!" : "PÉ NA LINHA CENTRAL · LEGAL!", {
            sz: 19,
            bg: isFoul ? "#ff2e4d" : "#fff",
            fg: isFoul ? "#fff" : "#111",
            icon: isFoul ? "x" : "ok",
          });
        }
        eng.endFrame(
          t,
          isFoul
            ? "Pé passou *totalmente além da linha central*: falta de *invasão*!"
            : "Parte do pé *toca a linha central* sem atrapalhar: *lance 100% legal*!"
        );
      },
    },

    {
      id: "vb-rodizio",
      sport: "volleyball",
      sportLabel: "Vôlei",
      law: "Regra 7 & 13 · FIVB",
      title: "Rodízio, Posições e Linha de 3m",
      subtitle: "Alinhamento obrigatório no saque e ataque dos zagueiros",
      duration: 7.0,
      checkpoints: [
        { t: 1.5, label: "Ordem no Saque" },
        { t: 4.0, label: "Ataque do Fundo" },
      ],
      cameras: [
        { id: "high", label: "Visão Tática (Zonas 1-6)", cam: [-12, 13, 0.2, -2, 0.5, 0, 48] },
        { id: "3m", label: "Linha dos 3 Metros", cam: [-3, 4.5, 8.5, -3, 1.5, 0, 44] },
      ],
      variants: [
        {
          id: "valid-rot",
          label: "Rodízio Correto (Legal)",
          badge: "ALINHADO",
          badgeType: "ok",
          desc: "No instante do saque, cada jogador da frente (4-3-2) deve estar à frente de seu correspondente do fundo (5-6-1) e manter ordem lateral.",
        },
        {
          id: "pos-fault",
          label: "Falta de Posição (Cruzamento)",
          badge: "FALTA POSIÇÃO",
          badgeType: "x",
          desc: "Se no momento do saque um zagueiro (ex: Pos 1) fica à frente do atacante correspondente (Pos 2), é falta de rodízio!",
        },
        {
          id: "backrow-3m",
          label: "Ataque da Linha de 3m",
          badge: "ATAQUE FUNDO",
          badgeType: "ok",
          desc: "Um jogador de fundo (1, 5 ou 6) pode atacar forte desde que SALTE ATRÁS da linha de 3 metros (sem pisar nela!).",
        },
      ],
      keyPoints: [
        "Ordem só é verificada no momento exato do golpe do saque — depois todos podem trocar para suas funções!",
        "Cada jogador é comparado apenas com seus vizinhos adjacentes (frente/trás e esquerda/direita).",
        "Zagueiro pode cair dentro da zona de 3m após atacar, desde que o impulso do salto tenha sido atrás da linha.",
      ],
      commonMistake:
        "Achar que os jogadores precisam ficar presos nas suas posições durante o rali todo. Depois que o sacador bate na bola, todos podem correr para suas posições táticas!",
      quiz: {
        question:
          "Um zagueiro (Posição 6) salta claramente atrás da linha de 3m, corta a bola acima da borda da rede e cai com os pés dentro da zona de ataque. O ataque vale?",
        options: [
          "Não, porque ele caiu dentro da zona de 3m",
          "Sim! O que vale é onde ele decolou (antes da linha de 3m)",
          "Só vale se for de toque",
        ],
        correct: 1,
        explanation:
          "Exato! O que determina a legalidade do ataque do fundo é o ponto de impulsão (decolagem), não onde ele aterrissa depois do salto.",
      },
      render(eng, t, variantId, cam) {
        const { hx, lerp, clamp } = U();
        const green = hx("#22c55e"),
          red = hx("#ff2e4d"),
          cyan = hx("#19d3ff");

        if (variantId === "backrow-3m") {
          const attackCam = cam || [-3, 4.5, 8.5, -3, 1.5, 0, 44];
          eng.beginFrame(t, 0.4, attackCam, "volleyball");
          eng.wall(-3, -4.5, 4.5, 2.2, cyan, 1, 0.25);

          const k = clamp((t - 1.0) / 1.8);
          const jump = Math.max(0, Math.sin(clamp((t - 2.2) / 1.4) * Math.PI)) * 1.45;
          const ax = lerp(-6.2, -3.55, k) + (t > 2.2 ? clamp((t - 2.2) / 1.4) * 1.5 : 0);
          eng.zoneHighlight(-3.55, 0, 0.9, 0.9, green, 0.45);
          eng.player({
            x: ax,
            z: 0,
            y: jump,
            yaw: Math.PI / 2,
            team: "V1",
            skin: 1,
            armR: t > 2.6 ? Math.PI * 0.85 : 0.3,
            ring: [green, 0.9],
          });

          const bx = t < 2.8 ? lerp(-1.5, -3.1, clamp(t / 2.8)) : lerp(-3.1, 4.5, clamp((t - 2.8) / 1.2));
          const by = t < 2.8 ? 3.2 : 3.2 - clamp((t - 2.8) / 1.2) * 2.7;
          eng.ballDraw(bx, by, 0, t * 12, 0.34, "volleyball");
          eng.flushT();
          eng.composite();

          const pLine = eng.proj(-3.0, 2.5, -3.2);
          if (pLine) eng.pill(pLine[0], pLine[1], "LINHA DOS 3m", { sz: 18, bg: "#19d3ff" });
          const pA = eng.proj(ax, 3.8 + jump, 0);
          if (pA && t > 2.2) eng.pill(pA[0], pA[1], "IMPULSO ATRÁS DOS 3m · VALE!", { sz: 19, bg: "#fff", icon: "ok" });
          eng.endFrame(t, "Zagueiro saltou *atrás da linha de 3m*: ataque válido mesmo *caindo na frente*!");
          return;
        }

        const baseCam = cam || [-12, 13, 0.2, -2, 0.5, 0, 48];
        eng.beginFrame(t, 0.3, baseCam, "volleyball");

        const isFault = variantId === "pos-fault";
        // Posições da quadra esquerda (x: -9..0, z: -4.5..4.5)
        // P4 (frente esq): (-1.6, -2.8), P3 (meio frente): (-1.6, 0), P2 (frente dir): (-1.6, 2.8)
        // P5 (fundo esq): (-6.2, -2.8), P6 (fundo meio): (-6.2, 0), P1 (fundo dir): (-6.2, 2.8)
        const p2x = isFault ? -3.8 : -1.6;
        const p1x = isFault ? -2.2 : -6.2; // P1 invadiu à frente de P2!

        const players = [
          { id: "P4", x: -1.6, z: -2.8, ok: true },
          { id: "P3", x: -1.6, z: 0, ok: true },
          { id: "P2", x: p2x, z: 2.8, ok: !isFault },
          { id: "P5", x: -6.2, z: -2.8, ok: true },
          { id: "P6", x: -6.2, z: 0, ok: true },
          { id: "P1", x: p1x, z: 2.8, ok: !isFault },
        ];

        for (const pl of players) {
          eng.player({
            x: pl.x,
            z: pl.z,
            yaw: Math.PI / 2,
            team: pl.id === "P6" ? "LIB" : "V1",
            skin: 1,
            ring: [pl.ok ? green : red, 0.85],
          });
        }
        // Sacador adversário do lado direito (x=9.5)
        eng.player({ x: 9.5, z: 2.5, yaw: -Math.PI / 2, team: "V2", skin: 3 });
        eng.ballDraw(8.9, 1.8, 2.5, 0, 0.34, "volleyball");

        if (isFault) {
          eng.zoneHighlight((p1x + p2x) / 2, 2.8, 2.4, 1.4, red, 0.42);
        }
        eng.flushT();
        eng.composite();

        for (const pl of players) {
          const pp = eng.proj(pl.x, 3.8, pl.z);
          if (pp) {
            eng.pill(pp[0], pp[1], pl.id, {
              sz: 17,
              bg: pl.ok ? "#fff" : "#ff2e4d",
              fg: pl.ok ? "#111" : "#fff",
            });
          }
        }
        eng.endFrame(
          t,
          isFault
            ? "*Posição 1 (fundo)* está à frente da *Posição 2 (frente)* no saque: *falta de rodízio*!"
            : "Ordem *4-3-2* à frente de *5-6-1* no instante do saque: *alinhamento correto*!"
        );
      },
    },

    {
      id: "vb-toques",
      sport: "volleyball",
      sportLabel: "Vôlei",
      law: "Regra 9 · FIVB",
      title: "3 Toques, Dois Toques e Bloqueio",
      subtitle: "Por que o bloqueio NÃO entra na conta dos 3 toques",
      duration: 7.5,
      checkpoints: [
        { t: 1.4, label: "Bloqueio / 1º Toque" },
        { t: 3.2, label: "Levantamento" },
        { t: 5.0, label: "Ataque Final" },
      ],
      cameras: [
        { id: "court", label: "Visão Completa", cam: [-4, 8.5, 11, -2.5, 1.5, 0, 48] },
        { id: "net", label: "Perto da Rede", cam: [-1, 5.2, 8.2, -1.5, 2.0, 0, 46] },
      ],
      variants: [
        {
          id: "block-extra",
          label: "Bloqueio + 3 Toques (Legal)",
          badge: "0 + 3 TOQUES",
          badgeType: "ok",
          desc: "A bola toca no bloqueio e cai no próprio lado. O bloqueio NÃO conta como toque: a equipe ainda tem 3 toques livres!",
        },
        {
          id: "double-hit",
          label: "Dois Toques Seguidos (Falta)",
          badge: "2 TOQUES · FALTA",
          badgeType: "x",
          desc: "O mesmo jogador toca a bola duas vezes consecutivas (exceto no bloqueio ou em defesa única de primeiro toque).",
        },
        {
          id: "three-touches",
          label: "Sequência Padrão (1-2-3)",
          badge: "3 TOQUES · LEGAL",
          badgeType: "ok",
          desc: "Recepção (1), Levantamento (2) e Ataque (3). Passar de 3 toques (4º toque) é falta.",
        },
      ],
      keyPoints: [
        "O toque de bloqueio NÃO conta como toque da equipe (nem impede o bloqueador de tocar na bola logo em seguida!).",
        "No 1º toque da equipe (recepção/defesa), contatos sucessivos numa única ação são permitidos pela regra!",
        "No 2º toque (levantamento de toque), dois contatos separados ou giro excessivo costumam ser marcados como 'Dois Toques'.",
      ],
      commonMistake:
        "Gritar '4 toques!' quando a bola bate no bloqueio antes da defesa-levantamento-ataque. O bloqueio é toque ZERO!",
      quiz: {
        question:
          "A bola bate no bloqueio de João e cai perto dele mesmo. João então dá um toque para o levantador, que levanta para o ponta cortar. Quantos toques a equipe deu?",
        options: [
          "4 toques (falta!)",
          "3 toques válidos (bloqueio é toque zero e João pode pegar a própria bola)",
          "Dois toques de João (falta!)",
        ],
        correct: 1,
        explanation:
          "Correto! O bloqueio não conta como toque da equipe e o próprio bloqueador pode fazer o 1º toque seguinte.",
      },
      render(eng, t, variantId, cam) {
        const { hx, lerp, clamp } = U();
        const green = hx("#22c55e"),
          red = hx("#ff2e4d"),
          cyan = hx("#19d3ff");
        const baseCam = cam || [-4, 8.5, 11, -2.5, 1.5, 0, 48];
        eng.beginFrame(t, 0.3, baseCam, "volleyball");

        // Bloqueador (-0.8, -1.5), Líbero/Defensor (-5.5, 1.5), Levantador (-1.8, 1.0), Atacante (-2.5, -2.8)
        eng.player({
          x: -0.9,
          z: -1.2,
          y: variantId === "block-extra" && t < 2.0 ? Math.sin(clamp(t / 1.8) * Math.PI) * 1.1 : 0,
          yaw: Math.PI / 2,
          team: "V1",
          skin: 1,
          armL: variantId === "block-extra" && t < 2.0 ? Math.PI * 0.9 : 0.2,
          armR: variantId === "block-extra" && t < 2.0 ? Math.PI * 0.9 : 0.2,
          ring: variantId === "block-extra" ? [cyan, 0.9] : undefined,
        });
        eng.player({ x: -5.5, z: 1.5, yaw: Math.PI * 0.4, team: "LIB", skin: 2 });
        eng.player({
          x: -1.8,
          z: 1.2,
          yaw: Math.PI * 0.1,
          team: "V1",
          skin: 0,
          armL: t > 3.0 && t < 4.5 ? Math.PI * 0.75 : 0.2,
          armR: t > 3.0 && t < 4.5 ? Math.PI * 0.75 : 0.2,
          ring: variantId === "double-hit" && t > 3.8 ? [red, 0.95] : undefined,
        });
        eng.player({
          x: -2.4,
          z: -2.8,
          y: t > 5.0 && t < 6.4 ? Math.sin(clamp((t - 5.0) / 1.2) * Math.PI) * 1.1 : 0,
          yaw: Math.PI / 2,
          team: "V1",
          skin: 3,
          armR: t > 5.4 ? Math.PI * 0.85 : 0.2,
        });

        let bx = 2.0,
          by = 2.6,
          bz = -1.2;
        let badge = "";
        if (variantId === "block-extra") {
          if (t < 1.3) {
            const k = clamp(t / 1.3);
            bx = lerp(4.0, -0.8, k);
            by = lerp(2.8, 3.0, k);
            bz = -1.2;
          } else if (t < 2.8) {
            const k = clamp((t - 1.3) / 1.5);
            bx = lerp(-0.8, -5.5, k);
            by = lerp(3.0, 1.3, k) + 1.4 * 4 * k * (1 - k);
            bz = lerp(-1.2, 1.5, k);
            badge = "BLOQUEIO = 0 TOQUES";
          } else if (t < 4.2) {
            const k = clamp((t - 2.8) / 1.4);
            bx = lerp(-5.5, -1.8, k);
            by = lerp(1.3, 2.7, k) + 1.5 * 4 * k * (1 - k);
            bz = lerp(1.5, 1.2, k);
            badge = "1º TOQUE (DEFESA)";
          } else if (t < 5.6) {
            const k = clamp((t - 4.2) / 1.4);
            bx = lerp(-1.8, -2.4, k);
            by = lerp(2.7, 3.2, k) + 1.1 * 4 * k * (1 - k);
            bz = lerp(1.2, -2.8, k);
            badge = "2º TOQUE (LEVANTAMENTO)";
          } else {
            const k = clamp((t - 5.6) / 1.4);
            bx = lerp(-2.4, 5.5, k);
            by = lerp(3.2, 0.5, k);
            bz = lerp(-2.8, 0, k);
            badge = "3º TOQUE (ATAQUE!)";
          }
        } else if (variantId === "double-hit") {
          if (t < 2.2) {
            const k = clamp(t / 2.2);
            bx = lerp(4.5, -5.5, k);
            by = 1.3 + 2.2 * 4 * k * (1 - k);
            bz = lerp(0, 1.5, k);
            badge = "1º TOQUE";
          } else if (t < 3.6) {
            const k = clamp((t - 2.2) / 1.4);
            bx = lerp(-5.5, -1.8, k);
            by = lerp(1.3, 2.8, k) + 1.4 * 4 * k * (1 - k);
            bz = lerp(1.5, 1.2, k);
            badge = "LEVANTADOR";
          } else {
            const k = clamp((t - 3.6) / 1.2);
            bx = -1.8;
            by = 2.8 + Math.abs(Math.sin(k * Math.PI * 2)) * 0.7;
            bz = 1.2;
            badge = "DOIS TOQUES SEGUIDOS · FALTA!";
          }
        } else {
          if (t < 2.2) {
            const k = clamp(t / 2.2);
            bx = lerp(5.0, -5.5, k);
            by = 1.3 + 2.4 * 4 * k * (1 - k);
            bz = lerp(0, 1.5, k);
            badge = "1º TOQUE";
          } else if (t < 4.2) {
            const k = clamp((t - 2.2) / 2.0);
            bx = lerp(-5.5, -1.8, k);
            by = lerp(1.3, 2.8, k) + 1.6 * 4 * k * (1 - k);
            bz = lerp(1.5, 1.2, k);
            badge = "2º TOQUE";
          } else {
            const k = clamp((t - 4.2) / 1.8);
            bx = lerp(-1.8, -2.4, clamp(k * 1.4));
            by = lerp(2.8, 3.2, k);
            bz = lerp(1.2, -2.8, clamp(k * 1.4));
            badge = "3º TOQUE · ATAQUE!";
          }
        }

        eng.ballDraw(bx, by, bz, t * 10, 0.34, "volleyball");
        eng.flushT();
        eng.composite();

        const pB = eng.proj(bx, by + 1.2, bz);
        if (pB && badge) {
          const isBad = variantId === "double-hit" && t >= 3.6;
          eng.pill(pB[0], pB[1], badge, {
            sz: 19,
            bg: isBad ? "#ff2e4d" : "#ffd21f",
            fg: isBad ? "#fff" : "#111",
            icon: isBad ? "x" : "ok",
          });
        }
        eng.endFrame(
          t,
          variantId === "block-extra"
            ? "O *bloqueio* é toque zero: a equipe ainda tem os *3 toques completos*!"
            : variantId === "double-hit"
            ? "Mesmo jogador tocou *duas vezes seguidas* (no 2º toque): *falta*!"
            : "Recepção (*1*), levantamento (*2*) e ataque (*3*): sequência legal!"
        );
      },
    },

    {
      id: "vb-libero",
      sport: "volleyball",
      sportLabel: "Vôlei",
      law: "Regra 19 · FIVB",
      title: "O Que o Líbero Pode Fazer",
      subtitle: "Defesa no fundo, levantamento de toque vs. manchete na zona de 3m",
      duration: 7.0,
      checkpoints: [
        { t: 1.5, label: "Posição do Líbero" },
        { t: 3.5, label: "Levantamento" },
        { t: 5.2, label: "Ataque / Falta" },
      ],
      cameras: [
        { id: "court", label: "Zona de Ataque (3m)", cam: [-3, 6.2, 10, -2, 1.5, 0, 46] },
        { id: "side", label: "Lateral da Rede", cam: [-2, 4.0, -9, -1, 1.8, 0, 46] },
      ],
      variants: [
        {
          id: "overhand-foul",
          label: "Toque na Zona de 3m (Proibido Cortar!)",
          badge: "FALTA DE ATAQUE",
          badgeType: "x",
          desc: "Se o Líbero levanta de TOQUE (dedos) dentro da zona de ataque (3m), o atacante NÃO pode golpear a bola acima da borda da rede!",
        },
        {
          id: "bump-legal",
          label: "Manchete na Zona de 3m (Legal!)",
          badge: "ATAQUE LIBERADO",
          badgeType: "ok",
          desc: "Se o Líbero está na zona de 3m mas levanta de MANCHETE (antebraço), o atacante pode cortar livremente acima da rede!",
        },
        {
          id: "back-legal",
          label: "Toque Atrás dos 3m (Legal!)",
          badge: "100% LEGAL",
          badgeType: "ok",
          desc: "Atrás da linha de 3m (zona de defesa), o Líbero pode levantar até de toque e o atacante corta normalmente!",
        },
      ],
      keyPoints: [
        "O Líbero nunca pode sacar, bloquear, tentar bloquear ou completar um ataque acima da borda da rede.",
        "Se levantar de TOQUE dentro da zona de 3m, ninguém pode atacar acima da altura da rede na sequência.",
        "Levantamento de MANCHETE dentro dos 3m libera o ataque normal.",
      ],
      commonMistake:
        "Achar que o Líbero não pode pisar na zona de ataque. Ele PODE entrar na zona de 3m e até levantar — só não pode levantar de toque se o ataque for acima da rede!",
      quiz: {
        question:
          "O Líbero entra na zona de 3m e faz um levantamento perfeito de MANCHETE para o ponteiro cortar acima da rede. O ponto vale?",
        options: [
          "Não, o Líbero não pode levantar dentro da zona de 3m",
          "Sim! Como foi de manchete (não de toque/dedos), o ataque acima da rede é 100% válido",
          "Só vale se o ponteiro não saltar",
        ],
        correct: 1,
        explanation:
          "Perfeito! A restrição é apenas quando o Líbero faz passe de TOQUE (acima da cabeça com os dedos) dentro da zona de ataque.",
      },
      render(eng, t, variantId, cam) {
        const { hx, lerp, clamp } = U();
        const green = hx("#22c55e"),
          red = hx("#ff2e4d"),
          cyan = hx("#19d3ff");
        const baseCam = cam || [-3, 6.2, 10, -2, 1.5, 0, 46];
        eng.beginFrame(t, 0.3, baseCam, "volleyball");

        // Destacar zona de ataque (x de -3 a 0)
        const inFront = variantId !== "back-legal";
        eng.zoneHighlight(-1.5, 0, 3.0, 9.0, variantId === "overhand-foul" ? red : cyan, 0.25);

        const libX = inFront ? -1.8 : -4.6;
        const isOverhand = variantId !== "bump-legal";
        eng.player({
          x: libX,
          z: 0.8,
          yaw: 0,
          team: "LIB",
          skin: 2,
          armL: isOverhand ? Math.PI * 0.82 : 0.9,
          armR: isOverhand ? Math.PI * 0.82 : 0.9,
          ring: [variantId === "overhand-foul" ? red : green, 0.95],
        });

        const jump = Math.max(0, Math.sin(clamp((t - 3.6) / 1.4) * Math.PI)) * 1.25;
        eng.player({
          x: -1.2,
          z: -2.6,
          y: jump,
          yaw: Math.PI / 2,
          team: "V1",
          skin: 1,
          armR: t > 4.2 ? Math.PI * 0.85 : 0.2,
        });

        let bx = -5.5,
          by = 1.6,
          bz = 1.8;
        if (t < 2.2) {
          const k = clamp(t / 2.2);
          bx = lerp(-5.5, libX, k);
          by = 1.5 + 1.5 * 4 * k * (1 - k);
          bz = lerp(1.8, 0.8, k);
        } else if (t < 4.2) {
          const k = clamp((t - 2.2) / 2.0);
          bx = lerp(libX, -1.2, k);
          by = lerp(isOverhand ? 2.8 : 1.7, 3.2, k) + 1.4 * 4 * k * (1 - k);
          bz = lerp(0.8, -2.6, k);
        } else {
          const k = clamp((t - 4.2) / 1.4);
          bx = lerp(-1.2, 5.2, k);
          by = lerp(3.2, 0.5, k);
          bz = lerp(-2.6, 0, k);
        }
        eng.ballDraw(bx, by, bz, t * 10, 0.34, "volleyball");
        eng.flushT();
        eng.composite();

        const pLib = eng.proj(libX, 3.8, 0.8);
        if (pLib) {
          eng.pill(
            pLib[0],
            pLib[1],
            variantId === "overhand-foul"
              ? "LÍBERO DE TOQUE NOS 3m"
              : variantId === "bump-legal"
              ? "LÍBERO DE MANCHETE NOS 3m"
              : "LÍBERO ATRÁS DOS 3m",
            { sz: 18, bg: "#06b6d4", fg: "#fff" }
          );
        }
        const pAtt = eng.proj(-1.2, 4.2 + jump, -2.6);
        if (pAtt && t > 4.1) {
          eng.pill(
            pAtt[0],
            pAtt[1],
            variantId === "overhand-foul" ? "CORTE ACIMA DA REDE · FALTA!" : "ATAQUE VÁLIDO!",
            {
              sz: 19,
              bg: variantId === "overhand-foul" ? "#ff2e4d" : "#fff",
              fg: variantId === "overhand-foul" ? "#fff" : "#111",
              icon: variantId === "overhand-foul" ? "x" : "ok",
            }
          );
        }
        eng.endFrame(
          t,
          variantId === "overhand-foul"
            ? "Líbero levantou de *toque dentro dos 3m*: proibido cortar *acima da rede*!"
            : variantId === "bump-legal"
            ? "Líbero levantou de *manchete* dentro dos 3m: *ataque liberado*!"
            : "Líbero *atrás da linha de 3m*: pode levantar de toque e *atacar normal*!"
        );
      },
    },
  ];

  global.RULES_DATA = RULES;
})(window);
