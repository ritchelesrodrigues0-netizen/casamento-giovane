/*
 * Som do site: música de fundo e barulho de digitação (Web Audio API).
 * Os volumes e as durações ficam em CONFIG.som, no js/app.js.
 *
 * Caminho do som:
 *   música  → ganhoMusica (volume) ┐
 *   cliques → ganhoClique (volume) ┴→ geral (fade de ligar/pausar/mudo) → saída
 *
 * Se qualquer parte falhar, o site segue normalmente, só sem som.
 */
(function () {
  "use strict";

  const CHAVE_MUDO = "pedido-som-mudo";
  const Contexto = window.AudioContext || window.webkitAudioContext;
  const ContextoOffline = window.OfflineAudioContext || window.webkitOfflineAudioContext;

  let cfg = null;            // CONFIG.som
  let ctx = null;            // só é criado depois de um toque
  let geral = null;
  let ganhoMusica = null;
  let ganhoClique = null;
  let ruido = null;

  let mudo = false;
  let querMusica = false;    // a música já deveria estar tocando
  let musicaTocando = false;
  let volumeMusica = 0;
  let carregando = null;     // Promise com a música decodificada (ou null se falhar)
  let esperaSuspender = null;
  let ultimoClique = 0;
  let cliqueAtual = null;

  // Roda uma ação de áudio sem nunca derrubar o site
  function tentar(acao) {
    try { return acao(); } catch (e) { return undefined; }
  }

  function podeTocar() {
    return !mudo && document.visibilityState === "visible";
  }

  // Leva um volume até o alvo em "segundos", partindo do valor atual
  function rampa(param, alvo, segundos) {
    const agora = ctx.currentTime;
    const atual = param.value;
    param.cancelScheduledValues(agora);
    param.setValueAtTime(atual, agora);
    param.linearRampToValueAtTime(alvo, agora + segundos);
  }

  // ---------------------------------------------------------
  // Preparação (antes do primeiro toque)
  // ---------------------------------------------------------
  function preparar(config) {
    cfg = config;
    volumeMusica = cfg.volumeMusica;
    try { mudo = localStorage.getItem(CHAVE_MUDO) === "1"; } catch (e) { mudo = false; }
    if (!mudo) carregar(); // com o som desligado, não gasta internet à toa
  }

  // Baixa e decodifica a música antes do toque, para ela começar na hora
  function carregar() {
    if (carregando) return carregando;
    if (!Contexto || !ContextoOffline || !window.fetch) return Promise.resolve(null);
    carregando = fetch(cfg.arquivo)
      .then(
        (r) => (r.ok ? r.arrayBuffer() : null),
        () => { carregando = null; return null; } // sem internet: tenta de novo ao retomar
      )
      .then((dados) => dados && new Promise((ok, falha) => {
        new ContextoOffline(2, 1, 44100).decodeAudioData(dados, ok, falha);
      }))
      .catch(() => null);
    return carregando;
  }

  // ---------------------------------------------------------
  // Desbloqueio: precisa ser chamado dentro de um toque
  // ---------------------------------------------------------
  function desbloquear() {
    if (!Contexto || !cfg) return;
    tentar(() => {
      if (!ctx) {
        // iPhone: toca mesmo com a chave lateral no silencioso (iOS 17+)
        tentar(() => { if (navigator.audioSession) navigator.audioSession.type = "playback"; });
        const novo = new Contexto();
        geral = novo.createGain();
        geral.gain.value = 0;
        geral.connect(novo.destination);
        ganhoMusica = novo.createGain();
        ganhoMusica.gain.value = 0;
        ganhoMusica.connect(geral);
        ganhoClique = novo.createGain();
        ganhoClique.gain.value = cfg.volumeClique;
        ganhoClique.connect(geral);
        ruido = criarRuido(novo);
        ctx = novo;
      }
      retomar();
    });
  }

  // ---------------------------------------------------------
  // Música em loop, com crossfade entre o fim e o começo
  // ---------------------------------------------------------
  async function iniciarMusica() {
    querMusica = true;
    if (!ctx || mudo || musicaTocando) return;
    const musica = await carregar();
    if (!musica || musicaTocando) return;
    musicaTocando = true;
    tentar(() => {
      tocarTrecho(musica, ctx.currentTime + 0.05, true);
      rampa(ganhoMusica.gain, volumeMusica, cfg.fadeInicio);
    });
  }

  // Toca a faixa e já deixa a repetição marcada no relógio do áudio. Ao pausar, o relógio
  // para junto, então a emenda continua no ponto certo.
  function tocarTrecho(musica, inicio, primeira) {
    // A faixa começa e termina quase em silêncio: a emenda pula essas pontas
    const longa = musica.duration > cfg.cortarInicio + cfg.cortarFim + cfg.crossfade * 3;
    const de = primeira || !longa ? 0 : cfg.cortarInicio;
    const ate = musica.duration - (longa ? cfg.cortarFim : 0);
    const cruzar = Math.min(cfg.crossfade, (ate - de) / 3);
    const fim = inicio + (ate - de);

    const fonte = ctx.createBufferSource();
    const ganho = ctx.createGain();
    fonte.buffer = musica;
    fonte.connect(ganho);
    ganho.connect(ganhoMusica);
    if (!primeira) ganho.gain.setValueCurveAtTime(curva(true), inicio, cruzar);
    ganho.gain.setValueCurveAtTime(curva(false), fim - cruzar, cruzar);
    fonte.start(inicio, de, ate - de);

    // A próxima volta é marcada no meio desta (evento do próprio relógio do áudio)
    const aviso = ctx.createBufferSource();
    aviso.buffer = ruido;
    const calado = ctx.createGain();
    calado.gain.value = 0;
    aviso.connect(calado);
    calado.connect(geral);
    aviso.onended = () => tentar(() => tocarTrecho(musica, fim - cruzar, false));
    aviso.start(inicio + (ate - de) / 2);

    fonte.onended = () => ganho.disconnect();
  }

  // Curvas de potência igual: o volume não afunda no meio da emenda
  function curva(subindo) {
    const pontos = new Float32Array(32);
    for (let i = 0; i < pontos.length; i++) {
      const t = (i / (pontos.length - 1)) * (Math.PI / 2);
      pontos[i] = subindo ? Math.sin(t) : Math.cos(t);
    }
    return pontos;
  }

  // Tela final: a música continua, um pouco mais baixa
  function baixarMusica() {
    if (!cfg) return;
    volumeMusica = cfg.volumeFinal;
    if (ctx && musicaTocando) tentar(() => rampa(ganhoMusica.gain, volumeMusica, cfg.fadeFinal));
  }

  // ---------------------------------------------------------
  // Pausar e retomar
  // ---------------------------------------------------------
  function pausar() {
    clearTimeout(esperaSuspender);
    if (!ctx) return;
    tentar(() => {
      if (document.visibilityState !== "visible") {
        // Página oculta: o navegador pode congelar a qualquer momento, então para na hora
        geral.gain.cancelScheduledValues(ctx.currentTime);
        geral.gain.setValueAtTime(0, ctx.currentTime);
        suspender();
        return;
      }
      rampa(geral.gain, 0, cfg.fadeCurto);
      esperaSuspender = setTimeout(suspender, cfg.fadeCurto * 1000 + 50);
    });
  }

  function suspender() {
    tentar(() => ctx.suspend().catch(() => {}));
  }

  function retomar() {
    clearTimeout(esperaSuspender);
    if (!ctx || !podeTocar()) return;
    tentar(() => {
      // Se o navegador exigir um toque, o resume falha aqui e aoTocar() tenta de novo
      if (ctx.state !== "running") {
        geral.gain.cancelScheduledValues(ctx.currentTime);
        geral.gain.value = 0; // volta sempre com fade
        ctx.resume().catch(() => {});
      }
      rampa(geral.gain, 1, cfg.fadeCurto);
      if (querMusica) iniciarMusica();
    });
  }

  // Qualquer toque: se o som deveria estar tocando e não está, retoma
  function aoTocar(e) {
    if (!querMusica || !podeTocar()) return;
    if (ctx && ctx.state === "running") return;
    if (e.target.closest && e.target.closest(".botao-som")) return; // o botão cuida disso
    // Em telas de toque, o navegador só libera o som quando o dedo sai da tela
    if (navigator.userActivation && !navigator.userActivation.isActive) return;
    desbloquear();
  }

  // Reabriu no meio do jogo: a música volta no primeiro toque em qualquer lugar
  function retomarNoToque() {
    querMusica = true;
  }

  // ---------------------------------------------------------
  // Barulho de digitação: ruído curto e filtrado, um pouco diferente a cada letra
  // ---------------------------------------------------------
  function criarRuido(contexto) {
    const total = Math.ceil(contexto.sampleRate * 0.1);
    const buffer = contexto.createBuffer(1, total, contexto.sampleRate);
    const dados = buffer.getChannelData(0);
    for (let i = 0; i < total; i++) dados[i] = Math.random() * 2 - 1;
    return buffer;
  }

  function clique() {
    if (!ctx || !podeTocar() || ctx.state !== "running") return;
    const relogio = performance.now();
    if (relogio - ultimoClique < cfg.intervaloClique) return;
    ultimoClique = relogio;

    tentar(() => {
      const agora = ctx.currentTime;
      const duracao = 0.03 + Math.random() * 0.01;
      const fonte = ctx.createBufferSource();
      fonte.buffer = ruido;
      const filtro = ctx.createBiquadFilter();
      filtro.type = "bandpass";
      filtro.frequency.value = 1700 + Math.random() * 900;
      filtro.Q.value = 1.4;
      const envelope = ctx.createGain();
      const forca = 1.6 * (0.7 + Math.random() * 0.3); // 1.6 compensa o que o filtro tira
      envelope.gain.setValueAtTime(0.0001, agora);
      envelope.gain.exponentialRampToValueAtTime(forca, agora + 0.002);
      envelope.gain.exponentialRampToValueAtTime(0.0001, agora + duracao);
      fonte.connect(filtro);
      filtro.connect(envelope);
      envelope.connect(ganhoClique);
      fonte.onended = () => envelope.disconnect();
      fonte.start(agora, Math.random() * 0.05, duracao);
      cliqueAtual = fonte;
    });
  }

  function pararClique() {
    if (cliqueAtual) tentar(() => cliqueAtual.stop());
    cliqueAtual = null;
  }

  // ---------------------------------------------------------
  // Mudo (música e digitação juntas). Devolve true se ficou mudo.
  // ---------------------------------------------------------
  function alternarMudo() {
    mudo = !mudo;
    try { localStorage.setItem(CHAVE_MUDO, mudo ? "1" : "0"); } catch (e) { /* só nesta visita */ }
    if (mudo) {
      pausar();
    } else {
      querMusica = true;
      desbloquear();
    }
    return mudo;
  }

  // Usado só pelo ?reset=1
  function esquecerEscolha() {
    try { localStorage.removeItem(CHAVE_MUDO); } catch (e) { /* nada a apagar */ }
  }

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") retomar();
    else pausar();
  });
  window.addEventListener("pageshow", retomar);
  ["pointerdown", "pointerup", "touchend", "click", "keydown"].forEach((tipo) => {
    document.addEventListener(tipo, aoTocar, { capture: true, passive: true });
  });

  window.som = {
    preparar,
    desbloquear,
    iniciarMusica,
    baixarMusica,
    pausar,
    retomar,
    retomarNoToque,
    clique,
    pararClique,
    alternarMudo,
    estaMudo: () => mudo,
    esquecerEscolha,
  };
})();
