export function ProductCard() {
  return (
    <section aria-labelledby="produto-titulo" className="flex flex-col gap-4">
      <p className="w-fit rounded-full bg-violet-200/70 px-3 py-1 text-sm font-semibold tracking-wide text-violet-900 uppercase dark:bg-violet-900 dark:text-violet-200">
        Produto digital
      </p>
      <h1
        id="produto-titulo"
        className="text-3xl font-semibold tracking-tight text-zinc-950 sm:text-4xl dark:text-zinc-50"
      >
        Streamer Starter Pack
      </h1>
      <p className="max-w-prose text-base leading-7 text-zinc-700 dark:text-zinc-300">
        Overlays, alertas e cenas prontas para você começar a transmitir com
        identidade visual, sem passar horas configurando a live do zero.
        Escolha o plano e confira o resumo do pedido.
      </p>
    </section>
  );
}
