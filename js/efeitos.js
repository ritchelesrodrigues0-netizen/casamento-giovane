/*
 * Efeitos visuais: camadas por cima do que já existe.
 * Ligar/desligar e intensidade: CONFIG.efeitos, no js/app.js.
 * Estilos: seção "Efeitos" do css/style.css.
 *
 * Com movimento reduzido, só ficam os efeitos estáticos (vinheta e linhas de monitor paradas).
 * Se algo falhar, o site segue normalmente, sem o efeito.
 */
(function () {
  "use strict";

  const ESTATICOS = ["vinheta", "monitor", "vibracao"]; // valem também com movimento reduzido
  const reduzido = window.matchMedia("(prefers-reduced-motion: reduce)");
  const raiz = document.documentElement;
  const camadas = {};
  let cfg = {};

  const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

  function tentar(acao) {
    try { return acao(); } catch (e) { return undefined; }
  }

  function ativo(nome) {
    const efeito = cfg[nome];
    if (!efeito || !efeito.ligado) return false;
    return !reduzido.matches || ESTATICOS.includes(nome);
  }

  function forca(nome) {
    return cfg[nome] ? cfg[nome].intensidade : 0;
  }

  function cor(nome) {
    return getComputedStyle(raiz).getPropertyValue(nome).trim();
  }

  // Reinicia uma animação CSS de uma vez só (classe que entra e sai)
  function animarUmaVez(el, classe, ms) {
    if (!el) return;
    el.classList.remove(classe);
    void el.offsetWidth; // aplica a remoção antes de colocar de novo
    el.classList.add(classe);
    setTimeout(() => el.classList.remove(classe), ms);
  }

  // ---------------------------------------------------------
  // Preparação: camadas fixas (sem toque e fora dos leitores de tela)
  // ---------------------------------------------------------
  function preparar(config) {
    cfg = config || {};
    tentar(() => {
      ["vinheta", "batimento", "pulso", "granulado", "apagao", "clarao"].forEach((nome) => {
        const el = document.createElement("div");
        el.className = "ef-camada ef-" + nome;
        el.setAttribute("aria-hidden", "true");
        document.body.appendChild(el);
        camadas[nome] = el;
      });
      camadas.batimento.appendChild(document.createElement("div"));

      raiz.style.setProperty("--ef-granulado", forca("granulado"));
      raiz.style.setProperty("--ef-vinheta", forca("vinheta"));
      raiz.style.setProperty("--ef-monitor", forca("monitor"));
      raiz.style.setProperty("--ef-pulso", forca("pulsoVermelho"));
      raiz.style.setProperty("--ef-tremor", forca("tremorErro") + "px");
      raiz.style.setProperty("--ef-falha", forca("falhaEnergia"));
      raiz.style.setProperty("--ef-clarao", Math.min(0.7, forca("clarao"))); // limite de segurança
      raiz.style.setProperty("--ef-anel", forca("anelAcerto"));

      aplicarClasses();
      if (reduzido.addEventListener) reduzido.addEventListener("change", aplicarClasses);
    });
  }

  function aplicarClasses() {
    if (ativo("granulado") && !camadas.granulado.style.backgroundImage) tentar(gerarGranulado);
    camadas.granulado.hidden = !ativo("granulado");
    camadas.vinheta.hidden = !ativo("vinheta");
    raiz.classList.toggle("ef-com-monitor", ativo("monitor"));
    raiz.classList.toggle("ef-com-areia", ativo("areia"));
    raiz.classList.toggle("ef-sem-cursor", !(cfg.cursor && cfg.cursor.ligado));
    if (!ativo("batimento")) pararBatimento();
  }

  // Textura de ruído gerada uma única vez; depois o CSS só muda a posição dela
  function gerarGranulado() {
    const lado = 128;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = lado;
    const c = canvas.getContext("2d");
    const imagem = c.createImageData(lado, lado);
    for (let i = 0; i < imagem.data.length; i += 4) {
      const claro = Math.random() < 0.5 ? 0 : 255;
      imagem.data[i] = imagem.data[i + 1] = imagem.data[i + 2] = claro;
      imagem.data[i + 3] = Math.random() * 255;
    }
    c.putImageData(imagem, 0, 0);
    camadas.granulado.style.backgroundImage = "url(" + canvas.toDataURL() + ")";
  }

  // ---------------------------------------------------------
  // Trocas de tela: "falha de energia" e clarão
  // As duas terminam com a tela preta; revelar() mostra a tela nova.
  // ---------------------------------------------------------
  const TROCAS_COM_FALHA = [
    "suspense>mensagem1",
    "mensagem2>cadastro",
    "regra3>desafio1",
    "tempoEsgotado>missao",
    "missao>final", // só acontece depois do 6º enigma
  ];

  function falhaNaTroca(de, para) {
    return ativo("falhaEnergia") && TROCAS_COM_FALHA.includes(de + ">" + para) ? falhaDeEnergia : null;
  }

  async function falhaDeEnergia() {
    camadas.apagao.className = "ef-camada ef-apagao falhando";
    await esperar(300);
    cobrir();
  }

  async function clarao() {
    camadas.clarao.classList.add("acendendo");
    await esperar(130);
    cobrir();
    camadas.clarao.classList.remove("acendendo");
  }

  function cobrir() {
    camadas.apagao.className = "ef-camada ef-apagao coberta";
  }

  function revelar() {
    void camadas.apagao.offsetWidth;
    camadas.apagao.className = "ef-camada ef-apagao";
  }

  // ---------------------------------------------------------
  // Glitch: mexe só na camada visual (os leitores de tela usam o texto original)
  // ---------------------------------------------------------
  const RUIDO = "#%&$/\\<>*+=?01X";

  async function glitch(el) {
    if (!el || !ativo("glitch")) return;
    const original = el.textContent;
    const frase = (/^[^.!?]+[.!?]/.exec(original) || [original])[0]; // só a primeira frase
    for (const pausa of [250, 650, 700]) {
      await esperar(pausa);
      if (!ativo("glitch")) break;
      tentar(() => embaralharLetras(el, original, frase));
      await esperar(80);
      tentar(() => embaralharLetras(el, original, frase));
      await esperar(80);
      el.textContent = original;
    }
  }

  function embaralharLetras(el, original, frase) {
    const sorteadas = new Set();
    for (let tentativas = 0; sorteadas.size < 7 && tentativas < 60; tentativas++) {
      const i = Math.floor(Math.random() * frase.length);
      if (/\S/.test(frase[i])) sorteadas.add(i);
    }
    const partes = document.createDocumentFragment();
    let inicio = 0;
    const px = () => (Math.random() < 0.5 ? -1 : 1) * (1 + Math.random() * (forca("glitch") - 1));
    Array.from(sorteadas).sort((a, b) => a - b).forEach((i) => {
      partes.append(original.slice(inicio, i));
      const letra = document.createElement("span");
      letra.className = "ef-letra";
      letra.textContent = Math.random() < 0.45
        ? RUIDO[Math.floor(Math.random() * RUIDO.length)]
        : original[i];
      letra.style.left = px() + "px";
      letra.style.top = px() + "px";
      partes.append(letra);
      inicio = i + 1;
    });
    partes.append(original.slice(inicio));
    el.replaceChildren(partes);
  }

  // ---------------------------------------------------------
  // Pulsos, tremor, selo, anel e vibração
  // ---------------------------------------------------------
  function pulsoVermelho() {
    if (ativo("pulsoVermelho")) tentar(() => animarUmaVez(camadas.pulso, "pulsando", 2000));
  }

  function vibrar(padrao) {
    if (ativo("vibracao") && navigator.vibrate) tentar(() => navigator.vibrate(padrao));
  }

  function erro(conteudo) {
    vibrar([60, 40, 60]);
    if (ativo("tremorErro")) tentar(() => animarUmaVez(conteudo, "ef-tremendo", 320));
  }

  function anelDeAcerto(anel) {
    if (ativo("anelAcerto")) tentar(() => animarUmaVez(anel, "expandindo", 1100));
  }

  async function racharSelo(envelope) {
    if (!ativo("selo")) return;
    envelope.classList.add("rachando");
    await esperar(340);
  }

  // ---------------------------------------------------------
  // Batimento nos minutos finais
  // ---------------------------------------------------------
  function batimento(restante, inicioAlerta) {
    if (!ativo("batimento") || restante <= 0 || restante > inicioAlerta) return pararBatimento();
    // Mais forte no último minuto (ou no último terço, quando o alerta é curto)
    const forte = restante <= Math.min(60000, inicioAlerta / 3);
    camadas.batimento.classList.add("batendo");
    camadas.batimento.style.opacity = forca("batimento") * (forte ? 1 : 0.5);
  }

  function pararBatimento() {
    if (!camadas.batimento) return;
    camadas.batimento.classList.remove("batendo");
    camadas.batimento.style.opacity = 0;
  }

  // ---------------------------------------------------------
  // Partículas: um laço por canvas, que para sozinho quando a tela sai,
  // a página fica oculta ou o efeito é desligado.
  // ---------------------------------------------------------
  const lacos = [];

  function criarLaco(opcoes) {
    const laco = {
      quadro: null,
      ultimo: 0,
      pode() {
        const tela = opcoes.canvas.closest("[data-tela]");
        return ativo(opcoes.nome) && document.visibilityState === "visible" &&
          tela.classList.contains("ativa") && (!opcoes.pode || opcoes.pode());
      },
      iniciar() {
        if (laco.quadro || !laco.pode()) return;
        laco.ultimo = 0;
        laco.quadro = requestAnimationFrame(laco.passo);
      },
      passo(agora) {
        laco.quadro = null;
        if (!laco.pode()) {
          if (!opcoes.canvas.closest(".ativa")) return; // a tela está saindo: deixa como está
          if (document.visibilityState === "visible") limpar(opcoes.canvas);
          return;
        }
        laco.quadro = requestAnimationFrame(laco.passo);
        // ~30 quadros por segundo bastam e poupam a bateria
        const passou = agora - laco.ultimo;
        if (laco.ultimo && passou < 30) return;
        laco.ultimo = agora;
        try {
          opcoes.desenhar(Math.min(passou || 33, 60) / 1000);
        } catch (e) {
          cancelAnimationFrame(laco.quadro); // sem canvas: segue sem o efeito
          laco.quadro = null;
        }
      },
    };
    lacos.push(laco);
    return laco;
  }

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") lacos.forEach((l) => l.iniciar());
  });

  function limpar(canvas) {
    const c = canvas.getContext && canvas.getContext("2d");
    if (!c) return;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, canvas.width, canvas.height);
  }

  // Ajusta o canvas ao tamanho na tela; devolve a densidade usada
  function ajustar(canvas, maximo) {
    const densidade = Math.min(window.devicePixelRatio || 1, maximo);
    const w = Math.round(canvas.clientWidth * densidade);
    const h = Math.round(canvas.clientHeight * densidade);
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    return densidade;
  }

  // ---------- Areia caindo no meio da ampulheta (coordenadas do SVG: 100 × 160) ----------
  const areia = { laco: null, graos: [], nivel: 146, parada: false, cor: "" };

  // Meia largura do vidro na altura y (acompanha a curva desenhada no SVG)
  function meiaLargura(y) {
    const pontos = [[80, 2], [92, 6], [100, 11], [105, 14.5], [120, 20], [135, 24.5], [146, 26]];
    for (let i = 1; i < pontos.length; i++) {
      if (y <= pontos[i][0]) {
        const [y0, m0] = pontos[i - 1];
        const [y1, m1] = pontos[i];
        return m0 + ((y - y0) / (y1 - y0)) * (m1 - m0);
      }
    }
    return 26;
  }

  function novoGrao(espalhar) {
    return {
      x: 50 + (Math.random() - 0.5) * 1.6,
      y: espalhar ? 80 + Math.random() * (areia.nivel - 80) : 80,
      vy: 22 + Math.random() * 14,
      raio: 0.45 + Math.random() * 0.4,
      espera: espalhar ? 0 : Math.random() * 0.35,
      vida: 1,      // depois de cair, escorrega para o lado e some na areia
      lado: 0,
    };
  }

  function desenharAreia(dt) {
    const canvas = document.querySelector(".ampulheta-graos");
    ajustar(canvas, 2);
    const c = canvas.getContext("2d");
    const escala = canvas.height / 160;
    limpar(canvas);
    c.setTransform(escala, 0, 0, escala, 0, 0);
    c.fillStyle = areia.cor;
    areia.graos.forEach((g, i) => {
      if (g.espera > 0) { g.espera -= dt; return; }
      if (!g.lado) {
        g.vy += 60 * dt;
        g.y += g.vy * dt;
        if (g.y >= areia.nivel) {
          g.y = areia.nivel - g.raio;
          g.lado = (Math.random() - 0.5) * 34;
        }
      } else {
        g.vida -= dt * 2;
        const limite = meiaLargura(g.y) - 1.5;
        g.x = Math.max(50 - limite, Math.min(50 + limite, g.x + g.lado * dt));
        if (g.vida <= 0) { areia.graos[i] = novoGrao(false); return; }
      }
      c.globalAlpha = Math.max(0, g.vida);
      c.beginPath();
      c.arc(g.x, g.y, g.raio, 0, Math.PI * 2);
      c.fill();
    });
    c.globalAlpha = 1;
  }

  // Chamado a cada redesenho do cronômetro: o nível da areia continua vindo do tempo real
  function desafio(dados) {
    tentar(() => {
      areia.nivel = dados.nivel;
      areia.parada = dados.restante <= 0;
      const tela = document.querySelector('[data-tela="desafio1"]');
      if (!tela.classList.contains("ativa")) return pararBatimento();
      batimento(dados.restante, dados.inicioAlerta);
      if (!areia.laco) {
        areia.cor = cor("--cor-dourado");
        const total = Math.min(40, Math.max(0, forca("areia")));
        for (let i = 0; i < total; i++) areia.graos.push(novoGrao(true));
        areia.laco = criarLaco({
          nome: "areia",
          canvas: document.querySelector(".ampulheta-graos"),
          pode: () => !areia.parada,
          desenhar: desenharAreia,
        });
      }
      areia.laco.iniciar();
    });
  }

  // ---------- Faíscas da tela final ----------
  const faiscas = { laco: null, lista: [], brilhos: null };

  // Brilho desenhado uma vez só e reaproveitado (sem shadowBlur, que é lento)
  function brilho(corBase) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 32;
    const c = canvas.getContext("2d");
    const g = c.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, corBase);
    g.addColorStop(0.25, corBase);
    g.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, 32, 32);
    return canvas;
  }

  function novaFaisca(espalhar) {
    return {
      x: Math.random(),                                  // posição em fração da tela
      y: espalhar ? Math.random() : 1.02 + Math.random() * 0.15,
      subida: 0.045 + Math.random() * 0.06,              // telas por segundo
      balanco: 4 + Math.random() * 12,
      fase: Math.random() * Math.PI * 2,
      ritmo: 0.5 + Math.random() * 0.9,
      raio: 2.4 + Math.random() * 3.2,
      alcance: 0.55 + Math.random() * 0.5,               // até onde sobe antes de apagar
      quente: Math.random() < 0.3,                       // avermelhada
    };
  }

  function desenharFaiscas(dt) {
    const canvas = document.querySelector(".final-faiscas");
    const d = ajustar(canvas, 1.5);
    const c = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    limpar(canvas);
    faiscas.lista.forEach((f, i) => {
      f.y -= f.subida * dt;
      f.fase += f.ritmo * dt;
      const subiu = (1 - f.y) / f.alcance;
      if (subiu >= 1) { faiscas.lista[i] = novaFaisca(false); return; }
      if (f.y > 1.02) return;
      const alfa = Math.max(0, Math.min(1, 1 - subiu)) * 0.8;
      const r = f.raio * d;
      c.globalAlpha = alfa;
      c.drawImage(
        f.quente ? faiscas.brilhos.quente : faiscas.brilhos.dourado,
        f.x * w + Math.sin(f.fase) * f.balanco * d - r, f.y * h - r, r * 2, r * 2
      );
    });
    c.globalAlpha = 1;
  }

  function iniciarFaiscas() {
    tentar(() => {
      if (!faiscas.laco) {
        faiscas.brilhos = {
          dourado: brilho(cor("--cor-dourado")),
          quente: brilho(cor("--cor-vermelho-texto")),
        };
        for (let i = 0; i < forca("faiscas"); i++) faiscas.lista.push(novaFaisca(true));
        faiscas.laco = criarLaco({
          nome: "faiscas",
          canvas: document.querySelector(".final-faiscas"),
          desenhar: desenharFaiscas,
        });
      }
      faiscas.laco.iniciar();
    });
  }

  window.efeitos = {
    preparar,
    ativo,
    falhaNaTroca,
    clarao,
    revelar,
    glitch,
    pulsoVermelho,
    vibrar,
    erro,
    anelDeAcerto,
    racharSelo,
    desafio,
    iniciarFaiscas,
  };
})();
