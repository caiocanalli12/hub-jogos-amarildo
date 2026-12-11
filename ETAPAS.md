# HUB DE JOGOS AMARILDO — Etapas para o Claude Code

## Como usar

**Modelo**
- Use o **Claude Opus 5.5** no Claude Code.
- As etapas 2 e 3 são mais simples: se quiser economizar limite nelas, o **Sonnet 5.5** dá conta.

**Antes das etapas 1, 4, 5 e 7**
- Ative o **modo de planejamento** (Shift+Tab até aparecer "plan mode").
- Leia o plano que ele propuser e aprove.
- Essas são as etapas com mais lógica.

**Entre uma etapa e outra**
- Rode `/clear` para limpar o contexto. O `CLAUDE.md` garante que ele não esquece nada.

**Ao fim de cada etapa**
- Teste no navegador antes de seguir.
- Se algo ficar estranho, peça o ajuste **antes** de ir para a próxima.

**Como mandar cada etapa**
- Copie o bloco de texto da etapa inteiro e cole no Claude Code.
- Ou, com este arquivo na pasta do projeto, diga só: *"Execute a Etapa N do arquivo ETAPAS.md"*.

---

## Etapa 0 — Preparação (manual, feita por você)

1. Crie a pasta do projeto, por exemplo `hub-de-jogos-amarildo`.
2. Coloque nela:
   - `pai.png`
   - `CLAUDE.md`
   - `ETAPAS.md`
3. Crie um arquivo `.env.local` na pasta com uma linha só:
   ```
   UNSPLASH_ACCESS_KEY=cole_aqui_a_sua_access_key
   ```
   Use só a **Access Key**. A Secret Key não é usada.
4. Abra o terminal na pasta e rode `claude`.

---

## Etapa 1 — Base do projeto, visual e página inicial  `[Opus · plan mode]`

```text
Leia o CLAUDE.md inteiro antes de começar. Ele é a especificação do projeto.

Nesta etapa, monte a BASE do HUB DE JOGOS AMARILDO e a PÁGINA INICIAL. Nenhum jogo ainda.

1. Projeto
   - Crie o projeto React + Vite + TypeScript (strict) NESTA pasta, sem apagar pai.png, CLAUDE.md, ETAPAS.md nem .env.local.
   - Instale: react-router-dom, motion, canvas-confetti, @fontsource/alfa-slab-one, @fontsource/nunito, vitest.
   - Garanta que o .gitignore tenha node_modules, dist e .env*. Rode git init se ainda não houver repositório.

2. Imagem do Amarildo
   - pai.png tem 1752×2336 px, fundo transparente e 6 MB.
   - Mova o original para public/img/pai.png.
   - Gere public/img/pai.webp com ~800px de altura, mantendo a transparência e com menos de 150 KB (use sharp num script de uma vez só; não precisa virar dependência do app).
   - A página usa só o .webp.
   - Gere também um favicon a partir do rosto dele: recorte quadrado da cabeça, 64×64 e 32×32.

3. Design system (src/styles)
   - tokens.css com TODA a paleta do CLAUDE.md (cores oficiais + derivadas), as fontes, a escala de tamanhos (base 20px), raios, sombras sólidas retrô e durações de animação.
   - global.css com:
     • fundo de papel creme com ruído sutil;
     • foco visível em laranja;
     • min-width de 1280px;
     • respeito a prefers-reduced-motion.

4. Componentes compartilhados (src/components), bem feitos, porque TODOS os jogos vão usar:
   - BigButton: variantes primária (azul-royal), secundária (azul), destaque (laranja com texto marinho) e perigo. Estilo "botão de fliperama" com sombra sólida que afunda ao clicar. Altura mínima de 56px.
   - Modal e ConfirmDialog: com animação de entrada, fundo escurecido, botões grandes. Nunca use alert/confirm do navegador.
   - GameShell:
     • barra superior com "← Início" | nome do jogo | "Nova partida";
     • um espaço (slot) para botões extras;
     • recebe a prop emAndamento: se for true, "← Início" e "Nova partida" pedem confirmação ("Quer mesmo sair? A partida atual será perdida." → "Sim, sair" / "Continuar jogando").
   - FeltTable: mesa de feltro azul-feltro com textura, vinheta e borda acolchoada marinho.
   - BotAvatar: o avatar do "Caio".
     • Tente carregar /img/caio.png.
     • Se a imagem não existir (onError), mostre um círculo azul-royal com um "C" grande em creme.
     • Sempre mostre o nome "Caio" embaixo.
   - SpeechBubble: balão de fala animado, para "Caio está pensando…", "TRUCO!", "UNO!" etc.
   - StatusBar: faixa fixa com mensagens como "Sua vez!" e "Vez do Caio".
   - ResultOverlay:
     • vitória com confete na paleta e "Você venceu, Amarildo!";
     • derrota gentil, "Não foi dessa vez! Bora a revanche?";
     • empate;
     • botões "Jogar de novo" e "Voltar ao início".
   - PlayingCard: carta de baralho francês desenhada em SVG próprio.
     • Face creme, cantos arredondados, índices grandes e legíveis.
     • Naipes ♥♦ em vermelho-erro e ♠♣ em marinho.
     • Figuras J/Q/K com ilustração simples e elegante, feita por você.
     • Verso azul-royal com padrão geométrico retrô.
     • Props: valor, naipe, virada (com animação de flip 3D), selecionada (contorno laranja + leve elevação), destacada (brilho verde para destino válido) e tamanho (calculado pela altura da tela).
   - Hooks:
     • useUndo<T> (pilha de estados: push, undo, canUndo, reset);
     • useClickOrDrag (seleção por clique + arrastar com Pointer Events, limiar de 6px, mostra os destinos válidos; API genérica para cartas, peças e quebra-cabeça);
     • useBotTurn (agenda a jogada do Caio com atraso de 900–1400ms e o estado "pensando").

5. Página inicial (src/hub), exatamente como descrito na seção 7 do CLAUDE.md:
   - faixa azul-royal com borda inferior em recorte de toldo;
   - o título "HUB DE JOGOS AMARILDO" à esquerda;
   - pai.webp à direita, com a base apoiada na borda da faixa;
   - os 4 grupos de jogos com 10 cartões e uma ilustração SVG PRÓPRIA para cada jogo:
     • Spider: leque de cartas de copas;
     • Truco: três cartas com o zap em destaque;
     • Uno: cartas coloridas;
     • Damas: tabuleiro com peças;
     • Dominó: peças em pé;
     • Forca: a forca com letras;
     • Caça-palavras: grade de letras com uma lupa;
     • Quebra-cabeça: peças encaixando;
     • Show do Milhão: pilha de barras de ouro com um "1.000.000";
     • Topa ou Não Topa: maleta prateada fechada com número.
   - todas as animações de entrada e hover descritas no CLAUDE.md;
   - 1 clique no cartão abre o jogo, com transição de página suave.

6. Rotas
   - Crie todas as rotas do CLAUDE.md com React.lazy.
   - Os jogos ainda não feitos mostram a tela "Em construção 🛠️ — logo, logo esse jogo chega!" dentro do GameShell.

7. Página de teste interna em /dev/componentes (fora do hub, sem link): mostra todos os componentes, incluindo as 52 cartas e o verso, para eu conferir o visual.

Ao terminar:
- rode npm run build e npm test;
- confira em 1366×768 e 1920×1080 que a página inicial está bonita e que nada quebra;
- faça o commit "feat: base do projeto e página inicial";
- me mostre um resumo do que foi feito.
```

