import { DemoGateway } from "./demo-gateway";
import type { DemoScenario, PaymentRequest } from "./gateway";

const request: PaymentRequest = {
  customerName: "Peter Barros",
  customerEmail: "peter@exemplo.com",
  planId: "basico",
  amountInCents: 4990,
  method: "pix",
};

describe("DemoGateway", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("cria o pagamento como pendente, sem rede", async () => {
    const gateway = new DemoGateway("success");
    const promise = gateway.createPayment(request);
    await jest.advanceTimersByTimeAsync(900);
    const result = await promise;
    expect(result.status).toBe("pending");
    expect(result.paymentId).toMatch(/^demo-basico-/);
  });

  it.each<[DemoScenario, string]>([
    ["success", "succeeded"],
    ["failure", "failed"],
    ["cancellation", "canceled"],
    ["pending", "pending"],
  ])("cenário %s devolve o estado %s na consulta", async (scenario, status) => {
    const gateway = new DemoGateway(scenario);
    const promise = gateway.getPaymentStatus("demo-123");
    await jest.advanceTimersByTimeAsync(1400);
    const result = await promise;
    expect(result).toMatchObject({ paymentId: "demo-123", status });
    if (status !== "succeeded") {
      expect(result.message).toBeTruthy();
    }
  });
});
