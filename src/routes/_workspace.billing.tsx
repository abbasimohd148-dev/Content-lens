import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Check, Loader2 } from "lucide-react";

import { supabase } from "@/lib/supabase";
import { PageHeader, Panel } from "@/components/app/primitives";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { PLANS, type PlanId } from "@/config/pricing";

export const Route = createFileRoute("/_workspace/billing")({
  head: () => ({
    meta: [
      { title: "Billing — ContentLens" },
      { name: "description", content: "Your plan and monthly usage." },
    ],
  }),
  component: Billing,
});

type UsageData = {
  diagnoses: number;
  comparisons: number;
  recommendations: number;
  contentItems: number;
};

type BillingResponse = {
  plan_id: string;
  diagnoses_used: number;
  comparisons_used: number;
  recommendations_used: number;
  content_items_used: number;
  diagnoses_limit: number;
  comparisons_limit: number;
  recommendations_limit: number;
  content_items_limit: number;
};

const PLAN_ORDER: PlanId[] = ["free", "pro", "business"];

function Billing() {
  const [planId, setPlanId] = useState<PlanId>("free");

  const [usage, setUsage] = useState<UsageData>({
    diagnoses: 0,
    comparisons: 0,
    recommendations: 0,
    contentItems: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [checkoutError, setCheckoutError] = useState("");
  const [upgradingPlan, setUpgradingPlan] = useState<PlanId | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadBillingData() {
      setLoading(true);
      setError("");

      try {
        const { data, error: billingError } = await supabase.rpc(
          "get_my_billing_usage",
        );

        if (billingError) {
          throw billingError;
        }

        const billing = Array.isArray(data)
          ? (data[0] as BillingResponse | undefined)
          : (data as BillingResponse | null);

        if (!billing) {
          throw new Error(
            "Billing information was not returned. Please refresh the page.",
          );
        }

        const selectedPlan: PlanId = PLAN_ORDER.includes(
          billing.plan_id as PlanId,
        )
          ? (billing.plan_id as PlanId)
          : "free";

        if (cancelled) return;

        setPlanId(selectedPlan);

        setUsage({
          diagnoses: Number(billing.diagnoses_used ?? 0),
          comparisons: Number(billing.comparisons_used ?? 0),
          recommendations: Number(
            billing.recommendations_used ?? 0,
          ),
          contentItems: Number(billing.content_items_used ?? 0),
        });
      } catch (err) {
        console.error("Billing data loading failed:", err);

        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Could not load billing information.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadBillingData();

    return () => {
      cancelled = true;
    };
  }, []);

  async function handleUpgrade(targetPlan: PlanId) {
    if (targetPlan === "free" || upgradingPlan) return;

    setCheckoutError("");
    setUpgradingPlan(targetPlan);

    try {
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError) {
        throw sessionError;
      }

      if (!session) {
        throw new Error(
          "Your session has expired. Please sign in again before upgrading.",
        );
      }

      const { data, error: checkoutFunctionError } =
        await supabase.functions.invoke("paddle-checkout", {
          body: { planId: targetPlan },
        });

      if (checkoutFunctionError) {
        throw checkoutFunctionError;
      }

      if (
        !data?.checkoutUrl ||
        typeof data.checkoutUrl !== "string" ||
        !data.checkoutUrl.startsWith("https://")
      ) {
        throw new Error(
          "The payment checkout link could not be created. Please try again.",
        );
      }

      window.location.assign(data.checkoutUrl);
    } catch (err) {
      console.error("Plan upgrade failed:", err);

      setCheckoutError(
        err instanceof Error
          ? err.message
          : "Unable to start checkout. Please try again.",
      );

      setUpgradingPlan(null);
    }
  }

  const plan = PLANS[planId];
  const currentPlanIndex = PLAN_ORDER.indexOf(planId);

  const usageRows: [string, number, number][] = [
    [
      "AI diagnoses",
      usage.diagnoses,
      plan.limits.diagnosesPerMonth,
    ],
    [
      "AI comparisons",
      usage.comparisons,
      plan.limits.comparisonsPerMonth,
    ],
    [
      "Recommendations",
      usage.recommendations,
      plan.limits.recommendationsPerMonth,
    ],
    [
      "Content items",
      usage.contentItems,
      plan.limits.contentItems,
    ],
  ];

  return (
    <>
      <PageHeader
        title="Billing"
        description="Manage your subscription and track your monthly usage."
      />

      {error && (
        <div
          role="alert"
          className="mb-4 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
        >
          Could not load billing information: {error}
        </div>
      )}

      <section className="mb-6">
        <div className="mb-3">
          <h2 className="text-lg font-semibold">Choose your plan</h2>
          <p className="text-sm text-muted-foreground">
            Select the plan that fits your content workflow.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {PLAN_ORDER.map((id) => {
            const selectedPlan = PLANS[id];
            const isCurrent = planId === id;
            const isUpgrade =
              PLAN_ORDER.indexOf(id) > currentPlanIndex;
            const isProcessing = upgradingPlan === id;

            return (
              <div
                key={id}
                className={`flex flex-col rounded-xl border p-5 ${
                  isCurrent
                    ? "border-primary bg-primary/5"
                    : "border-border bg-card"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-semibold">
                    {selectedPlan.name}
                  </h3>

                  {isCurrent && (
                    <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
                      Current plan
                    </span>
                  )}
                </div>

                <div className="mt-4">
                  <span className="font-display text-3xl font-bold">
                    ${selectedPlan.price}
                  </span>
                  <span className="text-sm text-muted-foreground">
                    /month
                  </span>
                </div>

                <div className="mt-5 flex-1">
                  <p className="mb-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Monthly limits
                  </p>

                  <ul className="space-y-2 text-sm">
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-primary" />
                      {selectedPlan.limits.diagnosesPerMonth} AI diagnoses
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-primary" />
                      {selectedPlan.limits.comparisonsPerMonth} AI comparisons
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-primary" />
                      {selectedPlan.limits.recommendationsPerMonth} recommendations
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-primary" />
                      {selectedPlan.limits.contentItems} content items
                    </li>
                  </ul>
                </div>

                <div className="mt-6">
                  {isCurrent ? (
                    <Button className="w-full" disabled variant="outline">
                      Current plan
                    </Button>
                  ) : isUpgrade ? (
                    <Button
                      className="w-full"
                      disabled={loading || upgradingPlan !== null}
                      onClick={() => void handleUpgrade(id)}
                    >
                      {isProcessing ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Preparing checkout...
                        </>
                      ) : (
                        `Upgrade to ${selectedPlan.name}`
                      )}
                    </Button>
                  ) : (
                    <Button
                      className="w-full"
                      disabled
                      variant="outline"
                    >
                      Included below current plan
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {checkoutError && (
        <div
          role="alert"
          className="mb-6 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
        >
          {checkoutError}
        </div>
      )}

      <Panel
        title="Monthly usage"
        bodyClassName="space-y-5"
      >
        {loading ? (
          <p className="text-sm text-muted-foreground">
            Loading your monthly usage...
          </p>
        ) : (
          <>
            <div className="mb-2">
              <p className="font-semibold">
                {plan.name} plan
              </p>
              <p className="text-xs text-muted-foreground">
                Your current usage this month
              </p>
            </div>

            {usageRows.map(([label, used, limit]) => (
              <div key={label}>
                <div className="flex justify-between gap-3 text-sm">
                  <span>{label}</span>
                  <span className="tabular text-muted-foreground">
                    {used} / {limit}
                  </span>
                </div>

                <Progress
                  value={
                    limit > 0
                      ? Math.min((used / limit) * 100, 100)
                      : 0
                  }
                  className="mt-1.5 h-1.5"
                />

                <p className="mt-1 text-xs text-muted-foreground">
                  {Math.max(limit - used, 0)} remaining this month
                </p>
              </div>
            ))}
          </>
        )}
      </Panel>
    </>
  );
}