# HUB DE JOGOS AMARILDO — Especificação do projeto

Este arquivo é a fonte da verdade do projeto. Leia-o inteiro antes de qualquer tarefa e siga-o em todas as etapas.

## 1. Contexto (leia com atenção)

- O hub é feito pelo Caio para o pai dele, **Amarildo**, que tem sequelas de um traumatismo craniano. O objetivo é **treinar a cabeça jogando**, com conforto e alegria.
- Ele joga **só no computador** (mouse e teclado). **Não precisa ser responsivo** para celular.
- Tudo precisa ser **claro, grande, calmo e encorajador**. Na dúvida entre "bonito" e "fácil de entender", escolha o fácil e deixe bonito.
- Todos os textos da interface ficam em **português do Brasil**, com frases curtas e diretas, falando com ele por "você" (ou "Amarildo" em mensagens de vitória).
- O adversário computador (bot) **sempre se chama "Caio"**.

## 2. Stack e infraestrutura

- **React 18 + Vite + TypeScript** (strict).
- **React Router**: uma rota por jogo, e cada jogo é carregado com `React.lazy` (o hub abre rápido).
- **Motion** (pacote `motion`, antigo Framer Motion) para animações. **canvas-confetti** para comemorações.
- Fontes via **@fontsource** (nada de CDN): **Alfa Slab One** (títulos) e **Nunito** (textos, pesos 600/700/800/900).
- CSS com **CSS Modules** + variáveis CSS globais (tokens). Nada de Tailwind.
- **Vitest** para testes da lógica dos jogos.
- Hospedagem na **Vercel**. A busca de fotos do quebra-cabeça é feita por uma **função serverless** em `api/foto.ts`.
- **Sem sons** em nenhum jogo. **Sem recordes nem estatísticas** salvos. **Sem login.**

### Segredos
- A chave do Unsplash fica **somente** na variável de ambiente `UNSPLASH_ACCESS_KEY` (arquivo `.env.local` localmente e painel da Vercel em produção).
- **Nunca** escreva a chave no código, em commits, em logs nem no navegador. `.env*` precisa estar no `.gitignore`.

## 3. Estrutura de pastas

```
api/foto.ts                  → função serverless (Unsplash)
public/img/pai.webp          → ilustração do Amarildo (otimizada)
arte-original/*.png          → originais das ilustrações (fora do site: são pesados)
src/
  main.tsx, App.tsx          → rotas
  styles/tokens.css          → cores, fontes, espaçamentos, sombras
  styles/global.css          → reset, fundo de papel, foco visível
  components/                → GameShell, BigButton, ConfirmDialog, Modal,
                               BotAvatar, SpeechBubble, ResultOverlay,
                               FeltTable, PlayingCard (cartas francesas), etc.
  hooks/                     → useUndo, useClickOrDrag, useBotTurn
  hub/                       → HubPage, GameTile, ícones SVG dos jogos
  games/<id>/                → index.tsx (tela), logic.ts (regras puras),
                               ai.ts (bot Caio), *.test.ts, *.module.css
  data/palavras.ts           → banco de palavras (forca e caça-palavras)
  data/perguntas-show.json   → banco do Show do Milhão
```

**Regra de ouro:** as regras de cada jogo ficam em funções **puras** (`logic.ts`), sem React, e são cobertas por testes. A tela só chama a lógica.

## 4. Identidade visual — retrô e aconchegante

### Paleta oficial (escolhida pelo Caio)
| Token | Cor | Uso |
|---|---|---|
| `--azul-royal` | `#2828BC` | primária: faixa do topo, títulos, botões principais |
| `--azul` | `#0063C8` | secundária: hover, bordas, botões secundários |
| `--azul-feltro` | `#2A88B9` | o "feltro" das mesas de jogo |
| `--azul-claro` | `#C0D6FA` | superfícies: cartões, painéis, modais |
| `--laranja` | `#ED7933` | destaque: vitórias, prêmios, seleção, item ativo |

### Cores derivadas (complementam a paleta)
| Token | Cor | Uso |
|---|---|---|
| `--creme` | `#F7F1E3` | fundo geral da página (papel antigo) |
| `--creme-carta` | `#FFFDF8` | face das cartas e peças claras |
| `--marinho` | `#14164A` | texto principal e contornos |
| `--verde-acerto` | `#1E8449` | acerto / jogada válida |
| `--vermelho-erro` | `#C93C3C` | erro e naipes vermelhos (copas/ouros) |

