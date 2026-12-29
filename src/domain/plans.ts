export type PlanId = "basico" | "pro";

export interface Plan {
  id: PlanId;
  name: string;
  description: string;
  priceInCents: number;
  features: readonly string[];
}

export const PLANS: readonly Plan[] = [
  {
    id: "basico",
    name: "Básico",
    description: "O essencial para começar a transmitir com identidade visual.",
    priceInCents: 4990,
    features: [
      "Overlays essenciais",
      "Alertas de seguidores e inscritos",
      "Cenas de início e fim de live",
    ],
  },
  {
    id: "pro",
    name: "Pro",
    description: "Pacote completo para quem quer uma live com cara profissional.",
    priceInCents: 9990,
    features: [
      "Tudo do plano Básico",
      "Pacote completo de overlays e cenas",
      "Sons de alerta e atualizações incluídas",
    ],
  },
];

export function getPlan(planId: PlanId): Plan {
  const plan = PLANS.find((candidate) => candidate.id === planId);
  if (!plan) {
    throw new Error(`Plano desconhecido: ${planId}`);
  }
  return plan;
}
