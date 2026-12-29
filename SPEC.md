# SPEC — Streamer Starter Checkout

Checkout front-end de um produto digital, feito para o desafio técnico de
desenvolvedor front-end júnior da Juntos se Faz. Sem back-end próprio e sem
segredos no navegador.

## Objetivo

Uma página de checkout responsiva (mobile ~360px e desktop) onde a pessoa
escolhe um plano, informa nome e e-mail, paga via Pix e enxerga todos os
estados do pagamento: carregando, pendente, sucesso, cancelado e falha.

## Produto

**Streamer Starter Pack** — pacote digital para quem faz lives (overlays,
alertas e cenas prontas para começar a transmitir com identidade visual).

| Plano  | Preço     | Conteúdo                                              |
| ------ | --------- | ----------------------------------------------------- |
| Básico | R$ 49,90  | Overlays essenciais, alertas e cenas de início/fim    |
| Pro    | R$ 99,90  | Tudo do Básico + pacote completo, sons e atualizações |

Resumo do pedido sempre visível, atualizado ao trocar de plano.

## Campos do checkout

- Plano (Básico ou Pro)
- Nome completo
- E-mail
- Método de pagamento: Pix

Não coletamos CPF nem dados de cartão: menos dado sensível, menos risco.

## Estados da interface

- **Inicial** — formulário editável, botão de pagar habilitado.
- **Erro de validação** — mensagem clara por campo, foco no primeiro erro.
- **Carregando** — pagamento sendo iniciado, botão desabilitado.
- **Pendente** — pagamento iniciado, aguardando confirmação (ex.: Pix gerado).
- **Sucesso** — confirmação visual com resumo do pedido.
- **Cancelado** — pagamento cancelado, opção de tentar de novo.
- **Falha / erro de rede** — mensagem amigável e botão de retry.

## Decisão de pagamento: adaptador com dois modos

Nenhum dos gateways indicados (Juntos Se Faz e Pagsmile) oferece, na
documentação pública, um fluxo oficial só de navegador: a Juntos Se Faz expõe
API REST de staging autenticada com Bearer token (sem SDK JS, checkout
hospedado ou chave pública), e a Pagsmile exige `security_key` + webhook no
servidor. Colocar token privado no front-end violaria o enunciado.

Por isso a UI fala com uma interface `PaymentGateway`, com duas implementações:

1. **Demo (padrão)** — gateway simulado no front-end, com cenários
   selecionáveis (sucesso, falha, cancelamento, pendente). Qualquer avaliador
   roda e vê todos os estados sem precisar de conta.
2. **Staging Juntos Se Faz** — chamada real à API de staging com token
   informado localmente pelo próprio usuário numa tela de configuração,
   guardado apenas em `sessionStorage`, com botão para limpar. O token nunca
   é commitado, logado ou colocado em variável `NEXT_PUBLIC_*`. Se a API
   bloquear a chamada do navegador (ex.: CORS), a limitação fica documentada
   no README e o modo demo sustenta a demonstração.

Trocar demo ↔ staging é trocar a implementação, não a tela.

## Fora de escopo

- Back-end próprio, banco de dados, autenticação e área do cliente.
- Pagamento com cartão ou boleto (Pix é o método confirmado no staging).
- Entrega real do produto digital, cupons, parcelamento e multi-idioma.
- Qualquer segredo, token privado ou credencial no código ou no repositório.

## Critérios de aceite

- [ ] Checkout em uma página, responsivo em ~360px e desktop, sem overflow
      horizontal.
- [ ] Seleção de plano atualiza o resumo do pedido e o total.
- [ ] Validação de nome e e-mail com mensagens claras e acessíveis.
- [ ] Modo demo demonstra carregando, pendente, sucesso, cancelado, falha e
      retry.
- [ ] Modo staging usa apenas token local de sessão, sem segredo no repo.
- [ ] `npm run verify` (lint + typecheck + testes) e `npm run build` verdes.
- [ ] README explica como rodar, a decisão do adaptador, a limitação dos
      gateways e o uso de IA no desenvolvimento.
