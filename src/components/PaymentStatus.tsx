"use client";

import { useEffect, useRef, useState } from "react";
import type { Plan } from "@/domain/plans";
import { formatBRL } from "@/lib/format";

/** Estados visuais do pagamento na tela (máquina de estados simples). */
export type PaymentPhase =
  | { kind: "idle" }
  | { kind: "loading" }
  | {
      kind: "pending";
      paymentId: string;
      message?: string;
      pixCode?: string;
      expiresAt?: string;
      isStaging?: boolean;
    }
  | { kind: "succeeded"; paymentId: string }
  | { kind: "failed"; message?: string }
  | { kind: "canceled"; message?: string };

interface PaymentStatusProps {
  phase: PaymentPhase;
  customerName: string;
  plan: Plan;
  isCheckingStatus: boolean;
  onCheckStatus: () => void;
  onCancel: () => void;
  onRetry: () => void;
}

const boxClassName =
  "rounded-xl border p-4 text-sm leading-6 focus-visible:outline-2 focus-visible:outline-offset-2";

const secondaryButtonClassName =
  "rounded-lg border border-current px-4 py-2 text-sm font-semibold transition-colors hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700 disabled:cursor-not-allowed disabled:opacity-60 dark:hover:bg-white/10 dark:focus-visible:outline-violet-300";

export function PaymentStatus({
  phase,
  customerName,
  plan,
  isCheckingStatus,
  onCheckStatus,
  onCancel,
  onRetry,
}: PaymentStatusProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [copyFeedback, setCopyFeedback] = useState<string | undefined>(
    undefined,
  );

  async function copyPixCode(pixCode: string) {
    try {
      await navigator.clipboard.writeText(pixCode);
      setCopyFeedback("Código Pix copiado.");
    } catch {
      setCopyFeedback(
        "Não foi possível copiar automaticamente — selecione o código e copie manualmente.",
      );
    }
  }

  // Ao chegar num estado final, o foco vai para a caixa de status: quem usa
  // teclado ou leitor de tela não fica perdido procurando o que aconteceu.
  const isFinal =
    phase.kind === "succeeded" ||
    phase.kind === "failed" ||
    phase.kind === "canceled";
  useEffect(() => {
    if (isFinal) {
      boxRef.current?.focus();
    }
  }, [isFinal, phase.kind]);

  return (
    <div aria-live="polite">
      {phase.kind === "loading" ? (
        <p
          className={`${boxClassName} border-violet-700 bg-violet-50 text-violet-950 dark:border-violet-400 dark:bg-violet-950 dark:text-violet-100`}
        >
          Iniciando pagamento via Pix… não feche esta página.
        </p>
      ) : null}

      {phase.kind === "pending" ? (
        <div
          className={`${boxClassName} border-amber-700 bg-amber-50 text-amber-950 dark:border-amber-400 dark:bg-amber-950 dark:text-amber-100`}
        >
          <p className="font-semibold">Pagamento iniciado — aguardando confirmação</p>
          <p className="mt-1">
            {phase.message ??
              "Assim que o Pix for confirmado, avisamos aqui. Código do pagamento: "}
            {phase.message ? null : (
              <span className="font-mono">{phase.paymentId}</span>
            )}
          </p>
          {phase.isStaging ? (
            <p className="mt-2 font-medium">
              Ambiente staging — código Pix simulado, não pagável.
            </p>
          ) : null}
          {phase.pixCode ? (
            <div className="mt-3 flex flex-col gap-2">
              <label
                htmlFor="pix-copia-e-cola"
                className="text-sm font-medium"
              >
                Pix copia-e-cola
              </label>
              <textarea
                id="pix-copia-e-cola"
                readOnly
                rows={3}
                value={phase.pixCode}
                className="w-full rounded-lg border border-current bg-transparent p-3 font-mono text-xs leading-5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700 dark:focus-visible:outline-violet-300"
              />
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => void copyPixCode(phase.pixCode ?? "")}
                  className={secondaryButtonClassName}
                >
                  Copiar código Pix
                </button>
                {copyFeedback ? <span>{copyFeedback}</span> : null}
              </div>
              {phase.expiresAt ? (
                <p>
                  Expira em{" "}
                  {new Intl.DateTimeFormat("pt-BR", {
                    dateStyle: "short",
                    timeStyle: "short",
                  }).format(new Date(phase.expiresAt))}
                  .
                </p>
              ) : null}
            </div>
          ) : null}
          <div className="mt-3 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onCheckStatus}
              disabled={isCheckingStatus}
              aria-busy={isCheckingStatus}
              className={secondaryButtonClassName}
            >
              {isCheckingStatus ? "Verificando…" : "Verificar status"}
            </button>
            <button
              type="button"
              onClick={onCancel}
              disabled={isCheckingStatus}
              className={secondaryButtonClassName}
            >
              Cancelar pagamento
            </button>
          </div>
        </div>
      ) : null}

      {phase.kind === "succeeded" ? (
        <div
          ref={boxRef}
          tabIndex={-1}
          className={`${boxClassName} border-emerald-700 bg-emerald-50 text-emerald-950 focus-visible:outline-emerald-700 dark:border-emerald-400 dark:bg-emerald-950 dark:text-emerald-100 dark:focus-visible:outline-emerald-300`}
        >
          <p className="font-semibold">Pagamento confirmado. Obrigado, {customerName}!</p>
          <p className="mt-1">
            Streamer Starter Pack — Plano {plan.name}, {formatBRL(plan.priceInCents)}{" "}
            via Pix. Código do pagamento:{" "}
            <span className="font-mono">{phase.paymentId}</span>. O acesso ao
            pacote é enviado para o seu e-mail.
          </p>
          <div className="mt-3">
            <button type="button" onClick={onRetry} className={secondaryButtonClassName}>
              Fazer nova compra
            </button>
          </div>
        </div>
      ) : null}

      {phase.kind === "failed" || phase.kind === "canceled" ? (
        <div
          ref={boxRef}
          tabIndex={-1}
          className={`${boxClassName} ${
            phase.kind === "failed"
              ? "border-red-700 bg-red-50 text-red-950 focus-visible:outline-red-700 dark:border-red-400 dark:bg-red-950 dark:text-red-100 dark:focus-visible:outline-red-300"
              : "border-violet-500 bg-violet-50 text-violet-950 focus-visible:outline-violet-700 dark:border-violet-400 dark:bg-violet-950 dark:text-violet-50 dark:focus-visible:outline-violet-300"
          }`}
        >
          <p className="font-semibold">
            {phase.kind === "failed"
              ? "O pagamento falhou"
              : "Pagamento cancelado"}
          </p>
          <p className="mt-1">
            {phase.message ??
              "Nada foi cobrado. Você pode tentar novamente quando quiser."}
          </p>
          <div className="mt-3">
            <button type="button" onClick={onRetry} className={secondaryButtonClassName}>
              Tentar novamente
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