---

## Etapa 2 — Forca e Caça-palavras  `[Opus ou Sonnet]`

```text
Leia o CLAUDE.md. Nesta etapa, faça a FORCA e o CAÇA-PALAVRAS, que compartilham o banco de palavras.

1. Banco de palavras (src/data/palavras.ts)
   - Temas: Animais, Frutas, Cidades (brasileiras e do mundo, bem conhecidas), Países, Times de Futebol (SÓ nomes de times, brasileiros e estrangeiros famosos; nada de jogadores), Objetos, Profissões e Comidas.
   - Pelo menos 60 palavras por tema.
   - As palavras são conhecidas e do dia a dia, para um adulto brasileiro.
   - Guarde com a acentuação correta (ex.: "CORAÇÃO", "SÃO PAULO", "BEIJA-FLOR").
   - Crie uma função de normalização que remove acentos e Ç→C, para comparação e para o caça-palavras.
   - Revise o banco você mesmo: nada de grafias erradas, duplicadas ou palavras obscuras.

2. FORCA (/forca)
   - Tela inicial com botões grandes para cada tema + "Tema surpresa".
   - Mostre a categoria sempre visível ("Tema: Frutas").
   - Palavra em "tracinhos" grandes. Espaços e hífens já aparecem preenchidos.
   - Ao acertar uma letra, todas as variações acentuadas aparecem (A revela A, Á, Â e Ã; C revela C e Ç).
   - Teclado na tela em ORDEM ALFABÉTICA, com teclas grandes (≥ 56px). O teclado físico também funciona.
   - Letra usada fica marcada: verde se acertou, cinza riscado se errou.
   - 6 erros: cabeça, corpo, braço, braço, perna, perna. O desenho da forca é em traço retrô e cada parte aparece com uma animação suave.
   - Fim da rodada:
     • ganhou → confete + "Você acertou!" + a palavra;
     • perdeu → "A palavra era: ___" (tom gentil).
     • Botões "Próxima palavra" (mesmo tema) e "Trocar tema".
   - Dá para reiniciar a qualquer momento ("Nova partida" sorteia outra palavra; aqui não pede confirmação, porque reiniciar é parte da brincadeira).
   - Não repita palavras na mesma sessão até esgotar o tema.

3. CAÇA-PALAVRAS (/caca-palavras)
   - Mesma tela de escolha de tema (+ "Tema surpresa").
   - Grade 12×12, letras em maiúsculas sem acento, Nunito 800, células de ~48px, cabendo na tela sem rolagem.
   - Sorteie 10 palavras do tema com até 12 letras, removendo espaços e hífens.
   - Direções permitidas: → horizontal, ↓ vertical, ↘ diagonal descendo e ↗ diagonal subindo. NUNCA de trás pra frente.
   - Preencha o resto da grade com letras aleatórias, sem formar sem querer outra palavra da lista.
   - Lista das palavras ao lado da grade, com a grafia original acentuada.
   - Seleção pelos dois jeitos:
     • clique na primeira letra (ela fica laranja) e depois clique na última;
     • ou arraste da primeira até a última, com uma "cápsula" acompanhando o mouse.
   - Palavra encontrada:
     • ganha uma cápsula colorida permanente (cada palavra de uma cor suave);
     • fica riscada na lista com uma animação.
   - Seleção errada: a cápsula some com uma leve balançada, sem mensagem de erro.
   - Achou todas → confete + "Você encontrou todas!" + "Novo caça-palavras".

4. Testes (Vitest)
   - normalização;
   - revelação de letras acentuadas;
   - geração da grade (todas as palavras cabem, só nas direções permitidas, sempre dentro da grade).

Ao terminar: build + testes, conferir os dois jogos em 1366×768 e fazer o commit "feat: forca e caça-palavras".
```

