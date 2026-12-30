# Streamer Starter Checkout

Página de checkout front-end de um produto digital, feita para o desafio
técnico de desenvolvedor front-end júnior da **Juntos se Faz**. Sem back-end
próprio e sem nenhum segredo no navegador.

**Demo:** https://streamer-starter-checkout.vercel.app

## O produto

**Streamer Starter Pack** — pacote digital para quem faz lives (overlays,
alertas e cenas prontas para começar a transmitir com identidade visual).

| Plano  | Preço    | Conteúdo                                              |
| ------ | -------- | ----------------------------------------------------- |
| Básico | R$ 49,90 | Overlays essenciais, alertas e cenas de início/fim    |
| Pro    | R$ 99,90 | Tudo do Básico + pacote completo, sons e atualizações |

## Como rodar

Pré-requisito: Node 24 (ver `.nvmrc`; o `package.json` aceita `>=20`).
Nenhuma variável de ambiente é necessária: o projeto não usa `.env` nem
chaves em código (o token de staging, quando usado, é informado na tela —
ver a seção de integração). O arquivo `.env.example` existe só para
documentar isso; não há variável para definir.

```bash
npm ci
npm run dev        # http://localhost:3000
```

Outros scripts:

```bash
npm run verify     # lint + typecheck + testes
npm test           # só os testes (Jest + Testing Library)
npm run build      # build de produção
```

## O que a página faz

- Seleção de plano (Básico/Pro) com resumo do pedido sempre visível e
  total atualizado na hora.
- Formulário com nome completo e e-mail, validação por campo com
  mensagens claras ligadas ao input (`aria-describedby`) e foco no
  primeiro erro.
- Pagamento via Pix, com todos os estados na tela: carregando, pendente
  (código Pix copia-e-cola com botão copiar), sucesso, cancelado, falha
  e retry.
- Layout responsivo (mobile ~360px e desktop, sem overflow horizontal),
  HTML semântico, foco visível e estados anunciados com `aria-live`.

Uma decisão consciente de validação: o nome completo é obrigatório e
não-vazio, sem exigir letras ou sobrenome — nomes reais variam demais
para uma regra mais rígida não barrar gente de verdade (acentos,
apóstrofos, nome único). Validação no front-end é experiência do
usuário; quem confere identidade é o gateway/banco. Há um teste que
documenta essa regra de propósito.

## A integração de pagamento: adaptador com dois modos

Nenhum dos gateways indicados no desafio oferece um fluxo oficial só de
navegador sem expor segredo:

- **Juntos Se Faz**: API REST de staging autenticada com um único Bearer
  token (sem SDK JS, checkout hospedado ou chave pública). Colocar esse
  token no front-end violaria o enunciado.
- **Pagsmile**: exige `security_key` e webhook no servidor.

Por isso a UI fala com uma interface `PaymentGateway`, com duas
implementações atrás dela, escolhidas por uma factory — trocar de modo
é trocar a implementação, não a tela:

1. **Demo (padrão)** — gateway simulado no front-end, identificado como
   simulado na tela, com cenários selecionáveis: sucesso, falha,
   cancelamento e pendente. Qualquer avaliador roda o projeto e vê todos
   os estados sem precisar de conta em gateway nenhum.
2. **Staging Juntos Se Faz** — chamada real à API de staging
   (`POST https://api.juntosefaz.com.br/pix` com `amount` em centavos,
   `description` e `customer` com nome, e-mail e documento; status via
   `GET /pix/:id`, com polling a cada 5s até 30 tentativas mais botão
   manual, já que não há webhook documentado). O token é informado
   localmente pelo próprio usuário numa tela de configuração, fica só em
   `sessionStorage` (com botão para limpar) e nunca é commitado, logado
   ou colocado em variável `NEXT_PUBLIC_*`. O CPF só aparece neste modo,
   porque a API exige o documento do cliente; ele não é persistido.

### Cobrança do gateway e limitação conhecida

