# Projeto: Site de Pedido de Casamento (tema suspense / "Jogos")

## Contexto
Site para um cliente (Giovane) usar no pedido de casamento da namorada.
Ela vai receber um **link ou QR code** e abrir pelo **celular**.
A ideia é criar uma experiência de suspense: ela fica curiosa e um pouco tensa, sem imaginar o que a espera no final.

**Versão atual: partes 1 a 3.** Introdução → cadastro → regras → primeiro desafio (cronômetro de 1h30) → registro no carro → segundo desafio (6 enigmas com fotos) → tela final ("Parabéns") e galeria. O lugar final e o pedido serão adicionados depois, então o código deve ser fácil de estender.

## Stack
- Site estático: **HTML + CSS + JavaScript puro** (sem framework)
- Hospedagem: Vercel ou Netlify (gratuito)
- Estrutura sugerida:
  ```
  /
  ├── index.html
  ├── css/style.css
  ├── audio/musica.mp3 # trilha de fundo (~1min56s, livre de direitos)
  ├── img/locais/     # fotos dos lugares
  ├── js/app.js       # controle das telas e efeitos
  ├── js/efeitos.js   # efeitos visuais (camadas, glitch, partículas)
  ├── js/som.js       # música e barulho de digitação (Web Audio)
  └── js/textos.js    # TODOS os textos do site ficam aqui (inclusive o array ENIGMAS)
  ```
- **Todos os textos devem ficar em `js/textos.js`**, para o cliente pedir mudanças de frase sem mexer na lógica.
- Cada tela deve ser um bloco independente (ex.: `<section data-tela="...">`) controlado por uma função tipo `irParaTela(nome)`, para facilitar adicionar novas telas depois.

## Fluxo de telas

### Tela 1: Carregamento
- Fundo preto, sem mais nada além do efeito.
- Texto estilo sistema: *"Inicializando sistema..."*
- Barra ou porcentagem subindo de 0% a 100%.
- Duração: ~3 a 4 segundos.
- Em 100%, o texto vira **"Toque para entrar"** (piscando devagar; parado com `prefers-reduced-motion`) e a tela inteira vira um `<button>` (`.toque-entrar`). O toque libera o áudio, inicia a música e segue para a Tela 2. É necessário porque o celular só libera som depois de um toque.
- Ao reabrir com progresso salvo, essa tela não aparece.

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

### Tela 6: Aviso
- Aparece ~3 s depois da confirmação do registro.
- Digitação, usando `estado.nome`:
  > "Atenção, [nome]. Obedeça às regras e você seguirá para as próximas etapas. Quebre as regras e você vira alvo."
- Ao terminar, aparece o botão **[ Ver as regras ]**.

### Telas 7, 8 e 9: Regras (uma por tela, nunca em lista)
- Título pequeno ("Regra 1", "Regra 2", "Regra 3") + texto com digitação. O botão aparece quando o texto termina.
  1. "Obedeça às ordens que serão enviadas." → **[ Continuar ]**
  2. "Cumpra os desafios e continuará a sua jornada." → **[ Continuar ]**
  3. "Cumpra tudo dentro do limite de tempo." → **[ Iniciar o primeiro desafio ]** (o cronômetro começa neste toque)
- Na Regra 3, junto com o botão, aparece um aviso menor em `--cor-vermelho-texto` (contraste ~4.8:1): "Não feche esta página. A Capital não perdoa quem abandona os Jogos." (`TEXTOS.regra3.aviso`).

### Tela 10: Primeiro desafio
- Título "Primeiro desafio" e a ordem "Você tem 1 hora e 30 minutos para se arrumar."
- Ampulheta em SVG + CSS (sem imagem/biblioteca), contorno fino e areia dourados. A areia é calculada pelo tempo decorrido; um fio de areia cai no meio enquanto o tempo corre.
- Tempo restante `HH:MM:SS` em fonte monoespaçada grande.
- Últimos 10 minutos: números em `--cor-alerta` e a ampulheta pulsa de leve (1 → 1.03). Com `prefers-reduced-motion`, só muda a cor.
- A ampulheta é o único elemento ilustrativo do site.

### Tela 11: Tempo esgotado
- Ao zerar, a ampulheta para (toda a areia embaixo), a tela dá um clarão e volta escura já nesta tela (sem o efeito, há uma pausa de 2 s e o fade normal): "O tempo acabou." / "Um carro está à sua espera lá fora."
- Botão **[ Próximo desafio ]** → Registro no carro. (A antiga Tela 12 provisória foi removida; quem tinha a etapa `aguarde` salva vai para o registro no carro.)