---

## Etapa 3 — Quebra-cabeça com fotos do Unsplash  `[Opus ou Sonnet]`

```text
Leia o CLAUDE.md. Nesta etapa, faça o QUEBRA-CABEÇA de 20 peças com fotos reais aleatórias.

1. Função serverless api/foto.ts (Vercel)
   - GET /api/foto?tema=paisagens|animais|carros|cidades.
   - Termos de busca, em inglês para ter melhores resultados:
     • paisagens → "landscape nature";
     • animais → "animals wildlife";
     • carros → sorteie entre "classic car" e "motorcycle";
     • cidades → "city landmark".
   - Chame https://api.unsplash.com/photos/random com:
     • query;
     • orientation=landscape;
     • content_filter=high;
     • cabeçalhos "Authorization: Client-ID ${process.env.UNSPLASH_ACCESS_KEY}" e "Accept-Version: v1".
   - Siga as diretrizes do Unsplash:
     • dispare (sem esperar a resposta) um GET em photo.links.download_location, com a mesma autorização;
     • devolva os dados de crédito.
   - Resposta JSON: { url, autor, autorUrl, fotoUrl, tema }.
     • url = urls.raw com &w=1500&h=1000&fit=crop&q=80, proporção 3:2;
     • autorUrl e fotoUrl com ?utm_source=hub_de_jogos_amarildo&utm_medium=referral.
   - Use Cache-Control: no-store.
   - Em caso de erro, responda 502 com { erro }.
   - A chave NUNCA vai para o navegador.
   - Faça funcionar TAMBÉM no "npm run dev": crie um middleware no vite.config que carrega .env.local e chama o mesmo handler. Assim não preciso de "vercel dev" para testar.

2. Jogo (/quebra-cabeca)
   - Cada nova partida sorteia um dos 4 temas e busca uma foto nova. Mostre "Tema: Animais" e o carregamento "Buscando uma foto bonita…".
   - Se a API falhar (sem internet, limite excedido etc.), use /img/pai.webp como foto, com a mensagem simpática "Hoje o quebra-cabeça é com o Amarildo!".
   - 20 peças em 5 colunas × 4 linhas, com FORMATO DE QUEBRA-CABEÇA DE VERDADE (encaixes e reentrâncias gerados por path SVG/canvas, consistentes entre peças vizinhas). Bordas retas no contorno.
   - Tabuleiro central com o contorno das peças levemente marcado. As peças começam embaralhadas numa área ao redor/ao lado do tabuleiro, sem se sobrepor demais. Tudo cabe na tela.
   - Mover pelos dois jeitos (useClickOrDrag):
     • arrastar: se soltar a ~30px da posição certa, a peça encaixa com animação e fica travada;
     • clicar na peça e depois clicar no lugar do tabuleiro: se for o lugar certo, encaixa; se não, a peça volta para a área de peças com uma leve balançada.
   - Peças encaixadas não se movem mais.
   - "↶ Desfazer" ilimitado (useUndo): desfaz a última peça encaixada, devolvendo-a para a área de peças.
   - Botão "Ver a foto": mostra a imagem completa num modal grande.
   - Crédito discreto no canto: "Foto de {autor} no Unsplash", com links.
   - Completou: as linhas entre as peças somem num brilho, confete, "Quebra-cabeça completo!" e o botão "Nova foto".
   - O GameShell pede confirmação ao sair/reiniciar só se já houver peças encaixadas e o jogo não tiver terminado.

3. Testes: geração dos encaixes (vizinhos complementares), lógica de encaixe e desfazer.

Ao terminar:
- build + testes;
- teste em npm run dev com o .env.local;
- teste o fallback desligando a chave;
- faça o commit "feat: quebra-cabeça com fotos do Unsplash".
```

---

## Etapa 4 — Paciência Spider (1 naipe)  `[Opus · plan mode]`

