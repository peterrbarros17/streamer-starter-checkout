"use client";

import type { RefObject } from "react";
import type { PaymentMode } from "@/services/payment/gateway";

interface PaymentModePanelProps {
  mode: PaymentMode;
  onSelectMode: (mode: PaymentMode) => void;
  token: string;
  onTokenChange: (token: string) => void;
  onClearToken: () => void;
  tokenInputRef: RefObject<HTMLInputElement | null>;
  disabled: boolean;
}

const MODES: readonly { value: PaymentMode; label: string; hint: string }[] = [
  {
    value: "demo",
    label: "Demo",
    hint: "Pagamento simulado, sem conta e sem cobrança.",
  },
  {
    value: "staging",
    label: "Staging Juntos Se Faz",
    hint: "Chamada real à API de staging com o seu token local.",
  },
];

/**
 * Seletor demo/staging e configuração do token de staging.
 *
 * O token é informado pelo próprio usuário, fica somente em
 * `sessionStorage` (some ao fechar a aba) e só é enviado à API da
 * Juntos Se Faz. Nunca é commitado nem colocado em variável pública.
 */
export function PaymentModePanel({
  mode,
  onSelectMode,
  token,
  onTokenChange,
  onClearToken,
  tokenInputRef,
  disabled,
}: PaymentModePanelProps) {
  return (
    <fieldset className="rounded-2xl border border-dashed border-violet-400 bg-violet-50/80 p-4 dark:border-violet-500 dark:bg-violet-900/40">
      <legend className="px-1 text-sm font-semibold text-zinc-950 dark:text-zinc-50">
        Modo de pagamento
      </legend>
      <div className="flex flex-col gap-2">
        {MODES.map((option) => (
          <span key={option.value} className="flex items-start gap-2">
            <input
              id={`modo-${option.value}`}
              type="radio"
              name="modo-pagamento"
              value={option.value}
              checked={mode === option.value}
              disabled={disabled}
              onChange={() => onSelectMode(option.value)}
              className="mt-1 size-5 shrink-0 accent-violet-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700 disabled:cursor-not-allowed dark:accent-violet-400 dark:focus-visible:outline-violet-300"
            />
            <label htmlFor={`modo-${option.value}`} className="cursor-pointer">
              <span className="block text-sm font-medium text-zinc-950 dark:text-zinc-50">
                {option.label}
              </span>
              <span className="block text-sm leading-6 text-zinc-700 dark:text-zinc-300">
                {option.hint}
              </span>
            </label>
          </span>
        ))}
      </div>

      {mode === "staging" ? (
        <div className="mt-4 flex flex-col gap-2">
          <label
            htmlFor="token-staging"
            className="text-sm font-medium text-zinc-950 dark:text-zinc-50"
          >
            Token de staging da Juntos Se Faz
          </label>
          <div className="flex flex-wrap gap-2">
            <input
              ref={tokenInputRef}
              id="token-staging"
              name="token-staging"
              type="password"
              autoComplete="off"
              placeholder="Cole o token da sua conta"
              value={token}
              disabled={disabled}
              onChange={(event) => onTokenChange(event.target.value)}
              aria-describedby="token-staging-dica"
              className="min-w-0 flex-1 rounded-xl border border-violet-400 bg-white px-4 py-3 text-base text-zinc-950 placeholder:text-zinc-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700 disabled:cursor-not-allowed disabled:opacity-60 dark:border-violet-500 dark:bg-violet-950 dark:text-zinc-50 dark:placeholder:text-zinc-400 dark:focus-visible:outline-violet-300"
            />
            <button
              type="button"
              onClick={onClearToken}
              disabled={disabled || token.length === 0}
              className="rounded-xl border border-violet-400 px-4 py-3 text-sm font-semibold text-zinc-950 transition-colors hover:bg-violet-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700 disabled:cursor-not-allowed disabled:opacity-60 dark:border-violet-500 dark:text-zinc-50 dark:hover:bg-violet-900 dark:focus-visible:outline-violet-300"
            >
              Limpar token
            </button>
          </div>
          <p
            id="token-staging-dica"
            className="text-sm leading-6 text-zinc-700 dark:text-zinc-300"
          >
            O token fica só na sessão deste navegador (some ao fechar a aba) e
            só é enviado à API da Juntos Se Faz. Sem token, use o modo demo:
            a ativação do staging no painel do gateway é paga, então este
            checkout não embute nenhum token.
          </p>
        </div>
      ) : null}
    </fieldset>
  );
}
