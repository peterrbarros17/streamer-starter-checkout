import { DemoGateway } from "./demo-gateway";
import type { DemoScenario, PaymentGateway, PaymentMode } from "./gateway";
import { JuntosSeFazGateway } from "./juntos-se-faz-gateway";

/**
 * Factory do gateway: é o único lugar que conhece as implementações
 * concretas. A UI pede um PaymentGateway pelo modo e recebe a interface.
 *
 * O modo "staging" devolve o gateway real da Juntos Se Faz com o token
 * informado localmente pelo usuário (só em `sessionStorage`). Sem token,
 * não há staging: a factory lança e a tela orienta a informar o token ou
 * usar o demo — nunca finge um sucesso.
 */
export function createPaymentGateway(
  mode: PaymentMode,
  scenario: DemoScenario = "success",
  stagingToken?: string,
): PaymentGateway {
  switch (mode) {
    case "demo":
      return new DemoGateway(scenario);
    case "staging":
      if (!stagingToken) {
        throw new Error(
          "Modo staging sem token: informe o token de staging ou use o modo demo.",
        );
      }
      return new JuntosSeFazGateway(stagingToken);
  }
}