```text
Leia o CLAUDE.md. Nesta etapa, faça a PACIÊNCIA SPIDER, modo fácil com 1 NAIPE (só copas), usando o PlayingCard da base.

Regras (clássicas):
- 104 cartas: 8 baralhos de copas de A a K.
- 10 colunas:
  • as 4 primeiras recebem 6 cartas e as outras 6 recebem 5 (54 cartas);
  • só a última carta de cada coluna fica virada para cima.
- As 50 restantes formam o estoque: 5 distribuições de 10 cartas (uma para cada coluna).
- Mover:
  • uma carta vai sobre outra exatamente 1 valor acima (ex.: 7 sobre 8);
  • uma sequência decrescente contínua (ex.: 9-8-7) move junta;
  • qualquer carta ou sequência válida pode ir para uma coluna vazia.
- Quando uma carta virada para baixo fica exposta no fim da coluna, ela vira sozinha (com animação de flip).
- Sequência completa K→A na mesma coluna: é retirada automaticamente com animação, voando para a área de "sequências completas" (mostre "Sequências: 3 de 8").
- Distribuir do estoque:
  • não é permitido se houver alguma coluna vazia;
  • nesse caso, mostre a mensagem calma "Preencha as colunas vazias antes de distribuir".
- Vitória: 8 sequências completas → animação comemorativa (cartas "pulando", confete) + ResultOverlay.

Interação:
- Clicar e clicar: clicar numa carta seleciona ela e todas abaixo, se formarem sequência válida (contorno laranja + leve elevação). As colunas que aceitam a jogada brilham em verde. Clicar na coluna de destino move.
- Arrastar e soltar a carta ou sequência, com as cartas acompanhando o mouse.
- Duplo clique numa carta: move automaticamente para o melhor destino válido. Prioridade: coluna cujo topo continua a sequência (mesmo valor+1) > coluna vazia.
- "↶ Desfazer" ilimitado, incluindo distribuições do estoque e retiradas de sequências.
- "Nova partida" sempre visível no GameShell (com confirmação se a partida estiver em andamento).
- O estoque mostra visualmente quantas distribuições restam (montinhos).

Layout:
- As 10 colunas cabem em 1366×768.
- O espaçamento vertical entre as cartas se comprime automaticamente quando a coluna fica longa, para nunca sair da tela.
- Cartas viradas para baixo ficam mais juntinhas que as viradas para cima.

Testes (Vitest): distribuição inicial, validade de movimentos e sequências, virar carta exposta, retirada de K→A, bloqueio do estoque com coluna vazia, desfazer e vitória.

Ao terminar: build + testes, jogar uma partida inteira para conferir, fazer o commit "feat: paciência spider 1 naipe".
```

---

## Etapa 5 — Truco Paulista e Mineiro  `[Opus · plan mode]`

```text
Leia o CLAUDE.md. Nesta etapa, faça o TRUCO 1×1 contra o Caio, com as variantes PAULISTA e MINEIRO.

Entrada: tela com dois botões grandes, "Truco Paulista" e "Truco Mineiro", cada um com uma frase curta explicando a diferença (vira × manilhas fixas).

Comum às duas variantes:
- Baralho de 40 cartas (sem 8, 9, 10 e coringas). Cada jogador recebe 3 cartas.
- Quem dá as cartas alterna a cada mão. Quem não deu começa jogando.
- Uma mão tem até 3 rodadas. Ganha a mão quem vencer 2 rodadas.
- Ordem das cartas comuns (da mais forte para a mais fraca): 3 > 2 > A > K > J > Q > 7 > 6 > 5 > 4. Cartas comuns de mesmo valor EMPATAM, independentemente do naipe.
- Empates entre rodadas:
  • 1ª empatou → quem ganhar a 2ª leva a mão;
  • 2ª também empatou → a 3ª decide;
  • alguém ganhou a 1ª e a 2ª empatou → quem ganhou a 1ª leva;
  • 1ª de um, 2ª do outro e 3ª empatou → quem ganhou a 1ª leva;
  • as três empataram → ninguém pontua.
- Pedidos de aumento:
  • quem pede aposta; o outro escolhe Aceitar, Correr ou Aumentar para o próximo nível;
  • quem pediu por último não pode aumentar a própria aposta (só o outro aumenta);
  • correr dá ao adversário o valor que a mão valia ANTES do pedido recusado.
- Partida até 12 pontos.
- Jogar "coberta" (carta virada para baixo, vale como a mais fraca), permitido na 2ª e na 3ª rodadas: botão pequeno "Jogar coberta" ao selecionar a carta.

PAULISTA:
- A "vira" é a carta virada após a distribuição. A manilha é o valor SEGUINTE ao da vira no ciclo 4→5→6→7→Q→J→K→A→2→3→4.
- Ordem das manilhas pelos naipes: ♣ Paus (zap) > ♥ Copas > ♠ Espadas > ♦ Ouros (pica-fumo).
- A mão vale 1. Os pedidos são TRUCO (3) → SEIS (6) → NOVE (9) → DOZE (12).
- Mão de onze:
  • quem chega a 11 vê as cartas e decide "Jogar (vale 3)" ou "Correr (o adversário ganha 1)";
  • não pode pedir truco nessa mão.
- Mão de ferro (os dois com 11): as cartas ficam escondidas para os dois e não tem truco.

MINEIRO:
- Sem vira. Manilhas fixas, da mais forte para a mais fraca: 4♣ (zap) > 7♥ (copas) > A♠ (espadilha) > 7♦ (pica-fumo). Depois vêm as comuns, sem essas quatro cartas.
- A mão vale 2. Os pedidos são TRUCO (4) → SEIS (6) → DEZ (10) → DOZE (12).
- Mão de dez:
  • quem chega a 10 vê as cartas e decide "Jogar (vale 4)" ou "Correr (o adversário ganha 2)";
  • não pode pedir truco nessa mão.
- Os dois com 10: mão às cegas, sem truco.
- IMPORTANTE: centralize os valores (inicial, sequência de aumentos, mão de X e quanto vale) num objeto de configuração por variante (REGRAS_PAULISTA, REGRAS_MINEIRO), porque podem ser ajustados depois para o jeito que meu pai joga.

Interface:
- Mesa de feltro, o Caio em cima (BotAvatar + 3 cartas de costas) e o Amarildo embaixo, com as cartas grandes.
- A vira (só no paulista) aparece em destaque ao lado do monte, com o rótulo "Vira" e o texto "Manilha: 7".
- Placar grande e sempre visível: "Amarildo 5 × 3 Caio", "Esta mão vale: 3" e 3 bolinhas mostrando o resultado de cada rodada (verde = sua, azul = do Caio, cinza = empate).
- Jogar carta: clique na carta (sobe) e clique de novo ou na mesa para jogar; ou arraste para a mesa.
- Botão grande "TRUCO!" (depois "SEIS!", "NOVE!"/"DEZ!", "DOZE!", conforme o caso), só habilitado quando é permitido.
- Quando o Caio pede: SpeechBubble enorme "TRUCO!" + modal com "Aceitar", "Correr" e "Pedir SEIS!".
- Ao fim de cada rodada, destaque a carta vencedora. Ao fim da mão, mostre um resumo curto ("Você ganhou a mão! +3") antes de distribuir de novo.

Bot Caio (ai.ts):
- Calcula a força da mão (manilhas e cartas altas).
- Joga com estratégia simples: guarda a manilha quando já ganhou a 1ª rodada; mata com a carta mais fraca que vence.
- Pede truco com a mão forte e blefa às vezes (~10%).
- Aceita ou corre conforme a força e o placar.
- Deve dar trabalho, mas ser vencível.
- Sempre com o atraso e o balão "Caio está pensando…".

Testes (Vitest):
- ordem de cartas e manilhas nas duas variantes (incluindo o ciclo da vira 3→4);
- todos os casos de empate listados acima;
- aumentos e quem pode aumentar;
- correr;
- mão de onze/dez;
- mão de ferro;
- fim de jogo em 12.

Ao terminar: build + testes, jogar uma partida de cada variante, fazer o commit "feat: truco paulista e mineiro".
```

