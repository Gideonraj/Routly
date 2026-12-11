import "dotenv/config";
import { prisma, disconnectDatabase } from "../src/lib/prisma.js";

type CheckOutcome =
  | "HTTP_CHECKED"
  | "VERIFICATION_INCONCLUSIVE"
  | "UNAVAILABLE"
  | "FORMAT_INVALID";

interface ResourceCheckResult {
  slug: string;
  title: string;
  url: string;
  dbVerificationStatus: string;
  outcome: CheckOutcome;
  httpStatus: number | null;
  finalUrl: string | null;
  note: string;
}

const REQUEST_TIMEOUT_MS = 8_000;
const DELAY_BETWEEN_REQUESTS_MS = 250;
const USER_AGENT = "Routly-ResourceVerifier/1.0 (+https://routly.local)";

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function probeUrl(url: string, method: "HEAD" | "GET"): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(url, {
      method,
      redirect: "follow",
      headers: {
        "User-Agent": USER_AGENT,
        Accept: "text/html,application/xhtml+xml,*/*;q=0.8",
        ...(method === "GET" ? { Range: "bytes=0-1024" } : {}),
      },
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

async function checkSingleResource(resource: {
  slug: string;
  title: string;
  url: string;
  verificationStatus: string;
}): Promise<ResourceCheckResult> {
  let parsed: URL;
  try {
    parsed = new URL(resource.url);
    if (parsed.protocol !== "https:") {
      return {
        slug: resource.slug,
        title: resource.title,
        url: resource.url,
        dbVerificationStatus: resource.verificationStatus,
        outcome: "FORMAT_INVALID",
        httpStatus: null,
        finalUrl: null,
        note: `Non-HTTPS protocol: ${parsed.protocol}`,
      };
    }
  } catch {
    return {
      slug: resource.slug,
      title: resource.title,
      url: resource.url,
      dbVerificationStatus: resource.verificationStatus,
      outcome: "FORMAT_INVALID",
      httpStatus: null,
      finalUrl: null,
      note: "Malformed URL",
    };
  }

  try {
    let response = await probeUrl(parsed.toString(), "HEAD");

    // Some documentation/SPA sites reject HEAD (405/404/403/400); confirm once with ranged GET
    if (
      response.status === 405 ||
      response.status === 404 ||
      response.status === 403 ||
      response.status === 400
    ) {
      response = await probeUrl(parsed.toString(), "GET");
    }

    const finalUrl = response.url || parsed.toString();
    if (!finalUrl.startsWith("https://")) {
      return {
        slug: resource.slug,
        title: resource.title,
        url: resource.url,
        dbVerificationStatus: resource.verificationStatus,
        outcome: "VERIFICATION_INCONCLUSIVE",
        httpStatus: response.status,
        finalUrl,
        note: "Redirected to non-HTTPS destination",
      };
    }

    if (response.status >= 200 && response.status < 400) {
      return {
        slug: resource.slug,
        title: resource.title,
        url: resource.url,
        dbVerificationStatus: resource.verificationStatus,
        outcome: "HTTP_CHECKED",
        httpStatus: response.status,
        finalUrl,
        note: "Reachable over HTTPS",
      };
    }

    if (response.status === 403 || response.status === 429) {
      return {
        slug: resource.slug,
        title: resource.title,
        url: resource.url,
        dbVerificationStatus: resource.verificationStatus,
        outcome: "VERIFICATION_INCONCLUSIVE",
        httpStatus: response.status,
        finalUrl,
        note: "Host returned anti-bot or rate-limit status to automated probe",
      };
    }

    return {
      slug: resource.slug,
      title: resource.title,
      url: resource.url,
      dbVerificationStatus: resource.verificationStatus,
      outcome: "UNAVAILABLE",
      httpStatus: response.status,
      finalUrl,
      note: `HTTP status ${response.status}`,
    };
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === "AbortError";
    return {
      slug: resource.slug,
      title: resource.title,
      url: resource.url,
      dbVerificationStatus: resource.verificationStatus,
      outcome: isTimeout ? "VERIFICATION_INCONCLUSIVE" : "UNAVAILABLE",
      httpStatus: null,
      finalUrl: null,
      note: isTimeout
        ? `Timed out after ${REQUEST_TIMEOUT_MS}ms`
        : err instanceof Error
          ? err.message
          : "Network error",
    };
  }
}

async function main() {
  const resources = await prisma.learningResource.findMany({
    orderBy: { slug: "asc" },
    select: {
      slug: true,
      title: true,
      url: true,
      verificationStatus: true,
    },
  });

  console.log(`Checking ${resources.length} learning resources (read-only; no DB rows modified)...\n`);

  const results: ResourceCheckResult[] = [];
  for (const resource of resources) {
    const result = await checkSingleResource(resource);
    results.push(result);
    console.log(
      `[${result.outcome.padEnd(25)}] (${String(result.httpStatus ?? "---").padStart(3)}) ${result.slug} -> ${result.note}`,
    );
    await sleep(DELAY_BETWEEN_REQUESTS_MS);
  }

  const summary = {
    total: results.length,
    httpChecked: results.filter((r) => r.outcome === "HTTP_CHECKED").length,
    inconclusive: results.filter((r) => r.outcome === "VERIFICATION_INCONCLUSIVE").length,
    unavailable: results.filter((r) => r.outcome === "UNAVAILABLE").length,
    formatInvalid: results.filter((r) => r.outcome === "FORMAT_INVALID").length,
  };

  console.log("\n=== Verification Summary ===");
  console.log(JSON.stringify(summary, null, 2));
}

main()
  .catch((err) => {
    console.error("Resource verification failed:", err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDatabase();
  });
