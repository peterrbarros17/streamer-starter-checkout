<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# Regras do projeto — Streamer Starter Checkout

Leia o `SPEC.md` antes de codar. Implemente apenas o ticket atual, sem
antecipar os próximos.

## Stack

Next.js (App Router) + React + TypeScript + Tailwind CSS, npm. Testes com
Jest + Testing Library entram no ticket de testes; CI no GitHub Actions.

## Estrutura

```text
src/
  app/                 # rotas e layout (Server Component por padrão)
  components/          # componentes de UI (ProductCard, CheckoutForm, ...)
  domain/              # tipos e regras puras (preços, validação) — sem UI
  services/payment/    # interface PaymentGateway + implementações demo/staging
  lib/                 # formatadores (BRL), storage do token de sessão
```

A UI não conhece o gateway concreto; ela conhece a interface
`PaymentGateway`. Regra de negócio pura fica em `domain/`, testável sem UI.

## Regras de código

- TypeScript sem `any` desnecessário; prefira tipos explícitos e `unknown`
  com narrowing quando o dado vem de fora (ex.: resposta da API).
- Estilo só com tokens/utilitários do Tailwind — nada de hex ou tamanhos
  soltos no JSX.
- HTML semântico (`main`, `section`, `form`, `button`), `label` ligado a
  cada input (`htmlFor`/`id`), foco visível e navegação por teclado.
- Acessibilidade mirando WCAG AA: contraste, mensagens de erro ligadas ao
  campo (`aria-describedby`), estados anunciados (`aria-live`) quando fizer
  sentido.
- Componentes pequenos, com responsabilidade única; `'use client'` só onde
  há interação.
- Responsivo de verdade: conferir ~360px e desktop, sem overflow horizontal.

## Segurança (inegociável)

- Nunca coloque segredo, token privado ou credencial no código, no
  repositório ou em variável `NEXT_PUBLIC_*` — tudo isso vai para o navegador.
- Não crie back-end próprio nem rotas de API para esconder segredo; o desafio
  é front-end.
- O token de staging, quando existir, é informado pelo usuário em tela,
  fica só em `sessionStorage` e nunca é logado.

## Fluxo de trabalho

Spec curta → fatia vertical pequena → verificar. Ao final de cada ticket,
rode `npm run verify` (lint + typecheck; testes quando existirem) e
`npm run build`, e só considere pronto com tudo verde e teste manual do
fluxo. Commits pequenos e coerentes, em Conventional Commits
(`feat:`, `fix:`, `docs:`, `test:`, `ci:`, `chore:`), um por ticket.
