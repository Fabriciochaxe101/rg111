"use strict";
// ===== ENRIQUECIMENTO ESTILO DUOLINGO PARA TODAS AS 12 REGRAS 3D =====
// Adiciona ícone, XP, dica rápida e um Desafio Visual conectado à cena 3D para cada lição.

(function (global) {
  const EXTRAS = {
    "fb-impedimento": {
      icon: "🚩",
      xp: 60,
      shortTip: "Olhe sempre para o momento em que o pé toca na bola — e ignore os braços!",
      visualChallenge: {
        variantId: "aligned",
        t: 1.5,
        cam: [33, 7.0, -22, 33, 1.5, 4, 42],
        prompt: "Gire ou observe a linha vermelha do penúltimo defensor neste passe. O atacante amarelo está exatamente alinhado. O que você marca?",
        options: [
          "Impedimento! O atacante tinha que estar atrás da linha",
          "Lance legal — mesma linha favorece o ataque",
          "Tiro livre indireto para a defesa",
        ],
        correct: 1,
        explanation: "Na mesma linha do penúltimo defensor, o atacante está em condição legal de jogo!",
      },
    },
    "fb-mao": {
      icon: "✋",
      xp: 60,
      shortTip: "Braço aberto aumenta o volume do corpo; braço colado em movimento natural segue.",
      visualChallenge: {
        variantId: "natural",
        t: 2.5,
        cam: [33, 4.5, 8.5, 41, 2.0, 0, 44],
        prompt: "Observe os braços do zagueiro vermelho ao bloquear a bola dentro da área. Qual é a decisão correta?",
        options: [
          "Pênalti! Toda bola na mão dentro da área é falta",
          "Segue o jogo — braços colados ao corpo em posição natural",
          "Cartão vermelho e pênalti",
        ],
        correct: 1,
        explanation: "Braço junto ao corpo sem ampliar o espaço corporal de forma antinatural não é infração!",
      },
    },
    "fb-dogso": {
      icon: "🟥",
      xp: 60,
      shortTip: "Fora da área = Vermelho. Dentro tentando a bola = Amarelo + Pênalti!",
      visualChallenge: {
        variantId: "inside-yellow",
        t: 2.0,
        cam: [24, 15, -14, 42, 1.5, 0, 46],
        prompt: "O zagueiro derrubou o atacante DENTRO da área (após a linha branca) tentando disputar a bola. Qual a punição?",
        options: [
          "Pênalti e Cartão Vermelho direto",
          "Pênalti e Cartão Amarelo (sem dupla punição)",
          "Falta fora da área e Amarelo",
        ],
        correct: 1,
        explanation: "Dentro da área com tentativa genuína de disputar a bola, a regra aplica Pênalti + Amarelo!",
      },
    },
    "fb-penalti": {
      icon: "🥅",
      xp: 60,
      shortTip: "Basta UM pé do goleiro sobre a linha do gol no instante exato do chute.",
      visualChallenge: {
        variantId: "gk-early",
        t: 2.5,
        cam: [52.5, 4.5, -13, 51, 1.5, 0, 44],
        prompt: "Olhe os pés do goleiro na linha verde no momento em que o batedor chuta e o goleiro espalma. O que fazer?",
        options: [
          "Validar a defesa e seguir o jogo",
          "Mandar repetir a cobrança por adiantamento",
          "Dar gol automático ao ataque",
        ],
        correct: 1,
        explanation: "Os dois pés saíram da linha antes do chute e ele defendeu — o pênalti volta!",
      },
    },
    "bb-3seg": {
      icon: "⏱️",
      xp: 60,
      shortTip: "Para zerar o relógio no garrafão, OS DOIS PÉS precisam sair da área pintada.",
      visualChallenge: {
        variantId: "exit-reset",
        t: 3.9,
        cam: [2, 9.0, 10, 10.5, 1.5, 0, 46],
        prompt: "O pivô azul colocou os dois pés fora da área azul antes de completar 3 segundos. O que acontece com a contagem?",
        options: [
          "Continua somando de onde parou quando voltar",
          "Zera completamente para 0.0s",
          "É marcada violação mesmo assim",
        ],
        correct: 1,
        explanation: "Tirou os dois pés da área pintada e da linha a tempo: a contagem de 3s zera!",
      },
    },
    "bb-passos": {
      icon: "👟",
      xp: 60,
      shortTip: "Recebeu em movimento com um pé apoiado? Esse é o Passo Zero; depois vêm 1 e 2!",
      visualChallenge: {
        variantId: "zero-step",
        t: 3.6,
        cam: [6.5, 4.8, 9.5, 8.2, 1.0, 0, 44],
        prompt: "Observe os marcadores no chão: o jogador controlou a bola em movimento (Passo 0) e deu mais dois passos para a bandeja. Isso é:",
        options: [
          "Andada! Só podia dar 1 passo depois",
          "Jogada 100% legal (Passo 0 + 1 + 2)",
          "Falta técnica do ataque",
        ],
        correct: 1,
        explanation: "O Passo Zero no momento do controle em movimento não conta nos dois passos permitidos!",
      },
    },
    "bb-24s": {
      icon: "🏀",
      xp: 60,
      shortTip: "Tocou no aro + rebote do ataque = 14s. Soltou antes do zero = cesta vale!",
      visualChallenge: {
        variantId: "reset14",
        t: 4.5,
        cam: [-2, 9.5, 11, 11, 2.6, 0, 48],
        prompt: "A bola bateu no aro e o mesmo time pegou o rebote ofensivo. Para quanto vai o relógio de posse?",
        options: [
          "Reinicia para 24 segundos completos",
          "Reinicia para 14 segundos",
          "Não reinicia e zera",
        ],
        correct: 1,
        explanation: "Após tocar no aro, o rebote ofensivo garante 14 segundos no cronômetro de posse!",
      },
    },
    "bb-goaltending": {
      icon: "🚫",
      xp: 60,
      shortTip: "Toco na subida (linha azul) vale; toco na descida (linha vermelha) valida a cesta!",
      visualChallenge: {
        variantId: "goaltending",
        t: 2.7,
        cam: [9.0, 4.2, 8.5, 9.5, 3.2, 0, 44],
        prompt: "Observe a trajetória da bola pelos pontos coloridos: o defensor bloqueou na parte vermelha (descida). Qual a marcação?",
        options: [
          "Toco limpo, segue o jogo",
          "Goaltending — cesta validada para o ataque!",
          "Bola presa / salto entre dois",
        ],
        correct: 1,
        explanation: "Na trajetória descendente em direção ao aro, bloquear a bola é Goaltending: os pontos valem!",
      },
    },
    "vb-rede": {
      icon: "🕸️",
      xp: 60,
      shortTip: "Linha central pertence aos dois lados: pisar nela sem atrapalhar é legal!",
      visualChallenge: {
        variantId: "line-legal",
        t: 2.8,
        cam: [-3.5, 3.2, 6.2, 0, 0.6, 0, 42],
        prompt: "Veja o pé do jogador na linha central branca: parte dele continua tocando a linha e não encosta no adversário. É falta?",
        options: [
          "Sim, qualquer toque no outro lado é invasão",
          "Não! Parte do pé na linha central é lance legal",
          "Sim, mas só se for no saque",
        ],
        correct: 1,
        explanation: "É permitido invadir com o pé desde que alguma parte permaneça em contato com a linha central!",
      },
    },
    "vb-rodizio": {
      icon: "🔄",
      xp: 60,
      shortTip: "No saque vale a ordem 4-3-2 à frente de 5-6-1. Zagueiro pode atacar saltando atrás dos 3m.",
      visualChallenge: {
        variantId: "pos-fault",
        t: 2.0,
        cam: [-12, 13, 0.2, -2, 0.5, 0, 48],
        prompt: "Olhe a Posição 1 (fundo) e a Posição 2 (frente) no instante do saque: P1 está à frente de P2. O que o árbitro apita?",
        options: [
          "Nada, no vôlei todos podem ficar onde quiserem no saque",
          "Falta de posição / rodízio — ponto e saque do adversário",
          "Apenas repetição do saque",
        ],
        correct: 1,
        explanation: "No instante do saque, cada jogador do fundo precisa estar atrás do seu correspondente da frente!",
      },
    },
    "vb-toques": {
      icon: "3️⃣",
      xp: 60,
      shortTip: "Bloqueio NÃO conta nos 3 toques — e o bloqueador pode pegar a bola logo depois!",
      visualChallenge: {
        variantId: "block-extra",
        t: 3.4,
        cam: [-4, 8.5, 11, -2.5, 1.5, 0, 48],
        prompt: "A bola resvalou no bloqueio na rede e voltou para a própria equipe, que fez defesa, levantamento e ataque. Isso vale?",
        options: [
          "Não! Deu 4 toques na bola",
          "Sim! O bloqueio não entra na contagem dos 3 toques",
          "Só vale se o bloqueio for individual",
        ],
        correct: 1,
        explanation: "O toque do bloqueio é zero: a equipe continua com direito aos 3 toques completos!",
      },
    },
    "vb-libero": {
      icon: "🛡️",
      xp: 60,
      shortTip: "Líbero na zona de 3m levantando de TOQUE impede corte acima da rede; de MANCHETE libera!",
      visualChallenge: {
        variantId: "overhand-foul",
        t: 4.5,
        cam: [-3, 6.2, 10, -2, 1.5, 0, 46],
        prompt: "O Líbero (camisa ciano) pisou na zona vermelha de 3m, levantou de TOQUE (dedos) e o atacante cortou acima da rede. Qual a decisão?",
        options: [
          "Ponto válido — ataque normal",
          "Falta de ataque! Após toque do Líbero nos 3m, não pode cortar acima da rede",
          "Líbero não pode nem entrar na zona de 3m",
        ],
        correct: 1,
        explanation: "Se o Líbero levanta de toque dentro da zona de 3m, a bola não pode ser atacada acima da borda da rede!",
      },
    },
    "fb-vantagem": {
      icon: "⚖️",
      xp: 60,
      shortTip: "Dar vantagem NÃO anula o cartão amarelo — ele sai na próxima parada!",
      visualChallenge: {
        variantId: "adv-goal",
        t: 2.8,
        cam: [10, 18, -16, 30, 1.5, 0, 48],
        prompt: "O árbitro estendeu os dois braços à frente e mandou seguir após a falta. Quando a bola sair, o que ele deve fazer com o infrator?",
        options: [
          "Não pode dar mais cartão depois da vantagem",
          "Aplicar o Cartão Amarelo agora na parada de jogo",
          "Voltar a falta mesmo após a conclusão do lance",
        ],
        correct: 1,
        explanation: "A vantagem adia a aplicação do cartão amarelo para a próxima interrupção do jogo!",
      },
    },
    "fb-goleiro": {
      icon: "🧤",
      xp: 60,
      shortTip: "Recuo intencional com o pé ou lateral pego com as mãos = Tiro Livre Indireto (não pênalti!).",
      visualChallenge: {
        variantId: "foot-backpass",
        t: 3.5,
        cam: [26, 14, -14, 46, 1.5, 0, 48],
        prompt: "O zagueiro tocou intencionalmente com o pé para o goleiro, que segurou com as luvas dentro da área. Qual a marcação?",
        options: [
          "Pênalti para o ataque",
          "Tiro livre indireto dentro da área onde pegou",
          "Segue o jogo normalmente",
        ],
        correct: 1,
        explanation: "Recuo com o pé pego com as mãos pelo goleiro resulta em Tiro Livre Indireto (sem pênalti)!",
      },
    },
    "bb-double-dribble": {
      icon: "⛹️",
      xp: 60,
      shortTip: "Segurou com as duas mãos ou colocou a palma por baixo da bola? Drible encerrado!",
      visualChallenge: {
        variantId: "double",
        t: 3.6,
        cam: [1, 4.5, 9, 4, 1.6, 0, 44],
        prompt: "O jogador driblou, segurou a bola com as duas mãos e depois voltou a quicar no chão. O que o árbitro marca?",
        options: [
          "Drible normal se não deu 2 passos",
          "Violação de Drible Duplo — posse adversária",
          "Falta técnica",
        ],
        correct: 1,
        explanation: "Encerrou o drible segurando com as duas mãos e voltou a driblar: violação de drible duplo!",
      },
    },
    "bb-backcourt": {
      icon: "⚡",
      xp: 60,
      shortTip: "A linha central faz parte da defesa! Depois de cruzar pro ataque, não pode voltar.",
      visualChallenge: {
        variantId: "deflection-legal",
        t: 3.5,
        cam: [-2, 11, 13, 0, 1, 0, 48],
        prompt: "O passe desviou no marcador e voltou para a quadra de defesa. O time atacante pode correr e pegar a bola?",
        options: [
          "Não, nunca pode pegar bola que voltou",
          "Sim! Como houve desvio do adversário, não é bola de volta",
          "Sim, mas só com o pé",
        ],
        correct: 1,
        explanation: "Se o adversário desviou a bola para trás, não configura violação de bola de volta!",
      },
    },
    "vb-saque": {
      icon: "🎯",
      xp: 60,
      shortTip: "Lançou a bola no saque e deixou cair sem bater? É falta na regra oficial!",
      visualChallenge: {
        variantId: "foot-fault",
        t: 2.5,
        cam: [-11, 3.8, 7.5, -9, 1.2, 2, 42],
        prompt: "Olhe o pé do sacador sobre a linha de fundo vermelha no momento do golpe. Qual é a marcação?",
        options: [
          "Saque válido, pois a linha faz parte da zona de saque",
          "Queima (falta de saque) — ponto e saque do adversário",
          "Repete o saque sem punição",
        ],
        correct: 1,
        explanation: "A linha de fundo NÃO faz parte da zona de saque! Pisar nela no momento do golpe é falta.",
      },
    },
    "vb-bloqueio": {
      icon: "🧱",
      xp: 60,
      shortTip: "Bloqueio contra ataque pode invadir por cima da rede. Bloqueio de saque é proibido!",
      visualChallenge: {
        variantId: "over-attack",
        t: 2.2,
        cam: [0, 3.8, 7.5, 0, 2.5, 0, 42],
        prompt: "O atacante já golpeou a bola e o bloqueador passou as mãos além da borda da rede para travar. Isso é permitido?",
        options: [
          "Não, nunca pode passar a mão pro outro lado",
          "Sim! Após o golpe de ataque adversário, invadir por cima no bloqueio é legal",
          "Só vale se o bloqueador não tocar na bola",
        ],
        correct: 1,
        explanation: "No bloqueio, passar as mãos por cima da rede para bloquear um ataque adversário é 100% legal!",
      },
    },
  };

  if (global.RULES_DATA) {
    global.RULES_DATA.forEach((rule) => {
      Object.assign(rule, EXTRAS[rule.id] || {});
    });
  }
})(window);
