export interface YouTubeVerificationResult {
  valid: boolean;
  videoId: string | null;
  watchUrl: string | null;
  embedUrl: string | null;
  thumbnailUrl: string | null;
  title?: string;
  channelName?: string;
  duration?: string;
  embeddable: boolean;
  verificationMethod: "youtube_data_api" | "oembed" | "format_only";
  error?: string;
}

const YOUTUBE_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;

/**
 * Extracts a valid 11-character YouTube video ID from a URL or raw ID.
 */
export function extractYouTubeVideoId(input: string): string | null {
  const trimmed = input.trim();
  if (YOUTUBE_ID_REGEX.test(trimmed)) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace(/^www\./, "").toLowerCase();

    if (host === "youtu.be") {
      const candidate = parsed.pathname.split("/").filter(Boolean)[0] || "";
      return YOUTUBE_ID_REGEX.test(candidate) ? candidate : null;
    }

    if (host === "youtube.com" || host === "m.youtube.com" || host === "youtube-nocookie.com") {
      const vParam = parsed.searchParams.get("v");
      if (vParam && YOUTUBE_ID_REGEX.test(vParam)) return vParam;

      const segments = parsed.pathname.split("/").filter(Boolean);
      if ((segments[0] === "embed" || segments[0] === "shorts" || segments[0] === "live") && segments[1]) {
        return YOUTUBE_ID_REGEX.test(segments[1]) ? segments[1] : null;
      }
    }
  } catch {
    return null;
  }

  return null;
}

function parseIso8601Duration(iso: string): string | undefined {
  const match = iso.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/);
  if (!match) return undefined;
  const h = Number(match[1] || 0);
  const m = Number(match[2] || 0);
  const s = Number(match[3] || 0);
  const pad = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

/**
 * Verifies a YouTube video's existence, metadata, and embedding permission on the backend.
 * Uses YouTube Data API v3 when YOUTUBE_API_KEY is configured, otherwise falls back to
 * YouTube's official oEmbed endpoint without exposing any secrets to the frontend.
 */
export async function verifyYouTubeVideo(input: string): Promise<YouTubeVerificationResult> {
  const videoId = extractYouTubeVideoId(input);
  if (!videoId) {
    return {
      valid: false,
      videoId: null,
      watchUrl: null,
      embedUrl: null,
      thumbnailUrl: null,
      embeddable: false,
      verificationMethod: "format_only",
      error: "Invalid YouTube URL or 11-character video ID.",
    };
  }

  const watchUrl = `https://www.youtube.com/watch?v=${videoId}`;
  const embedUrl = `https://www.youtube-nocookie.com/embed/${videoId}`;
  const thumbnailUrl = `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;

  const apiKey = process.env.YOUTUBE_API_KEY?.trim();

  // 1. Prefer YouTube Data API v3 when configured on the backend
  if (apiKey) {
    try {
      const apiUrl = `https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails,status&id=${encodeURIComponent(videoId)}&key=${encodeURIComponent(apiKey)}`;
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 6000);
      const res = await fetch(apiUrl, { signal: controller.signal });
      clearTimeout(timeout);

      if (res.ok) {
        const json = (await res.json()) as {
          items?: Array<{
            snippet?: { title?: string; channelTitle?: string };
            contentDetails?: { duration?: string };
            status?: { embeddable?: boolean; privacyStatus?: string };
          }>;
        };
        const item = json.items?.[0];
        if (!item || item.status?.privacyStatus === "private") {
          return {
            valid: false,
            videoId,
            watchUrl,
            embedUrl,
            thumbnailUrl,
            embeddable: false,
            verificationMethod: "youtube_data_api",
            error: "Video is unavailable or private on YouTube.",
          };
        }

        return {
          valid: true,
          videoId,
          watchUrl,
          embedUrl,
          thumbnailUrl,
          title: item.snippet?.title,
          channelName: item.snippet?.channelTitle,
          duration: item.contentDetails?.duration
            ? parseIso8601Duration(item.contentDetails.duration)
            : undefined,
          embeddable: item.status?.embeddable !== false,
          verificationMethod: "youtube_data_api",
        };
      }
    } catch {
      // Fall through to oEmbed check
    }
  }

  // 2. Fallback: YouTube official oEmbed verification (no API key required)
  try {
    const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(watchUrl)}&format=json`;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6000);
    const res = await fetch(oembedUrl, { signal: controller.signal });
    clearTimeout(timeout);

    if (res.status === 401 || res.status === 403) {
      // Video exists but embedding is disabled by owner
      return {
        valid: true,
        videoId,
        watchUrl,
        embedUrl,
        thumbnailUrl,
        embeddable: false,
        verificationMethod: "oembed",
      };
    }

    if (!res.ok) {
      return {
        valid: false,
        videoId,
        watchUrl,
        embedUrl,
        thumbnailUrl,
        embeddable: false,
        verificationMethod: "oembed",
        error: "Video could not be found on YouTube.",
      };
    }

    const data = (await res.json()) as { title?: string; author_name?: string; thumbnail_url?: string };
    return {
      valid: true,
      videoId,
      watchUrl,
      embedUrl,
      thumbnailUrl: data.thumbnail_url || thumbnailUrl,
      title: data.title,
      channelName: data.author_name,
      embeddable: true,
      verificationMethod: "oembed",
    };
  } catch {
    return {
      valid: true,
      videoId,
      watchUrl,
      embedUrl,
      thumbnailUrl,
      embeddable: true,
      verificationMethod: "format_only",
    };
  }
}