---

## Etapa 6 — Uno  `[Opus]`

```text
Leia o CLAUDE.md. Nesta etapa, faça o UNO 1×1 contra o Caio.

Cartas:
- Design ORIGINAL nosso: carta de cantos arredondados na cor, número ou símbolo enorme no centro dentro de um CÍRCULO branco, índices nos cantos e verso escuro com o texto "UNO" em Alfa Slab One. NÃO copie o visual oficial: nada de oval inclinado nem logotipo.
- Cores: vermelho #D64545, amarelo #F2C14E, verde #3BA55D e azul #0063C8.
- Baralho de 108 cartas. Em cada cor:
  • um 0;
  • dois de cada número de 1 a 9;
  • 2 "Pular";
  • 2 "Inverter";
  • 2 "+2".
- Mais 4 "Coringa" e 4 "Coringa +4".
- Os símbolos de Pular, Inverter e +2 são ícones claros e grandes.

Regras:
- 7 cartas para cada um. A primeira carta da mesa é virada do monte; se for especial, vira outra até sair um número.
- Joga-se carta da mesma cor OU do mesmo número/símbolo. O Coringa e o +4 podem ser jogados sempre.
- Com 2 jogadores, "Inverter" funciona como "Pular": quem jogou, joga de novo.
- Coringa/+4: abre um modal com 4 botões gigantes de cor para escolher. A cor escolhida fica destacada ao lado da pilha.
- ACUMULAR: um +2 pode ser respondido com +2 ou +4; um +4 só com +4. Quem não responder compra o total acumulado e perde a vez. Mostre o acúmulo em destaque ("+6 acumulado!").
- Sem carta que sirva: compra 1.
  • Se a comprada servir, aparecem os botões "Jogar esta carta" e "Passar a vez".
  • Se não servir, passa a vez sozinho.
- Botão "UNO!":
  • fica pulsando quando o Amarildo tem 2 cartas e uma delas pode ser jogada;
  • ele deve apertar antes de jogar a penúltima carta ou logo depois (até o Caio começar a jogada dele, ~2s);
  • se esquecer: balão do Caio "Você esqueceu de dizer UNO! Compra 2 😄" e +2 cartas.
- O Caio sempre diz "UNO!" (balão) quando fica com 1 carta.
- Vence quem zerar a mão. Uma rodada por partida.
- Monte vazio: embaralha a pilha de descarte (menos a carta do topo) e forma um novo monte.

Interface:
- Mão do Amarildo embaixo, em leque, com as cartas grandes. As cartas jogáveis ficam levemente elevadas com brilho e as que não servem ficam um pouco mais apagadas.
- Mão do Caio em cima, de costas, com o número de cartas.
- Monte e pilha no centro.
- Jogar: clique na carta (ou clique e clique na pilha) ou arraste para a pilha.
- Animações:
  • carta voando até a pilha;
  • compra saindo do monte;
  • ao "Inverter/Pular", um ícone grande gira no centro da mesa.

Bot Caio: prefere descartar cartas de ação quando o Amarildo tem poucas cartas, escolhe a cor que mais tem na mão e guarda o +4 para emergências. Sempre com o atraso e o balão.

Testes: validade de jogadas, acúmulo de +2/+4, Inverter como Pular, compra, regra do UNO e reembaralhar o monte.

Ao terminar: build + testes, jogar uma partida, fazer o commit "feat: uno".
```

