# Campus Life

**O mundo virtual da sua faculdade.**  
Protótipo de um jogo social universitário inspirado na experiência de mundos virtuais isométricos, com identidade visual própria para o projeto Campus Life.

> Projeto independente em desenvolvimento. A referência à Afya UNINOVAFAPI é usada para orientar o cenário acadêmico; qualquer uso institucional de marca, nome, fotografias ou planta do campus deverá ser validado com a instituição.

## Objetivo

Criar um ambiente virtual multiplayer para aproximar estudantes, cursos e atividades da comunidade universitária por meio de avatares, exploração do campus, conversas, eventos e espaços compartilhados.

## Stack inicial

- **Phaser 3** — renderização e interação do mundo 2D isométrico.
- **TypeScript** — tipagem e organização do código.
- **Vite** — desenvolvimento e build.
- **Vitest** — testes unitários.
- **GitHub Actions** — validação automática a cada push e pull request.

O protótipo atual roda localmente no navegador. Autenticação, persistência e multiplayer ainda não estão conectados; serão implementados em etapas próprias, com validação no servidor e testes de carga antes de qualquer demonstração pública.

## Requisitos

- Node.js 20.19+, 22.13+ ou 24+
- npm 10 ou superior

## Executar localmente

```bash
npm ci
npm run dev
```

Abra o endereço informado pelo Vite no terminal.

## Verificações

```bash
npm run lint
npm run typecheck
npm run test
npm run build
```

## Direção visual

- **Magenta principal:** `#D5006D`
- **Magenta escuro:** `#A00052`
- **Fundo:** `#1B1025`
- **Texto claro:** `#F6F6F6`
- **Destaque:** `#FF4DA6`
- **Títulos:** Montserrat
- **Textos e interface:** Inter
- **Mundo:** perspectiva isométrica, estética pixelada, leitura clara e personagens originais.

## Roadmap

1. Fundação do projeto, identidade visual e protótipo navegável do pátio.
2. Mapa modular, colisões, caminhos e salas conectadas.
3. Avatares, animações, roupas e personalização.
4. Contas, perfis, persistência e segurança.
5. Multiplayer em tempo real com servidor autoritativo.
6. Chat, amizades, eventos, atléticas e minijogos.
7. Acessibilidade, otimização, testes de carga e piloto com estudantes.

## Princípios de qualidade

- TypeScript em modo estrito.
- Separação entre renderização, regras do mundo e interface.
- Testes para cálculos isométricos e regras críticas.
- CI obrigatório para auditoria de dependências, lint, tipos, testes e build.
- Instalação reproduzível com `npm ci` e `package-lock.json` versionado.
- Nunca confiar no cliente para validar posição, permissões, moeda ou ações multiplayer.
- Não publicar dados pessoais ou credenciais no repositório.

## Status

**Em desenvolvimento — protótipo visual local com movimentação por clique/teclado, busca de caminhos, colisões básicas e carregamento sob demanda do motor do jogo.**  
O mapa inicial é uma representação conceitual. Para reproduzir fielmente a estrutura física da Afya UNINOVAFAPI, serão necessárias referências autorizadas, como fotos dos ambientes, planta ou um mapa fornecido pela instituição.
