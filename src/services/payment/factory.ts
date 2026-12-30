import { DemoGateway } from "./demo-gateway";
import type { DemoScenario, PaymentGateway, PaymentMode } from "./gateway";

/**
 * Factory do gateway: é o único lugar que conhece as implementações
 * concretas. A UI pede um PaymentGateway pelo modo e recebe a interface.
 *
 * No JSF-06, o modo "staging" passa a devolver o gateway real da Juntos
 * Se Faz (com token local de sessão) aqui dentro — a tela não muda.
 */
export function createPaymentGateway(
  mode: PaymentMode,
  scenario: DemoScenario = "success",
): PaymentGateway {
  switch (mode) {
    case "demo":
      return new DemoGateway(scenario);
    case "staging":
      // Ainda não implementado (JSF-06): enquanto isso, o demo sustenta a
      // demonstração em vez de a tela quebrar.
      return new DemoGateway(scenario);
  }
}