---

## Etapa 7 — Damas Italianas  `[Opus · plan mode]`

```text
Leia o CLAUDE.md. Nesta etapa, faça as DAMAS ITALIANAS contra o Caio.

Entrada: escolher a dificuldade, "Fácil" ou "Médio", com botões grandes.

Regras (dama italiana oficial):
- Tabuleiro 8×8 com a orientação oficial da dama italiana. 12 peças por lado, nas casas escuras.
- O Amarildo joga com as peças claras, embaixo, e as claras começam.
- Peça comum:
  • anda 1 casa na diagonal, só para frente;
  • captura só para frente;
  • NÃO pode capturar dama.
- Dama:
  • anda 1 casa em qualquer diagonal (NÃO é dama voadora);
  • captura para frente e para trás.
- Captura OBRIGATÓRIA, com capturas múltiplas em sequência no mesmo lance.
- Se houver mais de uma captura possível, é obrigatório escolher pela ordem de prioridade:
  1) a que captura MAIS peças;
  2) empatou → capturar COM A DAMA;
  3) empatou → a que captura MAIS DAMAS;
  4) empatou → a que encontra a dama capturada MAIS CEDO na sequência.
- Promoção: a peça comum que chega à última fileira vira dama, e o lance termina ali.
- Perde quem fica sem peças ou sem lances.
- Empate: 40 lances seguidos sem captura e sem movimento de peça comum. Mostre "Empate!".

Interface:
- Tabuleiro grande e bonito, com moldura de madeira em tons de marinho/azul, casas claras em creme e escuras em azul.
- As peças são discos com relevo. A dama tem uma coroa.
- No começo da vez, as peças que PODEM jogar ficam levemente destacadas. Se houver captura obrigatória, só as peças que devem capturar brilham em laranja, com o aviso "Captura obrigatória!".
- Clicar e clicar: seleciona a peça e mostra os destinos possíveis com pontos verdes.
  • Em captura múltipla com caminho único, o lance completa animado, salto por salto.
  • Com caminhos diferentes, o Amarildo clica casa por casa.
- Arrastar e soltar também funciona.
- As peças capturadas somem com animação e vão para uma bandejinha ao lado do tabuleiro (uma para cada jogador).
- Destaque o último lance do Caio (origem e destino com contorno suave).
- "↶ Desfazer" ilimitado: desfaz o lance do Amarildo E a resposta do Caio juntos.

Bot Caio (ai.ts):
- Fácil: escolhe aleatoriamente entre os lances legais, mas evita entregar peça de graça em ~50% das vezes.
- Médio: minimax com poda alfa-beta, profundidade 4.
  • Avaliação: peça = 1, dama = 3; bônus por avanço, por controle do centro e por proteger a última fileira.
  • Responde em menos de 1s, além do atraso visual normal.

Testes (Vitest): movimentos de peça e dama, peça que não captura dama, captura obrigatória, as 4 regras de prioridade, captura múltipla, promoção encerrando o lance, fim de jogo, empate e desfazer.

Ao terminar: build + testes, jogar uma partida em cada dificuldade, fazer o commit "feat: damas italianas".
```

---

## Etapa 8 — Dominó  `[Opus]`

```text
Leia o CLAUDE.md. Nesta etapa, faça o DOMINÓ 1×1 contra o Caio (uma rodada por partida).

Regras:
- Jogo duplo-seis com 28 peças. 7 para cada um. As 14 restantes formam o monte de compra.
- Começa quem tiver a maior carroça (6-6; se ninguém tiver, 5-5, e assim por diante). Se ninguém tiver carroça, começa quem tiver a peça de maior soma. A primeira jogada é essa peça.
- Na vez, encaixa uma peça numa das duas pontas com o mesmo número.
- Sem peça que encaixe:
  • compra do monte, uma por vez com animação, até conseguir jogar;
  • monte vazio → passa a vez ("Caio passou").
- Fim:
  • quem "bater" (zerar a mão) vence;
  • jogo TRANCADO (ninguém pode jogar e o monte acabou): vence quem tiver menos pontos na mão; mostre as somas;
  • somas iguais → empate.

Interface:
- Peças grandes em creme, com pontos marinho e uma linha no meio. Visual de dominó de osso clássico.
- A linha de peças na mesa forma uma "cobra" que dobra nas bordas da mesa para nunca sair da tela. Carroças ficam atravessadas (perpendiculares), como no jogo de verdade.
- Destaque as duas pontas abertas com o número em evidência.
- Jogar:
  • clique na peça e depois na ponta desejada (as pontas válidas brilham em verde);
  • se a peça só encaixa numa ponta, um clique na mesa já basta;
  • arrastar até a ponta também funciona.
- Peças que podem ser jogadas ficam elevadas. As outras ficam um pouco apagadas.
- Mostre a mão do Caio de costas, com a contagem, e o monte com "Monte: 9 peças".
- No fim, revele a mão do Caio.

Bot Caio: prefere jogar carroças e peças de soma alta e tenta manter números que ele tem nas pontas. Sempre com o atraso e o balão.

Testes: quem começa, encaixe nas pontas (com orientação correta da peça), compra até jogar, passar com monte vazio, batida, trancado e contagem de pontos.

Ao terminar: build + testes, jogar uma partida, fazer o commit "feat: dominó".
```

