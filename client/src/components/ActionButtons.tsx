import { X, Heart } from "lucide-react";
import { Button } from "./ui/button";

interface ActionButtonsProps {
  onSkip: () => void;
  onLike: () => void;
  disabled?: boolean;
}

export function ActionButtons({ onSkip, onLike, disabled }: ActionButtonsProps) {
  return (
    <div className="flex items-center justify-center gap-8 py-6">
      <div className="flex items-center justify-center" style={{ width: '64px', height: '64px' }}>
        <Button
          size="icon"
          variant="destructive"
          onClick={onSkip}
          disabled={disabled}
          className="rounded-full"
          data-testid="button-skip"
        >
          <X className="w-8 h-8" />
        </Button>
      </div>

      <div className="flex items-center justify-center" style={{ width: '64px', height: '64px' }}>
        <Button
          size="icon"
          onClick={onLike}
          disabled={disabled}
          className="rounded-full"
          data-testid="button-like"
        >
          <Heart className="w-8 h-8" fill="currentColor" />
        </Button>
      </div>
    </div>
  );
}
