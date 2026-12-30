import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { getPlan } from "@/domain/plans";
import { CheckoutForm } from "./CheckoutForm";

function renderForm() {
  return render(<CheckoutForm plan={getPlan("basico")} />);
}

describe("CheckoutForm", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
  });

  it("enviar vazio mostra erros ligados aos campos e foca o primeiro", async () => {
    const user = userEvent.setup();
    renderForm();

    await user.click(
      screen.getByRole("button", { name: /Pagar R\$.*49,90 com Pix/ }),
    );

    const nameInput = screen.getByLabelText("Nome completo");
    const emailInput = screen.getByLabelText("E-mail");
    expect(screen.getByText(/Informe seu nome/)).toBeInTheDocument();
    expect(screen.getByText(/Informe seu e-mail/)).toBeInTheDocument();
    expect(nameInput).toHaveAttribute("aria-invalid", "true");
    expect(nameInput).toHaveAttribute("aria-describedby", "nome-erro");
    expect(emailInput).toHaveAttribute("aria-invalid", "true");
    expect(nameInput).toHaveFocus();
  });

  it("CPF e token só aparecem no modo staging", async () => {
    const user = userEvent.setup();
    renderForm();

    expect(screen.queryByLabelText("CPF")).not.toBeInTheDocument();
    expect(
      screen.queryByLabelText("Token de staging da Juntos Se Faz"),
    ).not.toBeInTheDocument();

    await user.click(screen.getByLabelText(/Staging Juntos Se Faz/));

    expect(screen.getByLabelText("CPF")).toBeInTheDocument();
    expect(
      screen.getByLabelText("Token de staging da Juntos Se Faz"),
    ).toBeInTheDocument();

    await user.click(screen.getByLabelText(/^Demo/));

    expect(screen.queryByLabelText("CPF")).not.toBeInTheDocument();
    expect(
      screen.queryByLabelText("Token de staging da Juntos Se Faz"),
    ).not.toBeInTheDocument();
  });

  it("fluxo demo de sucesso mostra a confirmação com o resumo", async () => {
    const user = userEvent.setup();
    renderForm();

    await user.type(screen.getByLabelText("Nome completo"), "Peter Barros");
    await user.type(screen.getByLabelText("E-mail"), "peter@exemplo.com");
    await user.click(
      screen.getByRole("button", { name: /Pagar R\$.*49,90 com Pix/ }),
    );

    // Demo: ~0,9s para criar o Pix simulado + ~1,4s para confirmar.
    expect(
      await screen.findByText(
        /Pagamento confirmado\. Obrigado, Peter Barros!/,
        {},
        { timeout: 5000 },
      ),
    ).toBeInTheDocument();
    expect(screen.getByText(/Plano Básico, R\$.*49,90/)).toBeInTheDocument();
  });
});
