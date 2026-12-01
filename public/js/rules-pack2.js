"use strict";
// ===== PACK 2: +42 REGRAS 3D INTERATIVAS (14 FUTEBOL + 14 BASQUETE + 14 VÔLEI = 60 REGRAS TOTAIS) =====
// Usa coreografias 3D parametrizadas por esporte sobre o ToonEngine3D para manter 60 lições completas e interativas.

(function (global) {
  const U = () => global.ToonUtils;

  // Renderizador genérico de jogada 3D parametrizada para manter cenários variados e didáticos
  function buildSportRenderer(sport, scenesMap, defaultCam) {
    return function (eng, t, variantId, cam) {
      const { hx, lerp, clamp } = U();
      const sc = scenesMap[variantId] || scenesMap[Object.keys(scenesMap)[0]];
      const baseCam = cam || sc.cam || defaultCam;
      eng.beginFrame(t, sc.cheer || 0.3, baseCam, sport);

      // Zonas / paredes
      if (sc.wallX !== undefined) {
        eng.wall(sc.wallX, sc.wallZ0 || -14, sc.wallZ1 || 14, sc.wallH || 2.2, hx(sc.wallCol || "#ff2e4d"), clamp(t / 0.8), 0.28);
      }
      if (sc.zone) {
        eng.zoneHighlight(sc.zone[0], sc.zone[1], sc.zone[2], sc.zone[3], hx(sc.zone[4] || "#ffd21f"), 0.36);
      }

      const k = clamp((t - 0.8) / 2.4);
      // Jogadores
      for (const pl of sc.players || []) {
        const px = pl.x1 !== undefined ? lerp(pl.x0, pl.x1, k) : pl.x0;
        const pz = pl.z1 !== undefined ? lerp(pl.z0, pl.z1, k) : pl.z0;
        const py = pl.jump ? Math.max(0, Math.sin(clamp((t - 1.4) / 1.4) * Math.PI)) * pl.jump : 0;
        const ringCol = pl.ring && t >= (pl.ringAt || 0) ? [hx(pl.ring), 0.92] : undefined;
        eng.player({
          x: px,
          z: pz,
          y: py,
          yaw: pl.yaw || 0,
          team: pl.team || "Y",
          skin: pl.skin || 1,
          sc: sport === "basketball" ? 1.25 : 1.15,
          sw: pl.x1 !== undefined && k > 0 && k < 1 ? Math.sin(t * 9) * 0.6 : 0,
          armL: pl.armL,
          armR: pl.armR,
          armZ: pl.armZ,
          lean: pl.lean && t > 1.8 ? pl.lean : 0,
          card: pl.card && t > 2.2 ? pl.card : undefined,
          flag: pl.flag,
          glove: pl.glove,
          mouth: pl.mouth && t > 2.0 ? 1 : 0,
          ring: ringCol,
        });
      }

      // Bola
      if (sc.ball) {
        const b = sc.ball;
        const bk = clamp((t - (b.t0 || 1.0)) / (b.dur || 2.0));
        const bx = lerp(b.x0, b.x1, bk);
        const bz = lerp(b.z0, b.z1, bk);
        const by = lerp(b.y0 || 0.5, b.y1 || 0.5, bk) + (b.peak || 0) * 4 * bk * (1 - bk);
        const r = sport === "basketball" ? 0.42 : sport === "volleyball" ? 0.34 : 0.52;
        eng.ballDraw(bx, by, bz, t * 10, r, sport);
      }

      eng.flushT();
      eng.composite();

      // Rótulos 2D projetados
      for (const lb of sc.labels || []) {
        if (t < (lb.t || 1.8)) continue;
        const p = eng.proj(lb.x, lb.y, lb.z);
        if (p) {
          eng.pill(p[0], p[1], lb.text, {
            sz: 19,
            bg: lb.bg || "#fff",
            fg: lb.fg || "#111",
            icon: lb.icon,
          });
        }
      }

      eng.endFrame(t, sc.caption);
    };
  }

  function makeRule(cfg) {
    const firstVar = cfg.variants[0].id;
    const secondVar = (cfg.variants[1] || cfg.variants[0]).id;
    return {
      id: cfg.id,
      sport: cfg.sport,
      sportLabel: cfg.sport === "football" ? "Futebol" : cfg.sport === "basketball" ? "Basquete" : "Vôlei",
      law: cfg.law,
      title: cfg.title,
      subtitle: cfg.subtitle,
      icon: cfg.icon,
      xp: 60,
      shortTip: cfg.shortTip,
      duration: 6.5,
      checkpoints: [
        { t: 1.2, label: "Início da Jogada" },
        { t: 3.2, label: "Lance Decisivo" },
      ],
      cameras: cfg.cameras,
      variants: cfg.variants,
      keyPoints: cfg.keyPoints,
      commonMistake: cfg.commonMistake,
      visualChallenge: {
        variantId: cfg.vcVariant || secondVar,
        t: 3.3,
        cam: cfg.cameras[0].cam,
        prompt: cfg.vcPrompt,
        options: cfg.vcOptions,
        correct: cfg.vcCorrect,
        explanation: cfg.vcExplanation,
      },
      quiz: cfg.quiz,
      render: buildSportRenderer(cfg.sport, cfg.scenes, cfg.cameras[0].cam),
    };
  }

  const FB_CAM_AREA = [
    { id: "area", label: "Visão da Área", cam: [24, 15, -14, 44, 1.5, 0, 48] },
    { id: "side", label: "Ângulo Lateral", cam: [38, 6, 13, 44, 1.5, 0, 46] },
  ];
  const FB_CAM_MID = [
    { id: "mid", label: "Visão Tática", cam: [-8, 18, -16, 4, 1.5, 0, 48] },
    { id: "close", label: "Perto do Lance", cam: [0, 6, 11, 2, 1.8, 0, 45] },
  ];
  const BB_CAM = [
    { id: "court", label: "Visão da Quadra", cam: [0, 10, 12, 6, 1.5, 0, 48] },
    { id: "top", label: "Vista Aérea", cam: [4, 17, 0.3, 6, 0, 0, 50] },
  ];
  const VB_CAM = [
    { id: "court", label: "Visão da Quadra", cam: [-4, 8, 11, 0, 1.6, 0, 46] },
    { id: "net", label: "Perto da Rede", cam: [0, 4.5, 8.5, 0, 2.0, 0, 44] },
  ];

  const EXTRA_42 = [
    // ==================== +14 FUTEBOL (7..20) ====================
    makeRule({
      id: "fb-tiro-meta",
      sport: "football",
      law: "Lei 16 · IFAB",
      icon: "🥅",
      title: "Tiro de Meta: Bola Dentro da Área",
      subtitle: "Receber passe dentro da grande área e saída correta",
      shortTip: "Desde 2019 o zagueiro pode receber o tiro de meta DENTRO da própria área!",
      cameras: FB_CAM_AREA,
      variants: [
        { id: "inside-ok", label: "Zagueiro Recebe na Área (Legal)", badge: "LEGAL", badgeType: "ok", desc: "A bola entra em jogo assim que é chutada pelo goleiro/zagueiro, mesmo dentro da área." },
        { id: "opp-enter", label: "Adversário Invadiu Antes (Volta)", badge: "REPETIR", badgeType: "x", desc: "Adversários devem ficar fora da grande área até a bola ser chutada no tiro de meta." },
      ],
      keyPoints: [
        "A bola não precisa mais sair da grande área no tiro de meta.",
        "Adversários precisam permanecer fora da área até o toque na bola.",
        "Não existe impedimento diretamente de tiro de meta.",
      ],
      commonMistake: "Achar que o tiro de meta ainda precisa sair da área para valer.",
      vcPrompt: "No tiro de meta, o goleiro toca curto para o zagueiro DENTRO da própria área. O que marca o árbitro?",
      vcOptions: ["Tiro livre indireto", "Segue o jogo! É 100% legal desde 2019", "Repete o tiro de meta"],
      vcCorrect: 1,
      vcExplanation: "Na regra atual da IFAB, o companheiro pode receber a bola dentro da área!",
      vcVariant: "inside-ok",
      quiz: {
        question: "Se o batedor do tiro de meta chutar e a bola entrar direto no gol adversário (sem desvio), é gol?",
        options: ["Não, precisa desviar", "Sim! Pode marcar gol diretamente de tiro de meta contra o adversário", "Só vale se tocar no chão"],
        correct: 1,
        explanation: "Pela Lei 16, pode-se marcar gol diretamente de tiro de meta contra o adversário!",
      },
      scenes: {
        "inside-ok": {
          zone: [44, 0, 16, 40, "#22c55e"],
          players: [
            { x0: 48, z0: 0, yaw: -Math.PI / 2, team: "K", glove: true, ring: "#22c55e" },
            { x0: 41, z0: 5, yaw: Math.PI / 2, team: "B", ring: "#22c55e" },
            { x0: 32, z0: -4, yaw: Math.PI / 2, team: "Y" },
          ],
          ball: { x0: 47.2, z0: 0, x1: 41.6, z1: 5, t0: 1.0, dur: 1.6 },
          labels: [{ x: 41, y: 4.3, z: 5, text: "RECEBEU NA ÁREA · LEGAL!", bg: "#fff", icon: "ok" }],
          caption: "No *tiro de meta*, o companheiro pode receber *dentro da área*!",
        },
        "opp-enter": {
          zone: [44, 0, 16, 40, "#ff2e4d"],
          players: [
            { x0: 48, z0: 0, yaw: -Math.PI / 2, team: "K", glove: true },
            { x0: 35, z0: 3, x1: 39.5, z1: 2, yaw: Math.PI / 2, team: "Y", ring: "#ff2e4d" },
            { x0: 40, z0: -8, yaw: Math.PI * 0.2, team: "REF", mouth: 1, armR: 2.2 },
          ],
          ball: { x0: 47.2, z0: 0, x1: 43, z1: 1, t0: 1.4, dur: 1.2 },
          labels: [{ x: 39.5, y: 4.3, z: 2, text: "INVADIU ANTES DO CHUTE · VOLTA!", bg: "#ff2e4d", fg: "#fff", icon: "x" }],
          caption: "Adversário *entrou na área* antes do chute: *repete o tiro de meta*!",
        },
      },
    }),

    makeRule({
      id: "fb-lateral",
      sport: "football",
      law: "Lei 15 · IFAB",
      icon: "👐",
      title: "Arremesso Lateral: Pés e Gol Direto",
      subtitle: "Execução correta nas duas mãos e impossibilidade de gol direto",
      shortTip: "Os dois pés devem tocar o chão (na linha ou fora) e a bola sai de trás da cabeça.",
      cameras: [{ id: "side", label: "Lateral", cam: [0, 6, -24, 0, 1.5, -34, 46] }, { id: "top", label: "De Cima", cam: [0, 16, -24, 0, 0, -34, 50] }],
      variants: [
        { id: "valid-throw", label: "Lateral Correto (Legal)", badge: "LEGAL", badgeType: "ok", desc: "Lança com as duas mãos de trás e por cima da cabeça, com parte de ambos os pés no chão." },
        { id: "foul-throw", label: "Levantou o Pé / Lançou Errado", badge: "REVERSÃO", badgeType: "x", desc: "Tirar um pé do chão antes de soltar ou jogar de lado causa reversão do lateral para o adversário." },
      ],
      keyPoints: [
        "Não há gol direto de lateral (se entrar no gol adversário: tiro de meta; no próprio: escanteio).",
        "Não existe impedimento diretamente de arremesso lateral.",
        "Adversário deve ficar a no mínimo 2 metros do ponto de cobrança.",
      ],
      commonMistake: "Achar que pisar sobre a linha lateral é falta. Pisar NA linha é legal — o proibido é entrar totalmente com o pé dentro do campo ou levantar o pé!",
      vcPrompt: "O cobrador dá um pulo levantando o pé direito antes de soltar a bola no lateral. O que acontece?",
      vcOptions: ["Segue o jogo", "Reversão: lateral passa para o outro time", "Cartão amarelo"],
      vcCorrect: 1,
      vcExplanation: "Ambos os pés precisam manter contato com o solo no instante do lançamento!",
      quiz: {
        question: "O adversário fica a apenas 50 cm na frente de quem vai cobrar o lateral pulando para atrapalhar. Qual a punição?",
        options: ["Nada, é permitido", "Cartão Amarelo por conduta antidesportiva (distância mínima é 2 metros!)", "Pênalti"],
        correct: 1,
        explanation: "A distância mínima obrigatória do adversário no lateral é de 2 metros!",
      },
      scenes: {
        "valid-throw": {
          wallX: 0, wallZ0: -34.5, wallZ1: -33.5, wallH: 0.6, wallCol: "#22c55e",
          players: [{ x0: 0, z0: -34, yaw: 0, team: "Y", armL: 2.6, armR: 2.6, ring: "#22c55e" }, { x0: 5, z0: -26, yaw: 0, team: "Y" }],
          ball: { x0: 0, z0: -33.6, x1: 5, z1: -26, y0: 2.8, y1: 0.6, peak: 1.5, t0: 1.2, dur: 1.6 },
          labels: [{ x: 0, y: 4.3, z: -34, text: "2 PÉS NO CHÃO · LEGAL!", bg: "#fff", icon: "ok" }],
          caption: "Parte dos *dois pés no chão* (sobre ou fora da linha): *lateral válido*!",
        },
        "foul-throw": {
          players: [{ x0: 0, z0: -34, jump: 0.65, yaw: 0, team: "Y", armL: 2.6, armR: 2.6, ring: "#ff2e4d" }, { x0: -5, z0: -26, yaw: 0, team: "REF", mouth: 1, armR: 2.2 }],
          ball: { x0: 0, z0: -33.6, x1: 3, z1: -28, y0: 3.1, y1: 0.6, t0: 1.6, dur: 1.4 },
          labels: [{ x: 0, y: 4.7, z: -34, text: "LEVANTOU O PÉ · REVERSÃO!", bg: "#ff2e4d", fg: "#fff", icon: "x" }],
          caption: "Tirou o *pé do chão* antes de soltar a bola: *reversão de lateral*!",
        },
      },
    }),

    makeRule({
      id: "fb-escanteio",
      sport: "football",
      law: "Lei 17 · IFAB",
      icon: "🚩",
      title: "Escanteio e Gol Olímpico",
      subtitle: "Posicionamento da bola no arco, distância 9,15m e gol direto",
      shortTip: "A bola pode apenas 'morder' a linha do quarto de círculo — não precisa ficar inteira dentro!",
      cameras: [{ id: "corner", label: "Bandeirinha", cam: [44, 5.5, -24, 52.5, 1.2, -34, 44] }, { id: "goal", label: "Visão do Gol", cam: [40, 12, -26, 52, 1.5, -4, 48] }],
      variants: [
        { id: "olympic", label: "Gol Olímpico Direto (Vale!)", badge: "GOL VÁLIDO", badgeType: "ok", desc: "A bola cobrada no escanteio faz curva e entra direto no gol adversário sem desvio: gol válido!" },
        { id: "double-touch", label: "Batedor Toca 2x (Falta!)", badge: "TIRO INDIRETO", badgeType: "x", desc: "Se o cobrador toca levemente e sai conduzindo a bola sozinho sem outro jogador tocar: tiro livre indireto!" },
      ],
      keyPoints: [
        "Basta uma parte da projeção vertical da bola tocar a linha do arco do escanteio.",
        "Gol direto no próprio gol (contra direto de escanteio) NÃO vale — vira escanteio para o adversário.",
        "Não há impedimento em cobrança direta de escanteio.",
      ],
      commonMistake: "Achar que o batedor pode dar um toquinho curto e sair driblando sozinho na sequência!",
      vcPrompt: "O cobrador dá um toque curto no escanteio e sai driblando a bola antes que qualquer outro jogador encoste nela. É legal?",
      vcOptions: ["Sim, bola já está em jogo", "Não! Dois toques do mesmo jogador = tiro livre indireto", "Repete o escanteio"],
      vcCorrect: 1,
      vcExplanation: "O batedor não pode tocar pela segunda vez antes que outro jogador toque na bola!",
      quiz: {
        question: "A bola no escanteio está com 80% fora do arco, mas a borda dela ainda sobrepõe a linha branca do arco. Pode cobrar?",
        options: ["Não, precisa estar 100% dentro", "Sim! Basta que qualquer parte da bola toque ou sobreponha a linha do arco", "Só se o bandeirinha autorizar"],
        correct: 1,
        explanation: "Pela Lei 17, a bola está em posição correta se tocar ou sobrepor a linha do quarto de círculo!",
      },
      scenes: {
        olympic: {
          players: [{ x0: 52.2, z0: -33.5, yaw: 0.4, team: "Y", ring: "#22c55e" }, { x0: 51, z0: 0, yaw: -Math.PI / 2, team: "K", glove: true }],
          ball: { x0: 52.3, z0: -33.7, x1: 53.2, z1: -1.0, peak: 4.0, t0: 1.0, dur: 2.2 },
          labels: [{ x: 52.5, y: 3.5, z: -2, text: "GOL OLÍMPICO DIRETO · VALE!", bg: "#fff", icon: "ok" }],
          caption: "Cobrança direta no gol adversário: *gol olímpico 100% válido*!",
        },
        "double-touch": {
          players: [{ x0: 52.2, z0: -33.5, x1: 49, z1: -30, yaw: -0.6, team: "Y", ring: "#ff2e4d" }, { x0: 47, z0: -24, yaw: 0.4, team: "REF", mouth: 1, armR: 2.5 }],
          ball: { x0: 52.2, z0: -33.2, x1: 48.5, z1: -29.5, t0: 1.0, dur: 2.0 },
          labels: [{ x: 49, y: 4.3, z: -30, text: "2 TOQUES SEGUIDOS · FALTA!", bg: "#ff2e4d", fg: "#fff", icon: "x" }],
          caption: "Batedor tocou *duas vezes* antes de outro jogador: *tiro livre indireto*!",
        },
      },
    }),

    makeRule({
      id: "fb-barreira",
      sport: "football",
      law: "Lei 13 · IFAB",
      icon: "🧱",
      title: "Barreira de Falta e Distância de 1m",
      subtitle: "Regra dos 9,15m da defesa e 1 metro do ataque na barreira",
      shortTip: "Se a barreira tem 3+ defensores, atacantes não podem ficar a menos de 1 metro dela!",
      cameras: FB_CAM_AREA,
      variants: [
        { id: "attack-1m", label: "Atacante Colado na Barreira (Falta!)", badge: "TIRO INDIRETO", badgeType: "x", desc: "Com 3 ou mais defensores na barreira, atacante a menos de 1m gera tiro livre indireto contra o ataque!" },
        { id: "legal-wall", label: "1m de Distância Respeitado (Legal)", badge: "LEGAL", badgeType: "ok", desc: "Ficando a pelo menos 1 metro da barreira até o chute, o lance segue normalmente." },
      ],
      keyPoints: [
        "Defesa fica a 9,15m da bola.",
        "Barreira com 3+ defensores: atacantes ficam a pelo menos 1m dela.",
        "Se a defesa adiantar antes do chute (invadir os 9,15m): amarelo + volta a falta.",
      ],
      commonMistake: "Achar que o atacante ainda pode entrar no meio da barreira para abrir buraco. Isso é proibido desde 2019!",
      vcPrompt: "A barreira tem 4 defensores e um atacante fica encostado nela na hora da cobrança. O que marca o árbitro?",
      vcOptions: ["Segue o jogo", "Tiro livre indireto para a defesa!", "Cartão vermelho"],
      vcCorrect: 1,
      vcExplanation: "Com 3 ou mais defensores, atacantes a menos de 1m geram tiro livre indireto para a defesa!",
      vcVariant: "attack-1m",
      quiz: {
        question: "A barreira defensiva tem apenas 2 jogadores. Um atacante pode ficar ao lado dela a menos de 1 metro?",
        options: ["Não, nunca pode", "Sim! A regra do 1 metro só se aplica quando a barreira tem 3 ou mais defensores", "Só fora da área"],
        correct: 1,
        explanation: "A regra de 1 metro aplica-se especificamente quando a barreira defensiva tem 3 ou mais jogadores!",
      },
      scenes: {
        "attack-1m": {
          wallX: 37.5, wallZ0: -4, wallZ1: 4, wallH: 2.0, wallCol: "#ff2e4d",
          players: [
            { x0: 28, z0: 0, yaw: Math.PI / 2, team: "Y" },
            { x0: 38, z0: -1.5, yaw: -Math.PI / 2, team: "B" },
            { x0: 38, z0: 0, yaw: -Math.PI / 2, team: "B" },
            { x0: 38, z0: 1.5, yaw: -Math.PI / 2, team: "B" },
            { x0: 37.6, z0: 2.3, yaw: Math.PI / 2, team: "Y", ring: "#ff2e4d" },
          ],
          ball: { x0: 29, z0: 0, x1: 37, z1: 0, t0: 1.2, dur: 1.4 },
          labels: [{ x: 37.6, y: 4.3, z: 2.3, text: "A MENOS DE 1m · FALTA!", bg: "#ff2e4d", fg: "#fff", icon: "x" }],
          caption: "Atacante a menos de *1 metro* de barreira com 3+: *tiro livre indireto*!",
        },
        "legal-wall": {
          wallX: 36.5, wallZ0: -4, wallZ1: 4, wallH: 2.0, wallCol: "#22c55e",
          players: [
            { x0: 28, z0: 0, yaw: Math.PI / 2, team: "Y" },
            { x0: 38, z0: -1.5, yaw: -Math.PI / 2, team: "B" },
            { x0: 38, z0: 0, yaw: -Math.PI / 2, team: "B" },
            { x0: 38, z0: 1.5, yaw: -Math.PI / 2, team: "B" },
            { x0: 35.5, z0: 3.0, yaw: Math.PI / 2, team: "Y", ring: "#22c55e" },
          ],
          ball: { x0: 29, z0: 0, x1: 52, z1: -1.5, peak: 2.8, t0: 1.2, dur: 1.8 },
          labels: [{ x: 35.5, y: 4.3, z: 3.0, text: "DISTÂNCIA 1m+ · LEGAL!", bg: "#fff", icon: "ok" }],
          caption: "Respeitou *1 metro de distância* da barreira: *cobrança válida*!",
        },
      },
    }),

    makeRule({
      id: "fb-bola-ao-chao",
      sport: "football",
      law: "Leis 8 & 9 · IFAB",
      icon: "🟡",
      title: "Bola no Árbitro e Bola ao Chão",
      subtitle: "Quando o jogo para ao bater no juiz e quem fica com a bola",
      shortTip: "Bateu no árbitro e mudou a posse ou iniciou ataque promissor? Para e dá Bola ao Chão!",
      cameras: FB_CAM_MID,
      variants: [
        { id: "hit-ref", label: "Bateu no Árbitro e Mudou Posse", badge: "BOLA AO CHÃO", badgeType: "warn", desc: "Se a bola bate no árbitro e vai para o adversário (ou entra no gol / inicia ataque), o jogo para e dá Bola ao Chão!" },
        { id: "same-team", label: "Continuou com Mesmo Time (Segue)", badge: "SEGUE O JOGO", badgeType: "ok", desc: "Se apenas resvalou no árbitro e seguiu sem mudar posse nem gerar ataque perigoso, continua!" },
      ],
      keyPoints: [
        "Na Bola ao Chão, apenas 1 jogador recebe a bola (todos os outros a 4 metros).",
        "Dentro da área, a Bola ao Chão é sempre devolvida ao goleiro.",
        "Não pode marcar gol direto de Bola ao Chão sem tocar em pelo menos 2 jogadores.",
      ],
      commonMistake: "Achar que ainda existe disputa de 2 jogadores na Bola ao Chão. Desde 2019 a bola é solta para apenas 1 jogador!",
      vcPrompt: "O passe bate no calcanhar do árbitro no meio-campo e sobra livre para o adversário contra-atacar. O que o árbitro faz?",
      vcOptions: ["Segue o jogo, árbitro faz parte do campo", "Para e marca Bola ao Chão para o time que tinha a posse", "Marca falta técnica"],
      vcCorrect: 1,
      vcExplanation: "Quando o toque no árbitro muda a posse ou cria ataque promissor, o jogo para com Bola ao Chão!",
      vcVariant: "hit-ref",
      quiz: {
        question: "A que distância mínima os outros jogadores devem ficar na cobrança de Bola ao Chão?",
        options: ["1 metro", "4 metros", "9,15 metros"],
        correct: 1,
        explanation: "Pela Lei 8, todos os demais jogadores devem ficar a pelo menos 4 metros na Bola ao Chão!",
      },
      scenes: {
        "hit-ref": {
          players: [
            { x0: -4, z0: 0, yaw: Math.PI / 2, team: "Y" },
            { x0: 1, z0: 0, yaw: 0, team: "REF", mouth: 1, armR: 2.2, ring: "#ffd21f" },
            { x0: 5, z0: 2, yaw: -Math.PI / 2, team: "B" },
          ],
          ball: { x0: -3.2, z0: 0, x1: 1, z1: 0, t0: 0.8, dur: 1.5 },
          labels: [{ x: 1, y: 4.3, z: 0, text: "BATEU NO ÁRBITRO · BOLA AO CHÃO!", bg: "#ffd21f" }],
          caption: "Bateu no árbitro e *mudou a posse*: jogo para e dá *Bola ao Chão*!",
        },
        "same-team": {
          players: [
            { x0: -4, z0: 0, yaw: Math.PI / 2, team: "Y" },
            { x0: 0, z0: 1.5, yaw: 0, team: "REF" },
            { x0: 6, z0: 0, yaw: Math.PI / 2, team: "Y", ring: "#22c55e" },
          ],
          ball: { x0: -3.2, z0: 0, x1: 6, z1: 0, t0: 0.8, dur: 1.8 },
          labels: [{ x: 6, y: 4.3, z: 0, text: "MESMA POSSE · SEGUE!", bg: "#fff", icon: "ok" }],
          caption: "Sem mudança de posse nem ataque promissor: *segue o jogo*!",
        },
      },
    }),

    makeRule({
      id: "fb-linha-gol",
      sport: "football",
      law: "Leis 9 & 10 · IFAB",
      icon: "📏",
      title: "Bola na Linha: Saiu ou Foi Gol?",
      subtitle: "Regra dos 100% da circunferência no chão e no ar",
      shortTip: "Se 1 milímetro da sombra da bola ainda toca a linha, ela NÃO saiu e NÃO foi gol!",
      cameras: [{ id: "line", label: "Linha do Gol", cam: [52.5, 6.5, -10, 52.5, 0.5, 0, 42] }, { id: "top", label: "De Cima", cam: [52.5, 11, 0.2, 52.5, 0, 0, 42] }],
      variants: [
        { id: "not-out", label: "99% Fora, 1% na Linha (Segue!)", badge: "EM JOGO", badgeType: "ok", desc: "Mesmo com quase toda a bola fora, se uma fração mínima ainda sobrepõe a linha, não saiu e não é gol!" },
        { id: "full-cross", label: "100% Além da Linha (Gol!)", badge: "GOL!", badgeType: "ok", desc: "Apenas quando toda a circunferência da bola ultrapassa totalmente a linha do gol." },
      ],
      keyPoints: [
        "Vale tanto no chão quanto no ar (projeção vertical da linha).",
        "Mesmo critério para lateral, linha de fundo e linha do gol.",
        "Se a bola faz curva por fora no ar e volta para dentro do campo, já saiu!",
      ],
      commonMistake: "Achar que 'tocar o chão fora' define saída, ou que metade da bola já é gol.",
      vcPrompt: "95% da bola já passou da linha do gol, mas 5% ainda está sobre a linha branca. É gol?",
      vcOptions: ["Sim, já entrou quase toda", "Não! 100% da bola precisa cruzar a linha completamente", "Depende do goleiro"],
      vcCorrect: 1,
      vcExplanation: "A regra exige que a bola INTEIRA ultrapasse a linha do gol!",
      vcVariant: "not-out",
      quiz: {
        question: "Na cobrança de escanteio, a bola faz curva pelo ar passando por fora da linha de fundo e volta para a área. O lance segue?",
        options: ["Sim, porque não tocou no chão fora", "Não! Se a bola inteira cruzou a linha pelo ar, já saiu de jogo (tiro de meta)", "Depende da bandeira"],
        correct: 1,
        explanation: "A linha se estende verticalmente para o ar: se a bola inteira cruzar pelo alto, já saiu!",
      },
      scenes: {
        "not-out": {
          wallX: 52.5, wallZ0: -4, wallZ1: 4, wallH: 0.4, wallCol: "#ffd21f",
          players: [{ x0: 51.2, z0: 1.6, yaw: -Math.PI / 2, team: "K", glove: true, ring: "#ffd21f" }],
          ball: { x0: 52.7, z0: 0, x1: 52.75, z1: 0, t0: 0.5, dur: 1.0 },
          labels: [{ x: 52.7, y: 2.3, z: 0, text: "PARTE NA LINHA · NÃO É GOL!", bg: "#ffd21f" }],
          caption: "Ainda encosta na projeção da linha: *não é gol* e *não saiu*!",
        },
        "full-cross": {
          cheer: 0.9,
          wallX: 52.5, wallZ0: -4, wallZ1: 4, wallH: 0.4, wallCol: "#22c55e",
          players: [{ x0: 50.8, z0: -1.8, yaw: -Math.PI / 2, team: "K", glove: true }],
          ball: { x0: 52.5, z0: 0, x1: 53.6, z1: 0, t0: 0.8, dur: 1.2 },
          labels: [{ x: 53.6, y: 2.3, z: 0, text: "100% CRUZOU · GOL!", bg: "#fff", icon: "ok" }],
          caption: "Bola *100% além* da linha branca: *GOL confirmado*!",
        },
      },
    }),

    makeRule({
      id: "fb-comemoracao",
      sport: "football",
      law: "Lei 12 · IFAB",
      icon: "🎉",
      title: "Comemoração de Gol e Cartões",
      subtitle: "Tirar ou cobrir com a camisa, escalar alambrado e gol anulado",
      shortTip: "Mesmo se o gol for anulado depois pelo VAR, o cartão amarelo por tirar a camisa CONTINUA!",
      cameras: FB_CAM_AREA,
      variants: [
        { id: "shirt-off", label: "Tirou/Cobriu a Camisa (Amarelo)", badge: "AMARELO", badgeType: "warn", desc: "Tirar a camisa ou cobrir a cabeça com ela na comemoração dá Cartão Amarelo obrigatório." },
        { id: "normal-cel", label: "Comemoração Normal (Legal)", badge: "LEGAL", badgeType: "ok", desc: "Correr para a torcida sem escalar grade, sem provocar e sem tirar a camisa é livre." },
      ],
      keyPoints: [
        "Tirar a camisa, cobrir o rosto com ela ou usar máscara dá Cartão Amarelo.",
        "Escalar o alambrado da torcida também dá Cartão Amarelo.",
        "Se o gol for anulado (impedimento/VAR), o cartão amarelo da comemoração NÃO é cancelado!",
      ],
      commonMistake: "Achar que se o VAR anular o gol, o cartão amarelo por tirar a camisa some junto.",
      vcPrompt: "O atacante faz o gol, tira a camisa na comemoração e depois o VAR anula o gol por impedimento. E o cartão amarelo?",
      vcOptions: ["É cancelado junto com o gol", "O Cartão Amarelo PERMANECE aplicado!", "Vira cartão vermelho"],
      vcCorrect: 1,
      vcExplanation: "Pela Lei 12, o cartão amarelo por comemoração excessiva permanece mesmo se o gol for anulado!",
      vcVariant: "shirt-off",
      quiz: {
        question: "Qual destas atitudes na comemoração NÃO gera Cartão Amarelo obrigatório?",
        options: ["Cobrir a cabeça com a camisa", "Fazer dancinha normal dentro do campo sem provocar adversários", "Escalar o alambrado"],
        correct: 1,
        explanation: "Dançar ou comemorar normalmente sem provocar nem escalar grades é permitido!",
      },
      scenes: {
        "shirt-off": {
          cheer: 0.9,
          players: [
            { x0: 46, z0: 0, yaw: Math.PI / 2, team: "Y", armL: 2.5, armR: 2.5, ring: "#ffd21f" },
            { x0: 40, z0: 6, yaw: Math.PI * 0.7, team: "REF", card: "yellow", armR: 2.5, mouth: 1 },
          ],
          ball: { x0: 53.5, z0: 0, x1: 53.5, z1: 0, t0: 0.5, dur: 1 },
          labels: [{ x: 40, y: 4.3, z: 6, text: "TIROU CAMISA · AMARELO!", bg: "#ffd21f" }],
          caption: "Tirou ou *cobriu a cabeça* com a camisa: *Cartão Amarelo obrigatório*!",
        },
        "normal-cel": {
          cheer: 1.0,
          players: [{ x0: 46, z0: 0, x1: 49, z1: -6, yaw: 0.5, team: "Y", armL: 2.6, armR: 2.6, ring: "#22c55e" }],
          ball: { x0: 53.5, z0: 0, x1: 53.5, z1: 0, t0: 0.5, dur: 1 },
          labels: [{ x: 49, y: 4.3, z: -6, text: "COMEMORAÇÃO LEGAL!", bg: "#fff", icon: "ok" }],
          caption: "Comemorar *sem provocar, escalar ou tirar camisa*: *100% legal*!",
        },
      },
    }),

    makeRule({
      id: "fb-pe-alto",
      sport: "football",
      law: "Lei 12 · IFAB",
      icon: "🦶",
      title: "Jogo Perigoso (Pé Alto) vs Contato",
      subtitle: "Diferença entre tiro livre indireto (sem contato) e direto (com contato)",
      shortTip: "Pé alto SEM encostar no adversário = Tiro Indireto. COM contato = Tiro Direto / Falta normal!",
      cameras: FB_CAM_MID,
      variants: [
        { id: "no-contact", label: "Pé Alto Sem Contato (Indireto)", badge: "TIRO INDIRETO", badgeType: "warn", desc: "Levantar o pé na altura do rosto impedindo o adversário de disputar por medo de se machucar, mas sem contato." },
        { id: "with-contact", label: "Pé Alto Com Contato (Direto)", badge: "TIRO DIRETO", badgeType: "x", desc: "Se a trava da chuteira ou o pé atinge a cabeça/rosto do adversário: tiro livre direto (ou pênalti) + cartão!" },
      ],
      keyPoints: [
        "Jogo perigoso sem contato físico = Tiro Livre Indireto.",
        "Se houver contato físico = deixa de ser apenas jogo perigoso e vira falta de Tiro Livre Direto (ou Pênalti!).",
        "Bicicleta em espaço vazio, sem ameaçar ninguém perto, é 100% legal!",
      ],
      commonMistake: "Achar que toda bicicleta é jogo perigoso, ou que pé alto dentro da área sempre dá pênalti mesmo sem encostar.",
      vcPrompt: "Dentro da grande área, o zagueiro levanta o pé perto do rosto do atacante (sem encostar), fazendo o atacante recuar. O que marca?",
      vcOptions: ["Pênalti", "Tiro livre indireto dentro da área (sem contato = jogo perigoso)", "Segue o jogo"],
      vcCorrect: 1,
      vcExplanation: "Jogo perigoso sem contato dentro da área gera Tiro Livre Indireto!",
      vcVariant: "no-contact",
      quiz: {
        question: "Quando uma bicicleta é permitida sem falta?",
        options: ["Nunca, bicicleta é proibida", "Sempre que não colocar nenhum adversário próximo em risco de contato", "Só fora da área"],
        correct: 1,
        explanation: "Bicicleta sem adversário próximo em risco é jogada perfeitamente legal!",
      },
      scenes: {
        "no-contact": {
          players: [
            { x0: 0, z0: 0, yaw: Math.PI / 2, team: "B", lean: -0.3, ring: "#ffd21f" },
            { x0: 2.2, z0: 0, yaw: -Math.PI / 2, team: "Y" },
            { x0: 1, z0: 6, yaw: Math.PI, team: "REF", mouth: 1, armR: 2.6 },
          ],
          ball: { x0: 1.1, z0: 0, y0: 2.2, x1: 1.1, z1: 0, y1: 2.2, t0: 0.5, dur: 1 },
          labels: [{ x: 1, y: 4.3, z: 6, text: "SEM CONTATO · TIRO INDIRETO!", bg: "#ffd21f" }],
          caption: "Pé alto *sem contato* físico: jogo perigoso = *tiro livre indireto*!",
        },
        "with-contact": {
          players: [
            { x0: 0, z0: 0, yaw: Math.PI / 2, team: "B", ring: "#ff2e4d" },
            { x0: 1.3, z0: 0, yaw: -Math.PI / 2, team: "Y", lean: 1.1 },
            { x0: 1, z0: 6, yaw: Math.PI, team: "REF", mouth: 1, card: "yellow", armR: 2.5 },
          ],
          ball: { x0: 0.8, z0: 0, y0: 2.0, x1: 0.8, z1: 0, y1: 2.0, t0: 0.5, dur: 1 },
          labels: [{ x: 1.3, y: 4.3, z: 0, text: "COM CONTATO · TIRO DIRETO!", bg: "#ff2e4d", fg: "#fff", icon: "x" }],
          caption: "Houve *contato* no adversário: *tiro livre direto* (ou pênalti)!",
        },
      },
    }),

    makeRule({
      id: "fb-obstrucao",
      sport: "football",
      law: "Lei 12 · IFAB",
      icon: "🚧",
      title: "Obstrução Sem Bola (Proteção)",
      subtitle: "Quando proteger a bola é legal e quando impedir a passagem é falta",
      shortTip: "Proteger a bola ao alcance dos pés é legal. Bloquear o adversário com a bola longe é obstrução!",
      cameras: FB_CAM_MID,
      variants: [
        { id: "block-illegal", label: "Bloquear Sem Bola Perto (Indireto)", badge: "OBSTRUÇÃO", badgeType: "x", desc: "Se afastar da bola para entrar na frente do adversário impedindo que ele passe sem contato: tiro livre indireto!" },
        { id: "shield-legal", label: "Proteger Bola ao Alcance (Legal)", badge: "LEGAL", badgeType: "ok", desc: "Com a bola ao alcance de jogo, usar o corpo sem empurrar ou abrir braços para protegê-la é 100% legal." },
      ],
      keyPoints: [
        "Proteger a bola até sair pela linha de fundo é legal se ela estiver à distância jogável.",
        "Impedir o avanço do adversário sem contato quando a bola NÃO está ao alcance = Tiro Livre Indireto.",
        "Se houver empurrão ou tranco com o braço para segurar = Tiro Livre Direto.",
      ],
      commonMistake: "Achar que o jogador pode correr na frente do adversário bloqueando passagem enquanto a bola está a 5 metros.",
      vcPrompt: "A bola rola livre para fora, mas o zagueiro não corre nela e sim se joga na frente do caminho do atacante sem contato. O que marcar?",
      vcOptions: ["Nada, proteção normal", "Obstrução (impedir progresso sem bola) — tiro livre indireto", "Cartão vermelho"],
      vcCorrect: 1,
      vcExplanation: "Impedir a passagem sem estar jogando ou ao alcance da bola (sem contato) é tiro livre indireto!",
      vcVariant: "block-illegal",
      quiz: {
        question: "Se o zagueiro estica o braço e empurra o atacante para impedir que alcance a bola, que tiro livre é marcado?",
        options: ["Indireto", "Tiro Livre Direto (ou Pênalti se na área) porque houve contato!", "Bola ao chão"],
        correct: 1,
        explanation: "Com contato físico (empurrão/carga ilegal), a obstrução passa a ser tiro livre direto!",
      },
      scenes: {
        "block-illegal": {
          players: [
            { x0: -1, z0: 0, x1: 2, z1: 0, yaw: Math.PI / 2, team: "B", ring: "#ff2e4d" },
            { x0: -3, z0: 0, x1: 0.5, z1: 0, yaw: Math.PI / 2, team: "Y" },
          ],
          ball: { x0: 6, z0: 0, x1: 9, z1: 0, t0: 0.5, dur: 2.5 },
          labels: [{ x: 2, y: 4.3, z: 0, text: "BOLA LONGE · OBSTRUÇÃO!", bg: "#ff2e4d", fg: "#fff", icon: "x" }],
          caption: "Bola *fora de alcance* + bloqueio sem contato: *tiro livre indireto*!",
        },
        "shield-legal": {
          players: [
            { x0: 0, z0: 0, x1: 2, z1: 0, yaw: -Math.PI / 2, team: "B", ring: "#22c55e" },
            { x0: -2, z0: 0, x1: 0.7, z1: 0, yaw: Math.PI / 2, team: "Y" },
          ],
          ball: { x0: 1.0, z0: 0, x1: 3.0, z1: 0, t0: 0.8, dur: 2.2 },
          labels: [{ x: 2, y: 4.3, z: 0, text: "BOLA AO ALCANCE · PROTEÇÃO LEGAL!", bg: "#fff", icon: "ok" }],
          caption: "Bola *ao alcance de jogo*: proteção de corpo *100% legal*!",
        },
      },
    }),

    makeRule({
      id: "fb-saida-bola",
      sport: "football",
      law: "Lei 8 · IFAB",
      icon: "⚽",
      title: "Saída de Bola (Gol Direto e Direção)",
      subtitle: "Um jogador só no centro, chute para trás e gol direto do meio-campo",
      shortTip: "Na saída de bola atual, pode chutar para TRÁS e vale até gol direto no gol adversário!",
      cameras: FB_CAM_MID,
      variants: [
        { id: "back-pass", label: "Saída Para Trás c/ 1 Jogador (Legal)", badge: "LEGAL", badgeType: "ok", desc: "Não precisa mais de dois jogadores no círculo central nem tocar para frente — pode tocar para trás!" },
        { id: "direct-goal", label: "Chute Direto do Meio pro Gol (Vale!)", badge: "GOL VÁLIDO!", badgeType: "ok", desc: "Se o jogador chuta da saída de bola direto para o gol adversário e entra, o gol é 100% válido!" },
      ],
      keyPoints: [
        "Desde 2016 a saída de bola pode ser tocada em qualquer direção (inclusive para trás).",
        "O batedor pode ficar com o pé no campo adversário para chutar.",
        "Todos os outros jogadores devem estar no próprio campo de defesa até o toque.",
      ],
      commonMistake: "Achar que ainda precisa de 2 jogadores no meio tocando a bola para frente!",
      vcPrompt: "Na saída de bola do meio-campo, o atacante toca sozinho a bola para trás para o zagueiro. Isso é permitido?",
      vcOptions: ["Não, precisa tocar para frente", "Sim! Pode sair sozinho e tocar para trás", "Só no segundo tempo"],
      vcCorrect: 1,
      vcExplanation: "Pela Lei 8 atual, a saída de bola pode ser movida em qualquer direção!",
      quiz: {
        question: "Se o jogador chuta da saída de bola e a bola entra direto no PRÓPRIO gol (gol contra direto), o que é marcado?",
        options: ["Gol contra válido", "Escanteio para o adversário", "Repete a saída"],
        correct: 1,
        explanation: "Nunca vale gol contra direto de reinício de jogo: vira escanteio para o adversário!",
      },
      scenes: {
        "back-pass": {
          players: [{ x0: 0, z0: 0, yaw: -Math.PI / 2, team: "Y", ring: "#22c55e" }, { x0: -8, z0: 2, yaw: Math.PI / 2, team: "Y" }],
          ball: { x0: 0, z0: 0, x1: -7.2, z1: 2, t0: 1.0, dur: 1.5 },
          labels: [{ x: -4, y: 3.8, z: 1, text: "SAÍDA PARA TRÁS · LEGAL!", bg: "#fff", icon: "ok" }],
          caption: "Um jogador só tocando *para trás*: saída de bola *100% válida*!",
        },
        "direct-goal": {
          cheer: 0.9,
          players: [{ x0: 0, z0: 0, yaw: Math.PI / 2, team: "Y", ring: "#22c55e" }],
          ball: { x0: 0, z0: 0, x1: 53, z1: 0, peak: 8, t0: 1.0, dur: 2.2 },
          labels: [{ x: 18, y: 6.0, z: 0, text: "GOL DIRETO DO MEIO · VALE!", bg: "#fff", icon: "ok" }],
          caption: "Chute direto da saída no gol adversário: *GOL válido*!",
        },
      },
    }),

    makeRule({
      id: "fb-trave-rebote",
      sport: "football",
      law: "Leis 13 & 14 · IFAB",
      icon: "💥",
      title: "Rebote na Trave em Pênalti ou Falta",
      subtitle: "Por que o batedor não pode tocar 2x se a bola não tocou em outro jogador",
      shortTip: "A trave não é jogador! Bateu na trave sem tocar no goleiro: o batedor NÃO pode pegar o rebote!",
      cameras: FB_CAM_AREA,
      variants: [
        { id: "post-foul", label: "Bateu na Trave e Batedor Chutou (Falta!)", badge: "2º TOQUE · FALTA", badgeType: "x", desc: "A bola foi na trave sem desvio no goleiro e o batedor chutou de novo: tiro livre indireto para a defesa!" },
        { id: "gk-save", label: "Goleiro Espalmou e Batedor Chutou (Vale!)", badge: "GOL VÁLIDO", badgeType: "ok", desc: "Como o goleiro tocou na bola antes do rebote, o batedor pode chutar normalmente!" },
      ],
      keyPoints: [
        "Vale para pênalti, falta, lateral, tiro de meta e escanteio.",
        "Trave e travessão não contam como toque de outro jogador.",
        "Mesmo na disputa de pênaltis por alternadas, não existe rebote nenhum!",
      ],
      commonMistake: "Comemorar o gol de rebote na trave achando que a bola já estava livre em jogo.",
      vcPrompt: "Na cobrança de pênalti durante o jogo, a bola explode na trave (goleiro nem encostou) e volta no pé do batedor, que faz o gol. Vale?",
      vcOptions: ["Sim, gol normal", "Não! Tiro livre indireto contra o ataque (2º toque proibido)", "Repete o pênalti"],
      vcCorrect: 1,
      vcExplanation: "Sem toque de outro jogador (como o goleiro), o batedor não pode tocar duas vezes seguidas!",
      vcVariant: "post-foul",
      quiz: {
        question: "Se a bola bate na trave e um OUTRO companheiro do batedor (que não invadiu antes) pega o rebote e faz o gol, vale?",
        options: ["Não, ninguém pode pegar", "Sim! Outro jogador pode pegar normalmente", "Só de cabeça"],
        correct: 1,
        explanation: "A proibição de 2º toque é apenas para o próprio batedor antes que outra pessoa toque na bola!",
      },
      scenes: {
        "post-foul": {
          players: [{ x0: 41.5, z0: 0, x1: 45, z1: 0, yaw: Math.PI / 2, team: "Y", ring: "#ff2e4d" }, { x0: 51, z0: 2.2, yaw: -Math.PI / 2, team: "K", glove: true }],
          ball: { x0: 42, z0: 0, x1: 52.3, z1: -3.5, t0: 0.8, dur: 1.4 },
          labels: [{ x: 45, y: 4.3, z: 0, text: "TRAVE NÃO CONTA · 2º TOQUE FALTA!", bg: "#ff2e4d", fg: "#fff", icon: "x" }],
          caption: "Bateu só na trave e voltou pro batedor: *tiro livre indireto*!",
        },
        "gk-save": {
          players: [{ x0: 41.5, z0: 0, x1: 46, z1: 0, yaw: Math.PI / 2, team: "Y", ring: "#22c55e" }, { x0: 51, z0: 0, yaw: -Math.PI / 2, team: "K", glove: true }],
          ball: { x0: 42, z0: 0, x1: 50.5, z1: 0, t0: 0.8, dur: 1.2 },
          labels: [{ x: 46, y: 4.3, z: 0, text: "GOLEIRO TOCOU · REBOTE VALE!", bg: "#fff", icon: "ok" }],
          caption: "Goleiro *tocou na bola* antes: batedor *pode pegar o rebote*!",
        },
      },
    }),

    makeRule({
      id: "fb-substituicao",
      sport: "football",
      law: "Lei 3 · IFAB",
      icon: "🔁",
      title: "Substituição: Linha Mais Próxima",
      subtitle: "Obrigatoriedade de sair pelo ponto mais perto para evitar cera",
      shortTip: "O jogador substituído deve sair pela linha de contorno MAIS PRÓXIMA (lateral ou fundo), não precisa ir até o meio!",
      cameras: FB_CAM_MID,
      variants: [
        { id: "nearest-exit", label: "Saiu Pela Linha Mais Próxima (Legal)", badge: "CORRETO", badgeType: "ok", desc: "Ao ver a placa de substituição, sai imediatamente pela linha lateral ou de fundo mais próxima." },
        { id: "slow-walk", label: "Atravessou o Campo Devagar (Amarelo)", badge: "CERA · AMARELO", badgeType: "warn", desc: "Recusar sair pela linha mais próxima para gastar tempo caminhando até o banco gera Cartão Amarelo!" },
      ],
      keyPoints: [
        "Regra implantada para acabar com a cera nas substituições.",
        "O substituto entra apenas após a saída completa do substituído, pela linha do meio-campo.",
        "O árbitro pode liberar saída pelo meio só por motivo de segurança ou lesão.",
      ],
      commonMistake: "Achar que o jogador substituído ainda precisa ir até a linha do meio-campo para cumprir a placa.",
      vcPrompt: "Um jogador substituído está perto do escanteio, mas caminha lentamente atravessando todo o campo até o meio para ganhar tempo. O que o árbitro faz?",
      vcOptions: ["Nada, é obrigatório sair pelo banco", "Aplica Cartão Amarelo por retardar a saída / ignorar a linha mais próxima", "Anula a substituição"],
      vcCorrect: 1,
      vcExplanation: "Pela Lei 3, o atleta deve sair pelo ponto mais próximo da linha de contorno — senão leva amarelo!",
      vcVariant: "slow-walk",
      quiz: {
        question: "Por onde entra o jogador que está ENTRANDO na substituição?",
        options: ["Por qualquer linha mais próxima", "Sempre pela linha do meio-campo, após o outro sair completamente", "Pela linha de fundo"],
        correct: 1,
        explanation: "Quem sai usa a linha mais próxima; quem ENTRA deve entrar sempre pela linha do meio-campo!",
      },
      scenes: {
        "nearest-exit": {
          players: [{ x0: 10, z0: -25, x1: 10, z1: -34.5, yaw: Math.PI, team: "Y", ring: "#22c55e" }, { x0: 0, z0: -35, yaw: 0, team: "Y" }],
          labels: [{ x: 10, y: 4.3, z: -30, text: "LINHA MAIS PRÓXIMA · CERTO!", bg: "#fff", icon: "ok" }],
          caption: "Saiu pela *linha mais próxima*: substituição *rápida e legal*!",
        },
        "slow-walk": {
          players: [{ x0: 15, z0: 20, x1: 2, z1: -10, yaw: -0.7, team: "Y", ring: "#ffd21f" }, { x0: 0, z0: -20, yaw: 0, team: "REF", card: "yellow", armR: 2.5 }],
          labels: [{ x: 5, y: 4.3, z: -5, text: "ATRAVESSOU FAZENDO CERA · AMARELO!", bg: "#ffd21f" }],
          caption: "Recusou sair pela linha mais próxima para gastar tempo: *Cartão Amarelo*!",
        },
      },
    }),

    makeRule({
      id: "fb-banco-cartao",
      sport: "football",
      law: "Lei 12 · IFAB",
      icon: "📋",
      title: "Cartões Para Técnico e Banco",
      subtitle: "Regras disciplinares da área técnica e responsabilidade do treinador",
      shortTip: "Se alguém no banco xingar ou invadir e ninguém identificar quem foi, o cartão vai para o TÉCNICO!",
      cameras: [{ id: "bench", label: "Área Técnica", cam: [0, 8, -22, 0, 1.5, -36, 48] }, { id: "top", label: "Lateral", cam: [-8, 14, -26, 0, 1, -36, 50] }],
      variants: [
        { id: "coach-card", label: "Ofensa no Banco Não Identificada", badge: "CARTÃO NO TÉCNICO", badgeType: "x", desc: "Quando há infração disciplinar no banco e o culpado não é identificado, o treinador principal recebe a punição!" },
        { id: "coach-invade", label: "Técnico Entrou no Campo (Vermelho!)", badge: "VERMELHO DIRETO", badgeType: "x", desc: "Entrar no campo de jogo para confrontar o árbitro ou interferir na jogada dá Cartão Vermelho direto." },
      ],
      keyPoints: [
        "Técnicos e reservas recebem cartões amarelo e vermelho desde 2019.",
        "Se um reserva em campo impedir gol claro com a mão após entrar sem permissão: pênalti + vermelho.",
        "Técnico expulso deve sair da área técnica imediatamente.",
      ],
      commonMistake: "Achar que o juiz não pode dar cartão se não descobrir qual auxiliar técnico gritou do banco.",
      vcPrompt: "Um grito ofensivo vem do banco de reservas e a arbitragem não consegue identificar qual membro da comissão foi. Quem leva o cartão?",
      vcOptions: ["Ninguém, pois não identificou", "O treinador principal presente na área técnica", "O capitão dentro de campo"],
      vcCorrect: 1,
      vcExplanation: "Pela Lei 12, quando o infrator na área técnica não é identificado, o treinador principal recebe o cartão!",
      quiz: {
        question: "Um treinador chuta uma garrafa d'água em protesto contra uma decisão do bandeirinha. Qual a punição padrão?",
        options: ["Nada", "Cartão Amarelo (ou Vermelho se atingir alguém ou for violento)", "Pênalti"],
        correct: 1,
        explanation: "Chutar objetos em protesto na área técnica é passível de cartão amarelo (ou vermelho se atingir alguém)!",
      },
      scenes: {
        "coach-card": {
          players: [
            { x0: -2, z0: -37, yaw: 0, team: "B", ring: "#ffd21f" },
            { x0: 2, z0: -37, yaw: 0, team: "B" },
            { x0: 0, z0: -31, yaw: Math.PI, team: "REF", card: "yellow", armR: 2.5, mouth: 1 },
          ],
          labels: [{ x: -2, y: 4.3, z: -37, text: "NÃO IDENTIFICADO · CARTÃO NO TÉCNICO!", bg: "#ffd21f" }],
          caption: "Infração no banco sem identificar autor: punição vai para o *treinador principal*!",
        },
        "coach-invade": {
          players: [
            { x0: 0, z0: -36, x1: 0, z1: -28, yaw: 0, team: "B", ring: "#ff2e4d" },
            { x0: 2, z0: -24, yaw: Math.PI, team: "REF", card: "red", armR: 2.5, mouth: 1 },
          ],
          labels: [{ x: 0, y: 4.3, z: -28, text: "INVADIU P/ CONFRONTAR · VERMELHO!", bg: "#ff2e4d", fg: "#fff", icon: "x" }],
          caption: "Entrar no campo para *confrontar ou interferir*: *Cartão Vermelho direto*!",
        },
      },
    }),

    makeRule({
      id: "fb-disputa-penaltis",
      sport: "football",
      law: "Lei 10 · IFAB",
      icon: "🏆",
      title: "Disputa de Pênaltis: Cartões e Redução",
      subtitle: "Cartões zeram para a disputa e 'reduzir para igualar'",
      shortTip: "Cartões amarelos do jogo NÃO acumulam na disputa de pênaltis — e se um time tem 10, o outro reduz para 10!",
      cameras: FB_CAM_AREA,
      variants: [
        { id: "reduce-match", label: "Reduzir Para Igualar (10 vs 10)", badge: "OBRIGATÓRIO", badgeType: "warn", desc: "Se um time terminou com 10 jogadores (por expulsão), o time com 11 DEVE excluir 1 jogador da lista para ficarem 10x10!" },
        { id: "yellow-reset", label: "Amarelo no Jogo + Amarelo nos Pênaltis", badge: "NÃO EXPULSA!", badgeType: "ok", desc: "Os amarelos recebidos durante o jogo NÃO somam com os amarelos da disputa de pênaltis!" },
      ],
      keyPoints: [
        "Antes da disputa começar, as equipes devem ter o mesmo número de batedores elegíveis ('reduzir para igualar').",
        "Um jogador com amarelo no tempo normal que leva outro amarelo na disputa de pênaltis NÃO é expulso!",
        "Se o goleiro se machucar na disputa, pode ser substituído mesmo que as substituições tenham acabado (se houver cota ou troca autorizada).",
      ],
      commonMistake: "Achar que o goleiro que levou amarelo nos 90 minutos e leva outro amarelo por se adiantar nos pênaltis é expulso!",
      vcPrompt: "Um goleiro levou amarelo no tempo normal. Na disputa de pênaltis, ele se adianta e leva outro amarelo. Ele é expulso?",
      vcOptions: ["Sim, 2º amarelo = vermelho!", "Não! Amarelos do jogo não acumulam com os da disputa de pênaltis", "Só se perder o pênalti"],
      vcCorrect: 1,
      vcExplanation: "Pela Lei 10, advertências do jogo não são levadas para a disputa de pênaltis!",
      vcVariant: "yellow-reset",
      quiz: {
        question: "Time A terminou o jogo com 9 jogadores e Time B com 11. Na disputa de pênaltis, quantos jogadores do Time B participam?",
        options: ["Todos os 11", "9 jogadores (Time B precisa excluir 2 para igualar)", "Apenas 5"],
        correct: 1,
        explanation: "Regra 'Reduzir para Igualar': ambas as equipes devem iniciar a disputa com exatamente o mesmo número de atletas elegíveis!",
      },
      scenes: {
        "reduce-match": {
          players: [
            { x0: 28, z0: -4, yaw: Math.PI / 2, team: "Y", ring: "#ffd21f" },
            { x0: 28, z0: 0, yaw: Math.PI / 2, team: "Y" },
            { x0: 28, z0: 4, yaw: Math.PI / 2, team: "B" },
          ],
          labels: [{ x: 28, y: 4.3, z: -4, text: "REDUZIR P/ IGUALAR (10 vs 10)", bg: "#ffd21f" }],
          caption: "Time com mais atletas *exclui 1* para igualar a lista dos pênaltis!",
        },
        "yellow-reset": {
          players: [
            { x0: 52, z0: 0, yaw: -Math.PI / 2, team: "K", glove: true, ring: "#22c55e" },
            { x0: 41.5, z0: 0, yaw: Math.PI / 2, team: "Y" },
            { x0: 45, z0: -8, yaw: 0.4, team: "REF", card: "yellow", armR: 2.4 },
          ],
          ball: { x0: 41.5, z0: 0, x1: 41.5, z1: 0, t0: 0.5, dur: 1 },
          labels: [{ x: 52, y: 4.3, z: 0, text: "AMARELO DO JOGO NÃO SOMA!", bg: "#fff", icon: "ok" }],
          caption: "Amarelo do jogo *não acumula* com amarelo na *disputa de pênaltis*!",
        },
      },
    }),

    // ==================== +14 BASQUETE (7..20) ====================
    makeRule({
      id: "bb-semicirculo",
      sport: "basketball",
      law: "Regra 33 · FIBA",
      icon: "🛡️",
      title: "Semicírculo de Não-Carga",
      subtitle: "Por que não há falta ofensiva se o defensor estiver dentro do arco sob a cesta",
      shortTip: "Defensor com o pé pisando no semicírculo tracejado embaixo da cesta NÃO ganha falta de ataque!",
      cameras: BB_CAM,
      variants: [
        { id: "in-arc", label: "Pé no Semicírculo (Falta Defensiva!)", badge: "BLOQUEIO DEF.", badgeType: "x", desc: "O defensor está com o calcanhar na linha do semicírculo sob o aro: o contato na infiltração é falta da defesa!" },
        { id: "outside-arc", label: "Fora do Semicírculo (Charge!)", badge: "FALTA ATAQUE", badgeType: "ok", desc: "Defensor firme com os dois pés claramente FORA do semicírculo antes do salto: falta ofensiva (charge)!" },
      ],
      keyPoints: [
        "A linha do semicírculo faz parte da área de não-carga (pisar nela já conta como dentro!).",
        "Só vale quando o atacante está em ação de penetração aérea rumo à cesta.",
        "Se o atacante usar o cotovelo de propósito, continua sendo falta ofensiva mesmo dentro do arco.",
      ],
      commonMistake: "Achar que ficar parado com as mãos levantadas embaixo da cesta sempre garante falta de ataque.",
      vcPrompt: "O defensor planta os pés, mas o calcanhar está tocando a linha do semicírculo sob o aro quando ocorre a trombada na bandeja. O que marcar?",
      vcOptions: ["Falta ofensiva (charge)", "Falta defensiva de bloqueio (ou nada), pois está na área de não-carga!", "Violação de 3 segundos"],
      vcCorrect: 1,
      vcExplanation: "Pisar na linha do semicírculo coloca o defensor dentro da área de não-carga!",
      vcVariant: "in-arc",
      quiz: {
        question: "Se o atacante saltar e der uma cotovelada intencional no defensor que está dentro do semicírculo, há falta?",
        options: ["Não, vale tudo no semicírculo", "Sim! Uso ilegal das mãos/cotovelo continua sendo falta ofensiva ou antidesportiva", "Falta dupla"],
        correct: 1,
        explanation: "O semicírculo protege contra contato de penetração normal, nunca contra agressão ou cotoveladas!",
      },
      scenes: {
        "in-arc": {
          zone: [12.4, 0, 2.5, 2.5, "#ff2e4d"],
          players: [
            { x0: 8, z0: 0, x1: 11.6, z1: 0, jump: 1.0, yaw: Math.PI / 2, team: "B1" },
            { x0: 12.2, z0: 0, yaw: -Math.PI / 2, team: "B2", ring: "#ff2e4d" },
          ],
          ball: { x0: 8.5, z0: 0, x1: 12.1, z1: 0, y0: 1.5, y1: 2.8, t0: 0.8, dur: 2.0 },
          labels: [{ x: 12.2, y: 4.3, z: 0, text: "DENTRO DO ARCO · FALTA DEFENSIVA!", bg: "#ff2e4d", fg: "#fff", icon: "x" }],
          caption: "Defensor no *semicírculo de não-carga*: não há *falta de ataque*!",
        },
        "outside-arc": {
          zone: [12.4, 0, 2.5, 2.5, "#22c55e"],
          players: [
            { x0: 6.5, z0: 0, x1: 9.8, z1: 0, yaw: Math.PI / 2, team: "B1" },
            { x0: 10.6, z0: 0, yaw: -Math.PI / 2, team: "B2", lean: -0.6, ring: "#22c55e" },
          ],
          ball: { x0: 7, z0: 0, x1: 10, z1: 0, y0: 1.5, y1: 2.0, t0: 0.8, dur: 1.8 },
          labels: [{ x: 10.6, y: 4.3, z: 0, text: "FORA DO ARCO · CHARGE (ATAQUE)!", bg: "#fff", icon: "ok" }],
          caption: "Firme *fora do semicírculo* antes do salto: *falta ofensiva (charge)*!",
        },
      },
    }),

    makeRule({
      id: "bb-3-pontos",
      sport: "basketball",
      law: "Regra 16 · FIBA",
      icon: "👌",
      title: "Arremesso de 3 Pontos (Pé na Linha)",
      subtitle: "O que define 2 vs 3 pontos na decolagem e aterrissagem",
      shortTip: "Vale onde o pé DECOLOU antes de soltar a bola. Pisar na linha vale 2 pontos!",
      cameras: BB_CAM,
      variants: [
        { id: "clean-3", label: "Saltou Atrás e Caiu Dentro (3 Pts!)", badge: "3 PONTOS", badgeType: "ok", desc: "Se os pés decolam atrás da linha de 6,75m e ele cai para dentro após arremessar, são 3 pontos!" },
        { id: "foot-line", label: "Ponta do Tênis na Linha (2 Pts!)", badge: "2 PONTOS", badgeType: "warn", desc: "A linha de 3 pontos faz parte da área de 2 pontos: qualquer contato mínimo na linha reduz para 2 pontos!" },
      ],
      keyPoints: [
        "A linha dos 3 pontos pertence à zona de 2 pontos.",
        "Se um pé está atrás e o outro pisando na linha na hora do salto, vale apenas 2 pontos.",
        "Falta sofrida durante tentativa de 3 pontos que não entra gera 3 lances livres!",
      ],
      commonMistake: "Achar que cair pisando na linha depois de já ter soltado a bola no ar anula os 3 pontos.",
      vcPrompt: "O arremessador salta claramente atrás da linha de 3 pontos, solta a bola no ar e aterrissa pisando dentro da linha. Quantos pontos valem?",
      vcOptions: ["2 pontos por causa da aterrissagem", "3 pontos! O que conta é onde ele decolou", "Lance anulado"],
      vcCorrect: 1,
      vcExplanation: "O ponto de impulsão (decolagem) antes do arremesso define a pontuação!",
      quiz: {
        question: "Quantos lances livres recebe o jogador que sofre falta ao tentar um arremesso de 3 pontos (e a bola não entra)?",
        options: ["2 lances livres", "3 lances livres", "1 lance livre + posse"],
        correct: 1,
        explanation: "Falta no ato de arremesso de 3 pontos sem conversão resulta em 3 lances livres!",
      },
      scenes: {
        "clean-3": {
          players: [{ x0: 5.2, z0: 0, x1: 6.4, z1: 0, jump: 1.0, yaw: Math.PI / 2, team: "B1", armR: 2.5, ring: "#22c55e" }],
          ball: { x0: 5.8, z0: 0, x1: 12.42, z1: 0, y0: 2.6, y1: 3.05, peak: 2.6, t0: 1.2, dur: 1.8 },
          labels: [{ x: 5.5, y: 4.5, z: 0, text: "DECOLOU ATRÁS · 3 PONTOS!", bg: "#fff", icon: "ok" }],
          caption: "Impulsionou *atrás da linha* e caiu dentro depois: *cesta de 3 pontos*!",
        },
        "foot-line": {
          players: [{ x0: 5.75, z0: 0, jump: 0.9, yaw: Math.PI / 2, team: "B1", armR: 2.5, ring: "#ffd21f" }],
          ball: { x0: 6.1, z0: 0, x1: 12.42, z1: 0, y0: 2.5, y1: 3.05, peak: 2.4, t0: 1.2, dur: 1.8 },
          labels: [{ x: 5.75, y: 4.5, z: 0, text: "PISOU NA LINHA · VALE 2 PTS!", bg: "#ffd21f" }],
          caption: "Ponta do tênis *na linha*: vale apenas *2 pontos*!",
        },
      },
    }),

    makeRule({
      id: "bb-5s-marcado",
      sport: "basketball",
      law: "Regra 27 · FIBA",
      icon: "🔒",
      title: "5 Segundos Marcado de Perto",
      subtitle: "Limite para jogador parado com a bola sob marcação a menos de 1m",
      shortTip: "Segurou a bola parado com marcador a menos de 1 metro? Tem 5 segundos para passar, arremessar ou driblar!",
      cameras: BB_CAM,
      variants: [
        { id: "viol-5s", label: "Passou de 5s Parado (Violação)", badge: "5 SEGUNDOS", badgeType: "x", desc: "Sem driblar, passar ou arremessar em 5s estando marcado de perto (<1m), perde a posse!" },
        { id: "dribble-escape", label: "Iniciou Drible Antes de 5s (Legal)", badge: "ZEROU!", badgeType: "ok", desc: "Se começar a driblar ou o marcador se afastar >1m, a contagem é interrompida!" },
      ],
      keyPoints: [
        "Só vale quando o jogador está SEGURANDO a bola (não enquanto dribla na FIBA).",
        "O marcador precisa estar em posição ativa a menos de 1 metro.",
        "Iniciar o drible zera a contagem de 5 segundos na regra FIBA.",
      ],
      commonMistake: "Achar que o jogador pode segurar a bola indefinidamente só girando no pé de pivô com o marcador colado.",
      vcPrompt: "Um jogador já parou com a bola (sem driblar) e está marcado a 50 cm de distância por mais de 5 segundos. O que o árbitro marca?",
      vcOptions: ["Bola presa", "Violação de 5 segundos — posse adversária!", "Falta defensiva"],
      vcCorrect: 1,
      vcExplanation: "Jogador estreitamente marcado parado por 5 segundos perde a posse por violação!",
      vcVariant: "viol-5s",
      quiz: {
        question: "Qual distância máxima caracteriza a 'marcação estreita' (Closely Guarded) na regra dos 5 segundos?",
        options: ["3 metros", "1 metro", "30 centímetros"],
        correct: 1,
        explanation: "A distância oficial de marcação próxima na regra FIBA é de no máximo 1 metro!",
      },
      scenes: {
        "viol-5s": {
          players: [
            { x0: 3, z0: 0, yaw: Math.PI / 2, team: "B1", ring: "#ff2e4d" },
            { x0: 3.9, z0: 0, yaw: -Math.PI / 2, team: "B2" },
          ],
          ball: { x0: 3.4, z0: 0, x1: 3.4, z1: 0, y0: 1.6, y1: 1.6, t0: 0.5, dur: 1 },
          labels: [{ x: 3, y: 4.3, z: 0, text: "5.0s PARADO · VIOLAÇÃO!", bg: "#ff2e4d", fg: "#fff", icon: "x" }],
          caption: "Marcado a *<1 metro* segurando a bola por *5 segundos*: *violação*!",
        },
        "dribble-escape": {
          players: [
            { x0: 3, z0: 0, x1: 6, z1: 2.5, yaw: 0.8, team: "B1", ring: "#22c55e" },
            { x0: 3.9, z0: 0, yaw: -Math.PI / 2, team: "B2" },
          ],
          ball: { x0: 3.4, z0: 0, x1: 6.4, z1: 2.5, y0: 1.2, y1: 0.5, t0: 1.2, dur: 1.8 },
          labels: [{ x: 5.5, y: 4.3, z: 2, text: "DRIBLOU ANTES DOS 5s · LEGAL!", bg: "#fff", icon: "ok" }],
          caption: "Iniciou *drible ou passe* antes dos 5s: *segue o jogo*!",
        },
      },
    }),

    makeRule({
      id: "bb-5s-reposicao",
      sport: "basketball",
      law: "Regra 17 · FIBA",
      icon: "⏱️",
      title: "5 Segundos na Reposição Lateral",
      subtitle: "Tempo máximo para repor a bola e proibição de pisar na linha",
      shortTip: "Na reposição lateral/fundo, tem 5 segundos para soltar a bola e o marcador deve ficar a 1m da linha!",
      cameras: [{ id: "side", label: "Lateral", cam: [0, 7, 13, 0, 1.5, 7.5, 44] }, { id: "top", label: "De Cima", cam: [0, 15, 6, 0, 0, 7.5, 48] }],
      variants: [
        { id: "over-5s", label: "Demorou +5s Para Repor (Perde!)", badge: "5 SEGUNDOS", badgeType: "x", desc: "Não soltou a bola das mãos em 5 segundos após receber do árbitro: posse vai para o adversário no mesmo local!" },
        { id: "step-in", label: "Pisou Dentro Antes de Soltar (Falta!)", badge: "PISOU DENTRO", badgeType: "x", desc: "Pisar dentro da quadra (ou na linha) enquanto segura a bola na reposição é violação!" },
      ],
      keyPoints: [
        "Só se pode correr pela linha de fundo APÓS cesta sofrida (depois de falta ou bola fora, o ponto é fixo: no máximo 1 passo lateral!).",
        "O defensor não pode estender o braço além da linha para atrapalhar se o espaço livre for menor que 2m (regra do 1m de distância).",
        "O relógio de jogo só liga quando a bola toca em um jogador dentro de quadra.",
      ],
      commonMistake: "Correr ao longo da linha de fundo após uma bola fora lateral/fundo normal. Só pode correr livre na linha de fundo após CESTA sofrida!",
      vcPrompt: "Após sofrer uma cesta, o jogador que vai repor na linha de fundo anda para o lado para fugir da marcação antes de passar. Pode?",
      vcOptions: ["Não, tem que ficar parado sempre", "Sim! Após cesta convertida, pode deslocar-se pela linha de fundo", "Só no último quarto"],
      vcCorrect: 1,
      vcExplanation: "Após cesta sofrida (ou último lance livre convertido), o jogador pode se mover livremente ao longo da linha de fundo!",
      quiz: {
        question: "Quando começa a contar o cronômetro da partida após uma reposição lateral?",
        options: ["Quando a bola sai da mão do passador", "Quando a bola toca (ou é tocada por) um jogador dentro de quadra", "Quando o árbitro apita"],
        correct: 1,
        explanation: "O relógio só dispara no instante em que a bola toca um atleta dentro da quadra!",
      },
      scenes: {
        "over-5s": {
          players: [{ x0: 0, z0: 8.2, yaw: Math.PI, team: "B1", ring: "#ff2e4d" }, { x0: 0, z0: 6.0, yaw: 0, team: "B2" }],
          ball: { x0: 0, z0: 7.9, x1: 0, z1: 7.9, y0: 2.0, y1: 2.0, t0: 0.5, dur: 1 },
          labels: [{ x: 0, y: 4.3, z: 8.2, text: "+5 SEGUNDOS · PERDEU A POSSE!", bg: "#ff2e4d", fg: "#fff", icon: "x" }],
          caption: "Demorou mais de *5 segundos* para soltar na reposição: *violação*!",
        },
        "step-in": {
          players: [{ x0: 0, z0: 8.2, x1: 0, z1: 7.4, yaw: Math.PI, team: "B1", ring: "#ff2e4d" }],
          ball: { x0: 0, z0: 7.4, x1: 0, z1: 7.4, y0: 1.8, y1: 1.8, t0: 0.5, dur: 1 },
          labels: [{ x: 0, y: 4.3, z: 7.4, text: "PISOU NA LINHA ANTES DE SOLTAR!", bg: "#ff2e4d", fg: "#fff", icon: "x" }],
          caption: "Pisou na *linha ou quadra* antes de soltar a bola: *violação*!",
        },
      },
    }),

    makeRule({
      id: "bb-5-faltas",
      sport: "basketball",
      law: "Regra 40 · FIBA",
      icon: "5️⃣",
      title: "5 Faltas Individuais (Eliminação)",
      subtitle: "Diferença entre FIBA (5 faltas) e NBA (6 faltas) e substituição em 30s",
      shortTip: "Na FIBA, com a 5ª falta pessoal (ou 2 técnicas / 2 antidesportivas), o jogador sai do jogo imediatamente!",
      cameras: BB_CAM,
      variants: [
        { id: "fifth-foul", label: "5ª Falta Pessoal (Sai do Jogo)", badge: "EXCLUÍDO (5)", badgeType: "x", desc: "Ao cometer a 5ª falta, o jogador deve ir para o banco e ser substituído em até 30 segundos." },
        { id: "nba-diff", label: "2 Técnicas = Desqualificado!", badge: "EXPULSO (2T)", badgeType: "x", desc: "Mesmo tendo só 2 faltas no total, 2 faltas técnicas (ou 2 antidesportivas, ou 1T + 1A) eliminam o jogador!" },
      ],
      keyPoints: [
        "Na FIBA: 5 faltas pessoais eliminam (na NBA são 6).",
        "Faltas técnicas e antidesportivas também contam no limite de 5 faltas!",
        "Um jogador eliminado por 5 faltas pode ficar no banco (diferente de quem é expulso/desqualificado, que vai ao vestiário!).",
      ],
      commonMistake: "Achar que falta técnica não soma na conta das 5 faltas do jogador.",
      vcPrompt: "Um jogador tem 4 faltas pessoais e recebe 1 Falta Técnica por reclamação. Ele ainda pode continuar jogando na regra FIBA?",
      vcOptions: ["Sim, técnica não conta nas 5", "Não! 4 + 1 técnica = 5 faltas, está eliminado da partida", "Só sai na próxima falta comum"],
      vcCorrect: 1,
      vcExplanation: "Faltas técnicas e antidesportivas somam no limite de 5 faltas do jogador!",
      quiz: {
        question: "Qual é a diferença de permanência no banco entre um jogador que fez 5 faltas e um jogador desqualificado?",
        options: ["Nenhuma, os dois vão ao vestiário", "Quem fez 5 faltas pode ficar no banco; o desqualificado deve ir para o vestiário", "O desqualificado pode ficar no banco"],
        correct: 1,
        explanation: "Jogador com 5 faltas permanece no banco como excluído; jogador desqualificado (expulso) deixa o ginásio/vai para o vestiário!",
      },
      scenes: {
        "fifth-foul": {
          players: [{ x0: 6, z0: 1, yaw: Math.PI / 2, team: "B2", ring: "#ff2e4d" }, { x0: 10, z0: 5, yaw: -Math.PI * 0.7, team: "REF", mouth: 1, armR: 2.5 }],
          labels: [{ x: 6, y: 4.3, z: 1, text: "5ª FALTA · SUBSTITUIÇÃO OBRIGATÓRIA!", bg: "#ff2e4d", fg: "#fff", icon: "x" }],
          caption: "Atingiu *5 faltas na FIBA*: jogador deve deixar a quadra!",
        },
        "nba-diff": {
          players: [{ x0: 5, z0: -1, yaw: Math.PI / 2, team: "B1", ring: "#ff2e4d" }, { x0: 9, z0: 4, yaw: -Math.PI * 0.7, team: "REF", mouth: 1, armL: 2.0, armR: 2.0 }],
          labels: [{ x: 5, y: 4.3, z: -1, text: "2ª TÉCNICA · DESQUALIFICADO!", bg: "#ff2e4d", fg: "#fff", icon: "x" }],
          caption: "*2 faltas técnicas* (ou 2 antidesportivas): *desqualificado* do jogo!",
        },
      },
    }),

    makeRule({
      id: "bb-estouro-faltas",
      sport: "basketball",
      law: "Regra 41 · FIBA",
      icon: "🎯",
      title: "Estouro de Faltas (Bônus da 5ª Falta)",
      subtitle: "Quando faltas comuns viram 2 lances livres — e a exceção da falta ofensiva",
      shortTip: "Após 4 faltas da equipe no quarto, a 5ª dá 2 lances livres — EXCETO se for falta de ataque!",
      cameras: BB_CAM,
      variants: [
        { id: "bonus-ft", label: "5ª Falta Defensiva no Quarto (2 Lances)", badge: "BÔNUS · 2 LL", badgeType: "warn", desc: "Time já tinha 4 faltas coletivas no quarto: qualquer falta defensiva comum dá 2 lances livres automáticos!" },
        { id: "off-no-ft", label: "Falta de Ataque no Estouro (Sem LL!)", badge: "LATERAL ONLY", badgeType: "ok", desc: "Mesmo com o time estourado em faltas no quarto, falta OFENSIVA nunca dá lance livre por bônus — só reposição lateral!" },
      ],
      keyPoints: [
        "O contador coletivo zera no início de cada um dos 4 quartos.",
        "Na prorrogação, as faltas coletivas do 4º quarto SÃO MANTIDAS (não zeram!).",
        "Falta de controle de bola (ofensiva) nunca dá lances livres pelo estouro.",
      ],
      commonMistake: "Achar que faltas coletivas zeram na prorrogação ou que falta ofensiva no estouro dá 2 lances livres!",
      vcPrompt: "A equipe A já tem 5 faltas no quarto, mas comete uma FALTA OFENSIVA (de ataque). O time B ganha 2 lances livres?",
      vcOptions: ["Sim, está estourado!", "Não! Falta de ataque nunca gera lances livres de bônus — só posse lateral", "Ganha 1 lance livre"],
      vcCorrect: 1,
      vcExplanation: "Faltas cometidas pelo time com posse de bola (ofensivas) nunca dão lances livres de estouro!",
      vcVariant: "off-no-ft",
      quiz: {
        question: "O jogo foi para a prorrogação. O contador de faltas coletivas da equipe zera como nos quartos normais?",
        options: ["Sim, volta para zero", "Não! As prorrogações são continuação do 4º quarto e mantêm as faltas acumuladas", "Zera só na 2ª prorrogação"],
        correct: 1,
        explanation: "Pela Regra 41, todas as prorrogações são consideradas extensão do 4º quarto para contagem de faltas!",
      },
      scenes: {
        "bonus-ft": {
          zone: [11.1, 0, 5.8, 4.9, "#ffd21f"],
          players: [{ x0: 8.2, z0: 0, yaw: Math.PI / 2, team: "B1", ring: "#22c55e" }],
          ball: { x0: 8.8, z0: 0, x1: 12.42, z1: 0, y0: 2.3, y1: 3.05, peak: 1.5, t0: 1.2, dur: 1.6 },
          labels: [{ x: 8.2, y: 4.3, z: 0, text: "5ª FALTA DO QUARTO · 2 LANCES LIVRES!", bg: "#ffd21f" }],
          caption: "Equipe estourada (*5ª falta* no quarto): falta defensiva = *2 lances livres*!",
        },
        "off-no-ft": {
          players: [{ x0: 5, z0: 0, yaw: Math.PI / 2, team: "B1", ring: "#ff2e4d" }, { x0: 6.4, z0: 0, yaw: -Math.PI / 2, team: "B2", lean: -0.5 }],
          labels: [{ x: 5, y: 4.3, z: 0, text: "FALTA OFENSIVA · SEM LANCES LIVRES!", bg: "#fff", icon: "ok" }],
          caption: "Mesmo estourado, *falta de ataque* dá apenas *posse lateral*!",
        },
      },
    }),

    makeRule({
      id: "bb-antidesportiva",
      sport: "basketball",
      law: "Regra 37 · FIBA",
      icon: "🚨",
      title: "Falta Antidesportiva",
      subtitle: "Parar contra-ataque por trás, contato excessivo e 2 lances + posse",
      shortTip: "Falta por trás no contra-ataque sem chance de jogar a bola = Antidesportiva: 2 lances + posse!",
      cameras: BB_CAM,
      variants: [
        { id: "clear-path", label: "Puxou no Contra-Ataque (Antidesportiva)", badge: "2 LL + POSSE", badgeType: "x", desc: "Defensor puxa ou segura o atacante sem tentar legitimamente a bola para matar o contra-ataque: 2 lances livres + posse!" },
        { id: "normal-foul", label: "Disputa Clara de Bola (Comum)", badge: "FALTA COMUM", badgeType: "ok", desc: "Tentativa legítima de roubar ou bloquear a bola que resulta em contato normal: falta comum." },
      ],
      keyPoints: [
        "Critérios FIBA: sem esforço legítimo na bola, contato excessivo/duro, contato desnecessário no contra-ataque ou nos últimos 2min na reposição.",
        "Punição fixa: 2 lances livres (ou 1 se a cesta cair!) + posse lateral no meio-campo (ou frente).",
        "2 faltas antidesportivas no mesmo jogo = desqualificação imediata!",
      ],
      commonMistake: "Achar que 'matar o contra-ataque puxando a camisa' no basquete é falta normal como no futebol.",
      vcPrompt: "Um atacante dispara sozinho no contra-ataque e o defensor puxa sua camisa por trás para parar a transição. Qual a marcação?",
      vcOptions: ["Falta comum (reposição)", "Falta Antidesportiva: 2 lances livres + posse de bola!", "Apenas advertência"],
      vcCorrect: 1,
      vcExplanation: "Matar contra-ataque sem tentativa legítima de jogar a bola é critério clássico de Falta Antidesportiva!",
      vcVariant: "clear-path",
      quiz: {
        question: "Quantas faltas antidesportivas causam a desqualificação (expulsão) automática de um jogador?",
        options: ["Apenas 1", "2 faltas antidesportivas", "3 faltas antidesportivas"],
        correct: 1,
        explanation: "Com 2 faltas antidesportivas (ou 1 técnica + 1 antidesportiva), o jogador é desqualificado!",
      },
      scenes: {
        "clear-path": {
          players: [
            { x0: 2, z0: 0, x1: 7, z1: 0, yaw: Math.PI / 2, team: "B1" },
            { x0: 0.5, z0: 0.4, x1: 5.5, z1: 0.4, yaw: Math.PI / 2, team: "B2", armR: -1.1, ring: "#ff2e4d" },
            { x0: 6, z0: 5, yaw: Math.PI, team: "REF", mouth: 1, armL: 2.5, armR: 2.5 },
          ],
          ball: { x0: 2.5, z0: 0, x1: 7.4, z1: 0, y0: 1.3, y1: 1.3, t0: 0.8, dur: 2.0 },
          labels: [{ x: 5.5, y: 4.3, z: 0.4, text: "ANTIDESPORTIVA · 2 LL + POSSE!", bg: "#ff2e4d", fg: "#fff", icon: "x" }],
          caption: "Puxar por trás para matar contra-ataque: *2 lances livres + posse*!",
        },
        "normal-foul": {
          players: [
            { x0: 6, z0: 0, yaw: Math.PI / 2, team: "B1" },
            { x0: 7.2, z0: 0.5, yaw: -Math.PI / 2, team: "B2", ring: "#22c55e" },
          ],
          ball: { x0: 6.5, z0: 0, y0: 2.2, x1: 6.5, z1: 0, y1: 2.2, t0: 0.5, dur: 1 },
          labels: [{ x: 7.2, y: 4.3, z: 0.5, text: "DISPUTA NA BOLA · FALTA COMUM", bg: "#fff", icon: "ok" }],
          caption: "Tentativa *legítima na bola* com contato leve: *falta comum*!",
        },
      },
    }),

    makeRule({
      id: "bb-falta-tecnica",
      sport: "basketball",
      law: "Regra 36 · FIBA",
      icon: "📣",
      title: "Falta Técnica (Regras FIBA)",
      subtitle: "Reclamação, simulação (flopping), retardar jogo e 1 lance livre + posse",
      shortTip: "Na regra FIBA atual, Falta Técnica dá 1 lance livre (qualquer jogador bate!) e a posse continua de quem já tinha!",
      cameras: BB_CAM,
      variants: [
        { id: "tech-call", label: "Reclamação / Flopping (1 LL)", badge: "1 LANCE LIVRE", badgeType: "warn", desc: "Reclamar ostensivamente, simular falta (flopping) ou bater a bola de propósito após cesta = Falta Técnica (1 lance livre)." },
        { id: "tech-pos", label: "Posse Mantida Após Lance Livre", badge: "MESMA POSSE", badgeType: "ok", desc: "Após o 1 lance livre da técnica, o jogo recomeça a favor de quem JÁ tinha a posse quando a técnica foi marcada!" },
      ],
      keyPoints: [
        "Falta Técnica na FIBA dá 1 lance livre (na NBA também é 1 LL).",
        "O treinador escolhe QUALQUER um dos 5 jogadores em quadra para bater o lance livre da técnica.",
        "Diferente da antidesportiva, a falta técnica NÃO muda a posse que já estava em vigor.",
      ],
      commonMistake: "Achar que Falta Técnica ainda dá 2 lances livres + posse (isso mudou na FIBA há vários anos — hoje é 1 lance livre mantendo a posse anterior!).",
      vcPrompt: "Um jogador cai no chão fingindo cotovelada que não existiu (flopping). O árbitro marca Falta Técnica. Quantos lances livres o adversário bate?",
      vcOptions: ["2 lances livres + posse", "1 lance livre (sem mudar a posse anterior)", "3 lances livres"],
      vcCorrect: 1,
      vcExplanation: "Na FIBA, a Falta Técnica gera 1 lance livre e o jogo continua de onde estava!",
      quiz: {
        question: "Se um jogador recebe 1 Falta Técnica e 1 Falta Antidesportiva na mesma partida, o que acontece?",
        options: ["Segue jogando até a 5ª falta", "É desqualificado (expulso) automaticamente!", "Leva apenas multa"],
        correct: 1,
        explanation: "A combinação de 1 Técnica + 1 Antidesportiva resulta em desqualificação automática!",
      },
      scenes: {
        "tech-call": {
          players: [{ x0: 4, z0: 0, yaw: Math.PI / 2, team: "B1", lean: -0.7, ring: "#ffd21f" }, { x0: 8, z0: 4, yaw: -Math.PI * 0.7, team: "REF", mouth: 1, armR: 2.2 }],
          labels: [{ x: 4, y: 4.3, z: 0, text: "FLOPPING / RECLAMAÇÃO · TÉCNICA (1 LL)", bg: "#ffd21f" }],
          caption: "Simular falta ou reclamar desrespeitosamente: *Falta Técnica (1 LL)*!",
        },
        "tech-pos": {
          players: [{ x0: 8.2, z0: 0, yaw: Math.PI / 2, team: "B2", ring: "#22c55e" }],
          ball: { x0: 8.8, z0: 0, x1: 12.42, z1: 0, y0: 2.3, y1: 3.05, peak: 1.5, t0: 1.0, dur: 1.6 },
          labels: [{ x: 8.2, y: 4.3, z: 0, text: "1 LANCE LIVRE + POSSE ANTERIOR!", bg: "#fff", icon: "ok" }],
          caption: "Qualquer titular bate o *1 lance livre*, mantendo a *posse anterior*!",
        },
      },
    }),

    makeRule({
      id: "bb-desqualificante",
      sport: "basketball",
      law: "Regra 38 · FIBA",
      icon: "🟥",
      title: "Falta Desqualificante (Expulsão)",
      subtitle: "Agressão, briga, invasão do banco em confusão e punição",
      shortTip: "Qualquer ato violento ou saída do banco durante uma briga gera desqualificação imediata!",
      cameras: BB_CAM,
      variants: [
        { id: "fight-eject", label: "Agressão / Empurrão Violento", badge: "DESQUALIFICADO", badgeType: "x", desc: "2 lances livres + posse no meio-campo, e o jogador expulso deve ir direto para o vestiário!" },
        { id: "bench-leave", label: "Reserva Saiu do Banco na Briga", badge: "BANCO EXPULSO", badgeType: "x", desc: "Reservas que entram em quadra durante uma altercação são automaticamente desqualificados!" },
      ],
      keyPoints: [
        "Gera 2 lances livres + posse de bola no meio da quadra (a menos que haja faltas equivalentes dos dois lados).",
        "O técnico também pode ser desqualificado (e vai para o vestiário!).",
        "Reservas devem ficar na área do banco durante qualquer confusão.",
      ],
      commonMistake: "Achar que entrar em quadra só para 'separar briga' estando no banco é liberado — reserva nunca pode pisar na quadra sem autorização!",
      vcPrompt: "Começa um empurra-empurra em quadra e um reserva sai do banco e entra na quadra só para tentar separar. Pela regra FIBA:",
      vcOptions: ["É elogiado por ajudar", "É desqualificado automaticamente por deixar a área do banco durante altercação!", "Leva apenas 1 falta técnica"],
      vcCorrect: 1,
      vcExplanation: "Qualquer substituto ou membro do banco que entre em quadra durante uma briga é automaticamente desqualificado!",
      quiz: {
        question: "Para onde vai um jogador que recebeu Falta Desqualificante?",
        options: ["Fica sentado no banco até o fim", "Deve deixar o ginásio ou permanecer no vestiário até o término do jogo", "Fica atrás da tabela"],
        correct: 1,
        explanation: "Jogador desqualificado é removido do banco e encaminhado ao vestiário/fora do recinto!",
      },
      scenes: {
        "fight-eject": {
          players: [{ x0: 4, z0: 0, yaw: Math.PI / 2, team: "B2", ring: "#ff2e4d" }, { x0: 8, z0: 4, yaw: -Math.PI * 0.7, team: "REF", mouth: 1, armL: 2.8, armR: 2.8 }],
          labels: [{ x: 4, y: 4.3, z: 0, text: "DESQUALIFICAÇÃO · VESTIÁRIO!", bg: "#ff2e4d", fg: "#fff", icon: "x" }],
          caption: "Conduta violenta: *2 lances + posse* e atleta vai para o *vestiário*!",
        },
        "bench-leave": {
          players: [{ x0: 0, z0: -7.5, x1: 2, z1: -2, yaw: 0, team: "B1", ring: "#ff2e4d" }],
          labels: [{ x: 2, y: 4.3, z: -2, text: "SAIU DO BANCO NA BRIGA · EXPULSO!", bg: "#ff2e4d", fg: "#fff", icon: "x" }],
          caption: "Reserva que *entra em quadra* durante briga: *desqualificado*!",
        },
      },
    }),

    makeRule({
      id: "bb-posse-alternada",
      sport: "basketball",
      law: "Regra 12 · FIBA",
      icon: "↔️",
      title: "Posse Alternada e Bola Presa",
      subtitle: "Como funciona a seta da mesa no lugar dos saltos entre dois",
      shortTip: "Só tem bola ao alto no início do jogo! Toda bola presa depois segue a seta da mesa de controle.",
      cameras: BB_CAM,
      variants: [
        { id: "held-ball", label: "2 Jogadores Segurando (Bola Presa)", badge: "SETA DA MESA", badgeType: "warn", desc: "Dois adversários com as mãos firmes na bola: o árbitro apita bola presa e entrega conforme a seta!" },
        { id: "arrow-flip", label: "Seta Inverte Após Reposição", badge: "INVERTE SETA", badgeType: "ok", desc: "Assim que o time da vez toca a bola em quadra na reposição, a seta vira imediatamente para o outro time!" },
      ],
      keyPoints: [
        "O time que PERDE a bola ao alto inicial recebe a 1ª seta de posse alternada a seu favor.",
        "A seta também define quem começa com a bola no início dos quartos 2, 3 e 4.",
        "Se houver violação do time na reposição da seta, ele perde a posse e a seta vira!",
      ],
      commonMistake: "Achar que todo quarto começa com um novo salto entre dois no círculo central.",
      vcPrompt: "No 1º minuto, o Time A vence a bola ao alto inicial e faz cesta. Logo depois acontece uma bola presa. De quem é a posse pela seta?",
      vcOptions: ["Do Time A", "Do Time B (quem perdeu o salto inicial ganha a primeira seta!)", "Novo salto no meio"],
      vcCorrect: 1,
      vcExplanation: "Quem não ganhou a posse no salto inicial recebe a primeira seta de posse alternada!",
      quiz: {
        question: "Quando a seta da posse alternada muda de direção?",
        options: ["Só no final do quarto", "No instante em que a reposição termina (bola toca em alguém dentro da quadra)", "Antes da reposição"],
        correct: 1,
        explanation: "Assim que a bola é reposta e toca em um jogador dentro de quadra, a seta imediatamente inverte!",
      },
      scenes: {
        "held-ball": {
          players: [{ x0: 4, z0: 0, yaw: Math.PI / 2, team: "B1", ring: "#ffd21f" }, { x0: 5.2, z0: 0, yaw: -Math.PI / 2, team: "B2", ring: "#ffd21f" }],
          ball: { x0: 4.6, z0: 0, x1: 4.6, z1: 0, y0: 1.7, y1: 1.7, t0: 0.5, dur: 1 },
          labels: [{ x: 4.6, y: 4.3, z: 0, text: "BOLA PRESA · VALE A SETA!", bg: "#ffd21f" }],
          caption: "Bola presa: jogo recomeça pela *seta de posse alternada*!",
        },
        "arrow-flip": {
          players: [{ x0: 0, z0: 7.8, yaw: Math.PI, team: "B2", ring: "#22c55e" }, { x0: 2, z0: 4, yaw: 0, team: "B2" }],
          ball: { x0: 0, z0: 7.5, x1: 2, z1: 4, y0: 1.8, y1: 1.2, t0: 1.0, dur: 1.4 },
          labels: [{ x: 2, y: 4.3, z: 4, text: "TOCOU EM QUADRA · SETA INVERTE!", bg: "#fff", icon: "ok" }],
          caption: "Bola tocou em quadra na reposição: *seta vira para o outro time*!",
        },
      },
    }),

    makeRule({
      id: "bb-lance-livre",
      sport: "basketball",
      law: "Regra 43 · FIBA",
      icon: "🎯",
      title: "Invasão no Lance Livre",
      subtitle: "Quando reboteiros podem entrar vs quando o batedor pode entrar",
      shortTip: "Quem está nas posições do garrafão entra quando a bola SAI DA MÃO. O batedor só entra quando BATE NO ARO!",
      cameras: BB_CAM,
      variants: [
        { id: "shooter-early", label: "Batedor Pisou na Linha Antes do Aro", badge: "VIOLAÇÃO!", badgeType: "x", desc: "Se o batedor pisa na linha do lance livre antes da bola tocar no aro, a cesta é anulada (ou perde o rebote)!" },
        { id: "rebounder-ok", label: "Reboteiro Entrou Ao Soltar (Legal)", badge: "LEGAL", badgeType: "ok", desc: "Jogadores nas vagas do garrafão podem entrar assim que a bola deixa as mãos do arremessador." },
      ],
      keyPoints: [
        "O arremessador tem 5 segundos para bater o lance livre.",
        "Batedor e jogadores atrás da linha de 3pts devem esperar a bola tocar no ARO.",
        "Se a bola não tocar no aro (airball) no último lance livre: violação e lateral para a defesa!",
      ],
      commonMistake: "Achar que o batedor pode correr para pegar seu próprio rebote antes da bola tocar no aro.",
      vcPrompt: "No último lance livre, o arremessador solta a bola e imediatamente dá um passo à frente pisando dentro do garrafão antes dela chegar no aro. É falta/violação?",
      vcOptions: ["Não, soltou a bola pode entrar", "Sim! O batedor só pode cruzar a linha quando a bola tocar no aro", "Só se a bola errar"],
      vcCorrect: 1,
      vcExplanation: "O arremessador e quem está fora dos 3pts precisam esperar a bola tocar no aro!",
      vcVariant: "shooter-early",
      quiz: {
        question: "No último lance livre, a bola nem encosta no aro (airball). O que acontece?",
        options: ["Rebote normal para quem pegar", "Violação do arremessador: reposição lateral para a defesa na linha do lance livre", "Repete o lance livre"],
        correct: 1,
        explanation: "Se o último lance livre não toca no aro, é violação e a posse vai para a defesa!",
      },
      scenes: {
        "shooter-early": {
          zone: [11.1, 0, 5.8, 4.9, "#ff2e4d"],
          players: [{ x0: 8.2, z0: 0, x1: 9.2, z1: 0, yaw: Math.PI / 2, team: "B1", ring: "#ff2e4d" }],
          ball: { x0: 8.6, z0: 0, x1: 12.42, z1: 0, y0: 2.3, y1: 3.05, peak: 1.5, t0: 1.2, dur: 1.8 },
          labels: [{ x: 9.2, y: 4.3, z: 0, text: "BATEDOR INVADIU ANTES DO ARO!", bg: "#ff2e4d", fg: "#fff", icon: "x" }],
          caption: "Batedor *cruzou a linha* antes de bater no aro: *violação*!",
        },
        "rebounder-ok": {
          zone: [11.1, 0, 5.8, 4.9, "#22c55e"],
          players: [
            { x0: 8.2, z0: 0, yaw: Math.PI / 2, team: "B1" },
            { x0: 10.5, z0: 2.7, x1: 11.2, z1: 1.4, yaw: Math.PI / 2, team: "B2", ring: "#22c55e" },
          ],
          ball: { x0: 8.6, z0: 0, x1: 12.42, z1: 0, y0: 2.3, y1: 3.05, peak: 1.5, t0: 1.0, dur: 1.8 },
          labels: [{ x: 11.2, y: 4.3, z: 1.4, text: "ENTROU APÓS SOLTAR · LEGAL!", bg: "#fff", icon: "ok" }],
          caption: "Reboteiro entrou *após a bola sair da mão*: *100% legal*!",
        },
      },
    }),

    makeRule({
      id: "bb-tabela-fora",
      sport: "basketball",
      law: "Regra 23 · FIBA",
      icon: "📐",
      title: "Tabela, Aros e Bola Fora",
      subtitle: "Onde a tabela é válida e quando é considerada fora de quadra",
      shortTip: "Bateu em cima ou na lateral da tabela vale! Bateu atrás da tabela ou nos ferros de suporte = FORA!",
      cameras: BB_CAM,
      variants: [
        { id: "back-out", label: "Passou Por Trás da Tabela (Fora!)", badge: "BOLA FORA", badgeType: "x", desc: "Se a bola toca a face traseira da tabela, o suporte metálico atrás dela ou passa sobre ela vinda de trás: fora!" },
        { id: "top-in", label: "Quicou na Borda Superior e Caiu (Vale!)", badge: "EM JOGO", badgeType: "ok", desc: "A borda superior da tabela faz parte do jogo — se quicar lá em cima e voltar à quadra ou cair no aro, vale!" },
      ],
      keyPoints: [
        "As bordas superior, inferior e laterais da tabela são em jogo.",
        "A parte traseira da tabela e toda a estrutura metálica atrás são FORA de quadra.",
        "A bola sai somente quando toca o chão fora ou algo fora de quadra (um jogador pisando fora tocando a bola).",
      ],
      commonMistake: "Achar que toda bola que quica na borda de cima da tabela é 'bola fora'.",
      vcPrompt: "Um arremesso desesperado quica na borda de cima da tabela, volta e cai dentro da cesta sem tocar nos ferros traseiros. Vale?",
      vcOptions: ["Não, cima da tabela é fora", "Sim! Borda superior da tabela é área válida de jogo", "Vale apenas 1 ponto"],
      vcCorrect: 1,
      vcExplanation: "As bordas da tabela fazem parte da área de jogo; apenas a face traseira e suportes são fora!",
      vcVariant: "top-in",
      quiz: {
        question: "Se a bola está totalmente fora da linha lateral pelo AR, e um jogador que está DENTRO da quadra salta e salva a bola sem pisar fora, vale?",
        options: ["Não, cruzou a linha pelo ar já saiu", "Sim! No basquete a bola só sai quando TOCA algo fora de quadra!", "Só se for passe"],
        correct: 1,
        explanation: "Diferente do futebol, no basquete a bola no ar além das linhas NÃO está fora até tocar no chão ou em alguém pisando fora!",
      },
      scenes: {
        "back-out": {
          players: [{ x0: 13.5, z0: 3.5, yaw: -Math.PI / 2, team: "B1", ring: "#ff2e4d" }],
          ball: { x0: 13.5, z0: 3.5, x1: 13.8, z1: 0, y0: 1.8, y1: 3.8, peak: 1.0, t0: 1.0, dur: 1.5 },
          labels: [{ x: 13.8, y: 4.5, z: 0, text: "ATRÁS DA TABELA · FORA!", bg: "#ff2e4d", fg: "#fff", icon: "x" }],
          caption: "Tocou *atrás da tabela* ou nos suportes: *bola fora*!",
        },
        "top-in": {
          players: [{ x0: 9, z0: 2, yaw: Math.PI / 2, team: "B1", ring: "#22c55e" }],
          ball: { x0: 9.5, z0: 2, x1: 12.42, z1: 0, y0: 2.3, y1: 3.05, peak: 2.4, t0: 1.0, dur: 1.8 },
          labels: [{ x: 12.8, y: 4.5, z: 0, text: "BORDA SUPERIOR · EM JOGO!", bg: "#fff", icon: "ok" }],
          caption: "Bateu na *borda de cima* da tabela sem tocar atrás: *segue o jogo*!",
        },
      },
    }),

    makeRule({
      id: "bb-cortina",
      sport: "basketball",
      law: "Regra 33 · FIBA",
      icon: "🧱",
      title: "Cortina / Bloqueio Móvel",
      subtitle: "Diferença entre corta-luz legal (parado) e falta ofensiva (se mexendo)",
      shortTip: "Na cortina (pick), o bloqueador precisa estar PARADO com os pés plantados antes do contato!",
      cameras: BB_CAM,
      variants: [
        { id: "moving-screen", label: "Se Mexeu ou Abriu o Quadril (Falta!)", badge: "CORTINA MÓVEL", badgeType: "x", desc: "Se o jogador que faz o bloqueio se desloca ou inclina o joelho/quadril atingindo o marcador: falta ofensiva!" },
        { id: "legal-screen", label: "Pés Firmes Dentro do Cilindro (Legal)", badge: "CORTINA LEGAL", badgeType: "ok", desc: "Parar completamente dentro da largura normal dos ombros dando espaço ao marcador se estiver fora do campo de visão." },
      ],
      keyPoints: [
        "O bloqueador deve estar estático no momento do contato.",
        "Os pés não podem ficar muito mais largos que a largura dos ombros.",
        "Se fizer a cortina pelas costas do marcador (fora de visão), precisa deixar pelo menos 1 passo normal de distância!",
      ],
      commonMistake: "Achar que pode ir deslizando lateralmente junto com o marcador para travar sua passagem.",
      vcPrompt: "Para liberar o armador, o pivô faz um corta-luz, mas desliza o quadril para a direita batendo no defensor que passava. Qual a marcação?",
      vcOptions: ["Falta defensiva", "Falta ofensiva por cortina móvel (moving screen)!", "Segue o jogo"],
      vcCorrect: 1,
      vcExplanation: "Deslocar-se ou projetar quadril/braço no contato do bloqueio é falta ofensiva!",
      vcVariant: "moving-screen",
      quiz: {
        question: "Quando você faz uma cortina nas COSTAS de um defensor parado (onde ele não consegue vê-lo), qual distância mínima precisa dar?",
        options: ["Pode colar nas costas dele", "Pelo menos 1 passo normal de distância", "3 metros"],
        correct: 1,
        explanation: "Fora do campo de visão de um adversário parado, é obrigatório deixar pelo menos 1 passo normal!",
      },
      scenes: {
        "moving-screen": {
          players: [
            { x0: 4, z0: 0, x1: 7, z1: -2, yaw: Math.PI / 2, team: "B1" },
            { x0: 5, z0: 1.5, x1: 5, z1: 0.2, yaw: -Math.PI / 2, team: "B1", ring: "#ff2e4d" },
            { x0: 5.5, z0: -1.5, x1: 5.5, z1: 0.1, yaw: Math.PI / 2, team: "B2" },
          ],
          labels: [{ x: 5, y: 4.3, z: 0.2, text: "DESLIZOU NA CORTINA · FALTA!", bg: "#ff2e4d", fg: "#fff", icon: "x" }],
          caption: "Se *mexeu ou jogou o quadril* no contato: *cortina móvel (falta)*!",
        },
        "legal-screen": {
          players: [
            { x0: 4, z0: 0, x1: 7, z1: -2, yaw: Math.PI / 2, team: "B1" },
            { x0: 5, z0: 1.2, yaw: -Math.PI / 2, team: "B1", ring: "#22c55e" },
            { x0: 5.5, z0: -1.2, yaw: Math.PI / 2, team: "B2" },
          ],
          labels: [{ x: 5, y: 4.3, z: 1.2, text: "PARADO E FIRME · CORTINA LEGAL!", bg: "#fff", icon: "ok" }],
          caption: "Pés *plantados e estáticos* antes do contato: *cortina legal*!",
        },
      },
    }),

    makeRule({
      id: "bb-tempo-sub",
      sport: "basketball",
      law: "Regras 18 & 19 · FIBA",
      icon: "⏸️",
      title: "Pedidos de Tempo (Timeout) na FIBA",
      subtitle: "Quantos tempos existem por tempo e por que o técnico pede à mesa",
      shortTip: "Na FIBA o técnico NÃO pede tempo gritando pro árbitro na quadra — pede à mesa e só vale na parada ou cesta sofrida!",
      cameras: BB_CAM,
      variants: [
        { id: "after-score", label: "Após Cesta Sofrida (Pode Pedir!)", badge: "LIBERADO", badgeType: "ok", desc: "A equipe que SOFREU a cesta pode ter pedido tempo à mesa e recebe o timeout antes de repor a bola!" },
        { id: "live-call", label: "Durante Bola Viva (Não Para!)", badge: "ESPERA PARADA", badgeType: "warn", desc: "Diferente da NBA, na FIBA os jogadores NÃO podem pedir tempo durante bola viva!" },
      ],
      keyPoints: [
        "1º tempo (1º+2º quarto): 2 tempos por equipe. 2º tempo (3º+4º quarto): 3 tempos (máx 2 nos últimos 2min do 4ºQ).",
        "Cada prorrogação dá direito a 1 pedido de tempo.",
        "Cada timeout dura 1 minuto (60 segundos).",
      ],
      commonMistake: "Ver jogadores na NBA pedirem tempo segurando a bola e achar que vale na FIBA/NBB.",
      vcPrompt: "Um jogador da seleção brasileira está encurralado na lateral durante bola viva na Olimpíada (FIBA) e faz o gesto de 'T' pedindo tempo. O árbitro para o jogo?",
      vcOptions: ["Sim, igual na NBA", "Não! Na FIBA só o técnico pede à mesa e só para em bola morta ou após cesta sofrida", "Dá falta técnica"],
      vcCorrect: 1,
      vcExplanation: "Na regra FIBA, apenas o técnico solicita à mesa e nunca durante bola viva!",
      vcVariant: "live-call",
      quiz: {
        question: "Quantos pedidos de tempo no máximo uma equipe pode usar nos últimos 2 minutos do 4º quarto na FIBA?",
        options: ["Todos os 3", "No máximo 2 pedidos de tempo", "Apenas 1"],
        correct: 1,
        explanation: "Mesmo tendo 3 tempos no 2º tempo, no máximo 2 podem ser usados nos últimos 2 minutos do 4º quarto!",
      },
      scenes: {
        "after-score": {
          players: [{ x0: 14, z0: 7, yaw: 0, team: "B1", ring: "#22c55e" }, { x0: 10, z0: 4, yaw: -Math.PI * 0.7, team: "REF", armL: 2.2, armR: 2.2 }],
          labels: [{ x: 10, y: 4.3, z: 4, text: "SOFREU CESTA · TEMPO CONCEDIDO!", bg: "#fff", icon: "ok" }],
          caption: "Após *cesta sofrida* ou bola morta, o *tempo pedido à mesa* é concedido!",
        },
        "live-call": {
          players: [{ x0: 2, z0: 6, yaw: Math.PI / 2, team: "B1", armL: 2.2, armR: 2.2, ring: "#ffd21f" }],
          ball: { x0: 2.4, z0: 6, x1: 2.4, z1: 6, y0: 1.5, y1: 1.5, t0: 0.5, dur: 1 },
          labels: [{ x: 2, y: 4.3, z: 6, text: "BOLA VIVA NA FIBA · NÃO PARA!", bg: "#ffd21f" }],
          caption: "Na FIBA, jogador *não para o jogo* pedindo tempo com *bola viva*!",
        },
      },
    }),

    // ==================== +14 VÔLEI (7..20) ====================
    makeRule({
      id: "vb-bola-linha",
      sport: "volleyball",
      law: "Regra 8 · FIVB",
      icon: "📏",
      title: "Bola na Linha: Dentro vs Fora",
      subtitle: "Por que a linha pertence à quadra e o critério do contato mínimo",
      shortTip: "Se 1 milímetro da marca da bola encostar na linha branca, a bola é 100% DENTRO!",
      cameras: [{ id: "line", label: "Linha Lateral", cam: [4, 4.5, 9, 4, 0.4, 4.5, 38] }, { id: "top", label: "De Cima", cam: [4, 10, 4.5, 4, 0, 4.5, 42] }],
      variants: [
        { id: "touch-line", label: "Raspou a Borda da Linha (DENTRO!)", badge: "BOLA DENTRO", badgeType: "ok", desc: "As linhas brancas fazem parte da quadra de jogo: qualquer contato mínimo valida o ponto." },
        { id: "all-out", label: "100% Além da Linha (FORA!)", badge: "BOLA FORA", badgeType: "x", desc: "Apenas quando toda a área de contato da bola no chão fica fora da linha branca." },
      ],
      keyPoints: [
        "As linhas têm 5 cm de largura e pertencem integralmente à quadra.",
        "No Desafio (Challenge), olha-se a área de contato da bola no piso, não a sombra.",
        "Se bater no chão fora e depois rolar para cima da linha, continua fora!",
      ],
      commonMistake: "Gritar 'fora!' porque a maior parte da bola estava do lado de fora da linha.",
      vcPrompt: "No desafio de vídeo, 90% da bola toca fora da linha, mas 10% da base encosta na linha branca. Ponto para quem?",
      vcOptions: ["Bola fora", "Bola DENTRO! Ponto para quem atacou", "Repete o ponto"],
      vcCorrect: 1,
      vcExplanation: "As linhas fazem parte da quadra — qualquer contato mínimo é BOLA DENTRO!",
      quiz: {
        question: "Se a bola quica no chão claramente fora, mas com o efeito gira e bate na linha logo depois, é dentro?",
        options: ["Sim", "Não! Vale apenas o primeiro ponto de impacto no chão", "Depende do 2º árbitro"],
        correct: 1,
        explanation: "O que determina dentro ou fora é exclusivamente a marca do primeiro impacto no solo!",
      },
      scenes: {
        "touch-line": {
          zone: [4, 4.5, 1.4, 0.5, "#22c55e"],
          ball: { x0: 4, z0: 4.5, y0: 2.5, x1: 4, z1: 4.65, y1: 0.34, t0: 0.8, dur: 1.5 },
          labels: [{ x: 4, y: 1.8, z: 4.65, text: "ENCOSTOU NA LINHA · DENTRO!", bg: "#fff", icon: "ok" }],
          caption: "Qualquer contato na *linha branca*: *BOLA DENTRO*!",
        },
        "all-out": {
          zone: [4, 4.5, 1.4, 0.5, "#ff2e4d"],
          ball: { x0: 4, z0: 4.5, y0: 2.5, x1: 4, z1: 5.3, y1: 0.34, t0: 0.8, dur: 1.5 },
          labels: [{ x: 4, y: 1.8, z: 5.3, text: "100% ALÉM DA LINHA · FORA!", bg: "#ff2e4d", fg: "#fff", icon: "x" }],
          caption: "Todo o contato *fora da linha branca*: *BOLA FORA*!",
        },
      },
    }),

    makeRule({
      id: "vb-pe",
      sport: "volleyball",
      law: "Regra 9 · FIVB",
      icon: "👟",
      title: "Defesa com o Pé no Vôlei",
      subtitle: "Qualquer parte do corpo pode tocar a bola — inclusive os pés",
      shortTip: "Pode salvar com o pé, joelho, cabeça ou ombro — conta como um toque normal da equipe!",
      cameras: VB_CAM,
      variants: [
        { id: "foot-save", label: "Salvou com o Pé (100% Legal!)", badge: "DEFESA LEGAL", badgeType: "ok", desc: "Mesmo dando um chute reflexo para salvar bola no chão, o contato com o pé é totalmente válido!" },
        { id: "two-hits-foot", label: "Chutou 2x Seguidas (Falta!)", badge: "2 TOQUES", badgeType: "x", desc: "Se não for o 1º toque da equipe em ação única, tocar duas vezes seguidas com o pé continua sendo dois toques." },
      ],
      keyPoints: [
        "Desde 1995 qualquer parte do corpo é permitida no contato com a bola.",
        "Se for o 1º toque da equipe, até dois contatos rápidos em ação única de defesa são aceitos.",
        "Não pode chutar a bola no saque (o saque deve ser batido com a mão ou braço!).",
      ],
      commonMistake: "Achar que usar o pé no vôlei só vale em defesa involuntária ou só para o Líbero.",
      vcPrompt: "O ponteiro dá um passe intencional usando o pé (estilo embaixadinha) para o levantador. É permitido?",
      vcOptions: ["Não, só vale se bater sem querer", "Sim! Qualquer jogador pode tocar intencionalmente com o pé", "Só o Líbero pode usar o pé"],
      vcCorrect: 1,
      vcExplanation: "A regra permite tocar a bola com qualquer parte do corpo — inclusive intencionalmente com o pé!",
      quiz: {
        question: "É permitido sacar (iniciar o ponto) chutando a bola com o pé?",
        options: ["Sim", "Não! No saque a bola deve ser golpeada com uma das mãos ou qualquer parte do braço", "Só no tie-break"],
        correct: 1,
        explanation: "Durante o rali vale o pé; no SAQUE a regra exige golpe com mão ou braço!",
      },
      scenes: {
        "foot-save": {
          players: [{ x0: -5, z0: 0, yaw: Math.PI / 2, team: "LIB", ring: "#22c55e" }, { x0: -2, z0: 1.5, yaw: Math.PI / 2, team: "V1" }],
          ball: { x0: -5, z0: 0, y0: 0.4, x1: -2, z1: 1.5, y1: 2.6, peak: 1.6, t0: 1.0, dur: 1.8 },
          labels: [{ x: -5, y: 3.8, z: 0, text: "DEFESA COM O PÉ · LEGAL!", bg: "#fff", icon: "ok" }],
          caption: "Qualquer parte do corpo vale no vôlei — *inclusive os pés*!",
        },
        "two-hits-foot": {
          players: [{ x0: -5, z0: 0, yaw: Math.PI / 2, team: "V1", ring: "#ff2e4d" }],
          ball: { x0: -5, z0: 0, y0: 0.4, x1: -5, z1: 0, y1: 1.2, t0: 1.0, dur: 1.5 },
          labels: [{ x: -5, y: 3.8, z: 0, text: "2 TOQUES NO MESMO LANCE!", bg: "#ff2e4d", fg: "#fff", icon: "x" }],
          caption: "Conta como *toque normal*: dar *dois toques* seguidos continua sendo falta!",
        },
      },
    }),

    makeRule({
      id: "vb-antena",
      sport: "volleyball",
      law: "Regra 10 · FIVB",
      icon: "💈",
      title: "Bola na Antena e Espaço de Cruzamento",
      subtitle: "Para que servem as hastes vermelhas e brancas nas pontas da rede",
      shortTip: "A bola só pode cruzar para o outro lado ENTRE as duas antenas. Tocou na antena = BOLA FORA!",
      cameras: VB_CAM,
      variants: [
        { id: "hit-antenna", label: "Bateu na Antena / Fora Dela (Fora!)", badge: "BOLA FORA", badgeType: "x", desc: "Se a bola toca na antena (ou passa por cima/fora dela rumo à quadra adversária), ponto do outro time!" },
        { id: "between-ok", label: "Passou Entre as Antenas (Válido)", badge: "VÁLIDO", badgeType: "ok", desc: "Todo o espaço vertical ilimitado acima da rede entre as antenas é o espaço de cruzamento." },
      ],
      keyPoints: [
        "As antenas delimitam lateralmente o espaço de cruzamento (9 metros).",
        "Mesmo passando 3 metros acima da fita, se passar alinhado por fora da antena, é fora!",
        "Tocar a antena com o corpo durante o jogo também é falta na rede.",
      ],
      commonMistake: "Achar que se a bola passar bem alto por cima da antena, vale.",
      vcPrompt: "Um ataque desvia no bloqueio, raspa na antena vermelha e branca e cai dentro da quadra adversária. Ponto de quem?",
      vcOptions: ["De quem atacou", "Do adversário (bola que toca na antena é FORA!)", "Volta o ponto"],
      vcCorrect: 1,
      vcExplanation: "Qualquer contato da bola com a antena resulta em bola fora imediata!",
      quiz: {
        question: "Até que altura se estende o espaço de cruzamento entre as duas antenas?",
        options: ["Apenas 1 metro acima da antena", "Altura ilimitada até o teto/céu, entre as projeções verticais das antenas", "Até 5 metros"],
        correct: 1,
        explanation: "A extensão imaginária das antenas sobe verticalmente de forma ilimitada!",
      },
      scenes: {
        "hit-antenna": {
          wallX: 0, wallZ0: 4.3, wallZ1: 4.7, wallH: 3.4, wallCol: "#ff2e4d",
          players: [{ x0: -2.2, z0: 3.8, yaw: Math.PI / 2, team: "V1", ring: "#ff2e4d" }],
          ball: { x0: -2.0, z0: 3.8, y0: 2.8, x1: 2.5, z1: 4.5, y1: 1.5, t0: 1.0, dur: 1.8 },
          labels: [{ x: 0, y: 3.8, z: 4.5, text: "TOCOU NA ANTENA · FORA!", bg: "#ff2e4d", fg: "#fff", icon: "x" }],
          caption: "Bola que *toca a antena* ou passa fora dela: *bola fora*!",
        },
        "between-ok": {
          players: [{ x0: -2.0, z0: 0, yaw: Math.PI / 2, team: "V1", ring: "#22c55e" }],
          ball: { x0: -1.8, z0: 0, y0: 2.9, x1: 5.5, z1: 0, y1: 0.6, peak: 1.2, t0: 1.0, dur: 1.8 },
          labels: [{ x: 0, y: 3.8, z: 0, text: "ENTRE AS ANTENAS · VALE!", bg: "#fff", icon: "ok" }],
          caption: "Cruzou *entre as duas antenas*: *jogada 100% válida*!",
        },
      },
    }),

    makeRule({
      id: "vb-saque-rede",
      sport: "volleyball",
      law: "Regra 12 · FIVB",
      icon: "🎾",
      title: "Saque que Toca na Rede (Ace de Fita!)",
      subtitle: "Por que a regra mudou e hoje o saque que resvala na rede vale normalmente",
      shortTip: "Desde 2001, o saque pode bater na borda superior da rede e passar para o outro lado — segue o jogo!",
      cameras: VB_CAM,
      variants: [
        { id: "net-pass", label: "Bateu na Fita e Passou (VALE!)", badge: "SAQUE VÁLIDO", badgeType: "ok", desc: "A bola de saque bate na borda branca da rede, cai do lado adversário dentro da quadra: ponto válido!" },
        { id: "net-stay", label: "Bateu na Rede e Não Passou (Fora!)", badge: "FALTA NO SAQUE", badgeType: "x", desc: "Se a bola bate na rede e cai do próprio lado ou passa por baixo/fora da antena: ponto do adversário." },
      ],
      keyPoints: [
        "Diferente do tênis, no vôlei NÃO se repete saque que toca na rede ('let').",
        "Mas se o saque bater na antena, é falta!",
        "Mesmo tocando na rede, o saque continua proibido de ser bloqueado.",
      ],
      commonMistake: "Gritar 'queima!' ou 'volta!' quando o saque resvala na fita e cai dentro do campo adversário.",
      vcPrompt: "O saque bate na fita branca superior da rede, muda de trajetória e cai dentro da quadra adversária sem ninguém alcançar. Ponto de quem?",
      vcOptions: ["Volta o saque (let)", "PONTO para quem sacou (Ace válido!)", "Ponto para quem recebia"],
      vcCorrect: 1,
      vcExplanation: "Pela Regra 12 da FIVB, a bola de saque pode tocar a rede ao cruzá-la!",
      quiz: {
        question: "Um saque bate na fita superior da rede, cruza e cai em cima da antena. Vale?",
        options: ["Sim, tocou na rede antes", "Não! Tocou na antena = bola fora (ponto do adversário)", "Repete o saque"],
        correct: 1,
        explanation: "Tocar na rede vale; tocar na antena continua sendo bola fora!",
      },
      scenes: {
        "net-pass": {
          players: [{ x0: -9.5, z0: 0, yaw: Math.PI / 2, team: "V1", ring: "#22c55e" }],
          ball: { x0: -9.0, z0: 0, y0: 2.2, x1: 3.0, z1: 0, y1: 0.4, peak: 1.5, t0: 0.8, dur: 2.2 },
          labels: [{ x: 0, y: 3.4, z: 0, text: "TOCOU NA REDE E PASSOU · VALE!", bg: "#fff", icon: "ok" }],
          caption: "Saque que *toca a rede e passa*: *100% válido* (não volta)!",
        },
        "net-stay": {
          players: [{ x0: -9.5, z0: 0, yaw: Math.PI / 2, team: "V1", ring: "#ff2e4d" }],
          ball: { x0: -9.0, z0: 0, y0: 1.8, x1: -0.2, z1: 0, y1: 1.2, t0: 0.8, dur: 1.8 },
          labels: [{ x: -0.5, y: 3.0, z: 0, text: "FICOU NA REDE · PONTO ADVERSÁRIO!", bg: "#ff2e4d", fg: "#fff", icon: "x" }],
          caption: "Bola ficou na rede ou *não cruzou*: *ponto adversário*!",
        },
      },
    }),

    makeRule({
      id: "vb-teto",
      sport: "volleyball",
      law: "Regra 9 · FIVB",
      icon: "🏟️",
      title: "Bola no Teto do Ginásio",
      subtitle: "Quando a bola que bate no teto continua viva e quando é fora",
      shortTip: "Bateu no teto e caiu DO MESMO LADO (tendo toques restantes) = SEGUE! Caiu do lado adversário = FORA!",
      cameras: VB_CAM,
      variants: [
        { id: "same-side", label: "Bateu no Teto e Voltou Pro Mesmo Lado", badge: "SEGUE O JOGO!", badgeType: "ok", desc: "Se a equipe defendeu e a bola bateu no teto voltando para sua própria quadra (no 1º ou 2º toque), o jogo continua!" },
        { id: "other-side", label: "Bateu no Teto e Foi Pro Outro Lado", badge: "BOLA FORA!", badgeType: "x", desc: "Se a bola toca o teto e atravessa para o campo adversário, é considerada bola fora!" },
      ],
      keyPoints: [
        "Só vale quando a bola permanece do MESMO lado de quem a tocou antes do teto.",
        "Se bater no teto após o 3º toque da equipe (que teria que ir para o outro lado), mesmo caindo do mesmo lado será 4 toques / chão.",
        "Bater no teto diretamente no saque = falta de saque.",
      ],
      commonMistake: "Parar o rali automaticamente gritando 'teto!' quando a defesa sobe uma bola alta e ela volta para a própria levantadora.",
      vcPrompt: "No 1º toque (recepção), a bola sobe demais, bate no teto do ginásio e cai na mão do próprio levantador, que levanta para o ataque. O rali continua?",
      vcOptions: ["Não, bateu no teto é fora", "Sim! Como voltou para o mesmo lado dentro dos 3 toques, segue o jogo!", "Só vale no vôlei de praia"],
      vcCorrect: 1,
      vcExplanation: "Nas regras de ginásio coberto, bola no teto que volta ao próprio lado (com toques disponíveis) segue em jogo!",
      quiz: {
        question: "E se a bola bater no teto e cair dentro da quadra ADVERSÁRIA?",
        options: ["Ponto de quem bateu", "Bola FORA — ponto para o adversário!", "Repete o ponto"],
        correct: 1,
        explanation: "A bola só continua viva se permanecer do mesmo lado de quem a jogou!",
      },
      scenes: {
        "same-side": {
          players: [{ x0: -6, z0: 0, yaw: Math.PI / 2, team: "LIB", ring: "#22c55e" }, { x0: -2, z0: 1, yaw: 0, team: "V1" }],
          ball: { x0: -6, z0: 0, y0: 1.5, x1: -2, z1: 1, y1: 2.8, peak: 4.5, t0: 0.8, dur: 2.2 },
          labels: [{ x: -4, y: 5.5, z: 0.5, text: "TETO -> MESMO LADO · SEGUE!", bg: "#fff", icon: "ok" }],
          caption: "Bateu no teto e *voltou para o próprio lado*: *segue o jogo*!",
        },
        "other-side": {
          players: [{ x0: -5, z0: 0, yaw: Math.PI / 2, team: "V1", ring: "#ff2e4d" }],
          ball: { x0: -5, z0: 0, y0: 1.5, x1: 4, z1: 0, y1: 1.0, peak: 4.5, t0: 0.8, dur: 2.2 },
          labels: [{ x: 1, y: 5.5, z: 0, text: "TETO -> OUTRO LADO · FORA!", bg: "#ff2e4d", fg: "#fff", icon: "x" }],
          caption: "Bateu no teto e *passou pro lado adversário*: *bola fora*!",
        },
      },
    }),

    makeRule({
      id: "vb-recuperacao-fora",
      sport: "volleyball",
      law: "Regra 10 · FIVB",
      icon: "🏃",
      title: "Recuperação Fora da Antena",
      subtitle: "A jogada incrível de buscar a bola na zona livre do adversário",
      shortTip: "Passou POR FORA da antena no 1º toque? Pode ir até o lado adversário e devolver POR FORA da mesma antena!",
      cameras: VB_CAM,
      variants: [
        { id: "out-back", label: "Voltou Por Fora da Mesma Antena (Legal!)", badge: "JOGADA VÁLIDA", badgeType: "ok", desc: "Desde que ainda tenha toques e passe por fora da antena nos dois trajetos (ida e volta), é 100% legal!" },
        { id: "return-inside", label: "Devolveu Por Dentro das Antenas (Falta!)", badge: "ERRO DE ROTA", badgeType: "x", desc: "Se foi para lá por fora da antena e voltou por DENTRO entre as antenas: falta!" },
      ],
      keyPoints: [
        "O jogador pode pisar na ZONA LIVRE adversária (fora das linhas da quadra!) para salvar essa bola.",
        "Adversários NÃO podem atrapalhar o jogador que está tentando recuperar a bola.",
        "Não vale para o 3º toque (a devolução ao colega precisa passar por fora da antena para depois ser atacada por dentro).",
      ],
      commonMistake: "Achar que o jogador não pode ir para além da linha central na zona livre fora da quadra.",
      vcPrompt: "Após defesa ruim, a bola passa por fora da antena direita rumo à zona livre adversária. O levantador corre por fora da quadra e devolve a bola pelo mesmo lado externo da antena. Vale?",
      vcOptions: ["Não, invadiu o lado adversário", "Sim! É a regra oficial de recuperação pelo espaço externo", "Só se for de manchete"],
      vcCorrect: 1,
      vcExplanation: "Bola que cruzou fora da antena (1º ou 2º toque) pode ser recuperada na zona livre adversária e devolvida pelo mesmo lado externo!",
      quiz: {
        question: "Um adversário entra propositalmente na frente para impedir que você recupere uma bola na zona livre dele. O que acontece?",
        options: ["Nada, a zona livre é dele", "É falta do adversário — ele não pode impedir a tentativa de recuperação", "Bola presa"],
        correct: 1,
        explanation: "Pela Regra 10.1.2, os adversários não podem obstruir a tentativa de recuperação na zona livre!",
      },
      scenes: {
        "out-back": {
          players: [{ x0: -2, z0: 4.5, x1: 2.5, z1: 5.5, yaw: Math.PI / 2, team: "V1", ring: "#22c55e" }, { x0: -3, z0: 1.5, yaw: 0, team: "V1" }],
          ball: { x0: 2.5, z0: 5.5, y0: 2.0, x1: -3, z1: 1.5, y1: 2.8, peak: 1.8, t0: 1.0, dur: 2.0 },
          labels: [{ x: 2.5, y: 4.2, z: 5.5, text: "DEVOLVEU P/ FORA DA ANTENA · VALE!", bg: "#fff", icon: "ok" }],
          caption: "Devolveu *por fora da mesma antena* para o colega atacar: *jogada legal*!",
        },
        "return-inside": {
          players: [{ x0: 2.5, z0: 5.5, yaw: -Math.PI / 2, team: "V1", ring: "#ff2e4d" }],
          ball: { x0: 2.5, z0: 5.5, y0: 2.0, x1: -3, z1: 0, y1: 2.5, t0: 1.0, dur: 2.0 },
          labels: [{ x: 0, y: 3.5, z: 2.5, text: "VOLTOU POR DENTRO · FALTA!", bg: "#ff2e4d", fg: "#fff", icon: "x" }],
          caption: "Saiu por fora da antena e *voltou por dentro*: *falta*!",
        },
      },
    }),

    makeRule({
      id: "vb-conducao",
      sport: "volleyball",
      law: "Regra 9 · FIVB",
      icon: "🤲",
      title: "Condução (Carregada) vs Toque Limpo",
      subtitle: "Por que segurar ou empurrar a bola é falta e quando a largada vale",
      shortTip: "A bola deve ser REBATIDA (golpe rápido), nunca retida ou acompanhada com a mão!",
      cameras: VB_CAM,
      variants: [
        { id: "carry-foul", label: "Segurou / Empurrou a Bola (Condução)", badge: "CONDUÇÃO · FALTA", badgeType: "x", desc: "A bola repousa nas mãos/dedos ou é carregada em trajetória longa antes de ser solta: falta de condução!" },
        { id: "tip-legal", label: "Largada Rápida com Ponta dos Dedos (Legal)", badge: "LARGADA LEGAL", badgeType: "ok", desc: "Toque curto e seco com os dedos rígidos empurrando a bola sobre o bloqueio é 100% legal!" },
      ],
      keyPoints: [
        "No vôlei a bola nunca pode parar ou repousar no contato (deve ser golpeada).",
        "No 1º toque defensivo de ataque muito forte, a arbitragem tolera um contato ligeiramente mais longo se não houver retenção intencional.",
        "Giro da bola após levantamento NÃO prova condução nem dois toques.",
      ],
      commonMistake: "Reclamar de condução em toda largada de ponta de dedos só porque foi lenta e colocada.",
      vcPrompt: "Um atacante salta, segura a bola por meio segundo com a palma aberta e a joga no fundo da quadra mudando de direção no ar. Qual a marcação?",
      vcOptions: ["Largada perfeita", "Falta de Condução (retenção da bola)", "Ponto válido"],
      vcCorrect: 1,
      vcExplanation: "Segurar ou acompanhar a bola mudando sua direção enquanto ela repousa na mão é condução!",
      vcVariant: "carry-foul",
      quiz: {
        question: "Qual a característica principal de uma 'largada' legal por cima do bloqueio?",
        options: ["Segurar a bola para escolher o lugar", "Golpe curto e limpo com a ponta dos dedos sem reter a bola", "Usar as duas mãos empurrando para baixo"],
        correct: 1,
        explanation: "A largada legal é um toque seco e rápido sem que a bola repouse nos dedos!",
      },
      scenes: {
        "carry-foul": {
          players: [{ x0: -1.5, z0: 0, jump: 1.1, yaw: Math.PI / 2, team: "V1", armR: 2.5, ring: "#ff2e4d" }],
          ball: { x0: -1.2, z0: 0, y0: 3.1, x1: 2.0, z1: 2.0, y1: 1.5, t0: 1.5, dur: 1.8 },
          labels: [{ x: -1.5, y: 4.5, z: 0, text: "RETEVE A BOLA · CONDUÇÃO!", bg: "#ff2e4d", fg: "#fff", icon: "x" }],
          caption: "Bola *repousou ou foi empurrada*: falta de *condução*!",
        },
        "tip-legal": {
          players: [{ x0: -1.5, z0: 0, jump: 1.1, yaw: Math.PI / 2, team: "V1", armR: 2.6, ring: "#22c55e" }],
          ball: { x0: -1.2, z0: 0, y0: 3.2, x1: 2.8, z1: 0, y1: 0.5, peak: 1.0, t0: 1.2, dur: 1.5 },
          labels: [{ x: -1.5, y: 4.5, z: 0, text: "TOQUE SECO · LARGADA LEGAL!", bg: "#fff", icon: "ok" }],
          caption: "Golpe rápido com *ponta dos dedos* sem reter: *largada legal*!",
        },
      },
    }),

    makeRule({
      id: "vb-joust",
      sport: "volleyball",
      law: "Regra 9 · FIVB",
      icon: "⚔️",
      title: "Disputa Simultânea na Rede (Joust)",
      subtitle: "Quando atacante e bloqueador empurram a bola juntos acima da rede",
      shortTip: "Se os dois tocam juntos na bola acima da rede, NÃO é condução — e quem receber do lado que cair tem mais 3 toques!",
      cameras: VB_CAM,
      variants: [
        { id: "joust-ok", label: "Empurrão Simultâneo no Alto (Legal!)", badge: "JOUST LEGAL", badgeType: "ok", desc: "Contato prolongado simultâneo acima da rede por dois adversários é permitido — o jogo segue!" },
        { id: "joust-extra", label: "Caiu em Um Lado -> +3 Toques!", badge: "3 TOQUES NOVOS", badgeType: "ok", desc: "Após o joust na rede, a equipe de cujo lado a bola cai tem direito a 3 novos toques!" },
      ],
      keyPoints: [
        "É uma exceção explícita à regra de condução/retenção.",
        "Se a bola cair fora após o toque simultâneo na rede, a falta é da equipe do lado OPOSTO ao que a bola caiu!",
        "E se o atacante/bloqueador tocar na fita da rede durante o joust, aí sim é falta na rede.",
      ],
      commonMistake: "Apitar condução ou dois toques quando atacante e bloqueador travam a bola juntos no alto da rede.",
      vcPrompt: "Atacante e bloqueador encostam na bola ao mesmo tempo sobre a rede, fazendo uma 'queda de braço' aérea, e a bola cai fora do lado do atacante. Ponto de quem?",
      vcOptions: ["Ponto do atacante", "Ponto do bloqueador (a falta é do lado oposto de onde a bola caiu fora!)", "Repete o ponto"],
      vcCorrect: 1,
      vcExplanation: "Se a bola sai após toque simultâneo, considera-se que o último toque foi do time do lado oposto!",
      quiz: {
        question: "Após um toque simultâneo (joust) na rede, a bola cai para o lado do Time A. Quantos toques o Time A ainda tem?",
        options: ["Apenas 2 toques", "3 novos toques completos!", "Nenhum, precisa passar de primeira"],
        correct: 1,
        explanation: "O toque simultâneo no alto da rede não consome os 3 toques da equipe em que a bola cai!",
      },
      scenes: {
        "joust-ok": {
          players: [
            { x0: -0.7, z0: 0, jump: 1.2, yaw: Math.PI / 2, team: "V1", armL: 2.8, armR: 2.8, ring: "#22c55e" },
            { x0: 0.7, z0: 0, jump: 1.2, yaw: -Math.PI / 2, team: "V2", armL: 2.8, armR: 2.8, ring: "#22c55e" },
          ],
          ball: { x0: 0, z0: 0, y0: 3.1, x1: 0, z1: 0, y1: 3.2, t0: 0.8, dur: 2.0 },
          labels: [{ x: 0, y: 4.5, z: 0, text: "TOQUE SIMULTÂNEO · SEGUE O JOGO!", bg: "#fff", icon: "ok" }],
          caption: "Disputa *simultânea acima da rede* (joust): *não é condução*!",
        },
        "joust-extra": {
          players: [
            { x0: -0.7, z0: 0, jump: 1.1, yaw: Math.PI / 2, team: "V1", ring: "#22c55e" },
            { x0: 0.7, z0: 0, jump: 1.1, yaw: -Math.PI / 2, team: "V2" },
          ],
          ball: { x0: 0, z0: 0, y0: 3.1, x1: -3.5, z1: 0, y1: 1.5, t0: 1.4, dur: 1.8 },
          labels: [{ x: -3.5, y: 3.5, z: 0, text: "CAIU AQUI -> +3 TOQUES NOVOS!", bg: "#fff", icon: "ok" }],
          caption: "Lado em que a bola cai após joust ganha *3 toques completos*!",
        },
      },
    }),

    makeRule({
      id: "vb-substituicao",
      sport: "volleyball",
      law: "Regra 15 · FIVB",
      icon: "🔄",
      title: "Substituições: 6 Por Set e Regra do Par",
      subtitle: "Como funciona a ida e volta do mesmo jogador no vôlei",
      shortTip: "Cada equipe tem 6 substituições por set — e quem sai só pode voltar no lugar daquele MESMO jogador!",
      cameras: VB_CAM,
      variants: [
        { id: "pair-ok", label: "Voltou Pelo Mesmo Jogador (Legal)", badge: "TROCA VÁLIDA", badgeType: "ok", desc: "Jogador A sai para entrada de B (1ª substituição). A só pode voltar no lugar de B (2ª substituição)!" },
        { id: "wrong-pair", label: "Tentou Entrar Por Outro (Ilegal)", badge: "TROCA ILEGAL", badgeType: "x", desc: "No mesmo set, um titular substituído não pode voltar no lugar de um terceiro jogador diferente!" },
      ],
      keyPoints: [
        "Máximo de 6 substituições por set por equipe (o Líbero tem trocas ilimitadas e NÃO conta nessas 6!).",
        "Na mesma rodada de bola morta, só podem entrar até 2 substituições se quiser (ou várias juntas).",
        "Em caso de lesão sem troca legal disponível, aplica-se a Substituição Excepcional.",
      ],
      commonMistake: "Achar que o Líbero consome as 6 substituições da equipe — trocas do Líbero são livres e ilimitadas!",
      vcPrompt: "No 1º set, o Levantador (10) sai para entrada do Oposto (5). Mais tarde, o técnico quer colocar o (10) de volta no lugar do Ponteiro (7). Pode?",
      vcOptions: ["Sim, tem 6 trocas livres", "Não! No mesmo set o (10) só pode voltar na vaga do (5)", "Só no tie-break"],
      vcCorrect: 1,
      vcExplanation: "Titular que saiu só pode reentrar na vaga exata de quem o substituiu naquele set!",
      vcVariant: "wrong-pair",
      quiz: {
        question: "Quantas substituições de Líbero são permitidas por set?",
        options: ["Apenas 6", "Ilimitadas (precisa ter pelo menos 1 rali entre uma troca e outra)", "Apenas 2"],
        correct: 1,
        explanation: "As substituições de Líbero são ilimitadas, desde que haja pelo menos 1 rali completo entre elas!",
      },
      scenes: {
        "pair-ok": {
          players: [{ x0: -2, z0: -4.2, x1: -2, z1: -2.0, yaw: 0, team: "V1", ring: "#22c55e" }, { x0: -2, z0: -1.5, x1: -2, z1: -5.2, yaw: Math.PI, team: "V1" }],
          labels: [{ x: -2, y: 3.8, z: -2, text: "MESMA VAGA (A <-> B) · LEGAL!", bg: "#fff", icon: "ok" }],
          caption: "Entrou e voltou *na mesma vaga* (até 6 trocas/set): *legal*!",
        },
        "wrong-pair": {
          players: [{ x0: -2, z0: -4.8, yaw: 0, team: "V1", ring: "#ff2e4d" }],
          labels: [{ x: -2, y: 3.8, z: -4.8, text: "VAGA DIFERENTE · ILEGAL!", bg: "#ff2e4d", fg: "#fff", icon: "x" }],
          caption: "Titular que saiu não pode voltar *em outro jogador* no mesmo set!",
        },
      },
    }),

    makeRule({
      id: "vb-sets-tiebreak",
      sport: "volleyball",
      law: "Regra 6 · FIVB",
      icon: "🏆",
      title: "Sets de 25 Pontos vs Tie-Break de 15",
      subtitle: "Diferença mínima de 2 pontos, troca de lado no ponto 8 e vencedor",
      shortTip: "Sets 1 a 4 vão a 25 pontos; o 5º set (tie-break) vai a 15 pontos com troca de quadra no ponto 8!",
      cameras: VB_CAM,
      variants: [
        { id: "set-25", label: "Sets 1 a 4 (25 Pts + Dif. 2)", badge: "25 PONTOS", badgeType: "ok", desc: "Se empatar em 24x24, o set continua sem teto máximo até alguém abrir 2 pontos (ex: 26x24, 30x28)." },
        { id: "tiebreak-15", label: "5º Set Tie-Break (15 Pts + Troca no 8)", badge: "15 PONTOS", badgeType: "warn", desc: "No tie-break, vence quem chegar a 15 pontos (diferença de 2), e as equipes trocam de lado no 8º ponto!" },
      ],
      keyPoints: [
        "Não existe teto máximo (ex: 27x25, 32x30) — precisa sempre abrir 2 pontos.",
        "No tie-break (5º set), realiza-se um novo sorteio para saque e lado da quadra.",
        "Quando a primeira equipe atinge 8 pontos no 5º set, troca-se de lado mantendo o mesmo sacador!",
      ],
      commonMistake: "Achar que no ponto 8 do tie-break muda quem está sacando — apenas se troca de lado e continua o mesmo sacador!",
      vcPrompt: "No 5º set decisivo (tie-break), o placar chega em 14x14. Até quanto vai agora?",
      vcOptions: ["15 pontos (morte súbita)", "Continua sem limite até alguém abrir 2 pontos de vantagem (ex: 16x14)", "17 pontos máximo"],
      vcCorrect: 1,
      vcExplanation: "Tanto nos sets de 25 quanto no tie-break de 15, sempre é necessário abrir 2 pontos!",
      quiz: {
        question: "Quando as equipes trocam de lado durante o 5º set (tie-break)?",
        options: ["No ponto 10", "Quando a primeira equipe atinge 8 pontos", "Não troca no 5º set"],
        correct: 1,
        explanation: "Ao atingir 8 pontos no 5º set, as equipes trocam de quadra imediatamente!",
      },
      scenes: {
        "set-25": {
          cheer: 0.9,
          players: [{ x0: -4, z0: 0, yaw: Math.PI / 2, team: "V1", armL: 2.7, armR: 2.7, ring: "#22c55e" }],
          labels: [{ x: -4, y: 4.0, z: 0, text: "25x23 (ABRIU 2 PTS) · FIM DO SET!", bg: "#fff", icon: "ok" }],
          caption: "Sets 1 a 4 vão até *25 pontos* (sempre abrindo *2 de vantagem*)!",
        },
        "tiebreak-15": {
          players: [{ x0: -3, z0: 0, x1: 3, z1: 0, yaw: Math.PI / 2, team: "V1", ring: "#ffd21f" }, { x0: 3, z0: 2, x1: -3, z1: 2, yaw: -Math.PI / 2, team: "V2" }],
          labels: [{ x: 0, y: 4.0, z: 0, text: "8º PONTO NO TIE-BREAK · TROCA LADO!", bg: "#ffd21f" }],
          caption: "No *5º set (15 pts)*, troca de quadra quando alguém chega a *8 pontos*!",
        },
      },
    }),

    makeRule({
      id: "vb-barreira-saque",
      sport: "volleyball",
      law: "Regra 12 · FIVB",
      icon: "🙈",
      title: "Barreira no Saque (Screening)",
      subtitle: "Proibição de esconder o sacador ou a trajetória da bola na hora do saque",
      shortTip: "Os colegas do sacador não podem formar paredão pulando ou levantando os braços para tampar a visão da recepção!",
      cameras: VB_CAM,
      variants: [
        { id: "screen-foul", label: "Paredão Escondendo o Saque (Falta!)", badge: "BARREIRA · FALTA", badgeType: "x", desc: "Jogadores agrupados com braços elevados impedindo que os adversários vejam o sacador e a trajetória da bola." },
        { id: "spread-ok", label: "Posicionamento Aberto (Legal)", badge: "SAQUE LEGAL", badgeType: "ok", desc: "Jogadores na frente abaixados ou separados permitindo visão clara do sacador e da bola." },
      ],
      keyPoints: [
        "É proibido fazer barreira individual ou coletiva no momento do saque.",
        "Hoje a regra proíbe inclusive levantar as mãos acima da cabeça enquanto a bola está sendo sacada sobre eles.",
        "Se o árbitro marcar barreira: ponto e saque para quem ia receber.",
      ],
      commonMistake: "Achar que é normal ficar 3 jogadores colados na rede com os braços erguidos tampando o saque viagem.",
      vcPrompt: "Dois atacantes ficam colados ombro a ombro com os braços levantados exatamente na trajetória do saque para esconder a bola da recepção. O que marcar?",
      vcOptions: ["Tática válida", "Falta de Barreira (Screening) — ponto e saque adversário!", "Repete o saque"],
      vcCorrect: 1,
      vcExplanation: "Esconder o sacador e a trajetória da bola agrupando jogadores ou erguendo braços é falta de barreira!",
      vcVariant: "screen-foul",
      quiz: {
        question: "Na regra atual da FIVB, jogadores do time sacador podem levantar os braços acima da cabeça durante o saque?",
        options: ["Sim, normalmente", "Não! Levantar braços acima da cabeça pode ser marcado como barreira se passar por eles", "Só o central pode"],
        correct: 1,
        explanation: "A FIVB passou a proibir erguer os braços acima da cabeça no saque para evitar barreira visual!",
      },
      scenes: {
        "screen-foul": {
          players: [
            { x0: -9.5, z0: 0, yaw: Math.PI / 2, team: "V1" },
            { x0: -2.0, z0: -0.6, yaw: Math.PI / 2, team: "V1", armL: 2.8, armR: 2.8, ring: "#ff2e4d" },
            { x0: -2.0, z0: 0.6, yaw: Math.PI / 2, team: "V1", armL: 2.8, armR: 2.8, ring: "#ff2e4d" },
          ],
          ball: { x0: -9.0, z0: 0, y0: 2.0, x1: 4.0, z1: 0, y1: 1.5, peak: 1.4, t0: 1.0, dur: 1.8 },
          labels: [{ x: -2.0, y: 4.2, z: 0, text: "TAMPOU O SAQUE · BARREIRA!", bg: "#ff2e4d", fg: "#fff", icon: "x" }],
          caption: "Agrupar e *erguer braços tampando o saque*: falta de *barreira*!",
        },
        "spread-ok": {
          players: [
            { x0: -9.5, z0: 0, yaw: Math.PI / 2, team: "V1" },
            { x0: -2.0, z0: -2.6, yaw: Math.PI / 2, team: "V1", ring: "#22c55e" },
            { x0: -2.0, z0: 2.6, yaw: Math.PI / 2, team: "V1", ring: "#22c55e" },
          ],
          ball: { x0: -9.0, z0: 0, y0: 2.0, x1: 4.0, z1: 0, y1: 1.2, peak: 1.6, t0: 1.0, dur: 1.8 },
          labels: [{ x: -2.0, y: 4.0, z: 0, text: "VISÃO LIVRE · SAQUE LEGAL!", bg: "#fff", icon: "ok" }],
          caption: "Visão *desimpedida* do sacador e da trajetória: *saque legal*!",
        },
      },
    }),

    makeRule({
      id: "vb-segundo-arbitro",
      sport: "volleyball",
      law: "Regra 24 · FIVB",
      icon: "🧑‍⚖️",
      title: "Função do 2º Árbitro e Tempos",
      subtitle: "O que o árbitro de baixo controla (linha central, 3m, rodízio e pedidos)",
      shortTip: "O 1º árbitro fica na cadeira alta; o 2º árbitro fica no chão controlando rede por baixo, linha central, rodízio e tempos!",
      cameras: VB_CAM,
      variants: [
        { id: "ref2-control", label: "Controle da Linha Central & Antena", badge: "2º ÁRBITRO", badgeType: "ok", desc: "O 2º árbitro vigia invasão na linha central, toque na rede do lado do bloqueio, falta de posição da equipe receptora e tempos!" },
        { id: "timeouts", label: "2 Pedidos de Tempo de 30s Por Set", badge: "2 TEMPOS / SET", badgeType: "warn", desc: "Cada equipe tem direito a 2 pedidos de tempo (30 segundos cada) por set, solicitados ao 2º árbitro." },
      ],
      keyPoints: [
        "O 2º árbitro autoriza substituições e pedidos de tempo (2 de 30s por set).",
        "Ele verifica o alinhamento de rodízio da equipe que RECEBE o saque (o 1º verifica quem SACA!).",
        "Também controla as invasões na linha central e toques na parte inferior da rede.",
      ],
      commonMistake: "Achar que o 2º árbitro só serve para segurar a plaquinha de substituição.",
      vcPrompt: "Quantos pedidos de tempo técnicos de 30 segundos cada equipe pode pedir por set no vôlei oficial?",
      vcOptions: ["1 pedido por set", "2 pedidos de 30 segundos por set", "4 pedidos por set"],
      vcCorrect: 1,
      vcExplanation: "Cada equipe tem direito a 2 pedidos de tempo regulares (30s) por set!",
      quiz: {
        question: "Qual dos dois árbitros verifica a falta de posição (rodízio) da equipe que está RECEBENDO o saque?",
        options: ["O 1º árbitro (cadeira alta)", "O 2º árbitro (embaixo, de frente para a recepção)", "O apontador"],
        correct: 1,
        explanation: "O 1º árbitro olha quem saca; o 2º árbitro confere a formação de quem recebe!",
      },
      scenes: {
        "ref2-control": {
          players: [{ x0: 0, z0: 5.5, yaw: Math.PI, team: "REF", mouth: 1, ring: "#22c55e" }, { x0: -0.6, z0: 0, yaw: Math.PI / 2, team: "V1" }],
          labels: [{ x: 0, y: 4.0, z: 5.5, text: "2º ÁRBITRO · REDE, POSIÇÃO E LINHA!", bg: "#fff", icon: "ok" }],
          caption: "O *2º árbitro* vigia invasão, toque na rede, *recepção e tempos*!",
        },
        timeouts: {
          players: [{ x0: 0, z0: 5.5, yaw: Math.PI, team: "REF", armL: 2.2, armR: 2.2, ring: "#ffd21f" }],
          labels: [{ x: 0, y: 4.0, z: 5.5, text: "2 TEMPOS DE 30s POR SET!", bg: "#ffd21f" }],
          caption: "Cada equipe tem *2 pedidos de tempo* de 30 segundos por set!",
        },
      },
    }),

    makeRule({
      id: "vb-cartoes",
      sport: "volleyball",
      law: "Regra 21 · FIVB",
      icon: "🟨",
      title: "Cartões no Vôlei (Amarelo = Aviso!)",
      subtitle: "Por que o Cartão Vermelho no vôlei vale PONTO imediato sem expulsar!",
      shortTip: "Atenção! No vôlei, Amarelo é só aviso; VERMELHO = penalidade (1 ponto pro adversário); AMARELO+VERMELHO JUNTOS = expulsão do set!",
      cameras: VB_CAM,
      variants: [
        { id: "red-point", label: "Cartão Vermelho (Dá 1 Ponto!)", badge: "VERMELHO = +1 PT", badgeType: "warn", desc: "Diferente do futebol, o Cartão Vermelho isolado no vôlei NÃO expulsa — ele dá 1 ponto e saque para o adversário!" },
        { id: "both-eject", label: "Amarelo + Vermelho Juntos (Expulsão)", badge: "EXPULSO DO SET", badgeType: "x", desc: "Segurar os dois cartões juntos na mesma mão expulsa o jogador pelo resto daquele set (ou do jogo se em mãos separadas!)." },
      ],
      keyPoints: [
        "Cartão Amarelo: advertência (sem perda de ponto).",
        "Cartão Vermelho: penalidade (adversário ganha 1 ponto e o saque!).",
        "Amarelo + Vermelho juntos (1 mão): expulsão do set. Em mãos separadas: desqualificação da partida!",
      ],
      commonMistake: "Achar que o jogador que levou Cartão Vermelho no vôlei precisa ir embora da quadra! Só sai se levar Amarelo+Vermelho juntos.",
      vcPrompt: "Um atacante reclama acintosamente com o árbitro, que levanta APENAS o Cartão Vermelho. O que acontece agora?",
      vcOptions: ["O atacante é expulso do jogo", "O adversário ganha 1 PONTO e o saque, e o atacante continua jogando!", "Apenas aviso verbal"],
      vcCorrect: 1,
      vcExplanation: "No vôlei, o Cartão Vermelho sozinho é 'Penalidade': vale 1 ponto + saque ao adversário, sem expulsão!",
      quiz: {
        question: "Como o árbitro do vôlei sinaliza uma EXPULSÃO pelo resto do set?",
        options: ["Cartão Vermelho sozinho", "Cartão Amarelo e Cartão Vermelho JUNTOS em uma única mão", "Dois cartões amarelos"],
        correct: 1,
        explanation: "Amarelo + Vermelho juntos na mesma mão = Expulsão do set; em mãos separadas = Desqualificação da partida!",
      },
      scenes: {
        "red-point": {
          players: [{ x0: 0, z0: -5.4, yaw: 0, team: "REF", card: "red", armR: 2.5, mouth: 1, ring: "#ffd21f" }, { x0: -3, z0: 0, yaw: Math.PI / 2, team: "V1" }],
          labels: [{ x: 0, y: 4.3, z: -5.4, text: "VERMELHO SOZINHO = +1 PONTO ADV.!", bg: "#ffd21f" }],
          caption: "No vôlei, *Vermelho sozinho* dá *1 ponto + saque* (sem expulsar)!",
        },
        "both-eject": {
          players: [{ x0: 0, z0: -5.4, yaw: 0, team: "REF", card: "red", armL: 2.5, armR: 2.5, mouth: 1, ring: "#ff2e4d" }],
          labels: [{ x: 0, y: 4.3, z: -5.4, text: "AMARELO + VERMELHO = EXPULSO DO SET!", bg: "#ff2e4d", fg: "#fff", icon: "x" }],
          caption: "Cartões *Amarelo e Vermelho juntos*: *expulsão do set*!",
        },
      },
    }),

    makeRule({
      id: "vb-touch-out",
      sport: "volleyball",
      law: "Regra 14 · FIVB",
      icon: "💥",
      title: "Explorar o Bloqueio (Touch Out)",
      subtitle: "Quando o desvio no bloqueio dá ponto de ataque mesmo caindo fora",
      shortTip: "Se o atacante explora as mãos do bloqueio e a bola sai da quadra, o ponto é de quem ATACOU!",
      cameras: VB_CAM,
      variants: [
        { id: "touch-out", label: "Bateu no Bloqueio e Saiu (Ponto Ataque!)", badge: "TOUCH OUT · PONTO", badgeType: "ok", desc: "A bola raspa nos dedos do bloqueador e cai fora da quadra: último toque foi do bloqueio = ponto do ataque!" },
        { id: "clean-out", label: "Passou Direto Sem Tocar Bloqueio (Fora!)", badge: "BOLA FORA", badgeType: "x", desc: "Se não tocou nos dedos do bloqueio e caiu além da linha, é bola fora (ponto do bloqueio/defesa)." },
      ],
      keyPoints: [
        "Qualquer raspão mínimo no bloqueio antes da bola sair dá o ponto ao atacante.",
        "Se a bola voltar e bater no próprio atacante antes de sair, aí o último toque é do atacante (ponto da defesa!).",
        "Por isso o Touch Out é uma das jogadas mais usadas contra bloqueios altos.",
      ],
      commonMistake: "Achar que se a bola bateu no bloqueio mas também tocou no atacante ao descer (sem ir direto para fora), ainda é touch out.",
      vcPrompt: "A cortada passa raspando na pontinha do dedo mindinho do bloqueador e cai 2 metros fora da linha de fundo. Ponto de quem?",
      vcOptions: ["Da defesa (bola fora)", "De quem ATACOU (Touch Out — último toque foi do bloqueio!)", "Repete o ponto"],
      vcCorrect: 1,
      vcExplanation: "Como o último toque antes de sair foi do bloqueio adversário, o ponto é do ataque!",
      quiz: {
        question: "O atacante larga a bola em cima do bloqueio, ela bate no bloqueador, resvala de volta no rosto do atacante e cai fora. Ponto de quem?",
        options: ["Do atacante", "Do bloqueio/defesa! O último toque foi do atacante antes de sair", "Repete o ponto"],
        correct: 1,
        explanation: "Vale sempre quem deu o ÚLTIMO toque antes da bola sair da quadra!",
      },
      scenes: {
        "touch-out": {
          players: [
            { x0: -1.5, z0: 0, jump: 1.1, yaw: Math.PI / 2, team: "V1", armR: 2.5, ring: "#22c55e" },
            { x0: 0.7, z0: 0, jump: 1.2, yaw: -Math.PI / 2, team: "V2", armL: 2.8, armR: 2.8 },
          ],
          ball: { x0: -1.0, z0: 0, y0: 3.1, x1: 6.0, z1: 5.5, y1: 0.5, peak: 1.5, t0: 1.0, dur: 1.8 },
          labels: [{ x: 0.7, y: 4.3, z: 0, text: "DESVIOU NO BLOQUEIO E SAIU · PONTO!", bg: "#fff", icon: "ok" }],
          caption: "Bateu no *bloqueio* e caiu fora: *ponto do ataque (Touch Out)*!",
        },
        "clean-out": {
          players: [{ x0: -1.5, z0: 0, jump: 1.1, yaw: Math.PI / 2, team: "V1", ring: "#ff2e4d" }],
          ball: { x0: -1.0, z0: 0, y0: 3.1, x1: 11.0, z1: 0, y1: 0.4, t0: 1.0, dur: 1.8 },
          labels: [{ x: 8.5, y: 2.2, z: 0, text: "SEM TOQUE NO BLOQUEIO · FORA!", bg: "#ff2e4d", fg: "#fff", icon: "x" }],
          caption: "Passou *direto sem desvio* e caiu fora: *ponto da defesa*!",
        },
      },
    }),
  ];

  if (global.RULES_DATA) {
    global.RULES_DATA = global.RULES_DATA.concat(EXTRA_42);
  }
})(window);
