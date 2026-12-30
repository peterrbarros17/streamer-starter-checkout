import type { PlanId } from "@/domain/plans";

/**
 * Contrato do gateway de pagamento.
 *
 * A UI conhece apenas esta interface — nunca uma implementação concreta.
 * Trocar demo ↔ staging (JSF-06) é trocar a implementação devolvida pela
 * factory, sem tocar na tela. É o padrão Adapter com inversão de
 * dependência: a tela depende da abstração, não do gateway.
 */

export interface PaymentRequest {
  customerName: string;
  customerEmail: string;
  planId: PlanId;
  amountInCents: number;
  method: "pix";
}

export type PaymentStatus = "pending" | "succeeded" | "canceled" | "failed";

export interface PaymentResult {
  paymentId: string;
  status: PaymentStatus;
  /** Mensagem amigável em português, quando o gateway tem algo a dizer. */
  message?: string;
}

export interface PaymentGateway {
  /** Inicia o pagamento (ex.: gera o Pix) e devolve o estado inicial. */
  createPayment(request: PaymentRequest): Promise<PaymentResult>;
  /** Consulta o estado atual de um pagamento já iniciado. */
  getPaymentStatus(paymentId: string): Promise<PaymentResult>;
}

/** Cenários que o modo demo sabe simular, para demonstrar todos os estados. */
export type DemoScenario = "success" | "failure" | "cancellation" | "pending";

export type PaymentMode = "demo" | "staging";
