# Streamer Starter Checkout

Checkout front-end do desafio técnico da Juntos se Faz (README completo no
ticket JSF-09; decisões em `SPEC.md`).

> **Nota sobre o gateway:** nenhum dos gateways indicados oferece fluxo
> oficial só de navegador sem expor segredo. O checkout tem modo demo
> (padrão, simulado e identificado) e modo staging da Juntos Se Faz com
> token informado localmente pelo usuário, guardado só em `sessionStorage`.
> A conta de staging foi criada, mas a ativação que libera o token custa
> R$ 8,90 via Pix — cobrança comunicada conforme o enunciado — e a decisão
> foi não pagá-la; o staging está implementado contra o contrato do painel
> e o demo sustenta a demonstração.

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
