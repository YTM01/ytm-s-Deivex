import { Skeleton } from "@/components/ui/skeleton";

export function TodayBriefSkeleton() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 py-4 sm:px-6 lg:py-6">
      <div className="flex min-h-32 flex-col justify-between rounded-lg border border-border/70 bg-card/70 p-4 sm:min-h-36 sm:p-5">
        <div className="space-y-3">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-8 w-52" />
          <Skeleton className="h-4 w-full max-w-md" />
        </div>
        <Skeleton className="h-10 w-full sm:w-40" />
      </div>

      {Array.from({ length: 5 }).map((_, index) => (
        <div
          key={index}
          className="min-h-56 rounded-lg border border-border/70 bg-card/70 p-4 sm:min-h-52 sm:p-5"
        >
          <div className="flex items-start justify-between gap-4">
            <Skeleton className="size-10 rounded-lg" />
            <Skeleton className="h-6 w-16" />
          </div>
          <div className="mt-4 space-y-3">
            <Skeleton className="h-6 w-11/12" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-4/5" />
          </div>
          <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3">
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
            <Skeleton className="hidden h-11 w-full sm:block" />
          </div>
        </div>
      ))}
    </div>
  );
}
