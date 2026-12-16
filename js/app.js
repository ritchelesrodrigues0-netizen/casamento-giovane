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

  // ---------------------------------------------------------
  // Configuração: ordem das telas e tempos (em milissegundos)
  // ---------------------------------------------------------
  // Modo de teste pela URL: ?teste=1 (cronômetro curto) e ?reset=1 (apaga o progresso)
  const parametros = new URLSearchParams(window.location.search);
  const MODO_TESTE = parametros.get("teste") === "1";
  const MINUTO = 60 * 1000;

  const CONFIG = {
    sequencia: [
      "carregamento", "suspense", "mensagem1", "mensagem2", "cadastro",
      "aviso", "regra1", "regra2", "regra3", "desafio1", "tempoEsgotado", "aguarde",
    ],
    // Primeiro desafio: duração total e início do alerta final
    duracaoDesafio1: MODO_TESTE ? 2 * MINUTO : 90 * MINUTO,
    alertaFinal: MODO_TESTE ? 0.5 * MINUTO : 10 * MINUTO,
    chaveProgresso: MODO_TESTE ? "pedido-progresso-teste" : "pedido-progresso",
    tempos: {
      carregamento: 3500,       // duração mínima da barra de 0% a 100%
      pausaApos100: 500,        // fica em 100% um instante antes de avançar
      suspense: 2600,           // três pontinhos
      pausaAposMensagem1: 2500, // depois que a mensagem 1 termina
      pausaAntesBotao: 500,     // depois que um texto termina e antes do botão aparecer
      pausaAposRegistro: 3000,  // depois de "Tributo ... registrado"
      pausaTempoZerado: 2000,   // ampulheta parada em 00:00:00 antes da Tela 11
      esperaFontes: 1500,       // máximo para esperar as fontes antes de começar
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
    retomando: false,  // true quando a página foi reaberta no meio do fluxo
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
          JSON.stringify({ etapa: etapa, nome: estado.nome, termino: estado.termino })
        );
      } catch (e) { /* sem armazenamento: segue só nesta sessão */ }
    },
    apagar() {
      try {
        localStorage.removeItem("pedido-progresso");
        localStorage.removeItem("pedido-progresso-teste");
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
    const decorrido = 1 - restante / CONFIG.duracaoDesafio1;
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
    tela.classList.toggle("alerta", restante <= CONFIG.alertaFinal);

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
  function digitar(el, texto) {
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

      function finalizar() {
        if (terminou) return;
        terminou = true;
        clearTimeout(timer);
        alvoToque.removeEventListener("pointerdown", finalizar);
        document.removeEventListener("keydown", aoTeclar);
        digitado.textContent = texto;
        resto.textContent = "";
        cursor.remove();
        resolve();
      }

      function aoTeclar(e) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          finalizar();
        }
      }

      function passo() {
        i += 1;
        digitado.textContent = texto.slice(0, i);
        resto.textContent = texto.slice(i);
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

  async function irParaTela(nome) {
    const nova = secao(nome);
    const definicao = TELAS[nome];
    if (!nova || !definicao) {
      console.warn("Tela não encontrada:", nome);
      return;
    }

    const atual = estado.telaAtual ? secao(estado.telaAtual) : null;
    if (atual) {
      atual.classList.remove("ativa");
      atual.setAttribute("aria-hidden", "true");
      atual.inert = true;
      await esperar(duracaoFade());
    }

    document.documentElement.classList.toggle("bloqueado", definicao.bloquearScroll !== false);
    estado.telaAtual = nome;
    nova.inert = false;
    nova.removeAttribute("aria-hidden");
    nova.classList.add("ativa");

    await definicao.entrar(nova);
  }

  function proximaTela() {
    const i = CONFIG.sequencia.indexOf(estado.telaAtual);
    const proxima = CONFIG.sequencia[i + 1];
    if (proxima) return irParaTela(proxima);
  }

  // ---------------------------------------------------------
  // Definição de cada tela
  // bloquearScroll: true por padrão; entrar(secao) roda ao exibir.
  // ---------------------------------------------------------
  // Tela com um texto digitado e um botão que aparece no final.
  // obterTexto: função que devolve o texto; aoTocar: roda antes de avançar.
  function telaTextoComBotao(obterTexto, aoTocar) {
    return {
      async entrar(tela) {
        const botao = tela.querySelector('[data-acao="continuar"]');
        await digitar(tela.querySelector("[data-digitar]"), obterTexto());
        await esperar(CONFIG.tempos.pausaAntesBotao);
        botao.classList.remove("oculto");
        botao.addEventListener(
          "click",
          () => {
            if (aoTocar) aoTocar();
            proximaTela();
          },
          { once: true }
        );
      },
    };
  }

  function iniciarDesafio1() {
    estado.termino = Date.now() + CONFIG.duracaoDesafio1;
    progresso.salvar("desafio1");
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
            // Ponto certo para liberar áudio no futuro (primeiro toque do usuário).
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

    aviso: telaTextoComBotao(() => comNome(TEXTOS.aviso.texto)),
    regra1: telaTextoComBotao(() => TEXTOS.regra1.texto),
    regra2: telaTextoComBotao(() => TEXTOS.regra2.texto),
    regra3: telaTextoComBotao(() => TEXTOS.regra3.texto, iniciarDesafio1),

    desafio1: {
      async entrar(tela) {
        const ordem = tela.querySelector("[data-digitar]");
        telaLigada.pedir();
        cronometro.iniciar(async () => {
          telaLigada.soltar();
          progresso.salvar("tempoEsgotado");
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
      () => progresso.salvar("aguarde")
    ),

    // Provisória: trocar quando o próximo desafio for definido
    aguarde: {
      entrar() {},
    },
  };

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
      if (document.documentElement.classList.contains("bloqueado")) e.preventDefault();
    },
    { passive: false }
  );

  // ---------------------------------------------------------
  // Início: espera as fontes (sem flash de fonte errada) e começa
  // ---------------------------------------------------------
  async function iniciar() {
    preencherTextos();
    document.querySelectorAll("[data-tela]").forEach((s) => { s.inert = true; });
    acompanharAreaVisivel();

    if (document.fonts && document.fonts.load) {
      const fontes = Promise.all([
        document.fonts.load('1em "Share Tech Mono"'),
        document.fonts.load('600 1em "Cinzel"'),
      ]).catch(() => {});
      await Promise.race([fontes, esperar(CONFIG.tempos.esperaFontes)]);
    }

    irParaTela(telaInicial());
  }

  // Decide onde começar: do início ou retomando o progresso salvo
  function telaInicial() {
    if (parametros.has("reset")) {
      progresso.apagar();
      parametros.delete("reset");
      const busca = parametros.toString();
      history.replaceState(null, "", window.location.pathname + (busca ? "?" + busca : ""));
      return CONFIG.sequencia[0];
    }

    const salvo = progresso.ler();
    if (!salvo || !salvo.etapa) return CONFIG.sequencia[0];

    estado.nome = salvo.nome || null;
    estado.termino = typeof salvo.termino === "number" ? salvo.termino : null;
    estado.retomando = true;

    if (salvo.etapa === "desafio1" && estado.termino) {
      return estado.termino > Date.now() ? "desafio1" : "tempoEsgotado";
    }
    if (salvo.etapa === "tempoEsgotado") return "tempoEsgotado";
    if (salvo.etapa === "aguarde") return "aguarde";
    return CONFIG.sequencia[0];
  }

  window.irParaTela = irParaTela;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", iniciar);
  } else {
    iniciar();
  }
})();