## Parte 3: registro no carro e segundo desafio

### Registro no carro (tela `missao`, reutilizada)
- Título "Registro do tributo", missão "Registre o tributo a caminho da jornada, já dentro do carro."
- **[ Abrir câmera ]** → câmera → foto com legenda "No carro" → **[ Salvar na galeria ]** e **[ Continuar ]** → início dos enigmas.

### Início dos enigmas (`enigmasInicio`)
- "Segundo desafio" + digitação: "Seis lugares guardam a nossa história. Decifre cada enigma e vá até ele." → **[ Começar ]**

### Enigmas (dados, não telas copiadas)
- Os 6 enigmas ficam no array `ENIGMAS` em `js/textos.js`: `{ local, foto, nomeLocal, texto, alternativas: [{ texto, correta }], missaoFoto }`. Uma única tela (`enigma`) lê o enigma atual.
- `foto` e `nomeLocal`: foto do lugar (em `img/locais/`: `praca.jpg`, `pizzaria.jpg`, `sushi.jpg`, `catedral.jpg`, `tabajara.jpg`, `cinema.jpg`) e nome mostrado embaixo dela (Praça, Pizzaria Mão na Roda, Kiga Sushi, Catedral, Churrascaria Tabajara, Cinema do shopping).
- Missões de foto atuais: 1 "...registre-se ali, com o sorriso mais magnífico de todos."; 2 "...em frente à pizzaria, fazendo a pose mais deslumbrante."; 3 "...em frente ao restaurante, fazendo um coração coreano."; 5 "Registre-se como se estivéssemos juntos naquela noite tão especial."; 4 e 6 sem mudança.
- **Envelope fechado:** "Enigma X de 6" + 6 marcadores (concluídos em dourado). Envelope em SVG + CSS no traço da ampulheta, selo de cera vermelho escuro pulsando. **[ Abrir envelope ]**.
- **Abertura (~1,2 s, só CSS):** selo some, aba gira (`rotateX`, origem na dobra), carta sobe. Com `prefers-reduced-motion`: só fade.
- **Carta:** borda fina dourada, fundo `--cor-papel`. Texto com digitação (toque completa). Depois, 4 alternativas como `<button>` de largura total, embaralhadas a cada exibição (letras A–D dadas depois de embaralhar). Se não couber, só a carta rola (`.rolavel`).
- **Errou:** alternativa em vermelho e desativada + "Resposta errada. A Capital está observando. Tente novamente." (`role="alert"`). Sem botão de ajuda.
- **Acertou → `correto`** (foto do local para mostrar ao motorista), nesta ordem:
  1. check dourado de traço fino + "Correto.";
  2. instrução com digitação: "Mostre esta imagem ao motorista para seguir até o local.";
  3. foto do local (`foto`) com moldura fina dourada, `object-fit: cover`, altura `--altura-foto-local` (`min(32dvh, 240px)`), `alt` "Foto do local: [nomeLocal]", e o `nomeLocal` embaixo em Cinzel dourado;
  4. "Quando chegar, registre sua presença." (menor) e **[ Cheguei ]**, que aparecem quando a digitação termina.
  - Tudo cabe no iPhone SE (375×667) com o botão visível sem rolar.
  - Tocar na foto abre em tela cheia (`<dialog class="visor">`: fundo escuro, `object-fit: contain`, nome do local, botão **[ Fechar ]** de 48px+; fecha também tocando fora da imagem ou com Esc).
  - A foto é pré-carregada quando a carta do enigma abre. Se não carregar, só o nome do local aparece, em destaque.
- **Missão da foto (`missao`):** "Registro: Enigma X" + `missaoFoto` → câmera → foto "Enigma X" → **[ Salvar na galeria ]** e **[ Próximo enigma ]** (no 6º: **[ Desafios concluídos ]**).

### Final dos enigmas (`final`)
- Título "Parabéns, Tributo [nome]." (de `estado.nome`) + digitação: "Você concluiu todos os enigmas. Volte para o carro e siga para o seu prêmio final." + botão secundário **[ Ver registros ]** (galeria). Etapa salva: `final`. Voltar da galeria mostra o texto sem digitar de novo.

### Galeria (`galeria`)
- Linha do tempo vertical: carro → enigma 1 → ... → enigma 6, cada foto com legenda e botão "Salvar". **[ Voltar ]**. Sem fotos: mensagem curta no tom do site.

