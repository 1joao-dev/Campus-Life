# Campus Life — preparação do multiplayer

## Estado desta etapa

O cliente de multiplayer está preparado para usar Supabase Realtime no pátio principal. Sem as variáveis do Supabase, o jogo continua no modo demonstrativo local.

A primeira integração sincroniza presença, posição dos avatares por Broadcast e mensagens ao vivo no chat geral. O chat ainda não persiste histórico; isso será adicionado com as contas e os perfis.

## Configuração do Supabase

1. Crie um projeto dedicado ao Campus Life na região South America (São Paulo), quando o backend for aprovado.
2. Em Authentication > Sign In / Providers, habilite Anonymous Sign-Ins para permitir entrada demonstrativa sem coletar dados pessoais.
3. Em Realtime Settings, desabilite Allow public access. O cliente usa um canal privado.
4. No SQL Editor, execute supabase/realtime-policies.sql.
5. Em Project Settings > API Keys, copie a Project URL e a chave Publishable (sb_publishable_...).
6. Crie .env.local com base em .env.example e preencha VITE_SUPABASE_URL e VITE_SUPABASE_PUBLISHABLE_KEY.
7. Reinicie o servidor Vite.

Nunca use a chave service_role ou uma chave secret em variáveis VITE_ ou no navegador.

## Limites e segurança

- Usuários anônimos do Supabase são contas temporárias persistidas no navegador; ao limpar os dados do navegador ou trocar de dispositivo, não conseguem recuperar a mesma conta.
- Antes de abrir o jogo publicamente, configure CAPTCHA/Turnstile e revise limites de criação de contas anônimas.
- A autenticação institucional dos estudantes substituirá o acesso de visitante na versão de produção.
- Eventos de movimento são dados de apresentação, não prova de posição válida. Regras competitivas, moedas, inventário e permissões não podem confiar no cliente.
- O canal atual é somente o pátio geral. Salas privadas e áreas por curso precisarão de autorização própria.
- O chat ainda não possui histórico persistente, moderação, denúncia ou bloqueio de usuários; essas funções são requisitos antes de um piloto institucional.

## Verificações locais

~~~bash
npm ci
npm run lint
npm run typecheck
npm run test
npm run build
~~~
