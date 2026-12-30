"use client";

import { useRef, useState, type FormEvent } from "react";
import {
  validateCheckoutField,
  validateCheckoutForm,
  type CheckoutField,
  type CheckoutFormErrors,
  type CheckoutFormValues,
} from "@/domain/checkout";
import type { Plan } from "@/domain/plans";
import { formatBRL } from "@/lib/format";

interface CheckoutFormProps {
  plan: Plan;
}

const FIELD_ORDER: readonly CheckoutField[] = ["name", "email"];

const inputClassName =
  "w-full rounded-xl border bg-white px-4 py-3 text-base text-zinc-950 placeholder:text-zinc-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700 dark:bg-zinc-900 dark:text-zinc-50 dark:placeholder:text-zinc-400 dark:focus-visible:outline-violet-300";

export function CheckoutForm({ plan }: CheckoutFormProps) {
  const [values, setValues] = useState<CheckoutFormValues>({
    name: "",
    email: "",
  });
  const [errors, setErrors] = useState<CheckoutFormErrors>({});
  const [isReadyToPay, setIsReadyToPay] = useState(false);
  const inputRefs = useRef<Partial<Record<CheckoutField, HTMLInputElement>>>(
    {},
  );

  function updateField(field: CheckoutField, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    setIsReadyToPay(false);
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

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formErrors = validateCheckoutForm(values);
    setErrors(formErrors);

    const firstInvalidField = FIELD_ORDER.find((field) => formErrors[field]);
    if (firstInvalidField) {
      setIsReadyToPay(false);
      inputRefs.current[firstInvalidField]?.focus();
      return;
    }

    // Ainda sem gateway (JSF-05): o submit só valida e confirma que está
    // tudo pronto, sem fingir que um pagamento aconteceu.
    setIsReadyToPay(true);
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
              className="mt-1 size-5 shrink-0 accent-violet-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700 dark:accent-violet-400 dark:focus-visible:outline-violet-300"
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

        <button
          type="submit"
          className="w-full rounded-xl bg-violet-700 px-5 py-3 text-base font-semibold text-white transition-colors hover:bg-violet-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700 dark:bg-violet-600 dark:hover:bg-violet-500 dark:focus-visible:outline-violet-300"
        >
          Pagar {formatBRL(plan.priceInCents)} com Pix
        </button>

        {isReadyToPay ? (
          <p
            role="status"
            className="rounded-xl border border-emerald-700 bg-emerald-50 p-4 text-sm leading-6 text-emerald-900 dark:border-emerald-400 dark:bg-emerald-950 dark:text-emerald-100"
          >
            Dados validados, {values.name.trim()} — tudo pronto para pagar o
            plano {plan.name} ({formatBRL(plan.priceInCents)}). O pagamento em
            si entra na próxima etapa, então nada foi cobrado ainda.
          </p>
        ) : null}
      </form>
    </section>
  );
}
