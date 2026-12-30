"use client";

import { useMemo, useRef, useState, type FormEvent } from "react";
import {
  validateCheckoutField,
  validateCheckoutForm,
  type CheckoutField,
  type CheckoutFormErrors,
  type CheckoutFormValues,
} from "@/domain/checkout";
import type { Plan } from "@/domain/plans";
import { formatBRL } from "@/lib/format";
import { createPaymentGateway } from "@/services/payment/factory";
import type { DemoScenario, PaymentResult } from "@/services/payment/gateway";
import { DemoModePanel } from "./DemoModePanel";
import { PaymentStatus, type PaymentPhase } from "./PaymentStatus";

interface CheckoutFormProps {
  plan: Plan;
}

const FIELD_ORDER: readonly CheckoutField[] = ["name", "email"];

const inputClassName =
  "w-full rounded-xl border bg-white px-4 py-3 text-base text-zinc-950 placeholder:text-zinc-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-zinc-900 dark:text-zinc-50 dark:placeholder:text-zinc-400 dark:focus-visible:outline-violet-300";

export function CheckoutForm({ plan }: CheckoutFormProps) {
  const [values, setValues] = useState<CheckoutFormValues>({
    name: "",
    email: "",
  });
  const [errors, setErrors] = useState<CheckoutFormErrors>({});
  const [scenario, setScenario] = useState<DemoScenario>("success");
  const [phase, setPhase] = useState<PaymentPhase>({ kind: "idle" });
  const [isCheckingStatus, setIsCheckingStatus] = useState(false);
  // Plano capturado no momento do pagamento: a confirmação mostra o que foi
  // pago, mesmo se a pessoa trocar o plano depois.
  const [paidPlan, setPaidPlan] = useState<Plan>(plan);
  const inputRefs = useRef<Partial<Record<CheckoutField, HTMLInputElement>>>(
    {},
  );
  const payButtonRef = useRef<HTMLButtonElement>(null);

  // A tela só conhece a interface PaymentGateway; a factory decide a
  // implementação (demo agora, staging no JSF-06).
  const gateway = useMemo(
    () => createPaymentGateway("demo", scenario),
    [scenario],
  );

  const isProcessing = phase.kind === "loading" || phase.kind === "pending";
  const isFormLocked = isProcessing || phase.kind === "succeeded";

  function updateField(field: CheckoutField, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    // Se o campo já mostra erro, revalida a cada digitação: o erro some
    // assim que a pessoa corrige, sem precisar sair do campo.
    setErrors((current) =>
      current[field]
        ? { ...current, [field]: validateCheckoutField(field, value) }
        : current,
    );
  }

  function validateOnBlur(field: CheckoutField) {
    setErrors((current) => ({
      ...current,
      [field]: validateCheckoutField(field, values[field]),
    }));
  }

  function applyResult(result: PaymentResult) {
    switch (result.status) {
      case "pending":
        setPhase({
          kind: "pending",
          paymentId: result.paymentId,
          message: result.message,
        });
        break;
      case "succeeded":
        setPhase({ kind: "succeeded", paymentId: result.paymentId });
        break;
      case "failed":
        setPhase({ kind: "failed", message: result.message });
        break;
      case "canceled":
        setPhase({ kind: "canceled", message: result.message });
        break;
    }
  }

  async function checkStatus(paymentId: string) {
    setIsCheckingStatus(true);
    try {
      applyResult(await gateway.getPaymentStatus(paymentId));
    } catch {
      setPhase({
        kind: "failed",
        message:
          "Não conseguimos confirmar o pagamento agora. Verifique sua conexão e tente novamente — nada foi cobrado.",
      });
    } finally {
      setIsCheckingStatus(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isProcessing) {
      return;
    }
    const formErrors = validateCheckoutForm(values);
    setErrors(formErrors);

    const firstInvalidField = FIELD_ORDER.find((field) => formErrors[field]);
    if (firstInvalidField) {
      inputRefs.current[firstInvalidField]?.focus();
      return;
    }

    setPaidPlan(plan);
    setPhase({ kind: "loading" });
    try {
      const created = await gateway.createPayment({
        customerName: values.name.trim(),
        customerEmail: values.email.trim(),
        planId: plan.id,
        amountInCents: plan.priceInCents,
        method: "pix",
      });
      applyResult(created);
      if (created.status === "pending") {
        // Pix gerado: aguarda a confirmação consultando o status, como
        // faria com o gateway real.
        await checkStatus(created.paymentId);
      }
    } catch {
      setPhase({
        kind: "failed",
        message:
          "Não conseguimos iniciar o pagamento agora. Verifique sua conexão e tente novamente — nada foi cobrado.",
      });
    }
  }

  function handleRetry() {
    setPhase({ kind: "idle" });
    payButtonRef.current?.focus();
  }

  return (
    <section aria-labelledby="checkout-titulo" className="flex flex-col gap-4">
      <h2
        id="checkout-titulo"
        className="text-lg font-semibold text-zinc-950 dark:text-zinc-50"
      >
        Seus dados
      </h2>

      <form
        noValidate
        onSubmit={handleSubmit}
        aria-busy={isProcessing}
        className="flex flex-col gap-5 rounded-2xl border border-zinc-300 bg-white p-5 dark:border-zinc-700 dark:bg-zinc-900"
      >
        <div className="flex flex-col gap-2">
          <label
            htmlFor="nome"
            className="text-sm font-medium text-zinc-950 dark:text-zinc-50"
          >
            Nome completo
          </label>
          <input
            ref={(element) => {
              inputRefs.current.name = element ?? undefined;
            }}
            id="nome"
            name="nome"
            type="text"
            autoComplete="name"
            placeholder="Seu nome"
            value={values.name}
            disabled={isFormLocked}
            onChange={(event) => updateField("name", event.target.value)}
            onBlur={() => validateOnBlur("name")}
            aria-invalid={errors.name ? true : undefined}
            aria-describedby={errors.name ? "nome-erro" : undefined}
            className={`${inputClassName} ${
              errors.name
                ? "border-red-700 dark:border-red-400"
                : "border-zinc-300 dark:border-zinc-700"
            }`}
          />
          {errors.name ? (
            <p
              id="nome-erro"
              className="text-sm font-medium text-red-800 dark:text-red-300"
            >
              {errors.name}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-2">
          <label
            htmlFor="email"
            className="text-sm font-medium text-zinc-950 dark:text-zinc-50"
          >
            E-mail
          </label>
          <input
            ref={(element) => {
              inputRefs.current.email = element ?? undefined;
            }}
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder="voce@exemplo.com"
            value={values.email}
            disabled={isFormLocked}
            onChange={(event) => updateField("email", event.target.value)}
            onBlur={() => validateOnBlur("email")}
            aria-invalid={errors.email ? true : undefined}
            aria-describedby={
              errors.email ? "email-dica email-erro" : "email-dica"
            }
            className={`${inputClassName} ${
              errors.email
                ? "border-red-700 dark:border-red-400"
                : "border-zinc-300 dark:border-zinc-700"
            }`}
          />
          <p
            id="email-dica"
            className="text-sm text-zinc-700 dark:text-zinc-300"
          >
            É para esse e-mail que enviamos o acesso ao pacote.
          </p>
          {errors.email ? (
            <p
              id="email-erro"
              className="text-sm font-medium text-red-800 dark:text-red-300"
            >
              {errors.email}
            </p>
          ) : null}
        </div>

        <fieldset className="flex flex-col gap-2">
          <legend className="text-sm font-medium text-zinc-950 dark:text-zinc-50">
            Forma de pagamento
          </legend>
          <div className="flex items-start gap-3 rounded-xl border-2 border-violet-700 p-4 dark:border-violet-400">
            <input
              id="pagamento-pix"
              type="radio"
              name="metodo-pagamento"
              value="pix"
              defaultChecked
              disabled={isFormLocked}
              className="mt-1 size-5 shrink-0 accent-violet-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700 disabled:cursor-not-allowed dark:accent-violet-400 dark:focus-visible:outline-violet-300"
            />
            <label htmlFor="pagamento-pix" className="flex cursor-pointer flex-col gap-1">
              <span className="text-base font-semibold text-zinc-950 dark:text-zinc-50">
                Pix
              </span>
              <span className="text-sm leading-6 text-zinc-700 dark:text-zinc-300">
                Aprovação imediata, sem precisar de cartão.
              </span>
            </label>
          </div>
        </fieldset>

        <DemoModePanel
          scenario={scenario}
          onSelectScenario={setScenario}
          disabled={isFormLocked}
        />

        <button
          ref={payButtonRef}
          type="submit"
          disabled={isFormLocked}
          aria-busy={phase.kind === "loading"}
          className="w-full rounded-xl bg-violet-700 px-5 py-3 text-base font-semibold text-white transition-colors hover:bg-violet-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-violet-600 dark:hover:bg-violet-500 dark:focus-visible:outline-violet-300"
        >
          {phase.kind === "loading"
            ? "Iniciando pagamento…"
            : phase.kind === "pending"
              ? "Aguardando confirmação do Pix…"
              : `Pagar ${formatBRL(plan.priceInCents)} com Pix`}
        </button>

        <PaymentStatus
          phase={phase}
          customerName={values.name.trim()}
          plan={paidPlan}
          isCheckingStatus={isCheckingStatus}
          onCheckStatus={() => {
            if (phase.kind === "pending") {
              void checkStatus(phase.paymentId);
            }
          }}
          onCancel={() =>
            setPhase({
              kind: "canceled",
              message:
                "Você cancelou o pagamento antes da confirmação. Nada foi cobrado.",
            })
          }
          onRetry={handleRetry}
        />
      </form>
    </section>
  );
}