---

## Etapa 9 — Show do Milhão: banco de perguntas  `[Opus]`

```text
Leia o CLAUDE.md. Nesta etapa, crie SÓ o banco de perguntas do Show do Milhão (o jogo vem na próxima etapa).

Arquivo src/data/perguntas-show.json com pelo menos 320 perguntas de CONHECIMENTOS GERAIS, pensadas para um adulto brasileiro.

Formato de cada pergunta: { "id": "f001", "nivel": "facil"|"medio"|"dificil"|"milhao", "pergunta": "...", "alternativas": ["...","...","...","..."], "correta": 0-3 }

Distribuição:
- 120 fáceis (perguntas 1–5 do jogo);
- 100 médias (6–10);
- 70 difíceis (11–15);
- 30 do milhão (16).

Variedade de assuntos:
- Brasil (geografia, história, cultura);
- mundo;
- ciências e corpo humano;
- natureza e animais;
- português;
- matemática simples;
- datas comemorativas;
- culinária;
- esportes em geral;
- curiosidades.

Regras de qualidade (MUITO importantes):
- Só fatos estáveis e verificáveis. NADA que muda com o tempo ("atual presidente", "maior artilheiro em atividade", recordes recentes, preços, populações exatas).
- Uma única alternativa correta, sem ambiguidade. Distratores plausíveis, mas claramente errados.
- Perguntas curtas e claras (até ~20 palavras), em português correto.
- Distribua a posição da correta de forma equilibrada entre 0, 1, 2 e 3.
- Gere em lotes de 40. Depois de cada lote, REVISE cada pergunta você mesmo, conferindo a resposta. Na dúvida sobre um fato, descarte a pergunta e troque por outra.
- Sem perguntas repetidas ou quase iguais.

Crie também um teste Vitest que valida o JSON: formato, quantidade por nível, ids únicos, 4 alternativas distintas, "correta" entre 0 e 3 e equilíbrio da posição da correta.

Ao terminar, me mostre 5 perguntas de cada nível como amostra e faça o commit "feat: banco de perguntas do show do milhão".
```

---

## Etapa 10 — Show do Milhão: o jogo  `[Opus]`

```text
Leia o CLAUDE.md. Nesta etapa, faça o jogo SHOW DO MILHÃO usando src/data/perguntas-show.json.

Visual: palco de programa de TV clássico com a NOSSA identidade, SEM logotipo ou marca oficial do programa:
- fundo azul-royal profundo com feixes de luz animados bem suaves;
- detalhes em laranja/dourado;
- título "SHOW DO MILHÃO" em Alfa Slab One com brilho.

Formato clássico, com 16 perguntas:
- 1 a 5 (fáceis): R$ 1 mil, 2 mil, 3 mil, 4 mil, 5 mil.
- 6 a 10 (médias): R$ 10 mil, 20 mil, 30 mil, 40 mil, 50 mil.
- 11 a 15 (difíceis): R$ 100 mil, 200 mil, 300 mil, 400 mil, 500 mil.
- 16 (milhão): R$ 1 MILHÃO.

A cada pergunta, mostre sempre os três valores:
- ACERTAR: o valor da pergunta;
- PARAR: o que ele já acumulou;
- ERRAR: metade de PARAR.
Na pergunta do milhão, errar = R$ 0 (perde tudo).

Fluxo de cada pergunta:
1. A pergunta aparece com animação e as 4 alternativas são numeradas 1 a 4, em faixas grandes.
2. Ele clica numa alternativa e ela fica laranja. Aparece "Está certo disso?" com "Sim, tenho certeza!" e "Não, quero pensar mais".
3. Depois da confirmação, um suspense de ~1,5s.
   • Acertou: a correta pisca em verde, com comemoração.
   • Errou: a escolhida fica vermelha e a correta é mostrada em verde.
- Sem tempo limite.

Ajudas (cada uma usável UMA vez, exceto os pulos):
- PULAR (3 vezes): troca por outra pergunta do mesmo nível.
- CARTAS: 4 cartas de baralho viradas para baixo. Ele escolhe uma, que vira com animação:
  • Rei = elimina 0 alternativas;
  • Ás = elimina 1;
  • 2 = elimina 2;
  • 3 = elimina 3.
  As alternativas eliminadas somem riscadas. (Embaralhe as 4 cartas.)
- UNIVERSITÁRIOS: 3 estudantes (avatares simples) dão suas respostas em balões. A chance de cada um acertar depende do nível: fácil 85%, médio 70%, difícil 50%.
- PLACAS: a plateia levanta placas, e aparece um gráfico de barras animado com as porcentagens de cada alternativa, puxado para a correta conforme o nível.
- Na pergunta do milhão, NENHUMA ajuda pode ser usada (mostre as ajudas apagadas com a explicação).

Botão "PARAR" sempre visível: confirma e encerra levando o valor acumulado.

Telas:
- Lateral (ou faixa) com a "escada" dos 16 prêmios, com o degrau atual destacado em laranja.
- Fim de jogo: valor final em destaque (com "barras de ouro" animadas se for alto), frase de acordo com o resultado e "Jogar de novo".
- Ganhou o milhão: festa máxima, com confete e "AMARILDO, VOCÊ É MILIONÁRIO!".

Não repita perguntas na mesma sessão (guarde em memória os ids usados; não precisa persistir).
O GameShell pede confirmação para sair com o jogo em andamento.

Testes: escada de prêmios e cálculo de ACERTAR/PARAR/ERRAR (incluindo o milhão), cartas eliminando a quantidade certa (sem nunca eliminar a correta), pulos limitados a 3 e ajudas bloqueadas no milhão.

Ao terminar: build + testes, jogar uma partida, fazer o commit "feat: show do milhão".
```

