import { Progress } from "./ui/progress";

interface ProgressBarProps {
  current: number;
  total?: number;
}

export function ProgressBar({ current, total = 20 }: ProgressBarProps) {
  const percentage = Math.min((current / total) * 100, 100);

  return (
    <div className="w-full px-4 py-2 bg-card/50 backdrop-blur-sm" data-testid="container-progress">
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-medium text-foreground" data-testid="text-progress-count">
          {current} {current === 1 ? "song" : "songs"} added
        </span>
        {total && (
          <span className="text-xs text-muted-foreground">
            Goal: {total}
          </span>
        )}
      </div>
      <Progress value={percentage} className="h-2" />
    </div>
  );
}
