import { motion } from "framer-motion";
import { X, Heart, ArrowLeft, ArrowRight } from "lucide-react";
import { Button } from "./ui/button";

interface OnboardingOverlayProps {
  onDismiss: () => void;
}

export function OnboardingOverlay({ onDismiss }: OnboardingOverlayProps) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-6"
      data-testid="overlay-onboarding"
    >
      <motion.div
        initial={{ scale: 0.9, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        className="bg-card rounded-3xl p-8 max-w-md w-full text-center shadow-2xl"
      >
        <h2 className="text-3xl font-bold mb-6" data-testid="text-onboarding-title">
          How to Swipe
        </h2>

        <div className="space-y-6 mb-8">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center flex-shrink-0">
              <ArrowLeft className="w-8 h-8 text-destructive" />
            </div>
            <div className="text-left">
              <p className="font-semibold">Swipe Left</p>
              <p className="text-sm text-muted-foreground">Skip this song</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
              <ArrowRight className="w-8 h-8 text-primary" />
            </div>
            <div className="text-left">
              <p className="font-semibold">Swipe Right</p>
              <p className="text-sm text-muted-foreground">Add to your playlist</p>
            </div>
          </div>

          <div className="pt-4 border-t border-border">
            <p className="text-sm text-muted-foreground">
              Or use the buttons below the card
            </p>
            <div className="flex items-center justify-center gap-6 mt-4">
              <div className="flex flex-col items-center gap-2">
                <div className="w-12 h-12 rounded-full border-2 border-destructive text-destructive flex items-center justify-center">
                  <X className="w-6 h-6" />
                </div>
                <span className="text-xs">Skip</span>
              </div>
              <div className="flex flex-col items-center gap-2">
                <div className="w-12 h-12 rounded-full bg-primary text-primary-foreground flex items-center justify-center">
                  <Heart className="w-6 h-6" fill="currentColor" />
                </div>
                <span className="text-xs">Add</span>
              </div>
            </div>
          </div>
        </div>

        <Button
          onClick={onDismiss}
          className="w-full hover-elevate active-elevate-2"
          data-testid="button-dismiss-onboarding"
        >
          Got It!
        </Button>
      </motion.div>
    </motion.div>
  );
}
