import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  Sparkles,
  Loader2,
  Lightbulb,
  Video,
  Target,
  Clapperboard,
  Layers,
  Clock3,
  ChartNoAxesCombined,
} from "lucide-react";
import { toast } from "sonner";

import { PageHeader, Panel } from "@/components/app/primitives";
import {
  EmptyContentState,
  InsufficientData,
} from "@/components/app/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import { useContent } from "@/lib/content-repository";
import { analyzeContent } from "@/lib/ai";
import {
  byDuration,
  byPlatform,
  byTopic,
  fmt,
  pct,
  MIN_SAMPLE,
  type Group,
} from "@/lib/analytics";

export const Route = createFileRoute("/_workspace/patterns")({
  head: () => ({
    meta: [
      { title: "Next Video Blueprint — ContentLens" },
      {
        name: "description",
        content:
          "Create your next video plan using evidence from your historical content.",
      },
    ],
  }),
  component: Patterns,
});

function Patterns() {
  const { items } = useContent();

  const [interpretation, setInterpretation] = useState("");
  const [loading, setLoading] = useState(false);
  const [aiError, setAiError] = useState("");

  const topics = byTopic(items);
  const durations = byDuration(items);
  const platforms = byPlatform(items);

  async function handleGenerateBlueprint() {
    if (!items.length || loading) return;

    setLoading(true);
    setInterpretation("");
    setAiError("");

    try {
      const result = await analyzeContent({
        task: "next_video_blueprint",

        instructions:
          "Create one practical next video blueprint using the creator's " +
          "historical content. Prioritize repeated patterns supported by " +
          `at least ${MIN_SAMPLE} videos. Clearly identify low-sample groups. ` +
          "Reference actual historical titles and topics when useful. " +
          "Include one video concept, suggested title, opening hook, " +
          "video structure, recommended duration when supported by data, " +
          "and measurable success criteria. Separate observed evidence " +
          "from creative ideas. Do not invent metrics or guarantee results. " +
          "If there is insufficient data, explain what is missing.",

        minimumSampleSize: MIN_SAMPLE,
        totalVideos: items.length,

        historicalVideos: items.map((item) => ({
          title: item.title,
          hook: item.hook,
          topic: item.topic,
          platform: item.platform,
          durationSec: item.durationSec,
          views: item.views,
          likes: item.likes,
          comments: item.comments,
          shares: item.shares,
          saves: item.saves,
          avgWatchSec: item.avgWatchSec,
          retention: item.retention,
          postedAt: item.postedAt,
        })),

        topicPatterns: topics.map((group) => ({
          group: group.key,
          medianViews: group.medianViews,
          medianRetention: group.medianRetention,
          averageEngagement: group.avgEngagement,
          lift: group.lift,
          sampleSize: group.n,
          lowSample: group.lowSample,
        })),

        durationPatterns: durations.map((group) => ({
          group: group.key,
          medianViews: group.medianViews,
          medianRetention: group.medianRetention,
          averageEngagement: group.avgEngagement,
          lift: group.lift,
          sampleSize: group.n,
          lowSample: group.lowSample,
        })),

        platformPatterns: platforms.map((group) => ({
          group: group.key,
          medianViews: group.medianViews,
          medianRetention: group.medianRetention,
          averageEngagement: group.avgEngagement,
          lift: group.lift,
          sampleSize: group.n,
          lowSample: group.lowSample,
        })),
      });

      const output = [
        result.helped
          ? `WHAT YOUR DATA SUGGESTS\n\n${result.helped}`
          : "",
        result.hurt
          ? `LIMITATIONS AND UNCERTAINTIES\n\n${result.hurt}`
          : "",
        result.next
          ? `YOUR NEXT VIDEO BLUEPRINT\n\n${result.next}`
          : "",
      ]
        .filter(Boolean)
        .join("\n\n");

      if (!output.trim()) {
        throw new Error("The AI returned an empty blueprint.");
      }

      setInterpretation(output);
      toast.success("Your video blueprint is ready.");
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Unable to generate your video blueprint.";

      setAiError(message);

      toast.error("Blueprint generation failed", {
        description: message,
      });
    } finally {
      setLoading(false);
    }
  }

  const header = (
    <PageHeader
      title="Next Video Blueprint"
      description="Turn lessons from your previous videos into a practical plan for your next upload."
      actions={
        <Button
          onClick={handleGenerateBlueprint}
          disabled={!items.length || loading}
          title="Generate a video blueprint using your historical content"
        >
          {loading ? (
            <Loader2 className="animate-spin" />
          ) : (
            <Sparkles />
          )}
          {loading ? "Creating Blueprint..." : "Generate Blueprint"}
        </Button>
      }
    />
  );

  if (!items.length) {
    return (
      <>
        {header}
        <EmptyContentState />
      </>
    );
  }

  return (
    <>
      {header}

      <div className="flex w-full flex-col gap-4">

        {/* Statistics */}
        <div className="grid gap-3 sm:grid-cols-3">
          <MetricCard
            icon={Video}
            label="Historical videos"
            value={items.length.toLocaleString()}
            description="Your existing content"
          />

          <MetricCard
            icon={Target}
            label="Topics analysed"
            value={topics.length.toLocaleString()}
            description="Distinct topic groups"
          />

          <MetricCard
            icon={Lightbulb}
            label="Minimum sample"
            value={`${MIN_SAMPLE} videos`}
            description="For stronger evidence"
          />
        </div>

        {/* Blueprint methodology */}
        <Panel title="How your blueprint is created">
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              ContentLens studies your historical videos to identify useful
              patterns before suggesting your next video.
            </p>

            <div className="flex flex-wrap gap-2">
              <Badge variant="outline">Historical performance</Badge>
              <Badge variant="outline">Topics</Badge>
              <Badge variant="outline">Video duration</Badge>
              <Badge variant="outline">Retention</Badge>
              <Badge variant="outline">Engagement</Badge>
            </div>

            <p className="text-xs text-muted-foreground">
              Suggestions are based on available evidence. Small samples
              are treated as uncertain, not proven winners.
            </p>
          </div>
        </Panel>

        {/* AI Blueprint result */}
        <Panel title="Your next video blueprint">
          {loading ? (
            <div className="flex items-center gap-3 py-6 text-sm text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin" />
              ContentLens is analysing your previous videos and creating
              your blueprint...
            </div>
          ) : aiError ? (
            <div
              role="alert"
              className="whitespace-pre-wrap break-words text-sm leading-relaxed text-destructive"
            >
              {aiError}
            </div>
          ) : interpretation ? (
            <div className="whitespace-pre-wrap break-words text-sm leading-7">
              {interpretation}
            </div>
          ) : (
            <div className="space-y-3 py-2">
              <div className="flex items-center gap-2">
                <Clapperboard className="h-5 w-5 text-primary" />
                <h3 className="font-medium">
                  Your next video starts here
                </h3>
              </div>

              <p className="text-sm text-muted-foreground">
                Your blueprint hasn't been generated yet.
              </p>

              <p className="text-sm text-muted-foreground">
                Click Generate Blueprint to receive a video concept,
                suggested title, opening hook, content structure,
                recommended duration and success measurements.
              </p>

              <p className="text-xs text-muted-foreground">
                Your historical videos are used as evidence. ContentLens
                will clearly explain when there isn't enough data to make
                a reliable recommendation.
              </p>
            </div>
          )}
        </Panel>

        {/* Historical analytics */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <ChartNoAxesCombined className="h-5 w-5 text-primary" />
            <h3 className="font-semibold">
              Historical performance insights
            </h3>
          </div>

          <GroupTable
            title="Historical performance by topic"
            groups={topics}
          />

          <GroupTable
            title="Historical performance by duration"
            groups={durations}
          />

          <GroupTable
            title="Historical performance by platform"
            groups={platforms}
          />
        </div>
      </div>
    </>
  );
}

function MetricCard({
  icon: Icon,
  label,
  value,
  description,
}: {
  icon: typeof Video;
  label: string;
  value: string;
  description: string;
}) {
  return (
    <div className="rounded-xl border bg-card p-4">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Icon className="h-4 w-4" />
        {label}
      </div>

      <p className="mt-2 text-2xl font-semibold tabular-nums">
        {value}
      </p>

      <p className="mt-1 text-xs text-muted-foreground">
        {description}
      </p>
    </div>
  );
}

function GroupTable({
  title,
  groups,
}: {
  title: string;
  groups: Group[];
}) {
  return (
    <Panel title={title} bodyClassName="p-0">
      {!groups.length ? (
        <InsufficientData>
          No data for this dimension.
        </InsufficientData>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-xs text-muted-foreground">
                <th className="px-4 py-2 font-medium">Group</th>
                <th className="px-4 py-2 text-right font-medium">
                  Median views
                </th>
                <th className="px-4 py-2 text-right font-medium">
                  Retention
                </th>
                <th className="px-4 py-2 text-right font-medium">
                  Engage.
                </th>
                <th className="px-4 py-2 text-right font-medium">
                  Lift
                </th>
                <th className="px-4 py-2 text-right font-medium">n</th>
              </tr>
            </thead>

            <tbody>
              {groups.map((group) => (
                <tr
                  key={group.key}
                  className="border-b last:border-0"
                >
                  <td className="px-4 py-2.5">
                    {group.key}

                    {group.lowSample && (
                      <Badge
                        variant="outline"
                        className="ml-1 text-[10px] text-muted-foreground"
                      >
                        low sample
                      </Badge>
                    )}
                  </td>

                  <td className="px-4 py-2.5 text-right tabular">
                    {fmt(group.medianViews)}
                  </td>

                  <td className="px-4 py-2.5 text-right tabular">
                    {pct(group.medianRetention)}
                  </td>

                  <td className="px-4 py-2.5 text-right tabular">
                    {pct(group.avgEngagement, 1)}
                  </td>

                  <td
                    className={`px-4 py-2.5 text-right tabular ${
                      group.lift !== null && group.lift >= 1
                        ? "text-success"
                        : "text-muted-foreground"
                    }`}
                  >
                    {group.lift === null
                      ? "—"
                      : `${group.lift.toFixed(1)}×`}
                  </td>

                  <td className="px-4 py-2.5 text-right font-mono text-xs text-muted-foreground">
                    {group.n}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}