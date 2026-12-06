import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteNav, SiteFooter } from "@/components/SiteNav";
import { PLANS, PLAN_ORDER } from "@/config/pricing";
import { supabase } from "@/lib/supabase";
import type { PlanId } from "@/config/pricing";

export const Route = createFileRoute("/pricing")({
  head: () => ({
    meta: [
      { title: "Pricing — ContentLens" },
      {
        name: "description",
        content:
          "Free, Pro ($19/mo) and Business ($49/mo) plans for ContentLens. Monthly billing.",
      },
      { property: "og:title", content: "Pricing — ContentLens" },
      {
        property: "og:description",
        content: "Simple monthly plans for creators and small teams.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Pricing,
});

function Pricing() {
  const [loadingPlan, setLoadingPlan] = useState<PlanId | null>(null);
  const [error, setError] = useState("");

  async function handleCheckout(planId: PlanId) {
    if (planId === "free") return;

    setError("");
    setLoadingPlan(planId);

    try {
      // Check that the user is signed in.
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError) {
        throw sessionError;
      }

      if (!session) {
        setError("Please sign in before upgrading your plan.");
        setLoadingPlan(null);
        return;
      }

      // Call the existing Supabase Paddle checkout function.
      const { data, error: checkoutError } =
        await supabase.functions.invoke("paddle-checkout", {
          body: { planId },
        });

      if (checkoutError) {
        throw new Error(
          checkoutError.message || "Unable to create checkout session."
        );
      }

      if (!data?.checkoutUrl) {
        throw new Error(
          data?.error || "Paddle did not return a checkout URL."
        );
      }

      // Open the Paddle-hosted checkout page.
      window.location.assign(data.checkoutUrl);
    } catch (err) {
      console.error("Checkout error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to start checkout. Please try again."
      );

      setLoadingPlan(null);
    }
  }

  return (
    <div className="min-h-screen">
      <SiteNav />

      <section className="mx-auto max-w-6xl px-6 py-20">
        <h1 className="text-3xl font-semibold">Pricing</h1>

        <p className="mt-3 text-muted-foreground">
          Monthly billing. Choose the plan that works for you.
        </p>

        {error && (
          <div
            role="alert"
            className="mt-6 rounded-md border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive"
          >
            {error}

            {error === "Please sign in before upgrading your plan." && (
              <Link
                to="/login"
                className="ml-2 underline font-medium"
              >
                Sign in
              </Link>
            )}
          </div>
        )}

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {PLAN_ORDER.map((id) => {
            const p = PLANS[id];
            const featured = id === "pro";
            const isLoading = loadingPlan === id;

            return (
              <div
                key={id}
                className={`flex flex-col rounded-lg border bg-card p-6 shadow-card ${
                  featured
                    ? "border-primary ring-1 ring-primary"
                    : ""
                }`}
              >
                <h2 className="text-xl font-semibold">
                  {p.name}
                </h2>

                {p.label && (
                  <p className="mt-1 text-sm text-primary">
                    {p.label}
                  </p>
                )}

                <p className="mt-5">
                  <span className="font-display text-4xl font-semibold">
                    ${p.price}
                  </span>
                  <span className="text-muted-foreground">
                    /month
                  </span>
                </p>

                <ul className="mt-6 space-y-2 text-sm">
                  <li>
                    {p.limits.projects} project
                    {p.limits.projects > 1 ? "s" : ""}
                  </li>

                  <li>
                    {p.limits.contentItems.toLocaleString()} content items
                  </li>

                  <li>
                    {p.limits.diagnosesPerMonth} AI diagnoses / month
                  </li>

                  <li>
                    {p.limits.comparisonsPerMonth} AI comparisons / month
                  </li>

                  <li>
                    {p.limits.recommendationsPerMonth} AI recommendations / month
                  </li>

                  {p.features.map((feature) => (
                    <li
                      key={feature}
                      className="text-muted-foreground"
                    >
                      {feature}
                    </li>
                  ))}
                </ul>

                {id === "free" ? (
                  <Link
                    to="/signup"
                    className="mt-8 rounded-md px-4 py-2.5 text-center text-sm font-medium bg-ink text-ink-foreground hover:opacity-90"
                  >
                    {p.cta}
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleCheckout(id)}
                    disabled={loadingPlan !== null}
                    className={`mt-8 rounded-md px-4 py-2.5 text-center text-sm font-medium hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60 ${
                      featured
                        ? "bg-primary text-primary-foreground"
                        : "bg-ink text-ink-foreground"
                    }`}
                  >
                    {isLoading
                      ? "Preparing checkout..."
                      : p.cta}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}