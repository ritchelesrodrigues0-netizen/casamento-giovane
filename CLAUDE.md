# Projeto: Site de Pedido de Casamento (tema suspense / "Jogos")

## Contexto
Site para um cliente (Giovane) usar no pedido de casamento da namorada.
Ela vai receber um **link ou QR code** e abrir pelo **celular**.
A ideia é criar uma experiência de suspense: ela fica curiosa e um pouco tensa, sem imaginar o que a espera no final.

**Esta é a versão 1.** Vai só até o cadastro do nome. Outras telas (provas, pedido final etc.) serão adicionadas depois, então o código deve ser fácil de estender.

## Stack
- Site estático: **HTML + CSS + JavaScript puro** (sem framework)
- Hospedagem: Vercel ou Netlify (gratuito)
- Estrutura sugerida:
  ```
  /
  ├── index.html
  ├── css/style.css
  ├── js/app.js       # controle das telas e efeitos
  └── js/textos.js    # TODOS os textos do site ficam aqui
  ```
- **Todos os textos devem ficar em `js/textos.js`**, para o cliente pedir mudanças de frase sem mexer na lógica.
- Cada tela deve ser um bloco independente (ex.: `<section data-tela="...">`) controlado por uma função tipo `irParaTela(nome)`, para facilitar adicionar novas telas depois.

## Fluxo de telas (versão 1)

### Tela 1: Carregamento
- Fundo preto, sem mais nada além do efeito.
- Texto estilo sistema: *"Inicializando sistema..."*
- Barra ou porcentagem subindo de 0% a 100%.
- Duração: ~3 a 4 segundos. Avança sozinha.

### Tela 2: Suspense
- Tela preta com **três pontinhos piscando** no centro (● ● ●).
- Duração: ~2 a 3 segundos. Avança sozinha.

### Tela 3: Primeira mensagem
- Efeito **máquina de escrever** (letra por letra):
  > "Eu sei onde você está antes mesmo de você perceber. E você? Está disposta a descobrir para onde irá?"
- Ao terminar, espera alguns segundos e avança sozinha.

### Tela 4: Segunda mensagem + botão
- Mesmo efeito de digitação:
  > "Ninguém nunca ganha os Jogos. Ponto final. Existem apenas sobreviventes. Quer se arriscar?"
- Quando o texto termina, o botão aparece com fade-in: **[ Aceitar o desafio ]**
- Ao tocar no botão, vai para a Tela 5.

### Tela 5: Cadastro
- Título: **"Registro de Tributo"**
- Campo: **Nome** (obrigatório, não aceitar vazio)
- Botão: **[ Confirmar ]**
- Ao confirmar, mostrar: *"Tributo [nome] registrado. Aguarde novas instruções..."*
- Guardar o nome numa variável (ex.: `estado.nome`) para usar nas próximas telas.

## Identidade visual
- Paleta: **preto** (fundo), **dourado** (destaques/botões), **vermelho escuro** (detalhes).
- Fontes: **serifada** nos títulos (ex.: Cinzel, do Google Fonts) e **monoespaçada** nos textos de "sistema" (ex.: Share Tech Mono / Courier).
- Clima sombrio e elegante, com transições suaves (fade) entre as telas.
- **Não usar** logo oficial, símbolo do tordo, imagens ou trilha sonora dos filmes. Só estética "inspirada".

## Mobile first (OBRIGATÓRIO)
O site deve ser pensado **primeiro para celular**. Telas maiores são ajuste secundário.

### Layout
- CSS base para telas de **360–430px** de largura. Ajustes para telas maiores apenas com `@media (min-width: ...)`.
- `<meta name="viewport" content="width=device-width, initial-scale=1">`
- Altura das telas com **`100dvh`** (não usar `100vh`, que corta no celular por causa da barra do navegador).
- Conteúdo centralizado vertical e horizontalmente, com margem lateral de ~20–24px.

### Textos
- Tamanhos fluidos com `clamp()`, ex.: `font-size: clamp(1.1rem, 4.5vw, 1.5rem)`.
- Limitar largura do texto (`max-width: 32ch`) para quebrar bem as linhas.
- Velocidade do efeito de digitação agradável no celular (nem lenta demais).

### Botões e formulário
- Botões com **altura mínima de 48px** e largura generosa (fácil de tocar com o polegar).
- Input com **`font-size` mínimo de 16px**, para evitar zoom automático no iOS.
- Input com `autocomplete="off"` e `autocapitalize="words"`.
- Com o teclado aberto, campo e botão devem continuar visíveis.

### Comportamento
- Nada pode depender de hover/mouse. Tudo deve funcionar com toque.
- **Bloquear scroll** durante a introdução (telas 1 a 4).
- Se houver som no futuro: só tocar **depois de um toque do usuário** (o botão "Aceitar o desafio" serve para liberar o áudio).
- Pensado para **modo retrato**. Opcional: aviso "gire o celular" no modo paisagem.

## Testes
- DevTools do navegador (F12 → Ctrl+Shift+M), testando em **iPhone SE** e um **Android médio**.
- Testar também num celular real, abrindo pelo **QR code**.

## Próximas etapas (ainda não implementar)
Haverá mais telas depois, definidas com o cliente. Manter o código organizado para adicionar telas novas sem reescrever o que já existe.
