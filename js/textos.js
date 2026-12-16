/*
 * TODOS os textos do site ficam aqui.
 * Para trocar uma frase, edite só o texto entre aspas e salve.
 * Em "sucesso", {nome} é substituído pelo nome digitado.
 */
window.TEXTOS = {
  tituloPagina: "Sistema",

  carregamento: {
    status: "Inicializando sistema...",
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

  // Tela 12 (provisória, até o próximo desafio ser definido)
  aguarde: {
    texto: "Aguarde novas instruções...",
  },

  avisoGirar: "Gire o celular para a vertical.",
};
