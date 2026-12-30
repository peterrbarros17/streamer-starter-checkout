import type {
  DemoScenario,
  PaymentGateway,
  PaymentRequest,
  PaymentResult,
} from "./gateway";

/**
 * Gateway simulado do modo demo.
 *
 * Não faz nenhuma chamada de rede e não cobra nada: só reproduz, com
 * atraso realista, o comportamento que um gateway de Pix teria — cria o
 * pagamento como pendente e, na consulta de status, devolve o desfecho do
 * cenário escolhido no painel de demo. Assim qualquer avaliador vê todos
 * os estados sem precisar de conta em gateway nenhum.
 */

const CREATE_DELAY_MS = 900;
const STATUS_DELAY_MS = 1400;

function wait(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

export class DemoGateway implements PaymentGateway {
  constructor(private readonly scenario: DemoScenario) {}

  async createPayment(request: PaymentRequest): Promise<PaymentResult> {
    await wait(CREATE_DELAY_MS);
    return {
      paymentId: `demo-${request.planId}-${Date.now().toString(36)}`,
      status: "pending",
      message: "Pix simulado gerado. Aguardando confirmação do pagamento…",
    };
  }

  async getPaymentStatus(paymentId: string): Promise<PaymentResult> {
    await wait(STATUS_DELAY_MS);
    switch (this.scenario) {
      case "success":
        return { paymentId, status: "succeeded" };
      case "failure":
        return {
          paymentId,
          status: "failed",
          message:
            "O pagamento não foi confirmado pelo banco (simulação). Confira os dados e tente novamente — nada foi cobrado.",
        };
      case "cancellation":
        return {
          paymentId,
          status: "canceled",
          message:
            "O pagamento foi cancelado antes da confirmação (simulação). Nada foi cobrado.",
        };
      case "pending":
        return {
          paymentId,
          status: "pending",
          message:
            "Ainda aguardando a confirmação do Pix (simulação). Você pode verificar de novo ou cancelar.",
        };
    }
  }
}
