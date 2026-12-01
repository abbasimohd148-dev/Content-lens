import { useState } from "react";
import type { FormEvent } from "react";
import { supabase } from "@/lib/supabase";
import {
  MessageSquare,
  X,
  Star,
  Bug,
  Lightbulb,
  Send,
  Loader2,
} from "lucide-react";

type FeedbackType = "general" | "problem" | "feature_request";

export default function FeedbackWidget() {
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [liked, setLiked] = useState("");
  const [improvements, setImprovements] = useState("");
  const [feedbackType, setFeedbackType] =
    useState<FeedbackType>("general");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  function resetForm() {
    setRating(0);
    setLiked("");
    setImprovements("");
    setFeedbackType("general");
    setDescription("");
    setError("");
    setSuccess(false);
  }

  async function submitFeedback(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (rating < 1 || rating > 5) {
      setError("Please select a rating.");
      return;
    }

    if (
      !liked.trim() &&
      !improvements.trim() &&
      !description.trim()
    ) {
      setError("Please share at least one piece of feedback.");
      return;
    }

    setLoading(true);

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        throw new Error("Please sign in again to submit feedback.");
      }

      const { error: insertError } = await supabase
        .from("feedback_submissions")
        .insert({
          user_id: user.id,
          rating,
          liked: liked.trim() || null,
          improvements: improvements.trim() || null,
          feedback_type: feedbackType,
          description: description.trim() || null,
          page_context: window.location.pathname,
        });

      if (insertError) {
        throw insertError;
      }

      setSuccess(true);
    } catch (err) {
      console.error("Feedback submission failed:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to submit feedback. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  function closeWidget() {
    setOpen(false);
    resetForm();
  }

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-full bg-primary px-4 py-3 text-sm font-medium text-primary-foreground shadow-lg transition hover:opacity-90"
          aria-label="Give feedback"
        >
          <MessageSquare className="h-4 w-4" />
          Feedback
        </button>
      )}

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="feedback-title"
          className="fixed bottom-5 right-5 z-50 w-[calc(100vw-2rem)] max-w-md overflow-hidden rounded-2xl border bg-background shadow-2xl"
        >
          <div className="flex items-center justify-between border-b p-4">
            <div>
              <h2 id="feedback-title" className="font-semibold">
                Help us improve ContentLens
              </h2>
              <p className="text-xs text-muted-foreground">
                Your feedback helps us build a better product.
              </p>
            </div>

            <button
              type="button"
              onClick={closeWidget}
              className="rounded-md p-2 hover:bg-muted"
              aria-label="Close feedback"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="max-h-[70vh] overflow-y-auto p-4">
            {success ? (
              <div className="py-8 text-center">
                <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-full bg-primary/10">
                  <MessageSquare className="h-6 w-6 text-primary" />
                </div>

                <h3 className="font-semibold">
                  Thank you for your feedback!
                </h3>

                <p className="mt-2 text-sm text-muted-foreground">
                  Your feedback has been submitted successfully.
                </p>

                <button
                  type="button"
                  onClick={closeWidget}
                  className="mt-5 rounded-lg bg-primary px-4 py-2 text-sm text-primary-foreground"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={submitFeedback} className="space-y-5">
                <div>
                  <label className="text-sm font-medium">
                    Rate your overall experience
                  </label>

                  <div className="mt-2 flex gap-2">
                    {[1, 2, 3, 4, 5].map((value) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setRating(value)}
                        aria-label={`Rate ${value} out of 5`}
                        aria-pressed={rating === value}
                        className="rounded-md p-1"
                      >
                        <Star
                          className={`h-7 w-7 ${
                            value <= rating
                              ? "fill-yellow-400 text-yellow-400"
                              : "text-muted-foreground"
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="feedback-liked"
                    className="text-sm font-medium"
                  >
                    What did you like?
                  </label>

                  <textarea
                    id="feedback-liked"
                    value={liked}
                    onChange={(e) => setLiked(e.target.value)}
                    rows={2}
                    maxLength={2000}
                    placeholder="Tell us what you liked..."
                    className="mt-2 w-full rounded-lg border bg-background p-3 text-sm outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>

                <div>
                  <label
                    htmlFor="feedback-improvements"
                    className="text-sm font-medium"
                  >
                    What should we improve?
                  </label>

                  <textarea
                    id="feedback-improvements"
                    value={improvements}
                    onChange={(e) => setImprovements(e.target.value)}
                    rows={2}
                    maxLength={2000}
                    placeholder="What could be better?"
                    className="mt-2 w-full rounded-lg border bg-background p-3 text-sm outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>

                <div>
                  <label className="text-sm font-medium">
                    What would you like to tell us?
                  </label>

                  <div className="mt-2 grid grid-cols-1 gap-2">
                    <button
                      type="button"
                      onClick={() => setFeedbackType("general")}
                      aria-pressed={feedbackType === "general"}
                      className={`flex items-center gap-2 rounded-lg border p-3 text-left text-sm ${
                        feedbackType === "general"
                          ? "border-primary bg-primary/5"
                          : ""
                      }`}
                    >
                      <MessageSquare className="h-4 w-4" />
                      General feedback
                    </button>

                    <button
                      type="button"
                      onClick={() => setFeedbackType("problem")}
                      aria-pressed={feedbackType === "problem"}
                      className={`flex items-center gap-2 rounded-lg border p-3 text-left text-sm ${
                        feedbackType === "problem"
                          ? "border-primary bg-primary/5"
                          : ""
                      }`}
                    >
                      <Bug className="h-4 w-4" />
                      Report a problem
                    </button>

                    <button
                      type="button"
                      onClick={() => setFeedbackType("feature_request")}
                      aria-pressed={feedbackType === "feature_request"}
                      className={`flex items-center gap-2 rounded-lg border p-3 text-left text-sm ${
                        feedbackType === "feature_request"
                          ? "border-primary bg-primary/5"
                          : ""
                      }`}
                    >
                      <Lightbulb className="h-4 w-4" />
                      Request a feature
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="feedback-description"
                    className="text-sm font-medium"
                  >
                    Additional details
                  </label>

                  <textarea
                    id="feedback-description"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={3}
                    maxLength={5000}
                    placeholder="Share more details here..."
                    className="mt-2 w-full rounded-lg border bg-background p-3 text-sm outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>

                {error && (
                  <p role="alert" className="text-sm text-destructive">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-medium text-primary-foreground disabled:opacity-60"
                >
                  {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}

                  {loading ? "Submitting..." : "Submit feedback"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}