import { z } from "zod";
import type { RecommendationEngineResult } from "./recommendationEngine.js";

const GROQ_EXPLANATION_TIMEOUT_MS = 12_000;

const aiEnhancementSchema = z.object({
  overview: z.string().trim().min(20).max(600),
  strengths: z.array(z.string().trim().min(5).max(200)).min(2).max(4),
  comparisonNote: z.string().trim().min(15).max(450),
  careerExplanations: z
    .array(
      z.object({
        slug: z.string().trim().min(1),
        whyItMatches: z.string().trim().min(15).max(320),
        nextStep: z.string().trim().min(10).max(240),
      }),
    )
    .min(1)
    .max(5),
});

export type AiEnhancementOutput = z.infer<typeof aiEnhancementSchema>;

const SYSTEM_PROMPT = [
  "You are a career guidance specialist for Routly.",
  "You will receive deterministic career assessment results for a student.",
  "Your job is ONLY to write clear, encouraging, grounded explanations and practical next steps.",
  "STRICT RULES:",
  "- Never invent salaries, placement rates, or job guarantees.",
  "- Never change or contradict the provided match scores or rankings.",
  "- Return ONLY valid JSON matching the exact requested schema with no markdown code fences.",
].join(" ");

function extractJsonObject(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) {
    return fenced[1].trim();
  }
  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

export async function enhanceRecommendationsWithGroq(
  engineResult: RecommendationEngineResult,
): Promise<RecommendationEngineResult> {
  const apiKey = process.env.GROQ_API_KEY?.trim();
  const model = process.env.GROQ_MODEL?.trim() || "openai/gpt-oss-120b";

  if (!apiKey || process.env.DISABLE_AI_EXPLANATIONS === "true") {
    return engineResult;
  }

  const promptPayload = {
    strongestDimensions: engineResult.summaryData.strongestDimensions,
    existingSkills: engineResult.summaryData.existingSkills.slice(0, 10),
    preferredDomains: engineResult.summaryData.preferredDomains,
    studyPace: engineResult.summaryData.studyPace,
    goalNote: engineResult.summaryData.goalNote || undefined,
    topFiveCareers: engineResult.topFive.map((c) => ({
      slug: c.slug,
      title: c.title,
      domain: c.domain,
      matchScore: c.matchScore,
      interestScore: c.interestScore,
      skillReadinessScore: c.skillReadinessScore,
      matchedSkills: c.skillHighlights.matchedSkills,
      skillsToDevelop: c.skillHighlights.skillsToDevelop,
    })),
    requiredOutputFormat: {
      overview: "2-3 sentence summary of the student's career profile",
      strengths: ["strength 1", "strength 2", "strength 3"],
      comparisonNote: "1-2 sentences explaining how the top 2-3 recommended careers differ",
      careerExplanations: [
        {
          slug: "exact slug from topFiveCareers",
          whyItMatches: "1-2 sentences explaining why this career fits",
          nextStep: "1 concrete practical learning step",
        },
      ],
    },
  };

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), GROQ_EXPLANATION_TIMEOUT_MS);

  try {
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: JSON.stringify(promptPayload) },
        ],
        temperature: 0.4,
        max_tokens: 1000,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      console.warn(`Groq explanation enhancement skipped (status ${response.status}). Using deterministic fallback.`);
      return engineResult;
    }

    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const rawContent = data.choices?.[0]?.message?.content;
    if (!rawContent) {
      return engineResult;
    }

    const parsedJson = JSON.parse(extractJsonObject(rawContent)) as unknown;
    const validated = aiEnhancementSchema.safeParse(parsedJson);

    if (!validated.success) {
      console.warn("Groq explanation output failed Zod validation. Using deterministic fallback.");
      return engineResult;
    }

    const enhancement = validated.data;
    const explanationMap = new Map(
      enhancement.careerExplanations.map((item) => [item.slug, item]),
    );

    // Merge AI explanations WITHOUT ever altering deterministic matchScore, interestScore, skillReadinessScore, or rank
    const updatedAll = engineResult.allRanked.map((rec) => {
      const aiItem = explanationMap.get(rec.slug);
      if (!aiItem) return rec;
      return {
        ...rec,
        reasons: [aiItem.whyItMatches, ...rec.reasons],
        nextSteps: [aiItem.nextStep, ...rec.nextSteps],
      };
    });

    return {
      allRanked: updatedAll,
      topFive: updatedAll.slice(0, 5),
      summaryData: {
        ...engineResult.summaryData,
        aiEnhanced: true,
        aiOverview: enhancement.overview,
        aiStrengths: enhancement.strengths,
        careerComparisonNote: enhancement.comparisonNote,
      },
    };
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      console.warn("Groq explanation enhancement timed out. Using deterministic fallback.");
    } else {
      console.warn("Groq explanation enhancement failed. Using deterministic fallback.");
    }
    return engineResult;
  } finally {
    clearTimeout(timeoutId);
  }
}
