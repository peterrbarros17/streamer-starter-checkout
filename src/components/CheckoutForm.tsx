"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import {
  normalizeCpf,
  validateCheckoutField,
  validateCheckoutForm,
  validateCpf,
  type CheckoutField,
  type CheckoutFormErrors,
  type CheckoutFormValues,
} from "@/domain/checkout";
import type { Plan } from "@/domain/plans";
import { formatBRL } from "@/lib/format";
import {
  clearSessionToken,
  loadSessionToken,
  saveSessionToken,
} from "@/lib/session-token";
import { createPaymentGateway } from "@/services/payment/factory";
import type {
  DemoScenario,
  PaymentMode,
  PaymentResult,
} from "@/services/payment/gateway";
import { DemoModePanel } from "./DemoModePanel";
import { PaymentModePanel } from "./PaymentModePanel";
import { PaymentStatus, type PaymentPhase } from "./PaymentStatus";

/** Polling do staging: consulta a cada 5s, no máximo ~2,5 minutos. */
const POLLING_INTERVAL_MS = 5000;
const POLLING_MAX_ATTEMPTS = 30;

interface CheckoutFormProps {
  plan: Plan;
}

const FIELD_ORDER: readonly CheckoutField[] = ["name", "email"];

const inputClassName =
  "w-full rounded-xl border bg-white px-4 py-3 text-base text-zinc-950 placeholder:text-zinc-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-violet-950 dark:text-zinc-50 dark:placeholder:text-zinc-400 dark:focus-visible:outline-violet-300";

