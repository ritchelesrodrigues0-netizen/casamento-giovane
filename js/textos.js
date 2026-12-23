/*
 * TODOS os textos do site ficam aqui.
 * Para trocar uma frase, edite só o texto entre aspas e salve.
 * Em "sucesso", {nome} é substituído pelo nome digitado.
 */
window.TEXTOS = {
  tituloPagina: "Sistema",

  carregamento: {
    status: "Inicializando sistema...",
    entrar: "Toque para entrar",
  },

  mensagem1:
    "Eu sei onde você está antes mesmo de você perceber. E você? Está disposta a descobrir para onde irá?",

  mensagem2:
    "Ninguém nunca ganha os Jogos. Ponto final. Existem apenas sobreviventes. Quer se arriscar?",

  botaoAceitar: "Aceitar o desafio",

  cadastro: {
    titulo: "Registro de Tributo",
    rotuloNome: "Nome",
    botao: "Confirmar",
    erroVazio: "A Capital exige um nome.",
    sucesso: "Tributo {nome} registrado. Aguarde novas instruções...",
  },

  // Tela 6 ({nome} vira o nome digitado)
  aviso: {
    texto:
      "Atenção, {nome}. Obedeça às regras e você seguirá para as próximas etapas. Quebre as regras e você vira alvo.",
    fraseAlerta: "Quebre as regras", // quando este trecho é digitado, a borda pulsa em vermelho
    botao: "Ver as regras",
  },

  // Telas 7, 8 e 9 (uma regra por tela)
  regra1: {
    titulo: "Regra 1",
    texto: "Obedeça às ordens que serão enviadas.",
    botao: "Continuar",
  },
  regra2: {
    titulo: "Regra 2",
    texto: "Cumpra os desafios e continuará a sua jornada.",
    botao: "Continuar",
  },
  regra3: {
    titulo: "Regra 3",
    texto: "Cumpra tudo dentro do limite de tempo.",
    aviso: "Não feche esta página. A Capital não perdoa quem abandona os Jogos.",
    botao: "Iniciar o primeiro desafio",
  },

  // Tela 10 (a duração real fica em CONFIG.duracaoDesafio1, no app.js)
  desafio1: {
    titulo: "Primeiro desafio",
    ordem: "Você tem 1 hora e 30 minutos para se arrumar.",
    rotuloTempo: "Tempo restante",
  },

  // Tela 11 (cada item da lista vira uma linha)
  tempoEsgotado: {
    linhas: ["O tempo acabou.", "Um carro está à sua espera lá fora."],
    botao: "Próximo desafio",
  },

  // ---------------------------------------------------------
  // Parte 3: registro no carro, enigmas, fotos e galeria
  // ---------------------------------------------------------

  // Missões de foto ({n} vira o número do enigma)
  registro: {
    tituloCarro: "Registro do tributo",
    missaoCarro: "Registre o tributo a caminho da jornada, já dentro do carro.",
    tituloEnigma: "Registro: Enigma {n}",
    permissao: "O sistema precisa registrar o tributo. Permita o acesso à câmera.",
    abrirCamera: "Abrir câmera",
    semCamera: "A câmera não respondeu. Use a câmera do celular ou siga sem registro.",
    usarCameraCelular: "Usar a câmera do celular",
    pularRegistro: "Pular registro",
    salvar: "Salvar na galeria",
    continuar: "Continuar",
    proximoEnigma: "Próximo enigma",
    concluidos: "Desafios concluídos", // botão da missão do 6º enigma
    altFoto: "Foto do registro com a moldura do tributo",
  },

  // Tela da câmera
  camera: {
    voltar: "Voltar",
    registrar: "Registrar foto",
    virar: "Virar câmera",
  },

  // Texto gravado na moldura da foto
  moldura: {
    linha1: "Tributo {nome}",
    linha2: "{etapa} · {data} · {hora}",
    etapaCarro: "No carro",
    etapaEnigma: "Enigma {n}",
    arquivoCarro: "tributo-carro.jpg",
    arquivoEnigma: "tributo-enigma-{n}.jpg",
  },

  enigmasInicio: {
    titulo: "Segundo desafio",
    texto: "Seis lugares guardam a nossa história. Decifre cada enigma e vá até ele.",
    botao: "Começar",
  },

  enigma: {
    contador: "Enigma {n} de {total}",
    abrirEnvelope: "Abrir envelope",
    erro: "Resposta errada. A Capital está observando. Tente novamente.",
  },

  // A foto e o nome do local vêm de "foto" e "nomeLocal" em cada enigma (abaixo)
  correto: {
    titulo: "Correto.",
    instrucao: "Mostre esta imagem ao motorista para seguir até o local.",
    chegar: "Quando chegar, registre sua presença.",
    botao: "Cheguei",
    altFoto: "Foto do local: {local}",
    ampliar: "Ampliar a foto do local: {local}",
    fechar: "Fechar",
  },

  // Final dos enigmas ({nome} vira o nome digitado)
  final: {
    titulo: "Parabéns, Tributo {nome}.",
    texto: "Você concluiu todos os enigmas. Volte para o carro e siga para o seu prêmio final.",
    verRegistros: "Ver registros",
  },

  galeria: {
    titulo: "Registros do tributo",
    salvar: "Salvar",
    voltar: "Voltar",
    vazia: "Nenhum registro foi feito. O tributo passou sem deixar rastros.",
  },

  // Botão do canto (lido por leitores de tela)
  som: {
    desligar: "Desligar som",
    ligar: "Ligar som",
  },

  avisoGirar: "Gire o celular para a vertical.",
};

