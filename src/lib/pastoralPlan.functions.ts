import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const inputSchema = z.object({
  pupilName: z.string().max(120),
  yearForm: z.string().max(60),
  concern: z.string().min(3).max(3000),
  focusAreas: z.array(z.string().max(60)).max(6),
  stats: z.object({ positive: z.number(), negative: z.number() }),
  recentEvents: z.array(z.string().max(300)).max(40),
  notes: z.array(z.string().max(600)).max(15),
});

export type SupportPlanDraft = {
  executiveSummary: string;
  classroomStrategies: string;
  smartTargets: string;
  homeSchoolAgreement: string;
  reviewInterval: string;
};

const keys = ["executiveSummary", "classroomStrategies", "smartTargets", "homeSchoolAgreement", "reviewInterval"] as const;

export const draftSupportPlan = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => inputSchema.parse(d))
  .handler(async ({ data }): Promise<{ plan: SupportPlanDraft | null; error: string | null }> => {
    const { streamResponse, GatewayError } = await import("@lovable.dev/ai-gateway");
    const prompt = [
      `Pupil: ${data.pupilName} (${data.yearForm})`,
      `Points this period: +${data.stats.positive} positive / -${data.stats.negative} negative`,
      `Primary concern from staff: ${data.concern}`,
      `Focus areas requested: ${data.focusAreas.join(", ") || "general"}`,
      `Recent behaviour log:\n${data.recentEvents.join("\n") || "none"}`,
      `Existing pastoral notes:\n${data.notes.join("\n") || "none"}`,
    ].join("\n\n");
    try {
      const stream = await streamResponse({
        model: "openai/gpt-6-astra",
        instructions:
          "You are an experienced UK secondary school pastoral lead. Draft a concise, supportive, practical pupil support plan for staff review. Use plain British English, bullet points with '- ' inside sections, no diagnosis, no blame. SMART targets must be specific and measurable. reviewInterval is a short phrase like '4 weeks' with one-line reason.",
        input: [{ role: "user", content: prompt }],
        text: {
          format: {
            type: "json_schema",
            name: "support_plan",
            strict: true,
            schema: {
              type: "object",
              additionalProperties: false,
              required: [...keys],
              properties: Object.fromEntries(keys.map((k) => [k, { type: "string" }])),
            },
          },
        },
      });
      let text = "";
      for await (const event of stream) {
        if (event.type === "response.output_text.delta") text += event.delta;
      }
      const parsed = JSON.parse(text) as Record<string, unknown>;
      const plan = Object.fromEntries(keys.map((k) => [k, String(parsed[k] ?? "")])) as SupportPlanDraft;
      return { plan, error: null };
    } catch (error) {
      console.error("Support plan draft failed", error);
      if (error instanceof GatewayError && error.httpStatus === 402) return { plan: null, error: "AI credits have run out for this workspace." };
      if (error instanceof GatewayError && error.httpStatus === 429) return { plan: null, error: "Too many requests right now, please try again in a minute." };
      return { plan: null, error: "The draft could not be generated. Please try again." };
    }
  });
