/*
 * Controle das telas e efeitos.
 * Os textos ficam em js/textos.js.
 *
 * Para adicionar uma tela nova:
 *   1. crie <section class="tela" data-tela="nome"> no index.html;
 *   2. coloque os textos em js/textos.js;
 *   3. adicione "nome" em CONFIG.sequencia e uma entrada em TELAS.
 */
(function () {
  "use strict";

  const TEXTOS = window.TEXTOS;
  const ENIGMAS = window.ENIGMAS || [];
  const som = window.som; // js/som.js
  const efeitos = window.efeitos; // js/efeitos.js

  // ---------------------------------------------------------
  // Configuração: ordem das telas e tempos (em milissegundos)
  // ---------------------------------------------------------
  // Modo de teste pela URL: ?teste=1 (cronômetro curto) e ?reset=1 (apaga o progresso)
  const parametros = new URLSearchParams(window.location.search);
  const MODO_TESTE = parametros.get("teste") === "1";
  const MINUTO = 60 * 1000;
  // Só no modo teste: ?duracao=30 deixa a ampulheta com 30 segundos (alerta no último terço)
  const DURACAO_TESTE = MODO_TESTE ? Number(parametros.get("duracao")) : 0;
  const duracaoTesteValida = DURACAO_TESTE > 0 && DURACAO_TESTE <= 24 * 60 * 60;

  const CONFIG = {
    sequencia: [
      "carregamento", "suspense", "mensagem1", "mensagem2", "cadastro",
      "aviso", "regra1", "regra2", "regra3", "desafio1", "tempoEsgotado",
      // Parte 3 (navegação explícita): missao, camera, enigmasInicio, enigma, correto, final, galeria
    ],
    // Primeiro desafio: duração total e início do alerta final
    duracaoDesafio1: duracaoTesteValida ? DURACAO_TESTE * 1000
      : MODO_TESTE ? 2 * MINUTO : 90 * MINUTO,
    alertaFinal: duracaoTesteValida ? Math.round(DURACAO_TESTE / 3) * 1000
      : MODO_TESTE ? 0.5 * MINUTO : 10 * MINUTO,
    // Uma chave só, com ou sem ?teste=1: reabrir sem os parâmetros não perde o progresso.
    // Só ?reset=1 apaga.
    chaveProgresso: "pedido-progresso",
    tempos: {
      carregamento: 3500,       // duração mínima da barra de 0% a 100%
      pausaApos100: 500,        // fica em 100% um instante antes de avançar
      suspense: 2600,           // três pontinhos
      pausaAposMensagem1: 2500, // depois que a mensagem 1 termina
      pausaAntesBotao: 500,     // depois que um texto termina e antes do botão aparecer
      pausaAposRegistro: 3000,  // depois de "Tributo ... registrado"
      pausaTempoZerado: 2000,   // ampulheta parada em 00:00:00 antes da Tela 11
      esperaFontes: 1500,       // máximo para esperar as fontes antes de começar
      aberturaEnvelope: 1200,   // igual a --dur-envelope no CSS
    },
    fotos: {
      ladoMaior: 1600,          // tamanho final da foto com moldura (px)
      qualidade: 0.85,          // JPEG
    },
    // Volumes: 0 (mudo) a 1 (máximo). Durações em segundos.
    som: {
      arquivo: "audio/musica.mp3",
      volumeMusica: 0.15,       // música de fundo
      volumeFinal: 0.10,        // música na tela "Parabéns"
      volumeClique: 0.25,       // barulho de digitação
      fadeInicio: 2,            // entrada da música
      fadeFinal: 3,             // descida do volume na tela final
      fadeCurto: 0.4,           // ligar/desligar e voltar para a página
      crossfade: 1.5,           // emenda entre o fim e o começo da faixa
      cortarFim: 6,             // a faixa some nos últimos segundos: a emenda pula essa parte
      cortarInicio: 3,          // e também a entrada silenciosa (só nas repetições)
      intervaloClique: 35,      // mínimo entre dois cliques (milissegundos)
    },
    // Efeitos visuais: "ligado" (true/false) e "intensidade" (o que o número mede está ao lado)
    efeitos: {
      granulado: { ligado: true, intensidade: 0.06 },     // opacidade do ruído de filme (0.05 a 0.08)
      vinheta: { ligado: true, intensidade: 0.5 },        // quanto as bordas escurecem (0 a 1)
      cursor: { ligado: true, intensidade: 1000 },        // tempo piscando depois do texto (ms)
      falhaEnergia: { ligado: true, intensidade: 0.95 },  // quanto a tela apaga ao falhar (0 a 1)
      monitor: { ligado: true, intensidade: 0.5 },        // linhas do carregamento (0 a 1)
      glitch: { ligado: true, intensidade: 3 },           // deslocamento máximo das letras (px)
      pulsoVermelho: { ligado: true, intensidade: 0.9 },  // brilho nas bordas (0 a 1)
      areia: { ligado: true, intensidade: 30 },           // quantidade de grãos (20 a 40)
      batimento: { ligado: true, intensidade: 0.35 },     // escurecimento no último minuto (antes: metade)
      clarao: { ligado: true, intensidade: 0.7 },         // opacidade do branco (limitada a 0.7)
      selo: { ligado: true },                             // rachaduras no selo de cera
      tremorErro: { ligado: true, intensidade: 5 },       // deslocamento (px)
      anelAcerto: { ligado: true, intensidade: 3.2 },     // tamanho final do anel (vezes o ícone)
      vibracao: { ligado: true },                         // Android; o iPhone não vibra pelo site
      faiscas: { ligado: true, intensidade: 50 },         // quantidade na tela final (40 a 60)
    },
    digitacao: {
      atrasoInicial: 400,
      msPorLetra: 42,
      pausaVirgula: 180,
      pausaPonto: 380,
    },
  };

  // Estado compartilhado entre as telas (usar nas próximas versões)
  const estado = {
    telaAtual: null,
    nome: null,
    termino: null,     // horário (ms) em que o primeiro desafio acaba
    duracao: null,     // duração do desafio iniciado (ms): vale mesmo se reabrir sem ?teste=1
    alerta: null,      // início do alerta final do desafio iniciado (ms)
    retomando: false,  // true quando a página foi reaberta no meio do fluxo
    enigmaAtual: 0,    // índice no array ENIGMAS (0 a 5)
    fotoEtapa: null,   // "carro" ou "enigma-N": qual registro está sendo feito
    fotoBlob: null,    // última foto com moldura (para salvar/mostrar)
    missaoModo: null,  // "pedir" | "alternativa" | "pronta"
    camera: "user",    // "user" (frontal) ou "environment" (traseira)
    acabouDeAcertar: false, // o anel do acerto não repete ao reabrir a página
    finalVisto: false, // a mensagem final já foi digitada (voltar da galeria não digita de novo)
  };
  window.estado = estado;

  const movimentoReduzido = window.matchMedia("(prefers-reduced-motion: reduce)");

  // ---------------------------------------------------------
  // Utilidades
  // ---------------------------------------------------------
  const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

  function lerTexto(caminho) {
    return caminho.split(".").reduce((obj, chave) => (obj ? obj[chave] : undefined), TEXTOS);
  }

  function duracaoFade() {
    const valor = getComputedStyle(document.documentElement).getPropertyValue("--dur-fade");
    return parseFloat(valor) || 0;
  }

  function preencherTextos() {
    document.title = TEXTOS.tituloPagina;
    document.querySelectorAll("[data-texto]").forEach((el) => {
      const texto = lerTexto(el.dataset.texto);
      if (typeof texto === "string") el.textContent = texto;
    });
    document.querySelectorAll("[data-texto-aria]").forEach((el) => {
      el.setAttribute("aria-label", lerTexto(el.dataset.textoAria) || "");
    });
    document.querySelectorAll("[data-texto-alt]").forEach((el) => {
      el.setAttribute("alt", lerTexto(el.dataset.textoAlt) || "");
    });
  }

  // Troca {chave} pelos valores: preencher("Enigma {n}", { n: 3 })
  function preencher(texto, valores) {
    return texto.replace(/\{(\w+)\}/g, (_, chave) => (chave in valores ? valores[chave] : ""));
  }

  function comNome(texto) {
    return texto.replace(/\{nome\}/g, estado.nome || "");
  }

  // ---------------------------------------------------------
  // Progresso salvo (localStorage). Se falhar (ex.: modo anônimo),
  // tudo continua funcionando só na sessão atual.
  // ---------------------------------------------------------
  const progresso = {
    ler() {
      try {
        const bruto = localStorage.getItem(CONFIG.chaveProgresso);
        return bruto ? JSON.parse(bruto) : null;
      } catch (e) {
        return null;
      }
    },
    salvar(etapa) {
      try {
        localStorage.setItem(
          CONFIG.chaveProgresso,
          JSON.stringify({
            etapa: etapa,
            nome: estado.nome,
            termino: estado.termino,
            duracao: estado.duracao,
            alerta: estado.alerta,
          })
        );
      } catch (e) { /* sem armazenamento: segue só nesta sessão */ }
    },
    apagar() {
      try {
        localStorage.removeItem("pedido-progresso");
        localStorage.removeItem("pedido-progresso-teste"); // chave antiga do modo teste
      } catch (e) { /* nada a apagar */ }
    },
  };

  // ---------------------------------------------------------
  // Manter a tela ligada na Tela 10 (extra: a precisão não depende disso)
  // ---------------------------------------------------------
  const telaLigada = {
    trava: null,
    ativo: false,
    async pedir() {
      this.ativo = true;
      if (!("wakeLock" in navigator) || document.visibilityState !== "visible") return;
      try {
        this.trava = await navigator.wakeLock.request("screen");
      } catch (e) { /* não suportado ou negado: ignora */ }
    },
    soltar() {
      this.ativo = false;
      if (this.trava) this.trava.release().catch(() => {});
      this.trava = null;
    },
  };

  // ---------------------------------------------------------
  // Cronômetro do primeiro desafio.
  // O tempo restante é SEMPRE (termino - agora): bloquear o celular,
  // trocar de app ou recarregar a página não atrasa nada.
  // ---------------------------------------------------------
  const cronometro = {
    intervalo: null,
    aoTerminar: null,
    ultimoTexto: "",

    iniciar(aoTerminar) {
      this.aoTerminar = aoTerminar;
      this.parar();
      this.atualizar();
      if (estado.termino - Date.now() > 0) {
        this.intervalo = setInterval(() => this.atualizar(), 250);
      }
    },

    parar() {
      clearInterval(this.intervalo);
      this.intervalo = null;
    },

    atualizar() {
      if (!estado.termino) return;
      const restante = Math.max(0, estado.termino - Date.now());
      desenharDesafio1(restante);
      if (restante === 0 && this.aoTerminar) {
        const fim = this.aoTerminar;
        this.aoTerminar = null;
        this.parar();
        fim();
      }
    },
  };

  function formatarTempo(ms) {
    const total = Math.ceil(ms / 1000);
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    return [h, m, s].map((n) => String(n).padStart(2, "0")).join(":");
  }

  function desenharDesafio1(restante) {
    const tela = secao("desafio1");
    const decorrido = 1 - restante / (estado.duracao || CONFIG.duracaoDesafio1);
    const p = Math.min(1, Math.max(0, decorrido));

    // Areia: em cima baixa de y=26 até o gargalo (y=80); embaixo sobe de y=146 até y=100
    const yCima = 26 + p * 54;
    const yBaixo = 146 - p * 46;
    const cima = tela.querySelector(".areia-cima");
    const baixo = tela.querySelector(".areia-baixo");
    cima.setAttribute("y", yCima.toFixed(2));
    cima.setAttribute("height", (80 - yCima).toFixed(2));
    baixo.setAttribute("y", yBaixo.toFixed(2));
    baixo.setAttribute("height", (146 - yBaixo).toFixed(2));
    tela.querySelector(".fio").setAttribute("y2", yBaixo.toFixed(2));

    tela.querySelector(".ampulheta").classList.toggle("parada", restante === 0);
    const inicioAlerta = estado.alerta || CONFIG.alertaFinal;
    tela.classList.toggle("alerta", restante <= inicioAlerta);
    efeitos.desafio({ restante: restante, inicioAlerta: inicioAlerta, nivel: yBaixo });

    const texto = formatarTempo(restante);
    if (texto !== cronometro.ultimoTexto) {
      cronometro.ultimoTexto = texto;
      tela.querySelector(".tempo-numeros").textContent = texto;
    }
  }

  // Ao voltar para a página: recalcula o tempo e pede a tela ligada de novo
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible") return;
    cronometro.atualizar();
    if (telaLigada.ativo) telaLigada.pedir();
  });

  // ---------------------------------------------------------
  // Efeito máquina de escrever (reutilizável, retorna Promise)
  // Um toque na tela (ou Enter/Espaço) completa o texto na hora.
  // ---------------------------------------------------------
  // aviso (opcional): { frase, acao } roda a ação quando a frase começa a aparecer.
  function digitar(el, texto, aviso) {
    return new Promise((resolve) => {
      el.textContent = "";

      // Leitores de tela recebem o texto inteiro de uma vez
      const acessivel = document.createElement("span");
      acessivel.className = "sr-only";
      acessivel.textContent = texto;

      const visual = document.createElement("span");
      visual.setAttribute("aria-hidden", "true");
      const digitado = document.createElement("span");
      digitado.className = "digitado";
      const cursor = document.createElement("span");
      cursor.className = "cursor";
      const resto = document.createElement("span");
      resto.className = "resto";
      resto.textContent = texto;
      visual.append(digitado, cursor, resto);
      el.append(acessivel, visual);

      if (movimentoReduzido.matches) {
        digitado.textContent = texto;
        resto.textContent = "";
        cursor.remove();
        el.classList.add("revelar");
        setTimeout(resolve, duracaoFade());
        return;
      }

      const alvoToque = el.closest("[data-tela]") || document;
      let i = 0;
      let timer = null;
      let terminou = false;
      let avisar = aviso ? aviso.acao : null;
      const pontoAviso = aviso ? Math.max(0, texto.indexOf(aviso.frase)) : 0;

      function conferirAviso() {
        if (!avisar || i <= pontoAviso) return;
        avisar();
        avisar = null;
      }

      // Com evento = ela tocou para completar: o som para na hora
      function finalizar(evento) {
        if (terminou) return;
        terminou = true;
        if (evento) som.pararClique();
        clearTimeout(timer);
        alvoToque.removeEventListener("pointerdown", finalizar);
        document.removeEventListener("keydown", aoTeclar);
        digitado.textContent = texto;
        resto.textContent = "";
        i = texto.length;
        conferirAviso();
        // Terminou sozinho: o cursor ainda pisca um pouco. Com toque, some na hora.
        if (evento) cursor.remove();
        else setTimeout(() => cursor.remove(), CONFIG.efeitos.cursor.intensidade);
        resolve();
      }

      function aoTeclar(e) {
        if (e.target.closest && e.target.closest(".botao-som")) return;
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          finalizar(e);
        }
      }

      function passo() {
        i += 1;
        digitado.textContent = texto.slice(0, i);
        resto.textContent = texto.slice(i);
        conferirAviso();
        if (/\S/.test(texto[i - 1])) som.clique(); // sem som em espaços e quebras de linha
        if (i >= texto.length) return finalizar();

        const letra = texto[i - 1];
        const d = CONFIG.digitacao;
        let atraso = d.msPorLetra;
        if (letra === ",") atraso = d.pausaVirgula;
        else if (".?!".includes(letra) && texto[i] === " ") atraso = d.pausaPonto;
        timer = setTimeout(passo, atraso);
      }

      alvoToque.addEventListener("pointerdown", finalizar);
      document.addEventListener("keydown", aoTeclar);
      timer = setTimeout(passo, CONFIG.digitacao.atrasoInicial);
    });
  }

  // ---------------------------------------------------------
  // Troca de telas
  // ---------------------------------------------------------
  function secao(nome) {
    return document.querySelector('[data-tela="' + nome + '"]');
  }

  // cobertura (opcional): efeito que termina com a tela preta e substitui o fade de saída
  async function irParaTela(nome, cobertura) {
    const nova = secao(nome);
    const definicao = TELAS[nome];
    if (!nova || !definicao) {
      console.warn("Tela não encontrada:", nome);
      return;
    }

    const atual = estado.telaAtual ? secao(estado.telaAtual) : null;
    const definicaoAtual = estado.telaAtual ? TELAS[estado.telaAtual] : null;
    if (definicaoAtual && definicaoAtual.sair) definicaoAtual.sair();
    if (atual) {
      atual.inert = true;
      cobertura = cobertura || efeitos.falhaNaTroca(estado.telaAtual, nome);
      if (cobertura) {
        await cobertura();
        atual.style.transition = "none"; // já está tudo preto: troca sem o fade
      }
      atual.classList.remove("ativa");
      atual.setAttribute("aria-hidden", "true");
      if (!cobertura) await esperar(duracaoFade());
    }

    document.documentElement.classList.toggle("bloqueado", definicao.bloquearScroll !== false);
    estado.telaAtual = nome;
    botaoSom().hidden = nome === "carregamento" || nome === "camera";
    nova.inert = false;
    nova.removeAttribute("aria-hidden");
    nova.classList.add("ativa");
    if (cobertura) {
      void atual.offsetWidth;
      atual.style.transition = "";
      efeitos.revelar();
    }

    await definicao.entrar(nova);
  }

  function proximaTela() {
    const i = CONFIG.sequencia.indexOf(estado.telaAtual);
    if (i < 0) return; // telas fora da sequência navegam por irParaTela
    const proxima = CONFIG.sequencia[i + 1];
    if (proxima) return irParaTela(proxima);
  }

  // ---------------------------------------------------------
  // Definição de cada tela
  // bloquearScroll: true por padrão; entrar(secao) roda ao exibir.
  // ---------------------------------------------------------
  // Tela com um texto digitado e um botão que aparece no final.
  // obterTexto: função que devolve o texto; aoTocar: roda antes de avançar.
  function telaTextoComBotao(obterTexto, aoTocar, aviso) {
    return {
      async entrar(tela) {
        const botao = tela.querySelector('[data-acao="continuar"]');
        // Botão e linhas extras ([data-revelar]) aparecem quando o texto termina
        const revelar = [botao].concat(Array.from(tela.querySelectorAll("[data-revelar]")));
        revelar.forEach((el) => el.classList.add("oculto")); // telas reutilizadas começam sem eles
        await digitar(tela.querySelector("[data-digitar]"), obterTexto(), aviso);
        await esperar(CONFIG.tempos.pausaAntesBotao);
        revelar.forEach((el) => el.classList.remove("oculto"));
        botao.addEventListener(
          "click",
          () => {
            // aoTocar pode devolver o nome da próxima tela; senão segue a sequência
            const destino = aoTocar ? aoTocar() : null;
            if (destino) irParaTela(destino);
            else proximaTela();
          },
          { once: true }
        );
      },
    };
  }

  // Fim do carregamento: o celular só libera som depois de um toque
  function esperarToqueParaEntrar(tela) {
    const status = tela.querySelector(".carregamento-status");
    const botao = tela.querySelector(".toque-entrar");
    status.textContent = TEXTOS.carregamento.entrar;
    status.classList.add("convite");
    botao.hidden = false;
    return new Promise((resolve) => {
      botao.addEventListener("click", () => {
        som.desbloquear();
        som.iniciarMusica();
        resolve();
      }, { once: true });
    });
  }

  function iniciarDesafio1() {
    estado.duracao = CONFIG.duracaoDesafio1;
    estado.alerta = CONFIG.alertaFinal;
    estado.termino = Date.now() + estado.duracao;
    progresso.salvar("desafio1");
  }

  // Aviso e regras: grava a etapa ao entrar (fechar a aba aqui volta para a mesma regra)
  function telaComEtapa(nome, definicao) {
    return {
      entrar(tela) {
        progresso.salvar(nome);
        return definicao.entrar(tela);
      },
    };
  }

  const TELAS = {
    carregamento: {
      entrar(tela) {
        const barra = tela.querySelector(".progresso-preenchido");
        const numero = tela.querySelector(".progresso-numero");
        const progresso = tela.querySelector(".progresso");
        const duracao = CONFIG.tempos.carregamento;
        let recursosProntos = document.readyState === "complete";
        if (!recursosProntos) {
          window.addEventListener("load", () => { recursosProntos = true; }, { once: true });
        }

        return new Promise((resolve) => {
          const inicio = performance.now();
          let ultimo = -1;

          function quadro(agora) {
            const t = Math.min((agora - inicio) / duracao, 1);
            // Desacelera perto do fim, como um sistema "conferindo" algo
            let valor = Math.round((1 - Math.pow(1 - t, 2)) * 100);
            // Só chega a 100% quando a página terminou de carregar de verdade
            if (!recursosProntos) valor = Math.min(valor, 97);

            if (valor !== ultimo) {
              ultimo = valor;
              barra.style.transform = "scaleX(" + valor / 100 + ")";
              numero.textContent = valor + "%";
              progresso.setAttribute("aria-valuenow", String(valor));
            }

            if (valor >= 100) resolve();
            else requestAnimationFrame(quadro);
          }
          requestAnimationFrame(quadro);
        })
          .then(() => esperar(CONFIG.tempos.pausaApos100))
          .then(() => esperarToqueParaEntrar(tela))
          .then(proximaTela);
      },
    },

    suspense: {
      async entrar() {
        await esperar(CONFIG.tempos.suspense);
        await proximaTela();
      },
    },

    mensagem1: {
      async entrar(tela) {
        await digitar(tela.querySelector("[data-digitar]"), TEXTOS.mensagem1);
        efeitos.glitch(tela.querySelector(".digitado")); // acontece durante a pausa abaixo
        await esperar(CONFIG.tempos.pausaAposMensagem1);
        await proximaTela();
      },
    },

    mensagem2: {
      async entrar(tela) {
        const botao = tela.querySelector('[data-acao="aceitar"]');
        await digitar(tela.querySelector("[data-digitar]"), TEXTOS.mensagem2);
        await esperar(CONFIG.tempos.pausaAntesBotao);
        botao.classList.remove("oculto");
        botao.addEventListener(
          "click",
          () => {
            proximaTela();
          },
          { once: true }
        );
      },
    },

    cadastro: {
      bloquearScroll: false,
      entrar(tela) {
        const form = tela.querySelector(".formulario");
        const campo = tela.querySelector("#campo-nome");
        const erro = tela.querySelector(".erro");
        const sucesso = tela.querySelector(".sucesso");

        function limparErro() {
          if (!erro.textContent) return;
          erro.textContent = "";
          campo.removeAttribute("aria-invalid");
        }
        campo.addEventListener("input", limparErro);

        form.addEventListener("submit", async (e) => {
          e.preventDefault();
          const nome = campo.value.replace(/\s+/g, " ").trim();

          if (!nome) {
            erro.textContent = TEXTOS.cadastro.erroVazio;
            campo.setAttribute("aria-invalid", "true");
            campo.value = "";
            campo.focus();
            return;
          }

          estado.nome = nome;
          campo.blur(); // fecha o teclado
          form.hidden = true;
          sucesso.hidden = false;
          await digitar(sucesso, comNome(TEXTOS.cadastro.sucesso));
          await esperar(CONFIG.tempos.pausaAposRegistro);
          await proximaTela();
        });
      },
    },

    aviso: telaComEtapa("aviso", telaTextoComBotao(
      () => comNome(TEXTOS.aviso.texto),
      null,
      { frase: TEXTOS.aviso.fraseAlerta, acao: () => efeitos.pulsoVermelho() }
    )),
    regra1: telaComEtapa("regra1", telaTextoComBotao(() => TEXTOS.regra1.texto)),
    regra2: telaComEtapa("regra2", telaTextoComBotao(() => TEXTOS.regra2.texto)),
    regra3: telaComEtapa("regra3", telaTextoComBotao(() => TEXTOS.regra3.texto, iniciarDesafio1)),

    desafio1: {
      async entrar(tela) {
        const ordem = tela.querySelector("[data-digitar]");
        telaLigada.pedir();
        cronometro.iniciar(async () => {
          telaLigada.soltar();
          progresso.salvar("tempoEsgotado");
          if (efeitos.ativo("clarao")) return irParaTela("tempoEsgotado", efeitos.clarao);
          await esperar(CONFIG.tempos.pausaTempoZerado);
          await proximaTela();
        });

        if (estado.retomando) {
          // Reabriu a página: mostra a ordem direto, sem digitar de novo
          ordem.textContent = TEXTOS.desafio1.ordem;
          ordem.classList.add("revelar");
        } else {
          await digitar(ordem, TEXTOS.desafio1.ordem);
        }
      },
    },

    tempoEsgotado: telaTextoComBotao(
      () => TEXTOS.tempoEsgotado.linhas.join("\n"),
      () => irParaEtapa("registro-carro")
    ),

    // ---------------- Parte 3 ----------------
    missao: {
      async entrar(tela) {
        const modo = estado.missaoModo;
        estado.missaoModo = null;
        prepararMissao(tela);

        if (modo === "pronta" || modo === "alternativa") {
          mostrarModoMissao(modo);
          return;
        }
        // Já existe foto desta etapa (ex.: reabriu a página): mostra direto
        const salva = await fotosDB.ler(estado.fotoEtapa);
        if (salva) {
          estado.fotoBlob = salva;
          mostrarModoMissao("pronta");
          return;
        }
        estado.fotoBlob = null;
        mostrarModoMissao("pedir");
        await digitar(tela.querySelector(".missao-texto"), textoMissao());
      },
    },

    camera: {
      entrar(tela) {
        const video = tela.querySelector(".camera-video");
        video.srcObject = camera.fluxo;
        video.classList.toggle("espelhado", estado.camera === "user");
        video.play().catch(() => {});
        ajustarQuadroCamera(); // se o vídeo já tiver tamanho (ex.: voltou da missão)
      },
      sair() {
        camera.parar();
        som.retomar(); // o iPhone pode interromper o áudio enquanto a câmera está aberta
      },
    },

    enigmasInicio: telaTextoComBotao(
      () => TEXTOS.enigmasInicio.texto,
      () => irParaEtapa("enigma-1-envelope")
    ),

    enigma: {
      entrar(tela) {
        prepararEnigma(tela);
      },
    },

    // Correto: instrução para mostrar a foto do local ao motorista
    correto: (function () {
      const base = telaTextoComBotao(
        () => TEXTOS.correto.instrucao,
        () => irParaEtapa("enigma-" + (estado.enigmaAtual + 1) + "-foto")
      );
      return {
        entrar(tela) {
          prepararLocal(tela);
          if (estado.acabouDeAcertar) efeitos.anelDeAcerto(tela.querySelector(".anel-acerto"));
          estado.acabouDeAcertar = false;
          return base.entrar(tela);
        },
        sair() {
          fecharVisor();
        },
      };
    })(),

    // Final dos enigmas: parabéns + volta para o carro
    final: {
      async entrar(tela) {
        som.baixarMusica();
        efeitos.iniciarFaiscas();
        const titulo = tela.querySelector(".final-titulo");
        const texto = tela.querySelector(".final-texto");
        const botao = tela.querySelector('[data-acao="ver-registros"]');
        titulo.textContent = comNome(TEXTOS.final.titulo);
        if (estado.finalVisto) {
          // Voltando da galeria: mostra tudo direto
          texto.textContent = TEXTOS.final.texto;
          botao.classList.remove("oculto");
          return;
        }
        botao.classList.add("oculto");
        await digitar(texto, TEXTOS.final.texto);
        estado.finalVisto = true;
        await esperar(CONFIG.tempos.pausaAntesBotao);
        botao.classList.remove("oculto");
      },
    },

    galeria: {
      bloquearScroll: false,
      entrar(tela) {
        tela.scrollTop = 0;
        return montarGaleria(tela);
      },
    },
  };

  // =========================================================
  // Parte 3: etapas salvas, enigmas, câmera, fotos e galeria
  // =========================================================

  // Etapa salva → tela. Também prepara o estado (enigma atual, foto atual).
  // Etapas: registro-carro, enigmas, enigma-N-envelope, enigma-N-correto,
  // enigma-N-foto, final.
  function telaDaEtapa(etapa) {
    if (etapa === "registro-carro") {
      estado.fotoEtapa = "carro";
      return "missao";
    }
    if (etapa === "enigmas") return "enigmasInicio";
    if (etapa === "final") return "final";

    const m = /^enigma-(\d+)-(envelope|correto|foto)$/.exec(etapa || "");
    if (m && Number(m[1]) >= 1 && Number(m[1]) <= ENIGMAS.length) {
      estado.enigmaAtual = Number(m[1]) - 1;
      if (m[2] === "envelope") return "enigma";
      if (m[2] === "correto") return "correto";
      estado.fotoEtapa = "enigma-" + m[1];
      return "missao";
    }
    return null;
  }

  // Salva a etapa e devolve a tela dela. Com navegar = true, já vai para lá.
  // (Como aoTocar de telaTextoComBotao, use sem navegar: o nome devolvido é o destino.)
  function irParaEtapa(etapa, navegar) {
    const tela = telaDaEtapa(etapa);
    progresso.salvar(etapa);
    if (navegar && tela) irParaTela(tela);
    return tela;
  }

  // ---------- Missão de foto ----------
  function numeroDaFoto() {
    return estado.fotoEtapa === "carro" ? null : Number(estado.fotoEtapa.split("-")[1]);
  }

  function textoMissao() {
    const n = numeroDaFoto();
    return n ? ENIGMAS[n - 1].missaoFoto : TEXTOS.registro.missaoCarro;
  }

  function prepararMissao(tela) {
    const n = numeroDaFoto();
    tela.querySelector(".missao-titulo").textContent = n
      ? preencher(TEXTOS.registro.tituloEnigma, { n: n })
      : TEXTOS.registro.tituloCarro;
    tela.querySelector('[data-acao="seguir"]').textContent =
      !n ? TEXTOS.registro.continuar
        : n < ENIGMAS.length ? TEXTOS.registro.proximoEnigma
        : TEXTOS.registro.concluidos;
    tela.querySelector(".missao-permissao").hidden = cameraJaPedida();
    tela.querySelector('[data-acao="abrir-camera"]').disabled = false;
  }

  function mostrarModoMissao(modo) {
    const tela = secao("missao");
    tela.querySelector(".missao-pedir").hidden = modo !== "pedir";
    tela.querySelector(".missao-alternativa").hidden = modo !== "alternativa";
    tela.querySelector(".missao-pronta").hidden = modo !== "pronta";

    const img = tela.querySelector(".foto-previa");
    if (img.src) URL.revokeObjectURL(img.src);
    img.removeAttribute("src");
    if (modo === "pronta" && estado.fotoBlob) {
      img.src = URL.createObjectURL(estado.fotoBlob);
    }
  }

  // Depois da foto (ou de pular): carro → enigmas; enigma N → N+1; último → final
  function seguirDepoisDaFoto() {
    const n = numeroDaFoto();
    if (!n) return irParaEtapa("enigmas", true);
    if (n < ENIGMAS.length) return irParaEtapa("enigma-" + (n + 1) + "-envelope", true);
    return irParaEtapa("final", true);
  }

  function nomeArquivo() {
    const n = numeroDaFoto();
    return n ? preencher(TEXTOS.moldura.arquivoEnigma, { n: n }) : TEXTOS.moldura.arquivoCarro;
  }

  function legendaEtapa(etapaFoto) {
    if (etapaFoto === "carro") return TEXTOS.moldura.etapaCarro;
    return preencher(TEXTOS.moldura.etapaEnigma, { n: etapaFoto.split("-")[1] });
  }

  // ---------- Câmera dentro do site ----------
  const CHAVE_CAMERA = "pedido-camera-pedida";
  function cameraJaPedida() {
    try { return localStorage.getItem(CHAVE_CAMERA) === "1"; } catch (e) { return false; }
  }
  function marcarCameraPedida() {
    try { localStorage.setItem(CHAVE_CAMERA, "1"); } catch (e) { /* sem armazenamento */ }
  }

  const camera = {
    fluxo: null,
    disponivel() {
      return !!(window.isSecureContext && navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
    },
    async ligar(lado) {
      const fluxo = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: lado, width: { ideal: 1920 }, height: { ideal: 1920 } },
        audio: false,
      });
      this.parar();
      this.fluxo = fluxo;
      estado.camera = lado;
      return fluxo;
    },
    parar() {
      if (this.fluxo) this.fluxo.getTracks().forEach((t) => t.stop());
      this.fluxo = null;
    },
  };

  async function abrirCamera(botao) {
    if (!camera.disponivel()) return mostrarModoMissao("alternativa");
    botao.disabled = true;
    try {
      await camera.ligar(estado.camera);
      marcarCameraPedida();
      irParaTela("camera");
    } catch (e) {
      marcarCameraPedida();
      mostrarModoMissao("alternativa");
    } finally {
      botao.disabled = false;
    }
  }

  // Ajusta o quadro da prévia à proporção real da câmera (sem cortar = sem "zoom")
  function ajustarQuadroCamera() {
    const tela = secao("camera");
    const video = tela.querySelector(".camera-video");
    const area = tela.querySelector(".camera-area");
    const quadro = tela.querySelector(".camera-quadro");
    if (!video.videoWidth || !video.videoHeight) return;
    const estilo = getComputedStyle(area);
    const largura = area.clientWidth;
    const altura = area.clientHeight - parseFloat(estilo.paddingTop || 0);
    const escala = Math.min(largura / video.videoWidth, altura / video.videoHeight);
    quadro.style.width = Math.floor(video.videoWidth * escala) + "px";
    quadro.style.height = Math.floor(video.videoHeight * escala) + "px";
  }

  async function virarCamera() {
    const video = secao("camera").querySelector(".camera-video");
    const outro = estado.camera === "user" ? "environment" : "user";
    try {
      video.srcObject = await camera.ligar(outro);
      video.classList.toggle("espelhado", outro === "user");
      video.play().catch(() => {});
    } catch (e) { /* só existe uma câmera: continua na atual */ }
  }

  async function registrarDaCamera(botao) {
    const video = secao("camera").querySelector(".camera-video");
    if (!video.videoWidth) return;
    botao.disabled = true;
    try {
      const blob = await comMoldura(video, video.videoWidth, video.videoHeight, estado.camera === "user");
      await guardarFoto(blob);
      estado.missaoModo = "pronta";
      irParaTela("missao");
    } finally {
      botao.disabled = false;
    }
  }

  // Alternativa: câmera nativa do celular (input file)
  function fotoDoArquivo(arquivo) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(arquivo);
      img.onload = () => {
        comMoldura(img, img.naturalWidth, img.naturalHeight, false)
          .then(resolve, reject)
          .finally(() => URL.revokeObjectURL(url));
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("imagem inválida")); };
      img.src = url;
    });
  }

  async function guardarFoto(blob) {
    estado.fotoBlob = blob;
    await fotosDB.salvar(estado.fotoEtapa, blob); // se falhar, só a galeria fica sem ela
  }

  // ---------- Moldura gravada na foto ----------
  function corCSS(nome) {
    return getComputedStyle(document.documentElement).getPropertyValue(nome).trim();
  }

  function dataHora(agora) {
    const dois = (n) => String(n).padStart(2, "0");
    return {
      data: dois(agora.getDate()) + "/" + dois(agora.getMonth() + 1) + "/" + agora.getFullYear(),
      hora: dois(agora.getHours()) + ":" + dois(agora.getMinutes()),
    };
  }

  async function comMoldura(fonte, largura, altura, espelhar) {
    if (document.fonts) {
      await Promise.race([
        Promise.all([
          document.fonts.load('600 40px "Cinzel"'),
          document.fonts.load('40px "Share Tech Mono"'),
        ]).then(() => document.fonts.ready),
        esperar(CONFIG.tempos.esperaFontes),
      ]).catch(() => {});
    }

    // Margens (3u de cada lado) e faixa de texto (20u) são proporcionais ao lado menor;
    // a escala faz o lado maior do resultado ficar em CONFIG.fotos.ladoMaior.
    const menor = Math.min(largura, altura);
    const escala = CONFIG.fotos.ladoMaior / Math.max(largura + 0.06 * menor, altura + 0.26 * menor);
    const fw = Math.round(largura * escala);
    const fh = Math.round(altura * escala);
    const u = Math.min(fw, fh) / 100;        // unidade proporcional ao tamanho
    const margem = Math.round(3 * u);
    const faixa = Math.round(20 * u);

    const canvas = document.createElement("canvas");
    canvas.width = fw + margem * 2;
    canvas.height = fh + margem * 2 + faixa;
    const ctx = canvas.getContext("2d");

    ctx.fillStyle = corCSS("--cor-fundo");
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    if (espelhar) {
      ctx.translate(margem + fw, margem);
      ctx.scale(-1, 1);
      ctx.drawImage(fonte, 0, 0, fw, fh);
    } else {
      ctx.drawImage(fonte, margem, margem, fw, fh);
    }
    ctx.restore();

    // Moldura fina dourada: em volta de tudo e em volta da foto
    const dourado = corCSS("--cor-dourado");
    ctx.strokeStyle = dourado;
    ctx.lineWidth = Math.max(2, 0.35 * u);
    const meio = margem / 2;
    ctx.strokeRect(meio, meio, canvas.width - margem, canvas.height - margem);
    ctx.lineWidth = Math.max(1, 0.2 * u);
    ctx.strokeRect(margem, margem, fw, fh);

    // Faixa de texto
    const { data, hora } = dataHora(new Date());
    const linha1 = preencher(TEXTOS.moldura.linha1, { nome: estado.nome || "" });
    const linha2 = preencher(TEXTOS.moldura.linha2, { etapa: legendaEtapa(estado.fotoEtapa), data: data, hora: hora });
    const x = margem + 3 * u;
    const larguraMax = fw - 6 * u;
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = dourado;
    ctx.font = "600 " + Math.round(6 * u) + 'px "Cinzel", serif';
    ctx.fillText(linha1, x, margem + fh + 9 * u, larguraMax);
    ctx.fillStyle = corCSS("--cor-texto-suave");
    ctx.font = Math.round(4 * u) + 'px "Share Tech Mono", monospace';
    ctx.fillText(linha2, x, margem + fh + 15.5 * u, larguraMax);

    return new Promise((resolve, reject) => {
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("falha ao gerar a foto"))), "image/jpeg", CONFIG.fotos.qualidade);
    });
  }

  // ---------- Salvar na galeria do celular ----------
  // Compartilhar (iPhone: "Salvar imagem") quando existe; senão, baixa o arquivo.
  async function salvarNaGaleria(blob, nome) {
    if (!blob) return;
    const arquivo = new File([blob], nome, { type: "image/jpeg" });
    if (navigator.canShare && navigator.share && navigator.canShare({ files: [arquivo] })) {
      try {
        await navigator.share({ files: [arquivo] });
        return;
      } catch (e) {
        if (e && e.name === "AbortError") return; // ela cancelou: sem erro
      }
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = nome;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }

  function paraBytes(blob) {
    if (blob.arrayBuffer) return blob.arrayBuffer();
    return new Promise((resolve, reject) => {
      const leitor = new FileReader();
      leitor.onload = () => resolve(leitor.result);
      leitor.onerror = () => reject(leitor.error);
      leitor.readAsArrayBuffer(blob);
    });
  }

  // ---------- Fotos guardadas no celular (IndexedDB) ----------
  // Chaves: carro, enigma-1 ... enigma-6.
  // Qualquer falha devolve null e o fluxo segue normalmente.
  const fotosDB = {
    banco: null,
    prefixo: "", // mesmo lugar com ou sem ?teste=1 (só ?reset=1 apaga)
    abrir() {
      if (this.banco) return this.banco;
      this.banco = new Promise((resolve, reject) => {
        if (!window.indexedDB) return reject(new Error("sem IndexedDB"));
        const pedido = indexedDB.open("pedido-fotos", 1);
        pedido.onupgradeneeded = () => pedido.result.createObjectStore("fotos");
        pedido.onsuccess = () => resolve(pedido.result);
        pedido.onerror = () => reject(pedido.error);
      });
      this.banco.catch(() => { this.banco = null; });
      return this.banco;
    },
    async operar(modo, acao) {
      try {
        const banco = await this.abrir();
        return await new Promise((resolve, reject) => {
          const tx = banco.transaction("fotos", modo);
          const pedido = acao(tx.objectStore("fotos"));
          tx.oncomplete = () => resolve(pedido ? pedido.result : null);
          tx.onerror = () => reject(tx.error);
          tx.onabort = () => reject(tx.error);
        });
      } catch (e) {
        return null;
      }
    },
    // Cópia na memória: mesmo se o IndexedDB falhar, a galeria mostra as fotos desta visita
    memoria: {},
    // O Safari do iPhone pode falhar (sem aviso) ao guardar um Blob no IndexedDB.
    // Por isso a foto é guardada como bytes (ArrayBuffer) e vira Blob de novo ao ler.
    async salvar(chave, blob) {
      this.memoria[chave] = blob;
      try {
        const dados = await paraBytes(blob);
        await this.operar("readwrite", (loja) =>
          loja.put({ tipo: blob.type || "image/jpeg", dados: dados }, this.prefixo + chave)
        );
      } catch (e) { /* fica só a cópia na memória */ }
    },
    async ler(chave) {
      const valor = await this.operar("readonly", (loja) => loja.get(this.prefixo + chave));
      if (valor && valor.dados) return new Blob([valor.dados], { type: valor.tipo || "image/jpeg" });
      if (valor instanceof Blob) return valor; // fotos guardadas pela versão anterior
      return this.memoria[chave] || null;
    },
    apagarTudo() {
      this.memoria = {};
      return this.operar("readwrite", (loja) => loja.clear());
    },
  };

  // ---------- Enigmas ----------
  function embaralhar(lista) {
    const copia = lista.slice();
    for (let i = copia.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copia[i], copia[j]] = [copia[j], copia[i]];
    }
    return copia;
  }

  function prepararEnigma(tela) {
    const i = estado.enigmaAtual;
    tela.querySelector(".enigma-contador").textContent = preencher(TEXTOS.enigma.contador, {
      n: i + 1,
      total: ENIGMAS.length,
    });

    const marcadores = tela.querySelector(".marcadores");
    marcadores.textContent = "";
    ENIGMAS.forEach((_, k) => {
      const li = document.createElement("li");
      if (k < i) li.className = "feito";
      else if (k === i) li.className = "atual";
      marcadores.appendChild(li);
    });

    // Volta ao envelope fechado
    const palcoEnvelope = tela.querySelector(".palco-envelope");
    const palcoCarta = tela.querySelector(".palco-carta");
    palcoEnvelope.hidden = false;
    palcoEnvelope.classList.remove("saindo");
    tela.querySelector(".envelope").classList.remove("rachando", "abrindo");
    tela.querySelector('[data-acao="abrir-envelope"]').disabled = false;
    palcoCarta.hidden = true;
    palcoCarta.classList.remove("entrando");
    tela.querySelector(".texto-carta").textContent = "";
    tela.querySelector(".alternativas").textContent = "";
    tela.querySelector(".erro-enigma").textContent = "";
  }

  async function abrirEnvelope(botao) {
    const tela = secao("enigma");
    const enigma = ENIGMAS[estado.enigmaAtual];
    const palcoEnvelope = tela.querySelector(".palco-envelope");
    const palcoCarta = tela.querySelector(".palco-carta");
    botao.disabled = true;
    precarregarFoto(enigma); // a foto do local já fica pronta para a tela "Correto"

    if (movimentoReduzido.matches) {
      // Movimento reduzido: só um fade, direto para a carta
      palcoEnvelope.classList.add("saindo");
      await esperar(duracaoFade() / 2);
    } else {
      await efeitos.racharSelo(tela.querySelector(".envelope"));
      tela.querySelector(".envelope").classList.add("abrindo");
      const total = CONFIG.tempos.aberturaEnvelope;
      await esperar((total * 5) / 6);
      palcoEnvelope.classList.add("saindo");
      await esperar(total / 6);
    }

    palcoEnvelope.hidden = true;
    palcoCarta.hidden = false;
    palcoCarta.classList.add("entrando");
    const carta = tela.querySelector(".carta");
    carta.scrollTop = 0;

    await digitar(tela.querySelector(".texto-carta"), enigma.texto);
    montarAlternativas(tela, enigma);
  }

  function montarAlternativas(tela, enigma) {
    const caixa = tela.querySelector(".alternativas");
    caixa.textContent = "";
    const letras = ["A", "B", "C", "D", "E", "F"];
    embaralhar(enigma.alternativas).forEach((alt, k) => {
      const botao = document.createElement("button");
      botao.type = "button";
      botao.className = "alternativa revelar";
      botao.dataset.acao = "responder";
      if (alt.correta) botao.dataset.correta = "1";
      const letra = document.createElement("span");
      letra.className = "alternativa-letra";
      letra.textContent = letras[k];
      const texto = document.createElement("span");
      texto.textContent = alt.texto;
      botao.append(letra, texto);
      caixa.appendChild(botao);
    });
  }

  function responder(botao) {
    if (botao.disabled) return;
    const tela = secao("enigma");
    if (botao.dataset.correta) {
      tela.querySelectorAll(".alternativa").forEach((b) => { b.disabled = true; });
      efeitos.vibrar(30);
      estado.acabouDeAcertar = true;
      irParaEtapa("enigma-" + (estado.enigmaAtual + 1) + "-correto", true);
      return;
    }
    botao.classList.add("errada");
    efeitos.erro(tela.querySelector(".conteudo"));
    botao.disabled = true;
    const erro = tela.querySelector(".erro-enigma");
    erro.textContent = "";
    // Esvazia e preenche de novo para o leitor de tela anunciar a cada erro
    requestAnimationFrame(() => {
      erro.textContent = TEXTOS.enigma.erro;
      const carta = tela.querySelector(".carta");
      carta.scrollTop = carta.scrollHeight; // mostra a mensagem sem mexer no resto da tela
    });
  }

  // ---------- Foto do local (tela "Correto") ----------
  const fotosPrecarregadas = {};
  function precarregarFoto(enigma) {
    if (!enigma || !enigma.foto || fotosPrecarregadas[enigma.foto]) return;
    const img = new Image();
    img.src = enigma.foto;
    fotosPrecarregadas[enigma.foto] = img; // guarda a referência para não ser descartada
  }

  function prepararLocal(tela) {
    const enigma = ENIGMAS[estado.enigmaAtual] || {};
    const nome = enigma.nomeLocal || enigma.local || "";
    const local = tela.querySelector(".local");
    const img = tela.querySelector(".local-foto");
    tela.querySelector(".local-nome").textContent = nome;
    local.classList.toggle("sem-foto", !enigma.foto);
    img.onerror = () => local.classList.add("sem-foto"); // sem imagem: só o nome, em destaque
    img.onload = () => local.classList.remove("sem-foto");
    img.alt = preencher(TEXTOS.correto.altFoto, { local: nome });
    if (enigma.foto) img.src = enigma.foto;
    else img.removeAttribute("src");
    tela.querySelector('[data-acao="ampliar-local"]').setAttribute(
      "aria-label", preencher(TEXTOS.correto.ampliar, { local: nome })
    );
  }

  // Tela cheia para mostrar ao motorista
  function abrirVisor() {
    const enigma = ENIGMAS[estado.enigmaAtual] || {};
    const local = secao("correto").querySelector(".local");
    if (!enigma.foto || local.classList.contains("sem-foto")) return;
    const visor = document.querySelector(".visor");
    const img = visor.querySelector(".visor-foto");
    img.src = enigma.foto;
    img.alt = preencher(TEXTOS.correto.altFoto, { local: enigma.nomeLocal || "" });
    visor.querySelector(".visor-nome").textContent = enigma.nomeLocal || "";
    if (typeof visor.showModal === "function") visor.showModal();
    else visor.setAttribute("open", "");
    visor.querySelector('[data-acao="fechar-visor"]').focus();
  }

  // O toque caiu na parte visível da foto (descontando as faixas do object-fit: contain)?
  function toqueNaFoto(img, e) {
    const caixa = img.getBoundingClientRect();
    if (!img.naturalWidth) return false;
    const escala = Math.min(caixa.width / img.naturalWidth, caixa.height / img.naturalHeight);
    const w = img.naturalWidth * escala;
    const h = img.naturalHeight * escala;
    const x = caixa.left + (caixa.width - w) / 2;
    const y = caixa.top + (caixa.height - h) / 2;
    return e.clientX >= x && e.clientX <= x + w && e.clientY >= y && e.clientY <= y + h;
  }

  function fecharVisor() {
    const visor = document.querySelector(".visor");
    if (!visor || !visor.hasAttribute("open")) return;
    if (typeof visor.close === "function") visor.close();
    else visor.removeAttribute("open");
  }

  // ---------- Galeria ----------
  async function montarGaleria(tela) {
    const lista = tela.querySelector(".linha-tempo");
    lista.querySelectorAll("img").forEach((img) => URL.revokeObjectURL(img.src));
    lista.textContent = "";

    const etapas = ["carro"].concat(ENIGMAS.map((_, k) => "enigma-" + (k + 1)));
    let total = 0;
    for (const etapaFoto of etapas) {
      const blob = await fotosDB.ler(etapaFoto);
      if (!blob) continue;
      total += 1;
      const li = document.createElement("li");
      const legenda = document.createElement("p");
      legenda.className = "titulo-pequeno";
      legenda.textContent = legendaEtapa(etapaFoto);
      const img = document.createElement("img");
      img.src = URL.createObjectURL(blob);
      img.alt = legendaEtapa(etapaFoto);
      img.loading = "lazy";
      const botao = document.createElement("button");
      botao.type = "button";
      botao.className = "botao botao-secundario";
      botao.textContent = TEXTOS.galeria.salvar;
      const nome = etapaFoto === "carro"
        ? TEXTOS.moldura.arquivoCarro
        : preencher(TEXTOS.moldura.arquivoEnigma, { n: etapaFoto.split("-")[1] });
      // O blob já está na memória: o compartilhar abre direto no toque
      botao.addEventListener("click", () => salvarNaGaleria(blob, nome));
      li.append(legenda, img, botao);
      lista.appendChild(li);
    }
    tela.querySelector(".galeria-vazia").hidden = total > 0;
  }

  // ---------- Botão de som ----------
  function botaoSom() {
    return document.querySelector(".botao-som");
  }

  function mostrarEstadoSom() {
    const botao = botaoSom();
    const mudo = som.estaMudo();
    botao.classList.toggle("mudo", mudo);
    botao.setAttribute("aria-pressed", String(!mudo));
    botao.setAttribute("aria-label", mudo ? TEXTOS.som.ligar : TEXTOS.som.desligar);
  }

  function configurarSom(primeiraTela) {
    som.preparar(CONFIG.som);
    mostrarEstadoSom();
    botaoSom().addEventListener("click", () => {
      som.alternarMudo();
      mostrarEstadoSom();
    });
    // Voltou no meio do jogo: não há "Toque para entrar", o som volta no primeiro toque
    if (primeiraTela !== CONFIG.sequencia[0]) som.retomarNoToque();
  }

  // ---------- Toques da parte 3 (um único ouvinte para tudo) ----------
  function configurarParte3() {
    document.addEventListener("click", (e) => {
      const alvo = e.target.closest("[data-acao]");
      if (!alvo || alvo.disabled) return;
      switch (alvo.dataset.acao) {
        case "abrir-camera": abrirCamera(alvo); break;
        case "camera-voltar": irParaTela("missao"); break;
        case "camera-virar": virarCamera(); break;
        case "camera-registrar": registrarDaCamera(alvo); break;
        case "salvar-foto": salvarNaGaleria(estado.fotoBlob, nomeArquivo()); break;
        case "seguir":
        case "pular": seguirDepoisDaFoto(); break;
        case "abrir-envelope": abrirEnvelope(alvo); break;
        case "responder": responder(alvo); break;
        case "ver-registros": irParaTela("galeria"); break;
        case "ampliar-local": abrirVisor(); break;
        case "fechar-visor": fecharVisor(); break;
        case "galeria-voltar": irParaTela("final"); break;
      }
    });

    // Visor: tocar fora da imagem (no fundo escuro) também fecha
    const visor = document.querySelector(".visor");
    visor.addEventListener("click", (e) => {
      if (e.target === visor || e.target.classList.contains("visor-caixa")) return fecharVisor();
      // Com object-fit: contain, as faixas vazias ao redor da foto ainda são o <img>
      if (e.target.classList.contains("visor-foto") && !toqueNaFoto(e.target, e)) fecharVisor();
    });
    visor.addEventListener("close", () => {
      const botao = secao("correto").querySelector('[data-acao="ampliar-local"]');
      if (estado.telaAtual === "correto") botao.focus();
    });

    // Prévia da câmera: refaz o quadro quando o vídeo começa, muda de tamanho ou a tela gira
    const videoCamera = secao("camera").querySelector(".camera-video");
    videoCamera.addEventListener("loadedmetadata", ajustarQuadroCamera);
    videoCamera.addEventListener("resize", ajustarQuadroCamera);
    window.addEventListener("resize", () => {
      if (estado.telaAtual === "camera") ajustarQuadroCamera();
    });

    secao("missao").querySelector("#foto-arquivo").addEventListener("change", async (e) => {
      const arquivo = e.target.files && e.target.files[0];
      e.target.value = "";
      if (!arquivo) return;
      try {
        await guardarFoto(await fotoDoArquivo(arquivo));
        mostrarModoMissao("pronta");
      } catch (err) { /* imagem que não abriu: continua na alternativa */ }
    });
  }

  // ---------------------------------------------------------
  // Área visível real (teclado aberto no celular)
  // ---------------------------------------------------------
  function acompanharAreaVisivel() {
    const vv = window.visualViewport;
    if (!vv) return;
    const raiz = document.documentElement;

    function atualizar() {
      raiz.style.setProperty("--vv-altura", vv.height + "px");
      raiz.style.setProperty("--vv-topo", vv.offsetTop + "px");
      raiz.classList.toggle("teclado-aberto", vv.height < window.innerHeight * 0.75 ||
        (document.activeElement && document.activeElement.tagName === "INPUT" && vv.height < 500));
    }
    vv.addEventListener("resize", atualizar);
    vv.addEventListener("scroll", atualizar);
    atualizar();
  }

  // Impede o "puxar" da página no iOS durante a introdução
  document.addEventListener(
    "touchmove",
    (e) => {
      if (!document.documentElement.classList.contains("bloqueado")) return;
      if (e.target.closest && e.target.closest(".rolavel")) return; // carta do enigma rola
      e.preventDefault();
    },
    { passive: false }
  );

  // ---------------------------------------------------------
  // Início: espera as fontes (sem flash de fonte errada) e começa
  // ---------------------------------------------------------
  async function iniciar() {
    preencherTextos();
    efeitos.preparar(CONFIG.efeitos);
    document.querySelectorAll("[data-tela]").forEach((s) => { s.inert = true; });
    acompanharAreaVisivel();
    configurarParte3();

    if (document.fonts && document.fonts.load) {
      const fontes = Promise.all([
        document.fonts.load('1em "Share Tech Mono"'),
        document.fonts.load('600 1em "Cinzel"'),
      ]).catch(() => {});
      await Promise.race([fontes, esperar(CONFIG.tempos.esperaFontes)]);
    }

    const primeiraTela = telaInicial();
    configurarSom(primeiraTela);
    irParaTela(primeiraTela);
  }

  // Decide onde começar: do início ou retomando o progresso salvo
  function telaInicial() {
    function limparParametro(nome) {
      parametros.delete(nome);
      const busca = parametros.toString();
      history.replaceState(null, "", window.location.pathname + (busca ? "?" + busca : ""));
    }

    if (parametros.has("reset")) {
      progresso.apagar();
      fotosDB.apagarTudo();
      som.esquecerEscolha();
      try { localStorage.removeItem(CHAVE_CAMERA); } catch (e) { /* nada */ }
      limparParametro("reset");
      return CONFIG.sequencia[0];
    }

    // Teste: ?etapa=enigmas, ?etapa=enigma-4 ou ?etapa=carro (pula o cronômetro)
    if (parametros.has("etapa")) {
      const pedida = parametros.get("etapa");
      const etapa = pedida === "carro" ? "registro-carro"
        : /^enigma-\d+$/.test(pedida) ? pedida + "-envelope"
        : pedida;
      limparParametro("etapa");
      const anterior = progresso.ler();
      estado.nome = (anterior && anterior.nome) || "Teste";
      estado.termino = anterior && anterior.termino;
      estado.duracao = anterior && anterior.duracao;
      estado.alerta = anterior && anterior.alerta;
      const tela = telaDaEtapa(etapa);
      if (tela) {
        progresso.salvar(etapa);
        estado.retomando = true;
        return tela;
      }
    }

    const salvo = progresso.ler();
    if (!salvo || !salvo.etapa) return CONFIG.sequencia[0];

    estado.nome = salvo.nome || null;
    estado.termino = typeof salvo.termino === "number" ? salvo.termino : null;
    estado.duracao = typeof salvo.duracao === "number" ? salvo.duracao : null;
    estado.alerta = typeof salvo.alerta === "number" ? salvo.alerta : null;
    estado.retomando = true;

    // Aviso e regras (nome já registrado): volta para a mesma tela
    if (["aviso", "regra1", "regra2", "regra3"].includes(salvo.etapa) && estado.nome) {
      return salvo.etapa;
    }

    if (salvo.etapa === "desafio1" && estado.termino) {
      return estado.termino > Date.now() ? "desafio1" : "tempoEsgotado";
    }
    if (salvo.etapa === "tempoEsgotado") return "tempoEsgotado";
    // "aguarde" era a tela provisória da parte 2: agora segue para o registro no carro
    if (salvo.etapa === "aguarde") return telaDaEtapa("registro-carro");
    return telaDaEtapa(salvo.etapa) || CONFIG.sequencia[0];
  }

  window.irParaTela = irParaTela;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", iniciar);
  } else {
    iniciar();
  }
})();
