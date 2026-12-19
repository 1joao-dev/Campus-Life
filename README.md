# Campus Life

**O mundo virtual da sua faculdade.**

Campus Life é um protótipo de jogo social universitário em perspectiva isométrica, com personagens pixel art e identidade visual própria para a comunidade da Afya UNINOVAFAPI, em Teresina — PI.

> Projeto independente em desenvolvimento. A referência à Afya UNINOVAFAPI orienta o cenário acadêmico; qualquer uso institucional de marca, nome, fotografias ou planta do campus deverá ser validado com a instituição.

## Direção visual

A interface e o mundo foram alinhados à identidade aprovada do Campus Life:

- Pixel art com contornos marcados, volumes, sombras e detalhes em blocos.
- Perspectiva isométrica inspirada em jogos sociais de navegador.
- Fachada acadêmica em tijolo aparente, vidro, cobertura moderna e sinalização magenta.
- Pátio com piso modular, palmeiras, árvores, canteiros, bancos, postes e sinalização.
- Avatares com roupas, cabelos, acessórios, mochilas e expressões diferentes.
- Interface em ameixa escuro, magenta, vinho e branco, com ícones SVG em pixel art.
- Tela de entrada ilustrada, com apresentação do campus e acesso demonstrativo.
- Layout responsivo para desktop e telas móveis.

## Protótipo atual

- Pátio principal externo em uma grade isométrica 2:1 de 22 × 16 tiles, com fachada conceitual em tijolo, vidro e cobertura metálica, palmeiras, cantina e mobiliário.
- Fachada acadêmica conceitual construída por planos, paredes, telhado, janelas e letreiro separados.
- Piso, gramado, árvores, canteiros, postes, lixeiras, bancos e mesas como elementos independentes do cenário.
- Colisões próprias para a fachada e para os objetos do pátio.
- Bancos interativos por clique, botão contextual ou tecla E; aproxime-se para sentar ou levantar.
- Editor de avatar com tons de pele, cores de cabelo/roupa/calça, penteados, roupas e acessórios; aparência salva no navegador.
- Avatares originais desenhados em canvas pixel art, sem dependência de atlas externo, com quatro direções, passada alternada e pose de sentado.
- Prévia do avatar em tempo real, câmera com zoom e acompanhamento do personagem, indicador de clique e balões de fala.
- Aparência do avatar incluída na presença do Supabase Realtime para que outros jogadores conectados vejam as personalizações.
- Seis personagens demonstrativos e um avatar controlado pelo visitante.
- Movimentação por WASD, setas do teclado ou clique no piso.
- Busca de caminho e bloqueio de edifícios/mobiliário.
- Tela de entrada com prévia animada do próprio pátio, estudantes em movimento, mensagens motivacionais rotativas, controle de pausa e acesso demonstrativo por apelido.
- Painéis demonstrativos de perfil, comunidade, mochila, loja, eventos, conquistas, cursos, atléticas, mapa e configurações.
- Cliente multiplayer preparado para Supabase Realtime: presença, posição de avatares e chat ao vivo no pátio principal.
- Sem credenciais do Supabase, o jogo permanece em modo demonstrativo local.
- Interface e ícones adaptáveis para desktop e dispositivos móveis.

**Importante:** esta versão continua sendo um protótipo. O código de multiplayer está preparado, mas só conecta jogadores depois de configurar um projeto Supabase e suas políticas privadas. O acesso atual usa sessão anônima de visitante; contas institucionais, chat persistente, moderação, economia e validação autoritativa ainda serão desenvolvidos. Os números, saldos, amigos, eventos e itens sem integração são demonstrativos.

## Stack

- **Phaser 3** — renderização e interação do mundo 2D.
- **TypeScript** — tipagem e organização do código.
- **Vite** — desenvolvimento e build.
- **Supabase Realtime** — presença, Broadcast e comunicação ao vivo (integração preparada; requer configuração).
- **Vitest** — testes unitários.
- **GitHub Actions** — validação automatizada.

O motor Phaser é carregado de forma assíncrona para a prévia animada da tela inicial, com ilustração alternativa em caso de falha. A prévia é encerrada ao entrar no jogo.

## Requisitos

- Node.js 20.19+, 22.13+ ou 24+
- npm 10 ou superior

