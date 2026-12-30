import type {
  PaymentGateway,
  PaymentRequest,
  PaymentResult,
  PaymentStatus,
} from "./gateway";

/**
 * Gateway staging da Juntos Se Faz, contra o contrato real lido no painel
 * da conta em 30/12/2026:
 *
 * - Base: https://api.juntosefaz.com.br
 * - Autenticação: `Authorization: Bearer <token de staging>` — credencial
 *   única, sem chave pública. Por isso o token é informado localmente pelo
 *   usuário, fica só em `sessionStorage` e nunca é commitado nem logado.
 * - Criar Pix: `POST /pix` com `amount` em centavos, `description` e
 *   `customer { name, email, document }`. Resposta 201 com `id`, `status`
 *   ("pending"), `pix_code` (copia-e-cola, sem imagem de QR) e `expires_at`.
 * - Status: `GET /pix/:id` (sem webhook documentado: polling é o caminho).
 *
 * Limitações honestas: a ativação do token no painel custa R$ 8,90 via Pix
 * (cobrança comunicada/documentada conforme o enunciado) e, sem token ativo,
 * não foi possível testar a chamada a partir do navegador — se a API
 * bloquear por CORS, o erro vira mensagem clara e o modo demo sustenta a
 * demonstração.
 */

const API_BASE_URL = "https://api.juntosefaz.com.br";

type FetchFunction = typeof fetch;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function readString(
  record: Record<string, unknown>,
  key: string,
): string | undefined {
  const value = record[key];
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

/** Traduz o status da API para os estados que a tela já conhece. */
function mapStatus(apiStatus: string | undefined): PaymentStatus {
  switch (apiStatus) {
    case "paid":
      return "succeeded";
    case "canceled":
    case "cancelled":
    case "refunded":
      return "canceled";
    case "expired":
    case "failed":
      return "failed";
    case "pending":
    default:
      // Status desconhecido não é sucesso nem falha: continua aguardando e
      // o polling/manual consulta de novo.
      return "pending";
  }
}

function messageForStatus(
  apiStatus: string | undefined,
  status: PaymentStatus,
): string | undefined {
  if (apiStatus === "expired") {
    return "O Pix expirou antes da confirmação. Gere um novo pagamento para tentar de novo — nada foi cobrado.";
  }
  if (status === "canceled") {
    return "O pagamento foi cancelado ou estornado no gateway. Nada foi cobrado.";
  }
  if (status === "pending") {
    return "Pix de staging gerado. Aguardando confirmação do pagamento…";
  }
  return undefined;
}

/** Extrai a mensagem de erro da API sem confiar no formato da resposta. */
function readApiErrorMessage(body: unknown): string | undefined {
  if (!isRecord(body)) {
    return undefined;
  }
  return (
    readString(body, "message") ??
    readString(body, "error") ??
    (isRecord(body.error) ? readString(body.error, "message") : undefined)
  );
}

export class JuntosSeFazGateway implements PaymentGateway {
  constructor(
    private readonly token: string,
    private readonly fetchFunction: FetchFunction = fetch,
  ) {}

  async createPayment(request: PaymentRequest): Promise<PaymentResult> {
    const response = await this.request("/pix", {
      method: "POST",
      body: JSON.stringify({
        amount: request.amountInCents,
        description: request.description ?? "Streamer Starter Pack",
        customer: {
          name: request.customerName,
          email: request.customerEmail,
          // A API espera só dígitos; normaliza aqui também (a tela já
          // normaliza) para o contrato não depender de quem chama.
          document: request.customerDocument?.replace(/\D/g, ""),
        },
        metadata: { plan_id: request.planId },
      }),
    });
    if ("failure" in response) {
      return response.failure;
    }
    return this.toResult(response.body);
  }

  async getPaymentStatus(paymentId: string): Promise<PaymentResult> {
    const response = await this.request(
      `/pix/${encodeURIComponent(paymentId)}`,
      { method: "GET" },
      paymentId,
    );
    if ("failure" in response) {
      // Falha de rede/CORS durante a consulta não encerra o pagamento:
      // mantém pendente para o polling tentar de novo (com limite na tela).
      if (response.failure.status === "pending") {
        return response.failure;
      }
      return response.failure;
    }
    return this.toResult(response.body, paymentId);
  }

  private toResult(body: unknown, fallbackId?: string): PaymentResult {
    if (!isRecord(body)) {
      return {
        paymentId: fallbackId ?? "",
        status: "failed",
        message:
          "O gateway de staging respondeu num formato inesperado. Tente novamente ou use o modo demo — nada foi cobrado.",
      };
    }
    const paymentId = readString(body, "id") ?? fallbackId;
    if (!paymentId) {
      return {
        paymentId: "",
        status: "failed",
        message:
          "O gateway de staging não devolveu o código do pagamento. Tente novamente ou use o modo demo — nada foi cobrado.",
      };
    }
    const apiStatus = readString(body, "status");
    const status = mapStatus(apiStatus);
    return {
      paymentId,
      status,
      message: messageForStatus(apiStatus, status),
      pixCode: readString(body, "pix_code"),
      expiresAt: readString(body, "expires_at"),
    };
  }

  private async request(
    path: string,
    init: { method: string; body?: string },
    paymentId = "",
  ): Promise<{ body: unknown } | { failure: PaymentResult }> {
    let response: Response;
    try {
      response = await this.fetchFunction(`${API_BASE_URL}${path}`, {
        method: init.method,
        headers: {
          Authorization: `Bearer ${this.token}`,
          "Content-Type": "application/json",
        },
        body: init.body,
      });
    } catch {
      // fetch rejeita em falha de rede e em bloqueio de CORS — do navegador
      // não dá para distinguir os dois, então a mensagem diz os dois.
      const isStatusCheck = init.method === "GET";
      return {
        failure: {
          paymentId,
          status: isStatusCheck ? "pending" : "failed",
          message:
            "Staging indisponível a partir do navegador: a chamada à API da Juntos Se Faz não completou (rede ou bloqueio de CORS, que o gateway não documenta). Nada foi cobrado — volte ao modo demo para ver o fluxo completo.",
        },
      };
    }

    const body: unknown = await response.json().catch(() => null);

    if (response.status === 401) {
      return {
        failure: {
          paymentId,
          status: "failed",
          message:
            "Token de staging inválido ou não ativado. Confira o token informado ou volte ao modo demo — nada foi cobrado.",
        },
      };
    }
    if (!response.ok) {
      const apiMessage = readApiErrorMessage(body);
      return {
        failure: {
          paymentId,
          status: "failed",
          message: apiMessage
            ? `O gateway de staging recusou o pagamento: ${apiMessage} Nada foi cobrado.`
            : `O gateway de staging recusou o pagamento (erro ${response.status}). Confira os dados e tente novamente — nada foi cobrado.`,
        },
      };
    }
    return { body };
  }
}