---

## Etapa 11 — Topa ou Não Topa  `[Opus]`

```text
Leia o CLAUDE.md. Nesta etapa, faça o TOPA OU NÃO TOPA no formato clássico. Visual PRÓPRIO, sem logotipo ou marca oficial do programa: estúdio em azul-royal com luzes, maletas prateadas e detalhes laranja.

Valores das 26 maletas (sorteados nas maletas a cada partida):
R$ 0,50 · 1 · 5 · 10 · 25 · 50 · 75 · 100 · 200 · 300 · 400 · 500 · 750 · 1.000 · 5.000 · 10.000 · 25.000 · 50.000 · 75.000 · 100.000 · 200.000 · 300.000 · 400.000 · 500.000 · 750.000 · 1.000.000

Fluxo:
1. Ele escolhe a SUA maleta (de 1 a 26). Ela vai para um pedestal ao lado, fechada.
2. Rodadas de abertura: 6, 5, 4, 3, 2, 1, 1, 1 e 1 maletas.
   • Ele clica nas maletas para abrir; cada uma abre com animação (a tampa levanta e o valor aparece).
   • Valores baixos aparecem em azul e altos em laranja.
3. Ao fim de cada rodada, "a Banca" liga: um telefone retrô balançando (só visual, sem som) e a proposta aparece num painel grande.
   • Proposta = média dos valores restantes × fator da rodada (0,25 → 0,35 → 0,45 → 0,55 → 0,65 → 0,75 → 0,85 → 0,90 → 0,95), com ±5% de variação e arredondada para um valor "bonito" (ex.: R$ 37.500).
   • Dois botões gigantes: "TOPO!" (laranja) e "NÃO TOPO!" (azul).
4. Se topar:
   • ele leva o valor e comemora;
   • depois, mostre "Na sua maleta tinha: R$ ___";
   • e, se der, "Se você tivesse continuado…" (simulação simples).
5. Se não topar nenhuma proposta até sobrarem 2 maletas (a dele e mais uma), última pergunta: "Quer ficar com a sua maleta ou trocar pela outra?" Depois, abre as duas.

Interface:
- As 26 maletas em grade no centro, grandes, com os números bem visíveis. As maletas abertas somem com animação ou ficam abertas e apagadas.
- Painéis laterais com os 26 valores: 13 menores à esquerda e 13 maiores à direita. Os valores já revelados ficam apagados e riscados com animação.
- Mensagem fixa no topo: "Abra mais 4 maletas".
- Tudo cabe em 1366×768.

Testes: sorteio dos valores, sequência das rodadas, cálculo e arredondamento da proposta, fim com troca.

Ao terminar: build + testes, jogar uma partida, fazer o commit "feat: topa ou não topa".
```

---

## Etapa 12 — Polimento final e publicação  `[Opus]`

```text
Leia o CLAUDE.md. Nesta etapa, faça um POLIMENTO GERAL do hub inteiro e prepare a publicação.

1. Revisão de consistência:
   - todos os jogos usam GameShell, BigButton, ResultOverlay e os tokens de cor/fonte;
   - nenhuma cor ou fonte "solta" no código.
2. Acessibilidade (seção 4 do CLAUDE.md):
   - contraste de todos os textos;
   - texto nunca abaixo de 18px;
   - botões ≥ 56px;
   - foco visível;
   - nenhum texto em inglês na interface.
3. Resolução: abra cada jogo em 1366×768 e 1920×1080 e corrija qualquer rolagem, corte ou sobreposição.
4. Regras de experiência:
   - confirmação de sair/reiniciar em todos os jogos;
   - desfazer funcionando no Spider, nas Damas e no Quebra-cabeça;
   - clicar-e-clicar e arrastar funcionando em todos os jogos que movem peças.
5. Animações:
   - transições suaves entre o hub e os jogos;
   - nada travando;
   - prefers-reduced-motion respeitado.
6. Desempenho:
   - os jogos carregam sob demanda;
   - imagens otimizadas;
   - rode o build e me diga o tamanho dos chunks.
7. Detalhes finais:
   - título da aba "Hub de Jogos Amarildo" e favicon do Amarildo;
   - página 404 simpática com o botão "Voltar ao início";
   - remova ou esconda a rota /dev/componentes do build de produção.
8. Publicação na Vercel:
   - crie o vercel.json se necessário (SPA com rewrite para index.html, preservando /api);
   - me dê o passo a passo para eu:
     (a) subir o repositório no GitHub;
     (b) importar na Vercel;
     (c) cadastrar a variável UNSPLASH_ACCESS_KEY no painel;
     (d) criar um atalho na área de trabalho do Windows do meu pai que abre o site direto no navegador em tela cheia.

Ao terminar: build + todos os testes, fazer o commit "chore: polimento final" e me mostrar um checklist do que foi revisado.
```
