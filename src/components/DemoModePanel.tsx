"use client";

import type { DemoScenario } from "@/services/payment/gateway";

interface DemoModePanelProps {
  scenario: DemoScenario;
  onSelectScenario: (scenario: DemoScenario) => void;
  disabled: boolean;
}

const SCENARIOS: readonly { value: DemoScenario; label: string }[] = [
  { value: "success", label: "Sucesso" },
  { value: "failure", label: "Falha" },
  { value: "cancellation", label: "Cancelamento" },
  { value: "pending", label: "Pendente" },
];

/**
 * Painel do modo demo: deixa explícito que o pagamento é uma simulação e
 * permite escolher o desfecho para demonstrar todos os estados da tela.
 */
export function DemoModePanel({
  scenario,
  onSelectScenario,
  disabled,
}: DemoModePanelProps) {
  return (
    <fieldset className="rounded-2xl border border-dashed border-violet-400 bg-violet-50/80 p-4 dark:border-violet-500 dark:bg-violet-900/40">
      <legend className="px-1 text-sm font-semibold text-zinc-950 dark:text-zinc-50">
        Modo demo — pagamento simulado
      </legend>
      <p className="text-sm leading-6 text-zinc-700 dark:text-zinc-300">
        Nenhuma cobrança real acontece aqui. Escolha o cenário para ver cada
        estado do checkout:
      </p>
      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
        {SCENARIOS.map((option) => (
          <span key={option.value} className="flex items-center gap-2">
            <input
              id={`cenario-${option.value}`}
              type="radio"
              name="cenario-demo"
              value={option.value}
              checked={scenario === option.value}
              disabled={disabled}
              onChange={() => onSelectScenario(option.value)}
              className="size-5 shrink-0 accent-violet-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700 disabled:cursor-not-allowed dark:accent-violet-400 dark:focus-visible:outline-violet-300"
            />
            <label
              htmlFor={`cenario-${option.value}`}
              className="cursor-pointer text-sm font-medium text-zinc-950 dark:text-zinc-50"
            >
              {option.label}
            </label>
          </span>
        ))}
      </div>
    </fieldset>
  );
}