/*
 * Os 6 enigmas, na ordem em que aparecem.
 * - local: só para identificar (não aparece na tela)
 * - foto: foto do lugar, mostrada ao motorista na tela "Correto" (arquivos em img/locais/)
 * - nomeLocal: nome do lugar, embaixo da foto
 * - alternativas: marque a certa com correta: true (a ordem é embaralhada na tela)
 * - missaoFoto: o que ela deve fazer na foto ao chegar no lugar
 */
window.ENIGMAS = [
  {
    local: "Praça do primeiro beijo",
    foto: "img/locais/praca.jpg",
    nomeLocal: "Praça",
    texto:
      "Sou um espaço aberto, mas guardo um segredo eternizado no tempo. Não tenho paredes, mas fui testemunha do primeiro capítulo da nossa história de amor, marcado por um momento de timidez e uma grande vergonha. Para me encontrar, basta lembrar onde nasceu o nosso primeiro beijo.",
    alternativas: [
      { texto: "Na praça", correta: true },
      { texto: "Na frente da igreja" },
      { texto: "Em um restaurante" },
      { texto: "No carro" },
    ],
    missaoFoto:
      "Encontre o ponto exato onde tudo começou e registre-se ali, com o sorriso mais magnífico de todos.",
  },
  {
    local: "Pizzaria Mão na Roda",
    foto: "img/locais/pizzaria.jpg",
    nomeLocal: "Pizzaria Mão na Roda",
    texto:
      "Naquela noite, carregava comigo algo que não escolhi sozinho, mas que veio de alguém especial. Entre aromas que vêm do forno e sabores divididos, sou feita de círculos, mas não sou uma aliança. Carrego diferentes sabores. Onde foi?",
    alternativas: [
      { texto: "Na Pizzaria Mão na Roda", correta: true },
      { texto: "Comida francesa" },
      { texto: "No boliche" },
      { texto: "Na casa da sua irmã" },
    ],
    missaoFoto: "Registre-se em frente à pizzaria, fazendo a pose mais deslumbrante.",
  },
  {
    local: "Sushi",
    foto: "img/locais/sushi.jpg",
    nomeLocal: "Kiga Sushi",
    texto:
      "Estive presente em um momento em que matei sua fome e deixei você mais tranquila. Não sou pizza, nem hambúrguer. Venho do Japão e costumo ser uma das suas comidas favoritas. Consegue descobrir onde foi?",
    alternativas: [
      { texto: "Japonês", correta: true },
      { texto: "Posto de gasolina" },
      { texto: "Restaurante mexicano" },
      { texto: "Sorveteria" },
    ],
    missaoFoto: "Registre-se em frente ao restaurante, fazendo um coração coreano.",
  },
  {
    local: "Catedral",
    foto: "img/locais/catedral.jpg",
    nomeLocal: "Catedral",
    texto:
      "Existe um cantinho no meio de uma cidade onde um momento se transformou em magia, como borboletas no estômago deixando um frio na barriga. Foi ali que algo muito especial chegou até você. Um presente único, acompanhado de carinho, mostrando o brilho no seu olhar e exalando o brilho do seu novo cheiro. Consegue descobrir onde foi?",
    alternativas: [
      { texto: "Na praça da Catedral", correta: true },
      { texto: "Mairinque" },
      { texto: "Na sua casa" },
      { texto: "Jardim das Flores" },
    ],
    missaoFoto: "Registre-se em frente à catedral, com as mãos fazendo um coração.",
  },
  {
    local: "Tabajara",
    foto: "img/locais/tabajara.jpg",
    nomeLocal: "Churrascaria Tabajara",
    texto:
      "Em uma noite em que o frio se fazia presente, dois corações aquecidos pelo amor procuravam abrigo em um lugar especial para matar a fome. Entre conversas e olhares apaixonados, havia um detalhe curioso que poucos restaurantes oferecem: até mesmo no banheiro existia um pequeno cuidado para os visitantes. Uma pista talvez esteja escondida naquele líquido refrescante que deixava o sorriso ainda mais agradável. Você consegue descobrir que lugar guarda essa lembrança?",
    alternativas: [
      { texto: "Tabajara", correta: true },
      { texto: "Restaurante da Praça" },
      { texto: "Pastelaria" },
      { texto: "Restaurante Colonial" },
    ],
    missaoFoto: "Registre-se como se estivéssemos juntos naquela noite tão especial.",
  },
  {
    local: "Cinema",
    foto: "img/locais/cinema.jpg",
    nomeLocal: "Cinema do shopping",
    texto:
      "Um pequeno gesto foi feito e, de repente, um grande homem se tornou uma aranha, escalando obstáculos que pareciam impossíveis. Bastou uma única vez para ser dita para que essa cena acontecesse. Uma lembrança um tanto inusitada, mas impossível de esquecer. Consegue descobrir onde tudo aconteceu?",
    alternativas: [
      { texto: "Cinema do shopping", correta: true },
      { texto: "Teatro Municipal" },
      { texto: "Sala de jogos" },
      { texto: "Parque de diversões" },
    ],
    missaoFoto: "Registre-se fazendo a pose do herói que escala paredes.",
  },
];
