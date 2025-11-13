import { Music } from "lucide-react";
import { Button } from "./ui/button";

interface EmptyStateProps {
  onReset?: () => void;
}

export function EmptyState({ onReset }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center h-[70vh] px-6 text-center" data-testid="container-empty-state">
      <div className="w-24 h-24 rounded-full bg-primary/10 flex items-center justify-center mb-6">
        <Music className="w-12 h-12 text-primary" />
      </div>
      <h2 className="text-2xl font-bold mb-3" data-testid="text-empty-title">
        No More Songs to Discover
      </h2>
      <p className="text-muted-foreground mb-6 max-w-md">
        You've swiped through all available recommendations. Start a new session or adjust your preferences.
      </p>
      {onReset && (
        <Button
          onClick={onReset}
          variant="outline"
          className="hover-elevate active-elevate-2"
          data-testid="button-reset"
        >
          Start Over
        </Button>
      )}
    </div>
  );
}
