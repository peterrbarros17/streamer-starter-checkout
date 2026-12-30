import {
  normalizeCpf,
  validateCheckoutForm,
  validateCpf,
  validateEmail,
  validateName,
} from "./checkout";
import { getPlan, PLANS } from "./plans";
import { formatBRL } from "@/lib/format";

describe("validateName", () => {
  it("rejeita nome vazio ou só com espaços", () => {
    expect(validateName("")).toMatch(/Informe seu nome/);
    expect(validateName("   ")).toMatch(/Informe seu nome/);
  });

  it("aceita nome comum e nome com acento/apóstrofo", () => {
    expect(validateName("Peter Barros")).toBeUndefined();
    expect(validateName("João D'Ávila")).toBeUndefined();
  });

  // Decisão registrada: validação de front é UX, não identidade. Regra
  // rígida de caracteres reprova nomes reais; quem valida é o gateway.
  // Este teste documenta que símbolos não são barrados de propósito.
  it("não barra símbolos (regra permissiva documentada)", () => {
    expect(validateName("@")).toBeUndefined();
    expect(validateName("123")).toBeUndefined();
  });
});

describe("validateEmail", () => {
  it("rejeita vazio com mensagem do que fazer", () => {
    expect(validateEmail("")).toMatch(/Informe seu e-mail/);
  });

  it("rejeita formato inválido mostrando o formato esperado", () => {
    expect(validateEmail("peter")).toMatch(/nome@exemplo\.com/);
    expect(validateEmail("peter@exemplo")).toMatch(/nome@exemplo\.com/);
    expect(validateEmail("peter @exemplo.com")).toMatch(/nome@exemplo\.com/);
  });

  it("aceita e-mail válido, com espaços nas pontas", () => {
    expect(validateEmail("peter@exemplo.com")).toBeUndefined();
    expect(validateEmail("  peter@exemplo.com.br  ")).toBeUndefined();
  });
});

describe("CPF (só modo staging)", () => {
  it("aceita 11 dígitos com ou sem máscara", () => {
    expect(validateCpf("00000000000")).toBeUndefined();
    expect(validateCpf("000.000.000-00")).toBeUndefined();
  });

  it("rejeita vazio, curto e com letras no lugar de dígitos", () => {
    expect(validateCpf("")).toMatch(/Informe o CPF/);
    expect(validateCpf("12345")).toMatch(/11 dígitos/);
    expect(validateCpf("abcdefghijk")).toMatch(/Informe o CPF/);
    expect(validateCpf("000.000.000-0a")).toMatch(/11 dígitos/);
  });

  it("normalizeCpf mantém só os dígitos", () => {
    expect(normalizeCpf("000.000.000-00")).toBe("00000000000");
    expect(normalizeCpf(" 000 000 000 00 ")).toBe("00000000000");
  });
});

describe("validateCheckoutForm", () => {
  it("devolve erro por campo e nenhum erro quando válido", () => {
    expect(validateCheckoutForm({ name: "", email: "x" })).toEqual({
      name: expect.stringMatching(/Informe seu nome/),
      email: expect.stringMatching(/nome@exemplo\.com/),
    });
    expect(
      validateCheckoutForm({ name: "Peter", email: "peter@exemplo.com" }),
    ).toEqual({});
  });
});

describe("planos e formatação BRL", () => {
  it("planos têm os preços combinados em centavos", () => {
    expect(getPlan("basico").priceInCents).toBe(4990);
    expect(getPlan("pro").priceInCents).toBe(9990);
    expect(PLANS).toHaveLength(2);
  });

  it("formatBRL formata centavos como moeda brasileira", () => {
    // Intl usa espaço não-quebrável entre "R$" e o valor.
    expect(formatBRL(4990).replace(/\u00a0/g, " ")).toBe("R$ 49,90");
    expect(formatBRL(9990).replace(/\u00a0/g, " ")).toBe("R$ 99,90");
  });
});
