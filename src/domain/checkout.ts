/**
 * Regras puras de validação do checkout.
 *
 * Ficam em `domain/` (sem UI) para serem testáveis isoladas e reutilizadas
 * por qualquer tela. Validação no front é experiência do usuário, não
 * segurança: quem garante o dado é sempre o servidor/gateway.
 */

export interface CheckoutFormValues {
  name: string;
  email: string;
}

export type CheckoutField = keyof CheckoutFormValues;

export type CheckoutFormErrors = Partial<Record<CheckoutField, string>>;

// Formato mínimo razoável: algo@algo.algo, sem espaços. A confirmação de
// verdade é o e-mail chegar — regex perfeita só reprova endereço válido.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateName(name: string): string | undefined {
  if (name.trim().length === 0) {
    return "Informe seu nome para identificarmos o seu pedido.";
  }
  return undefined;
}

export function validateEmail(email: string): string | undefined {
  const trimmedEmail = email.trim();
  if (trimmedEmail.length === 0) {
    return "Informe seu e-mail para receber o acesso ao pacote.";
  }
  if (!EMAIL_PATTERN.test(trimmedEmail)) {
    return "Confira o e-mail: ele precisa ter o formato nome@exemplo.com.";
  }
  return undefined;
}

const FIELD_VALIDATORS: Record<
  CheckoutField,
  (value: string) => string | undefined
> = {
  name: validateName,
  email: validateEmail,
};

export function validateCheckoutField(
  field: CheckoutField,
  value: string,
): string | undefined {
  return FIELD_VALIDATORS[field](value);
}

export function validateCheckoutForm(
  values: CheckoutFormValues,
): CheckoutFormErrors {
  const errors: CheckoutFormErrors = {};
  for (const field of Object.keys(FIELD_VALIDATORS) as CheckoutField[]) {
    const error = validateCheckoutField(field, values[field]);
    if (error) {
      errors[field] = error;
    }
  }
  return errors;
}