## Câmera e fotos (tudo só no celular dela, sem servidor)
- Câmera no site com `getUserMedia({ video: { facingMode } })` em `<video playsinline muted autoplay>`, cantos de mira dourados, botões Voltar, Registrar (redondo, 76px) e Virar câmera. `track.stop()` ao sair da tela.
- Antes do primeiro pedido de permissão: "O sistema precisa registrar o tributo. Permita o acesso à câmera."
- Sem câmera (negada, sem suporte ou sem HTTPS): **[ Usar a câmera do celular ]** (`<input type="file" accept="image/*" capture="user">`) e **[ Pular registro ]** (etapa fica sem foto).
- Moldura gravada no `<canvas>`: foto (espelhada na câmera frontal), moldura fina dourada e faixa escura com `Tributo [nome]` (Cinzel dourado) e `No carro · dd/mm/aaaa · hh:mm` / `Enigma X · ...` (monoespaçada). Espera as fontes antes de desenhar. JPEG ~0.85, lado maior ~1600px.
- **Salvar na galeria:** `navigator.share({ files })` quando `canShare` aceitar (iPhone: "Salvar imagem"); senão, link `download` (`tributo-enigma-3.jpg`). Cancelar o compartilhar não mostra erro.
- Cada foto fica no **IndexedDB** (chaves `carro`, `enigma-1` ... `enigma-6`; tirar de novo substitui), guardada como `{ tipo, dados: ArrayBuffer }` e não como Blob (o Safari do iPhone pode falhar sem aviso ao guardar Blob). Também fica uma cópia na memória durante a visita. Se o IndexedDB falhar, o fluxo segue e a galeria mostra só as fotos da visita atual.

## Som (`js/som.js`, Web Audio)
- Volumes e fades ficam em `CONFIG.som` (`js/app.js`): `volumeMusica` 0.15, `volumeFinal` 0.10 (tela "Parabéns"), `volumeClique` 0.25. No iPhone `audio.volume` não funciona, por isso `GainNode`.
- API: `som.desbloquear()`, `iniciarMusica()`, `pausar()`, `retomar()`, `clique()`, `alternarMudo()` (e `pararClique()`, `baixarMusica()`, `retomarNoToque()`, `estaMudo()`).
- **Música:** `audio/musica.mp3` em loop, fade-in de 2 s, crossfade de 1,5 s. A faixa começa e termina quase em silêncio, então a emenda pula essas pontas (`cortarInicio`, `cortarFim`). Se trocar a música, rever esses dois valores.
- Pausa com a página oculta (`visibilitychange`) e volta com fade. Se o navegador exigir um toque, volta no próximo toque; o mesmo vale ao reabrir com progresso salvo. Ao sair da câmera, `som.retomar()`.
- **Digitação:** clique gerado por código (ruído + filtro passa-banda, ~30–40 ms, variação aleatória) dentro de `digitar()`. Sem som em espaços e quebras de linha, no máximo um a cada 35 ms, e para na hora quando ela toca para completar o texto.
- **Botão de som** (`.botao-som`): fixo no canto superior direito, 48×48px, liga e desliga tudo. Escondido no carregamento e na câmera. A escolha fica no `localStorage` (`pedido-som-mudo`); `?reset=1` também a apaga.
- `navigator.audioSession.type = "playback"`: no iPhone (iOS 17+), toca mesmo com a chave lateral no silencioso.
- Sem suporte a áudio ou sem o arquivo, o site funciona igual, só sem som.

## Efeitos visuais (`js/efeitos.js`)
Camadas por cima do que já existe: sutis no geral, fortes só nos momentos-chave. Cada efeito tem `ligado` e `intensidade` em `CONFIG.efeitos` (`js/app.js`). Estilos na seção "Efeitos" do CSS.

| Efeito (chave) | Onde aparece |
|---|---|
| `granulado`, `vinheta` | todo o site (camadas fixas) |
| `cursor` | bloco dourado no fim do texto, em toda digitação; pisca mais 1 s e some (some na hora se ela tocar) |
| `falhaEnergia` | só nestas trocas (`TROCAS_COM_FALHA`): pontinhos → mensagem 1, mensagem 2 → cadastro, regra 3 → cronômetro, tempo esgotado → registro no carro, 6º enigma → Parabéns |
| `monitor` | carregamento e "Toque para entrar" |
| `glitch` | primeira frase da mensagem 1, depois de digitada |
| `pulsoVermelho` | Tela 6, quando `TEXTOS.aviso.fraseAlerta` começa a ser digitada (se mudar o texto do aviso, conferir essa frase) |
| `areia` | grãos em canvas no fio da ampulheta; o nível da areia continua vindo do tempo real |
| `batimento` | alerta final do cronômetro; dobra no último minuto (ou último terço, se o alerta for curto) |
| `clarao` | quando o tempo zera |
| `selo` | rachaduras (~300 ms) antes de o envelope abrir |
| `tremorErro`, `vibracao` | resposta errada; a vibração não existe no iPhone |
| `anelAcerto`, `vibracao` | resposta certa (não repete ao reabrir a página) |
| `faiscas` | atrás do texto de Parabéns |