### Regras de contraste (obrigatórias)
- Texto sobre `--laranja` é **sempre `--marinho`** (branco sobre laranja não tem contraste suficiente).
- Texto branco sobre `--azul-feltro` só em texto **grande e em negrito** (≥ 24px).
- Texto branco sobre `--azul-royal`, `--azul` e `--vermelho-erro` está liberado.

### Clima "retrô aconchegante"
- **Fundo de papel creme** com uma textura sutil de ruído (SVG `feTurbulence` com opacidade baixa).
- **Mesas de feltro** `--azul-feltro` com textura de ruído, vinheta suave nas bordas e uma **borda acolchoada** `--marinho` arredondada.
- **Cartas clássicas**: face creme com cantos arredondados e sombra macia. O verso é `--azul-royal` com padrão geométrico retrô em `--azul-claro`. **Todas as cartas são desenhadas por nós em SVG/CSS** (nada de imagens de terceiros).
- **Títulos** em Alfa Slab One com sombra deslocada retrô (`text-shadow` sólido em `--laranja` ou `--marinho`).
- Botões com cara de "botão de fliperama": cantos bem arredondados, borda `--marinho` de 3px, sombra sólida embaixo que "afunda" ao clicar.

### Tipografia e tamanhos (acessibilidade)
- Texto base: **20px** (Nunito 700). Textos secundários nunca abaixo de **18px**.
- Títulos de tela: 40–56px. O título do hub é bem maior.
- Botões: altura mínima de **56px** e área clicável generosa.
- Foco de teclado sempre visível (contorno `--laranja` de 4px).

### Resolução alvo
- Tem que funcionar perfeitamente entre **1366×768 e 1920×1080**. Largura mínima de 1280px.
- **Cada tela de jogo cabe inteira na tela, sem rolagem.** Dimensione cartas, peças e tabuleiros pela altura da janela (`vh`/`clamp`). Só a página inicial pode rolar.

## 5. Animações — simples, mas presentes
- Use **Motion** para entradas (fade + subida), cartas e peças deslizando até o destino, viradas de carta (flip 3D) e transições de página.
- Durações curtas: **200–450ms**, com easing suave. Nada piscando nem tremendo sem motivo.
- **Bot Caio:** cada ação dele espera **900–1400ms** e mostra o balão "Caio está pensando…", para o Amarildo acompanhar o que acontece.
- Vitória: confete nas cores da paleta e a mensagem grande **"Você venceu, Amarildo!"**.
- Derrota: tom gentil e encorajador, por exemplo **"Não foi dessa vez! Bora a revanche?"**. Nunca use linguagem negativa ou de pressão.
- Respeite `prefers-reduced-motion`.

## 6. Regras de experiência (valem para TODOS os jogos)
1. **Sem tempo limite** em nenhum jogo.
2. **Mover peças e cartas de dois jeitos**, os dois sempre funcionando:
   - **clicar e clicar**: clica na peça (ela fica destacada em laranja e os destinos válidos brilham) e depois clica no destino;
   - **arrastar e soltar**, com Pointer Events e um limiar de ~6px para diferenciar clique de arraste.
   Implemente isso **uma vez** no hook `useClickOrDrag` e reutilize.
3. Jogada inválida: a peça volta com uma leve "balançada" e aparece uma mensagem curta e calma. Nada de alerta vermelho gritante.
4. **Desfazer ilimitado** (botão "↶ Desfazer" grande) na **Paciência Spider**, nas **Damas** e no **Quebra-cabeça**. Use o hook `useUndo` (pilha de estados).
5. **Confirmação antes de sair ou reiniciar** com partida em andamento: o modal "Quer mesmo sair? A partida atual será perdida." com os botões **"Sim, sair"** e **"Continuar jogando"**. Se a partida acabou ou nem começou, não pergunte.
6. Não use `alert()`, `confirm()` nem `prompt()` do navegador. Use sempre os modais do projeto.
7. Cada jogo usa o componente **`GameShell`**:
   - barra superior com **"← Início"** à esquerda, o **nome do jogo** no centro e **"Nova partida"** à direita;
   - um espaço para botões extras do jogo (por exemplo, "Desfazer").
