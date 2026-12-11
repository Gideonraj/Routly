import { Skeleton } from "@/components/ui/skeleton";

export const LoadingSkeleton = () => {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading dashboard">
      {/* Welcome Banner Skeleton */}
      <div className="rounded-2xl border border-brand-border bg-white p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2.5">
            <Skeleton className="h-7 w-64 rounded-lg bg-slate-200/70" />
            <Skeleton className="h-4 w-80 max-w-full rounded-md bg-slate-100" />
          </div>
          <Skeleton className="h-10 w-40 rounded-lg bg-slate-200/70" />
        </div>
      </div>

      {/* 4 KPI Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="rounded-2xl border border-brand-border bg-white p-5">
            <div className="flex items-center justify-between">
              <Skeleton className="h-4 w-28 rounded bg-slate-100" />
              <Skeleton className="h-9 w-9 rounded-xl bg-slate-100" />
            </div>
            <Skeleton className="mt-4 h-8 w-20 rounded-md bg-slate-200/70" />
            <Skeleton className="mt-2 h-3.5 w-36 rounded bg-slate-100" />
            <Skeleton className="mt-4 h-1.5 w-full rounded-full bg-slate-100" />
          </div>
        ))}
      </div>

      {/* Learning Progress + Weekly Activity */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="rounded-2xl border border-brand-border bg-white p-6 xl:col-span-5">
          <Skeleton className="h-5 w-40 rounded bg-slate-200/70" />
          <Skeleton className="mt-4 h-6 w-56 rounded bg-slate-100" />
          <Skeleton className="mt-4 h-2.5 w-full rounded-full bg-slate-100" />
          <Skeleton className="mt-5 h-20 w-full rounded-xl bg-slate-100" />
          <Skeleton className="mt-5 h-10 w-36 rounded-lg bg-slate-200/70" />
        </div>
        <div className="rounded-2xl border border-brand-border bg-white p-6 xl:col-span-7">
          <Skeleton className="h-5 w-48 rounded bg-slate-200/70" />
          <Skeleton className="mt-4 h-56 w-full rounded-xl bg-slate-100" />
        </div>
      </div>

      {/* Recommendations + Upcoming Tasks */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="rounded-2xl border border-brand-border bg-white p-6 xl:col-span-7">
          <Skeleton className="h-5 w-48 rounded bg-slate-200/70" />
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-44 rounded-xl bg-slate-100" />
            ))}
          </div>
        </div>
        <div className="rounded-2xl border border-brand-border bg-white p-6 xl:col-span-5">
          <Skeleton className="h-5 w-36 rounded bg-slate-200/70" />
          <div className="mt-4 space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-14 w-full rounded-xl bg-slate-100" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoadingSkeleton;