## Executar localmente

\`\`\`bash
npm ci
npm run dev
\`\`\`

Abra o endereço informado pelo Vite no terminal. Para configurar o multiplayer, consulte docs/multiplayer-setup.md e use .env.example como referência.

## Verificações

\`\`\`bash
npm run lint
npm run typecheck
npm run test
npm run build
\`\`\`

## Identidade visual

| Elemento | Valor |
|---|---|
| Magenta principal | \`#D7006E\` |
| Vinho | \`#8B0047\` |
| Fundo ameixa | \`#1A1025\` |
| Texto claro | \`#F3F3F3\` |
| Destaque | \`#FF4DA6\` |
| Títulos | Montserrat |
| Textos e interface | Inter |

## Ativos visuais

- \`public/assets/brand/campus-life-logo.svg\` — marca principal.
- \`public/assets/brand/campus-life-icon.svg\` — ícone do jogo e favicon.
- \`public/assets/world/campus-hero.svg\` — ilustração de entrada.
- \`public/assets/world/campus-plaza.svg\` — cenário isométrico do pátio.
- \`index.html\` — biblioteca de ícones pixel SVG da interface.

## Roadmap

1. **Pátio principal:** tiles modulares, objetos independentes, colisões, movimentação e primeira interação com bancos — em evolução.
2. **Campus modular:** biblioteca, cantina, blocos acadêmicos, laboratórios e salas conectadas.
3. **Avatares:** editor de aparência, roupas, acessórios, sprites e animações.
4. **Contas e perfis:** autenticação, persistência e permissões.
5. **Multiplayer:** servidor autoritativo, sincronização de movimento e presença.
6. **Comunidade:** chat em tempo real, amizades, eventos, atléticas e minijogos.
7. **Preparação institucional:** acessibilidade, segurança, otimização, testes de carga e piloto com estudantes.

## Princípios de qualidade

- TypeScript em modo estrito.
- Separação entre renderização, regras do mundo e interface.
- Testes para cálculos isométricos, colisões e busca de caminhos.
- CI para lint, tipos, testes e build.
- Instalação reproduzível com \`npm ci\` e \`package-lock.json\` versionado.
- Nunca confiar no cliente para validar posição, permissões, moeda ou ações multiplayer.
- Não publicar dados pessoais ou credenciais no repositório.

## Status

**Protótipo jogável em evolução.** O pátio é uma representação conceitual, não uma reprodução arquitetônica certificada. Para aproximar o mapa da estrutura real da Afya UNINOVAFAPI, serão necessárias referências autorizadas, como fotos dos ambientes, planta ou mapa fornecido pela instituição.

## Versão 0.4 — Campus explorável

Sete cenários virtuais originais: pátio, biblioteca, cantina, centro de convivência, laboratórios, sala de aula e ginásio. O mapa permite trocar de ambiente; os cenários internos são conceituais e contam com colisões, avatares demonstrativos, chat local e assentos. O canal multiplayer existente permanece restrito ao pátio quando configurado. Os sprites foram redesenhados em pixel art, com animações e opções de aparência preservadas.

## Versão 0.5 — Estúdio de personagens

Motor de sprites próprio, escrito em TypeScript: rasterização ortográfica de formas volumétricas para pixel art com oito vistas, paleta de luz quantizada, roupas e acessórios modulares, quatro quadros de passada, piscar, sentar, acenar e dançar. Editor com rotação, presets e aleatorização, seleção inicial de visual e salvamento local. A* de oito direções com custo isométrico e sem atravessar cantos de móveis; controles por teclado mantido, mouse e toque, zoom por roda. As ações sociais são locais nesta prévia. As sete áreas permanecem exploráveis.

### Versão 0.6 — Campus social

Avatares compactos originais, navegação com miniaturas geradas a partir das salas, busca, favoritos locais e locais visitados. Três novos ambientes virtuais: recepção, auditório e laboratório de informática. Clique em um personagem para ver sua aparência e caminhar até ele; colegas demonstrativos também respondem a um cumprimento local. Marcadores de piso e redirecionamento seguro ao final do tile atual. Interface com dock inferior responsivo. Cenários são interpretações virtuais, não plantas oficiais.
