import type { Plan } from "@/domain/plans";
import { formatBRL } from "@/lib/format";

interface OrderSummaryProps {
  plan: Plan;
}

export function OrderSummary({ plan }: OrderSummaryProps) {
  return (
    <aside
      aria-labelledby="resumo-titulo"
      className="rounded-2xl border border-violet-200 bg-white/90 p-5 shadow-sm shadow-violet-900/5 dark:border-violet-800 dark:bg-violet-950/70 dark:shadow-black/30"
    >
      <h2
        id="resumo-titulo"
        className="text-lg font-semibold text-zinc-950 dark:text-zinc-50"
      >
        Resumo do pedido
      </h2>
      <div aria-live="polite">
        <dl className="mt-4 flex flex-col gap-3 text-sm">
          <div className="flex items-baseline justify-between gap-4">
            <dt className="text-zinc-700 dark:text-zinc-300">
              Streamer Starter Pack — Plano {plan.name}
            </dt>
            <dd className="font-medium whitespace-nowrap text-zinc-950 dark:text-zinc-50">
              {formatBRL(plan.priceInCents)}
            </dd>
          </div>
          <div className="flex items-baseline justify-between gap-4 border-t border-violet-200 pt-3 dark:border-violet-800">
            <dt className="font-semibold text-zinc-950 dark:text-zinc-50">
              Total
            </dt>
            <dd className="text-xl font-semibold whitespace-nowrap text-violet-800 dark:text-violet-300">
              {formatBRL(plan.priceInCents)}
            </dd>
          </div>
        </dl>
      </div>
      <p className="mt-4 text-sm leading-6 text-zinc-700 dark:text-zinc-300">
        Pagamento via Pix, com aprovação imediata. Não pedimos CPF nem dados
        de cartão.
      </p>
    </aside>
  );
}