A conta de staging foi criada, mas a ativação que libera o token custa um
pagamento único de **R$ 8,90 via Pix**. Conforme o enunciado pede para
comunicar qualquer cobrança do gateway, ela fica registrada aqui: a
decisão foi **não pagar** a ativação e implementar o staging contra o
contrato documentado no painel da conta, com o modo demo sustentando a
demonstração. Consequência honesta: sem token ativo, a chamada real do
navegador (incluindo o comportamento de CORS da API) não pôde ser
testada de ponta a ponta. Token inválido/não ativado e falha de rede ou
CORS viram mensagens claras na tela, sem quebrar o fluxo, e o gateway
staging é coberto por testes com respostas simuladas da API.

A API também não devolve imagem de QR Code (só o `pix_code` copia-e-cola),
então a tela mostra o copia-e-cola com botão copiar, sem adicionar uma
biblioteca de QR só para isso.

## Arquitetura

```text
src/
  app/                 # rotas e layout (Server Component por padrão)
  components/          # UI: ProductCard, PlanSelector, CheckoutForm, ...
  domain/              # tipos e regras puras (planos, validação) — sem UI
  services/payment/    # interface PaymentGateway + factory + demo/staging
  lib/                 # formatadores (BRL) e token de sessão
```

Stack: Next.js 16 (App Router) + React 19 + TypeScript + Tailwind CSS 4.
A UI não conhece o gateway concreto, só a interface; regra de negócio
pura fica em `domain/`, testável sem renderizar nada. As decisões e o
escopo estão em [`SPEC.md`](./SPEC.md).

## Testes e CI

- **28 testes em 4 arquivos** (Jest + Testing Library), cobrindo os
  fluxos críticos: validação de nome/e-mail/CPF, os quatro cenários do
  demo, o gateway staging com `fetch` mockado (valor em centavos, CPF
  normalizado, token não ativado, falha de rede) e o formulário (erros
  acessíveis; CPF e token só no staging). Sem snapshot frágil.
- **CI no GitHub Actions** a cada push e pull request para a `main`:
  instala limpo com o Node do `.nvmrc` e roda `npm run verify`
  (lint + typecheck + testes) e `npm run build`, só com permissão de
  leitura e nenhum segredo.
- Detalhe que a CI pegou: o `typecheck` roda `next typegen` antes do
  `tsc`, porque os helpers de tipo do Next (ex.: `LayoutProps`) são
  gerados em `.next/types` e não existem num checkout limpo.

## Uso de IA no desenvolvimento

Este projeto foi desenvolvido com assistência de IA (agente Muse/"Caju"),
em modo híbrido e ticket a ticket:

- **Planejamento**: pesquisa dos gateways, spec curta (`SPEC.md`) e
  quebra em tickets pequenos (JSF-01 a JSF-10) foram feitos com a IA e
  aprovados por mim antes de codar.
- **Código**: cada ticket foi implementado pela IA a partir da spec,
  parou em revisão e só foi commitado/publicado depois da minha
  aprovação — um commit pequeno por ticket, em Conventional Commits.
- **Revisão e teste**: revisei cada entrega (inclusive validando no meu
  ambiente) e pedi ajustes quando necessário; cada ticket só fechou com
  `npm run verify` e `npm run build` verdes, e os fluxos críticos têm
  testes automatizados rodando na CI.
- **Decisões que são minhas**: não pagar a ativação de R$ 8,90 do
  staging, a regra permissiva de validação do nome e o produto/identidade
  da lojinha.

## Itens que não se aplicam

O enunciado menciona, numa seção reaproveitada, banco de dados, Swagger
UI e link de API hospedada. Como o desafio é **front-end, sem back-end
próprio**, esses itens são **não se aplica — desafio front-end**: não há
banco, não há API própria para documentar no Swagger e não há API
hospedada. A única API consumida é a do gateway, descrita acima.

## Fora de escopo

Back-end próprio, banco de dados, autenticação, cartão/boleto (Pix é o
método do staging), entrega real do produto digital, cupons e
parcelamento.
