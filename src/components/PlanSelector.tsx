import type { Plan, PlanId } from "@/domain/plans";
import { formatBRL } from "@/lib/format";

interface PlanSelectorProps {
  plans: readonly Plan[];
  selectedPlanId: PlanId;
  onSelectPlan: (planId: PlanId) => void;
}

export function PlanSelector({
  plans,
  selectedPlanId,
  onSelectPlan,
}: PlanSelectorProps) {
  return (
    <fieldset className="flex flex-col gap-4">
      <legend className="text-lg font-semibold text-zinc-950 dark:text-zinc-50">
        Escolha seu plano
      </legend>
      <div className="grid gap-4 sm:grid-cols-2">
        {plans.map((plan) => {
          const inputId = `plano-${plan.id}`;
          const isSelected = plan.id === selectedPlanId;
          return (
            <div
              key={plan.id}
              className={`rounded-2xl border-2 bg-white/90 p-5 shadow-sm shadow-violet-900/5 transition-colors dark:bg-violet-950/70 dark:shadow-black/30 ${
                isSelected
                  ? "border-violet-700 bg-violet-50 shadow-md shadow-violet-700/10 dark:border-violet-400 dark:bg-violet-900/60"
                  : "border-violet-200 dark:border-violet-800"
              }`}
            >
              <div className="flex items-start gap-3">
                <input
                  id={inputId}
                  type="radio"
                  name="plano"
                  value={plan.id}
                  checked={isSelected}
                  onChange={() => onSelectPlan(plan.id)}
                  className="mt-1 size-5 shrink-0 accent-violet-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700 dark:accent-violet-400 dark:focus-visible:outline-violet-300"
                />
                <label htmlFor={inputId} className="flex cursor-pointer flex-col gap-1">
                  <span className="text-base font-semibold text-zinc-950 dark:text-zinc-50">
                    Plano {plan.name}
                  </span>
                  <span className="text-2xl font-semibold text-zinc-950 dark:text-zinc-50">
                    {formatBRL(plan.priceInCents)}
                  </span>
                  <span className="text-sm leading-6 text-zinc-700 dark:text-zinc-300">
                    {plan.description}
                  </span>
                </label>
              </div>
              <ul className="mt-4 flex list-disc flex-col gap-1 pl-5 text-sm leading-6 text-zinc-700 dark:text-zinc-300">
                {plan.features.map((feature) => (
                  <li key={feature}>{feature}</li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </fieldset>
  );
}
