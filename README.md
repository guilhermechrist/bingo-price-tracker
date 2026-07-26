# Monitor de Preços - Bingo

Site simples para acompanhar o histórico de preço dos produtos que vocês querem comprar com o dinheiro do bingo.

## Rodando localmente

```bash
npm install
npm run dev
```

Acesse http://localhost:3000 — login padrão está em `.env` (`APP_USERNAME` / `APP_PASSWORD`). **Troque a senha** editando o `.env`.

O `DATABASE_URL` do `.env` aponta pro banco Postgres (Neon) de produção — ou seja, rodar localmente já mexe nos mesmos dados reais.

## Como funciona

- **Adicionar produto**: cole o link da página do produto, e opcionalmente já preencha nome, valor atual e preço alvo. O site também tenta ler o preço automaticamente (via dados estruturados que a maioria das lojas expõe para o Google), mas muitos sites bloqueiam esse acesso automatizado (Amazon, Mercado Livre, Magazine Luiza, Casas Bahia) — nesses casos, edite o nome/preço manualmente pelo ✎ no card.
- **Preço alvo**: defina o preço que vocês consideram bom. Quando o preço (automático ou editado manualmente) chegar nesse valor ou menos, o produto ganha um aviso "🎯 Chegou no preço alvo!".
- **Marcar como comprado**: quando comprar um produto, marque-o como comprado — ele para de ser checado automaticamente e fica visualmente destacado como concluído.
- **Checar preços agora**: força uma checagem imediata de todos os produtos ainda não comprados.
- **Checagem automática**: precisa de um agendador externo batendo em `/api/cron/check-prices?secret=SEU_CRON_SECRET` periodicamente (ver seção abaixo).

## Checagem automática de preços (cron externo)

Como o site fica hospedado numa plataforma que não tem um "robô" rodando o tempo todo por conta própria, usamos um serviço externo gratuito pra "cutucar" o site de tempos em tempos:

1. Crie uma conta em https://cron-job.org (grátis)
2. Crie um novo cron job apontando para:
   `https://SEU-DOMINIO/api/cron/check-prices?secret=SEU_CRON_SECRET`
3. Defina o intervalo (ex: a cada 4-6 horas)

O valor de `SEU_CRON_SECRET` é o mesmo definido em `CRON_SECRET` no `.env` de produção.

## Deploy

Hospedado na **Vercel**, com banco **Postgres (Neon)**. Deploy automático a cada `git push` pra branch principal.

- Variáveis de ambiente configuradas direto no painel do projeto na Vercel (mesmas chaves do `.env`).
- `npm run build` já roda `prisma migrate deploy` antes do `next build`, então toda migration nova é aplicada automaticamente no deploy.
- Cron externo configurado apontando pro domínio de produção (ver seção acima).

## Estrutura do projeto

- `src/app/page.tsx` — dashboard (lista de produtos)
- `src/app/login/` — tela de login
- `src/app/actions.ts` — ações do servidor (login, adicionar/remover produto, etc)
- `src/app/api/cron/check-prices/route.ts` — endpoint chamado pelo cron externo
- `src/lib/scraper.ts` — leitura do preço a partir do link do produto
- `src/proxy.ts` — protege as páginas exigindo login
- `prisma/schema.prisma` — modelo do banco de dados
