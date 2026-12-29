const brlFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

/** Formata um valor em centavos como moeda brasileira (ex.: 4990 → "R$ 49,90"). */
export function formatBRL(priceInCents: number): string {
  return brlFormatter.format(priceInCents / 100);
}
