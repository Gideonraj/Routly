import { useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  ExternalLink,
  Globe,
  Play,
  ShieldCheck,
  Tv,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import type { ModuleVideoResourceDto, WatchedVideoRecord } from "@/lib/moduleLearningApi";
import { cn } from "@/lib/utils";

interface YouTubeVideoPlayerProps {
  videos: ModuleVideoResourceDto[];
  watchedVideos: Record<string, WatchedVideoRecord>;
  onToggleWatched: (video: ModuleVideoResourceDto, completed: boolean) => Promise<void>;
  busyVideoId: string | null;
}

export const YouTubeVideoPlayer = ({
  videos,
  watchedVideos,
  onToggleWatched,
  busyVideoId,
}: YouTubeVideoPlayerProps) => {
  const [selectedId, setSelectedId] = useState<string>(videos[0]?.id || "");
  const [embedErrorIds, setEmbedErrorIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (videos.length > 0 && !videos.some((v) => v.id === selectedId)) {
      setSelectedId(videos[0].id);
    }
  }, [videos, selectedId]);

  if (videos.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-brand-border bg-brand-bg p-8 text-center">
        <Tv className="mx-auto h-7 w-7 text-brand-muted" aria-hidden="true" />
        <h3 className="mt-3 text-sm font-semibold text-brand-text">
          No verified video tutorials linked yet
        </h3>
        <p className="mt-1 text-xs text-brand-muted">
          Use the documentation and practice exercises below, or explore the Resource Library.
        </p>
      </div>
    );
  }

  const activeVideo = videos.find((v) => v.id === selectedId) || videos[0];
  const activeWatched = Boolean(watchedVideos[activeVideo.id]?.completed);
  const canEmbed = activeVideo.embeddable && !embedErrorIds.has(activeVideo.id);
  const isBusy = busyVideoId === activeVideo.id;

  return (
    <div className="space-y-4">
      {/* Embedded Player Frame (No Autoplay) */}
      <div className="overflow-hidden rounded-2xl border border-brand-border bg-white shadow-sm">
        <div className="relative aspect-video w-full bg-brand-charcoal">
          {canEmbed ? (
            <iframe
              key={activeVideo.youtubeVideoId}
              src={activeVideo.embedUrl}
              title={activeVideo.title}
              loading="lazy"
              allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
              onError={() =>
                setEmbedErrorIds((prev) => new Set(prev).add(activeVideo.id))
              }
              className="h-full w-full border-0"
            />
          ) : (
            <div className="relative flex h-full w-full flex-col items-center justify-center p-6 text-center text-white">
              <img
                src={activeVideo.thumbnailUrl}
                alt={activeVideo.title}
                className="absolute inset-0 h-full w-full object-cover opacity-25"
              />
              <div className="relative z-10 max-w-md space-y-3">
                <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-brand-primary text-brand-text">
                  <AlertCircle className="h-5 w-5" aria-hidden="true" />
                </div>
                <p className="text-sm font-semibold">
                  Embedded playback is unavailable for this video
                </p>
                <p className="text-xs text-zinc-300">
                  The video owner restricts embedded playback. You can watch it directly on YouTube.
                </p>
                <a
                  href={activeVideo.youtubeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-[8px] bg-brand-primary px-4 py-2 text-xs font-semibold text-brand-text hover:bg-brand-primary-hover"
                >
                  Open on YouTube
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
          )}
        </div>

        {/* Video Metadata & Controls */}
        <div className="p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                <span className="inline-flex items-center gap-1 rounded-full bg-brand-light px-2.5 py-0.5 font-semibold text-brand-text">
                  <ShieldCheck className="h-3 w-3 text-brand-success" aria-hidden="true" />
                  {activeVideo.verificationStatus === "VERIFIED" ? "Verified Tutorial" : "Curated"}
                </span>
                <span className="rounded-md border border-brand-border bg-brand-bg px-2 py-0.5 font-medium text-brand-text-secondary">
                  {activeVideo.difficulty}
                </span>
                {activeVideo.duration && (
                  <span className="inline-flex items-center gap-1 text-brand-muted">
                    <Clock className="h-3 w-3" aria-hidden="true" />
                    {activeVideo.duration}
                  </span>
                )}
                <span className="inline-flex items-center gap-1 text-brand-muted">
                  <Globe className="h-3 w-3" aria-hidden="true" />
                  {activeVideo.language}
                </span>
              </div>

              <h3 className="mt-2.5 text-base font-bold text-brand-text sm:text-lg">
                {activeVideo.title}
              </h3>
              <p className="mt-1 text-xs font-medium text-brand-primary">
                {activeVideo.channelName} &bull; {activeVideo.relevanceReason}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-brand-muted">
                {activeVideo.description}
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant={activeWatched ? "secondary" : "default"}
                disabled={isBusy}
                onClick={() => void onToggleWatched(activeVideo, !activeWatched)}
                className={cn(
                  "h-9 rounded-[8px] text-xs font-semibold",
                  activeWatched
                    ? "border border-emerald-200 bg-emerald-50 text-brand-success hover:bg-emerald-100"
                    : "bg-brand-primary text-brand-text hover:bg-brand-primary-hover",
                )}
              >
                <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                {activeWatched ? "Watched" : "Mark as Watched"}
              </Button>

              <a
                href={activeVideo.youtubeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-brand-border bg-white px-3 text-xs font-medium text-brand-text transition-colors hover:bg-brand-surface"
              >
                Open on YouTube
                <ExternalLink className="h-3.5 w-3.5 text-brand-muted" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Related Module Tutorials List */}
      {videos.length > 1 && (
        <div>
          <h4 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-brand-muted">
            Related Module Tutorials ({videos.length})
          </h4>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {videos.map((video) => {
              const isSelected = video.id === activeVideo.id;
              const isDone = Boolean(watchedVideos[video.id]?.completed);
              return (
                <button
                  key={video.id}
                  type="button"
                  onClick={() => setSelectedId(video.id)}
                  className={cn(
                    "flex items-start gap-3 rounded-xl border p-2.5 text-left transition-all",
                    isSelected
                      ? "border-brand-primary bg-brand-light/70 shadow-sm"
                      : "border-brand-border bg-white hover:border-brand-primary/50 hover:bg-brand-bg",
                  )}
                >
                  <div className="relative h-16 w-28 shrink-0 overflow-hidden rounded-lg bg-brand-charcoal">
                    <img
                      src={video.thumbnailUrl}
                      alt={video.title}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute inset-0 flex items-center justify-center bg-black/25">
                      <Play className="h-4 w-4 fill-white text-white" aria-hidden="true" />
                    </div>
                    {video.duration && (
                      <span className="absolute bottom-1 right-1 rounded bg-black/75 px-1 py-0.5 text-[10px] font-medium text-white">
                        {video.duration}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="line-clamp-2 text-xs font-semibold text-brand-text">
                      {video.title}
                    </div>
                    <div className="mt-1 truncate text-[11px] text-brand-muted">
                      {video.channelName}
                    </div>
                    {isDone && (
                      <span className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold text-brand-success">
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                        Watched
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default YouTubeVideoPlayer;