8. Mensagens de estado ("Sua vez!", "Vez do Caio") ficam sempre visíveis num lugar fixo da tela.
9. Não há botão de dica nem tela de "como jogar" (pedido do Caio). Os jogos devem ser autoexplicativos pelos destaques visuais.

## 7. Página inicial (hub)
- Tem **apenas o título, o Amarildo e os jogos**.
- **Faixa do topo** em `--azul-royal` com textura sutil e a borda inferior em **recorte de toldo retrô** (ondinhas).
  - À esquerda, o título **HUB DE JOGOS AMARILDO** (exatamente assim, em maiúsculas), em Alfa Slab One creme com sombra sólida laranja.
  - À direita, a ilustração `public/img/pai.webp`. Ela tem fundo transparente e termina cortada no tronco, então a **base da imagem fica apoiada exatamente na borda inferior da faixa**, como se ele estivesse "saindo" dela, com o joinha bem visível.
- **Abaixo da faixa**, os jogos agrupados, cada grupo com um rótulo pequeno:
  - **Cartas:** Paciência Spider · Truco · Uno
  - **Tabuleiro e Peças:** Damas Italianas · Dominó
  - **Palavras e Imagens:** Forca · Caça-Palavras · Quebra-Cabeça
  - **Programas de TV:** Show do Milhão · Topa ou Não Topa
- **Cartões dos jogos**: retângulos grandes (~280×210px) com **ilustração SVG própria** (estilo flat retrô, nas cores da paleta) e o **nome** em Nunito 900. O retângulo inteiro é clicável e abre o jogo com **1 clique**.
- **Animações do hub**:
  - O título entra letra por letra ou palavra por palavra.
  - O Amarildo sobe de baixo para cima com um pequeno quique e depois fica com uma "respiração" sutil (escala 1 → 1,015 em loop de ~4s).
  - Os cartões aparecem em cascata.
  - No hover, o cartão sobe uns 6px, ganha sombra e a ilustração dá uma leve balançada.

### Rotas
`/` hub · `/paciencia-spider` · `/truco` · `/uno` · `/damas` · `/domino` · `/forca` · `/caca-palavras` · `/quebra-cabeca` · `/show-do-milhao` · `/topa-ou-nao-topa`.
Um jogo ainda não construído mostra uma tela simpática de "Em construção" dentro do `GameShell`.

## 8. Regras de cada jogo (resumo — o detalhe está em `ETAPAS.md`)
- **Paciência Spider:** 1 naipe (só copas), regras clássicas, botão "Nova partida" sempre visível.
- **Truco:** Paulista ou Mineiro (escolhido ao entrar), 1×1 contra o Caio, até 12 pontos.
- **Uno:** 1×1 contra o Caio. Acumula +2/+4, tem o botão "UNO!" e quem não tem carta compra 1 e passa.
- **Damas italianas:** contra o Caio, com a dificuldade Fácil ou Médio escolhida ao entrar.
- **Dominó:** duplo-seis, 1×1 contra o Caio, com compra no monte e **uma rodada** por partida.
- **Forca:** temas, ignora acentos, dá para reiniciar à vontade.
- **Caça-palavras:** grade 12×12, palavras na horizontal, vertical e diagonal (sem palavras de trás pra frente).
- **Quebra-cabeça:** 20 peças com fotos reais aleatórias do Unsplash (paisagens, animais, carros e motos, cidades).
- **Show do Milhão:** formato clássico de 16 perguntas, de conhecimentos gerais. **Inspirado** no programa, mas **sem logotipos ou marcas oficiais**: o visual é próprio, na nossa paleta.
- **Topa ou Não Topa:** formato clássico com 26 maletas e uma banca. **Visual próprio**, sem marcas oficiais.
- **Cartas de Uno**: o design é **original nosso** (não copie o visual oficial: nada de oval inclinado nem logotipo).

## 9. Qualidade
- Ao fim de cada etapa: `npm run build` sem erros, `npm test` passando e o jogo conferido rodando em `npm run dev`.
- Código e nomes em português quando forem do domínio do jogo (`maoDoJogador`, `manilha`), e inglês técnico quando for padrão (`useState`, `props`).
- Faça um **commit** ao fim de cada etapa, com uma mensagem clara (por exemplo, `feat: jogo da forca`).
