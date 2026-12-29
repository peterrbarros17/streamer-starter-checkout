import type { Plan } from "@/domain/plans";
import { formatBRL } from "@/lib/format";

interface OrderSummaryProps {
  plan: Plan;
}

export function OrderSummary({ plan }: OrderSummaryProps) {
  return (
    <aside
      aria-labelledby="resumo-titulo"
      className="rounded-2xl border border-zinc-300 bg-zinc-50 p-5 dark:border-zinc-700 dark:bg-zinc-900"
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
          <div className="flex items-baseline justify-between gap-4 border-t border-zinc-300 pt-3 dark:border-zinc-700">
            <dt className="font-semibold text-zinc-950 dark:text-zinc-50">
              Total
            </dt>
            <dd className="text-xl font-semibold whitespace-nowrap text-zinc-950 dark:text-zinc-50">
              {formatBRL(plan.priceInCents)}
            </dd>
          </div>
        </dl>
      </div>
      <p className="mt-4 text-sm leading-6 text-zinc-700 dark:text-zinc-300">
        Pagamento via Pix. Seus dados e a confirmação do pagamento entram na
        próxima etapa do checkout.
      </p>
    </aside>
  );
}
