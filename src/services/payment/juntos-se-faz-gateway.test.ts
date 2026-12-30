import { JuntosSeFazGateway } from "./juntos-se-faz-gateway";
import type { PaymentRequest } from "./gateway";

// Token fictício óbvio: nenhum teste faz rede nem usa credencial real.
const FAKE_TOKEN = "token-de-teste";

const request: PaymentRequest = {
  customerName: "Peter Barros",
  customerEmail: "peter@exemplo.com",
  planId: "pro",
  amountInCents: 9990,
  method: "pix",
  description: "Streamer Starter Pack — Plano Pro",
  customerDocument: "000.000.000-00",
};

type FetchMock = jest.Mock<
  Promise<Response>,
  [string | URL | Request, RequestInit?]
>;

function makeFetchMock(impl: () => Promise<Response>): FetchMock {
  return jest.fn<Promise<Response>, [string | URL | Request, RequestInit?]>(
    () => impl(),
  );
}

function jsonResponse(status: number, body: unknown): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
  } as Response;
}

describe("JuntosSeFazGateway (fetch mockado, sem rede)", () => {
  it("POST /pix monta amount em centavos, document normalizado e Authorization", async () => {
    const fetchMock = makeFetchMock(() =>
      Promise.resolve(
        jsonResponse(201, {
          id: "pix_123",
          status: "pending",
          amount: 9990,
          pix_code: "000201-copia-e-cola-simulado",
          expires_at: "2026-12-31T23:59:00.000Z",
        }),
      ),
    );
    const gateway = new JuntosSeFazGateway(FAKE_TOKEN, fetchMock);

    const result = await gateway.createPayment(request);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toBe("https://api.juntosefaz.com.br/pix");
    expect(init?.method).toBe("POST");
    expect(init?.headers).toMatchObject({
      Authorization: `Bearer ${FAKE_TOKEN}`,
      "Content-Type": "application/json",
    });
    expect(JSON.parse(init?.body as string)).toEqual({
      amount: 9990,
      description: "Streamer Starter Pack — Plano Pro",
      customer: {
        name: "Peter Barros",
        email: "peter@exemplo.com",
        document: "00000000000",
      },
      metadata: { plan_id: "pro" },
    });
    expect(result).toMatchObject({
      paymentId: "pix_123",
      status: "pending",
      pixCode: "000201-copia-e-cola-simulado",
      expiresAt: "2026-12-31T23:59:00.000Z",
    });
  });

  it.each<[string, string]>([
    ["paid", "succeeded"],
    ["expired", "failed"],
    ["canceled", "canceled"],
    ["pending", "pending"],
  ])("GET /pix/:id mapeia status %s para %s", async (apiStatus, status) => {
    const fetchMock = makeFetchMock(() =>
      Promise.resolve(jsonResponse(200, { id: "pix_123", status: apiStatus })),
    );
    const gateway = new JuntosSeFazGateway(FAKE_TOKEN, fetchMock);

    const result = await gateway.getPaymentStatus("pix_123");

    expect(String(fetchMock.mock.calls[0][0])).toBe(
      "https://api.juntosefaz.com.br/pix/pix_123",
    );
    expect(fetchMock.mock.calls[0][1]?.method).toBe("GET");
    expect(result).toMatchObject({ paymentId: "pix_123", status });
  });

  it("401 vira falha com mensagem de token inválido ou não ativado", async () => {
    const fetchMock = makeFetchMock(() =>
      Promise.resolve(jsonResponse(401, { message: "unauthorized" })),
    );
    const gateway = new JuntosSeFazGateway(FAKE_TOKEN, fetchMock);

    const result = await gateway.createPayment(request);

    expect(result.status).toBe("failed");
    expect(result.message).toMatch(/Token de staging inválido ou não ativado/);
  });

  it("falha de rede/CORS na criação vira staging indisponível", async () => {
    const fetchMock = makeFetchMock(() =>
      Promise.reject(new TypeError("Failed to fetch")),
    );
    const gateway = new JuntosSeFazGateway(FAKE_TOKEN, fetchMock);

    const result = await gateway.createPayment(request);

    expect(result.status).toBe("failed");
    expect(result.message).toMatch(/Staging indisponível a partir do navegador/);
  });

  it("falha de rede na consulta mantém pendente para o polling tentar de novo", async () => {
    const fetchMock = makeFetchMock(() =>
      Promise.reject(new TypeError("Failed to fetch")),
    );
    const gateway = new JuntosSeFazGateway(FAKE_TOKEN, fetchMock);

    const result = await gateway.getPaymentStatus("pix_123");

    expect(result).toMatchObject({ paymentId: "pix_123", status: "pending" });
  });
});
