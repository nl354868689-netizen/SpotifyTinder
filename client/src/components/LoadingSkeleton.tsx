import { Skeleton } from "./ui/skeleton";

export function PlaylistGridSkeleton() {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 p-4">
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="space-y-3">
          <Skeleton className="aspect-square rounded-md" />
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-3 w-1/2" />
        </div>
      ))}
    </div>
  );
}

export function SwipeCardSkeleton() {
  return (
    <div className="flex items-center justify-center h-screen px-4">
      <div className="w-full max-w-[85vw] h-[70vh] rounded-3xl overflow-hidden">
        <Skeleton className="w-full h-full" />
      </div>
    </div>
  );
}
