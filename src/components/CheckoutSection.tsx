"use client";

import { useState } from "react";
import { getPlan, PLANS, type PlanId } from "@/domain/plans";
import { CheckoutForm } from "./CheckoutForm";
import { OrderSummary } from "./OrderSummary";
import { PlanSelector } from "./PlanSelector";
import { ProductCard } from "./ProductCard";

export function CheckoutSection() {
  const [selectedPlanId, setSelectedPlanId] = useState<PlanId>("basico");
  const selectedPlan = getPlan(selectedPlanId);

  return (
    <div className="grid items-start gap-8 lg:grid-cols-3">
      <div className="flex flex-col gap-8 lg:col-span-2">
        <ProductCard />
        <PlanSelector
          plans={PLANS}
          selectedPlanId={selectedPlanId}
          onSelectPlan={setSelectedPlanId}
        />
        <CheckoutForm plan={selectedPlan} />
      </div>
      <div className="lg:sticky lg:top-6">
        <OrderSummary plan={selectedPlan} />
      </div>
    </div>
  );
}
