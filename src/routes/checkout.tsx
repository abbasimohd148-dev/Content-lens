import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/checkout")({
  component: CheckoutPage,
});

interface PaddleEvent {
  name: string;
  data?: unknown;
}

interface PaddleInstance {
  Initialize: (options: {
    token: string;
    eventCallback?: (event: PaddleEvent) => void;
  }) => void;
}

declare global {
  interface Window {
    Paddle?: PaddleInstance;
    __contentLensPaddleInitialized?: boolean;
  }
}

function CheckoutPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    let script: HTMLScriptElement | null = null;

    const token = import.meta.env["VITE_PADDLE_CLIENT_TOKEN"];

    if (!token) {
      setError("Checkout is not configured. Please contact support.");
      setLoading(false);
      return;
    }

    const returnToDashboard = () => {
      window.location.assign("/dashboard");
    };

    const initializePaddle = () => {
      if (cancelled) return;

      if (!window.Paddle) {
        setError("Unable to load the payment system. Please refresh.");
        setLoading(false);
        return;
      }

      try {
        if (!window.__contentLensPaddleInitialized) {
          window.Paddle.Initialize({
            token,
            eventCallback: (event) => {
              if (
                event.name === "checkout.completed" ||
                event.name === "checkout.closed"
              ) {
                returnToDashboard();
              }
            },
          });

          window.__contentLensPaddleInitialized = true;
        }

        setLoading(false);
      } catch (err) {
        console.error("Paddle initialization failed:", err);
        setError("Unable to initialize checkout. Please try again.");
        setLoading(false);
      }
    };

    const handleScriptError = () => {
      if (cancelled) return;

      setError("Unable to load the payment system. Please refresh.");
      setLoading(false);
    };

    const existingScript = document.getElementById(
      "paddle-js-script"
    ) as HTMLScriptElement | null;

    if (window.Paddle) {
      initializePaddle();
    } else if (existingScript) {
      existingScript.addEventListener("load", initializePaddle);
      existingScript.addEventListener("error", handleScriptError);
      script = existingScript;
    } else {
      script = document.createElement("script");
      script.id = "paddle-js-script";
      script.src = "https://cdn.paddle.com/paddle/v2/paddle.js";
      script.async = true;

      script.addEventListener("load", initializePaddle);
      script.addEventListener("error", handleScriptError);

      document.head.appendChild(script);
    }

    return () => {
      cancelled = true;

      if (script) {
        script.removeEventListener("load", initializePaddle);
        script.removeEventListener("error", handleScriptError);
      }
    };
  }, []);

  return (
    <main className="min-h-screen flex items-center justify-center bg-background px-6">
      <div className="w-full max-w-md rounded-xl border bg-card p-8 text-center shadow-sm">
        <h1 className="text-2xl font-semibold">
          ContentLens Checkout
        </h1>

        {loading ? (
          <div className="mt-6">
            <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />

            <p className="mt-4 text-muted-foreground">
              Loading secure checkout...
            </p>
          </div>
        ) : error ? (
          <div className="mt-6">
            <p className="text-sm text-destructive">{error}</p>

            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 rounded-lg bg-primary px-5 py-2 text-primary-foreground"
            >
              Try again
            </button>
          </div>
        ) : (
          <p className="mt-6 text-sm text-muted-foreground">
            Secure payment system loaded. Preparing your payment session.
          </p>
        )}

        <p className="mt-8 text-xs text-muted-foreground">
          Secure payments powered by Paddle.
        </p>

        <a
          href="/dashboard"
          className="mt-5 inline-block text-sm text-primary underline"
        >
          Back to Dashboard
        </a>
      </div>
    </main>
  );
}