export function CheckoutForm({ plan }: CheckoutFormProps) {
  const [values, setValues] = useState<CheckoutFormValues>({
    name: "",
    email: "",
  });
  const [errors, setErrors] = useState<CheckoutFormErrors>({});
  const [mode, setMode] = useState<PaymentMode>("demo");
  const [scenario, setScenario] = useState<DemoScenario>("success");
  // Token recuperado da sessão do navegador. O campo só aparece no modo
  // staging (ação do usuário, pós-hidratação), então ler no cliente aqui
  // não gera divergência com o HTML do servidor, que começa no demo.
  const [stagingToken, setStagingToken] = useState(() =>
    typeof window === "undefined" ? "" : loadSessionToken(),
  );
  // CPF só existe no modo staging (a API exige o documento) e nunca é
  // persistido: vive só neste estado, durante a tentativa de pagamento.
  const [cpf, setCpf] = useState("");
  const [cpfError, setCpfError] = useState<string | undefined>(undefined);
  const [phase, setPhase] = useState<PaymentPhase>({ kind: "idle" });
  const [isCheckingStatus, setIsCheckingStatus] = useState(false);
  // Plano capturado no momento do pagamento: a confirmação mostra o que foi
  // pago, mesmo se a pessoa trocar o plano depois.
  const [paidPlan, setPaidPlan] = useState<Plan>(plan);
  const inputRefs = useRef<Partial<Record<CheckoutField, HTMLInputElement>>>(
    {},
  );
  const payButtonRef = useRef<HTMLButtonElement>(null);
  const cpfInputRef = useRef<HTMLInputElement>(null);
  const tokenInputRef = useRef<HTMLInputElement>(null);

  function updateStagingToken(token: string) {
    setStagingToken(token);
    saveSessionToken(token.trim());
  }

  function clearStagingToken() {
    setStagingToken("");
    clearSessionToken();
    tokenInputRef.current?.focus();
  }

  // A tela só conhece a interface PaymentGateway; a factory decide a
  // implementação. Staging sem token não cria gateway: o submit orienta a
  // informar o token ou voltar ao demo, sem fingir sucesso.
  const gateway = useMemo(() => {
    if (mode === "staging") {
      return stagingToken.trim()
        ? createPaymentGateway("staging", scenario, stagingToken.trim())
        : null;
    }
    return createPaymentGateway("demo", scenario);
  }, [mode, scenario, stagingToken]);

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

  const applyResult = useCallback(
    (result: PaymentResult) => {
      switch (result.status) {
        case "pending":
          setPhase((current) => ({
            kind: "pending",
            paymentId: result.paymentId,
            message: result.message,
            // A consulta de status pode não trazer o copia-e-cola de novo:
            // preserva o que a criação do Pix devolveu.
            pixCode:
              result.pixCode ??
              (current.kind === "pending" ? current.pixCode : undefined),
            expiresAt:
              result.expiresAt ??
              (current.kind === "pending" ? current.expiresAt : undefined),
            isStaging: mode === "staging",
          }));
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
    },
    [mode],
  );

  const checkStatus = useCallback(
    async (paymentId: string) => {
      if (!gateway) {
        return;
      }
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
    },
    [applyResult, gateway],
  );

  // Polling do staging: sem webhook documentado, a tela consulta o status
  // periodicamente enquanto estiver pendente, com limite de tentativas.
  // O botão manual "Verificar status" continua disponível depois disso.
  const pendingPaymentId =
    phase.kind === "pending" && phase.isStaging ? phase.paymentId : null;
  useEffect(() => {
    if (!pendingPaymentId) {
      return;
    }
    let attempts = 0;
    const interval = window.setInterval(() => {
      attempts += 1;
      if (attempts > POLLING_MAX_ATTEMPTS) {
        window.clearInterval(interval);
        return;
      }
      void checkStatus(pendingPaymentId);
    }, POLLING_INTERVAL_MS);
    return () => window.clearInterval(interval);
  }, [checkStatus, pendingPaymentId]);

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

    if (mode === "staging") {
      const nextCpfError = validateCpf(cpf);
      setCpfError(nextCpfError);
      if (nextCpfError) {
        cpfInputRef.current?.focus();
        return;
      }
      if (!gateway) {
        setPhase({
          kind: "failed",
          message:
            "Informe o token de staging para pagar neste modo, ou volte ao modo demo para ver o fluxo completo. Nada foi cobrado.",
        });
        tokenInputRef.current?.focus();
        return;
      }
    }
    if (!gateway) {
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
        description: `Streamer Starter Pack — Plano ${plan.name}`,
        customerDocument:
          mode === "staging" ? normalizeCpf(cpf) : undefined,
      });
      applyResult(created);
      if (created.status === "pending" && mode === "demo") {
        // No demo, consulta o desfecho do cenário. No staging, quem
        // acompanha é o polling (e o botão manual), como num Pix real.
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
        className="flex flex-col gap-5 rounded-2xl border border-violet-200 bg-white/90 p-5 shadow-sm shadow-violet-900/5 dark:border-violet-800 dark:bg-violet-950/70 dark:shadow-black/30"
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
                : "border-violet-400 dark:border-violet-500"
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
                : "border-violet-400 dark:border-violet-500"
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

        {mode === "staging" ? (
          <div className="flex flex-col gap-2">
            <label
              htmlFor="cpf"
              className="text-sm font-medium text-zinc-950 dark:text-zinc-50"
            >
              CPF
            </label>
            <input
              ref={cpfInputRef}
              id="cpf"
              name="cpf"
              type="text"
              autoComplete="off"
              inputMode="numeric"
              placeholder="000.000.000-00"
              value={cpf}
              disabled={isFormLocked}
              onChange={(event) => {
                setCpf(event.target.value);
                if (cpfError) {
                  setCpfError(validateCpf(event.target.value));
                }
              }}
              onBlur={() => setCpfError(validateCpf(cpf))}
              aria-invalid={cpfError ? true : undefined}
              aria-describedby={cpfError ? "cpf-dica cpf-erro" : "cpf-dica"}
              className={`${inputClassName} ${
                cpfError
                  ? "border-red-700 dark:border-red-400"
                  : "border-violet-400 dark:border-violet-500"
              }`}
            />
            <p
              id="cpf-dica"
              className="text-sm text-zinc-700 dark:text-zinc-300"
            >
              Só no modo staging: a API da Juntos Se Faz exige o documento do
              cliente. O CPF não é salvo nem enviado a outro lugar.
            </p>
            {cpfError ? (
              <p
                id="cpf-erro"
                className="text-sm font-medium text-red-800 dark:text-red-300"
              >
                {cpfError}
              </p>
            ) : null}
          </div>
        ) : null}

        <fieldset className="flex flex-col gap-2">
          <legend className="text-sm font-medium text-zinc-950 dark:text-zinc-50">
            Forma de pagamento
          </legend>
          <div className="flex items-start gap-3 rounded-xl border-2 border-violet-700 bg-violet-50 p-4 dark:border-violet-400 dark:bg-violet-900/60">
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

        <PaymentModePanel
          mode={mode}
          onSelectMode={setMode}
          token={stagingToken}
          onTokenChange={updateStagingToken}
          onClearToken={clearStagingToken}
          tokenInputRef={tokenInputRef}
          disabled={isFormLocked}
        />

        {mode === "demo" ? (
          <DemoModePanel
            scenario={scenario}
            onSelectScenario={setScenario}
            disabled={isFormLocked}
          />
        ) : null}

        <button
          ref={payButtonRef}
          type="submit"
          disabled={isFormLocked}
          aria-busy={phase.kind === "loading"}
          className="w-full rounded-xl bg-gradient-to-r from-violet-700 to-fuchsia-700 px-5 py-3 text-base font-semibold text-white shadow-lg shadow-violet-700/25 transition hover:from-violet-800 hover:to-fuchsia-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700 disabled:cursor-not-allowed disabled:opacity-60 dark:from-violet-600 dark:to-fuchsia-600 dark:shadow-fuchsia-900/40 dark:hover:from-violet-500 dark:hover:to-fuchsia-500 dark:focus-visible:outline-violet-300"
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
                mode === "staging"
                  ? "Você parou de acompanhar este Pix de staging; ele expira sem confirmação. Nada foi cobrado."
                  : "Você cancelou o pagamento antes da confirmação. Nada foi cobrado.",
            })
          }
          onRetry={handleRetry}
        />
      </form>
    </section>
  );
}