Regras:
- **Movimento reduzido:** ficam só `vinheta`, `monitor` (linhas paradas) e `vibracao`. As trocas de tela usam o fade simples.
- **Desempenho:** animações CSS só com `transform` e `opacity` (exceção: o traço das rachaduras). O ruído é gerado uma única vez. Os canvas rodam a ~30 quadros por segundo e param com a página oculta ou fora da tela deles.
- **Segurança:** nada pisca mais de 3 vezes por segundo; clarão com opacidade máxima 0.7 (limitada no código) e ~130 ms.
- Camadas com `pointer-events: none` e `aria-hidden="true"`. O glitch mexe só no texto visual, não no texto dos leitores de tela.
- Se um efeito falhar, o site segue sem ele.

## Progresso salvo (parte 3)
- `localStorage` (chave única `pedido-progresso`) guarda `{ etapa, nome, termino, duracao, alerta }`. Etapas: `aviso`, `regra1`–`regra3` (depois do cadastro), `desafio1`, `tempoEsgotado`, `registro-carro`, `enigmas`, `enigma-N-envelope`, `enigma-N-correto`, `enigma-N-foto`, `final`.
- **Só `?reset=1` apaga o progresso.** Os parâmetros de teste (`teste`, `duracao`, `etapa`) podem mudar a duração ou a etapa inicial, mas usam a mesma chave: reabrir a URL sem eles continua de onde parou. A duração e o alerta do desafio iniciado ficam salvos, então o cronômetro continua certo mesmo sem `?teste=1`.
- Ao reabrir, volta exatamente para essa etapa, sem repetir introdução nem cronômetro. Enigma já acertado abre em "Correto" ou na missão da foto. Missão com foto já tirada mostra a foto pronta.

## Cronômetro persistente (requisito crítico)
- Ao tocar em "Iniciar o primeiro desafio", salvar no `localStorage` o horário de término (`Date.now() + duração`), o nome e a etapa.
- Tempo restante = `termino - Date.now()`. Nunca usar contador que diminui por `setInterval` (o navegador pausa timers com a tela apagada).
- A tela é redesenhada por um intervalo curto e recalculada no `visibilitychange`.
- Ao abrir o site: cronômetro em andamento → Tela 10 com o tempo certo; tempo esgotado → Tela 11; etapas da parte 3 → a etapa salva; nada salvo → início.
- Screen Wake Lock na Tela 10 (pedido de novo no `visibilitychange`), ignorado sem erro se não houver suporte. A precisão não depende disso.
- Se o `localStorage` falhar (modo anônimo), o cronômetro funciona na sessão atual.

## Modo de teste
- `?teste=1`: cronômetro de 2 minutos, alerta nos últimos 30 segundos (mesma chave de progresso do link normal).
- `?teste=1&duracao=30`: cronômetro com a duração em segundos (aqui, 30 s), alerta no último terço. Só vale junto com `teste=1` e só no momento de iniciar o desafio.
- `?reset=1`: apaga o progresso salvo (e as fotos guardadas e a escolha do botão de som) e volta ao início (pode combinar: `?teste=1&reset=1`). É o **único** parâmetro que apaga; não deixar `reset=1` num link que a pessoa vai reabrir para continuar.
- `?etapa=enigmas`: vai direto para o início dos enigmas (nome "Teste" se não houver nome salvo). `?etapa=enigma-4`: vai direto para um enigma. `?etapa=carro`: registro no carro.
- Duração e alerta ficam em `CONFIG.duracaoDesafio1` e `CONFIG.alertaFinal` (em `js/app.js`).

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
- Som só toca **depois de um toque do usuário** (ver "Som").
- Pensado para **modo retrato**. Opcional: aviso "gire o celular" no modo paisagem.

## Testes
- DevTools do navegador (F12 → Ctrl+Shift+M), testando em **iPhone SE** e um **Android médio**.
- Testar também num celular real, abrindo pelo **QR code**.

## Próximas etapas (ainda não implementar)
O lugar final e o pedido (depois da tela `final`), ainda a definir com o cliente. Manter o código organizado para adicionar telas novas sem reescrever o que já existe.
