import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { supabase } from "@/lib/supabase";
import { PageHeader, Panel } from "@/components/app/primitives";
import { Progress } from "@/components/ui/progress";
import { PLANS, type PlanId } from "@/config/pricing";

export const Route = createFileRoute("/_workspace/usage")({
  head: () => ({
    meta: [
      { title: "Monthly Usage — ContentLens" },
      {
        name: "description",
        content: "Track your monthly ContentLens usage.",
      },
    ],
  }),
  component: MonthlyUsage,
});

type BillingResponse = {
  plan_id: string;
  diagnoses_used: number;
  comparisons_used: number;
  recommendations_used: number;
  content_items_used: number;
};

type UsageData = {
  diagnoses: number;
  comparisons: number;
  recommendations: number;
  contentItems: number;
};

function MonthlyUsage() {
  const [planId, setPlanId] = useState<PlanId>("free");

  const [usage, setUsage] = useState<UsageData>({
    diagnoses: 0,
    comparisons: 0,
    recommendations: 0,
    contentItems: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadUsage() {
      try {
        const { data, error: billingError } = await supabase.rpc(
          "get_my_billing_usage",
        );

        if (billingError) throw billingError;

        const billing = Array.isArray(data)
          ? (data[0] as BillingResponse | undefined)
          : (data as BillingResponse | null);

        if (!billing) {
          throw new Error("Monthly usage information was not returned.");
        }

        const validPlans: PlanId[] = ["free", "pro", "business"];

        const selectedPlan: PlanId = validPlans.includes(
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
        console.error("Monthly usage loading failed:", err);

        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Could not load monthly usage.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadUsage();

    return () => {
      cancelled = true;
    };
  }, []);

  const plan = PLANS[planId];

  const usageRows: [string, number, number][] = [
    ["AI diagnoses", usage.diagnoses, plan.limits.diagnosesPerMonth],
    ["AI comparisons", usage.comparisons, plan.limits.comparisonsPerMonth],
    [
      "Recommendations",
      usage.recommendations,
      plan.limits.recommendationsPerMonth,
    ],
    ["Content items", usage.contentItems, plan.limits.contentItems],
  ];

  return (
    <>
      <PageHeader
        title="Monthly Usage"
        description="Track how much of your monthly plan you have used."
      />

      {error && (
        <div
          role="alert"
          className="mb-4 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
        >
          {error}
        </div>
      )}

      <div className="mb-4 grid gap-4 sm:grid-cols-2">
        <Panel title="Current plan">
          {loading ? (
            <p className="text-sm text-muted-foreground">Loading...</p>
          ) : (
            <>
              <p className="text-2xl font-semibold">{plan.name}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                ${plan.price}/month
              </p>
            </>
          )}
        </Panel>

        <Panel title="Usage period">
          <p className="text-2xl font-semibold">This month</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Monthly usage based on your current plan.
          </p>
        </Panel>
      </div>

      <Panel
        title="Your monthly usage"
        bodyClassName="space-y-6"
      >
        {loading ? (
          <p className="text-sm text-muted-foreground">
            Loading your usage...
          </p>
        ) : (
          usageRows.map(([label, used, limit]) => {
            const remaining = Math.max(limit - used, 0);
            const percentage =
              limit > 0
                ? Math.min((used / limit) * 100, 100)
                : 0;

            return (
              <div key={label}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-medium">{label}</span>
                  <span className="text-sm tabular-nums text-muted-foreground">
                    {used} / {limit} used
                  </span>
                </div>

                <Progress
                  value={percentage}
                  className="mt-2 h-2"
                />

                <p className="mt-1 text-xs text-muted-foreground">
                  {remaining} remaining this month
                </p>
              </div>
            );
          })
        )}
      </Panel>
    </>
  );
}