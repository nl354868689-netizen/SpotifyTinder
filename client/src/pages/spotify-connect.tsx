import { useQuery } from "@tanstack/react-query";
import { Music, AlertCircle, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export default function SpotifyConnect() {
  const { data, isLoading, error, refetch } = useQuery<{ connected: boolean; user?: { name: string; id: string }; error?: string }>({
    queryKey: ["/api/auth/status"],
    retry: 1,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-spotify-black via-background to-spotify-black flex items-center justify-center px-6">
        <div className="text-center max-w-md">
          <Skeleton className="w-24 h-24 rounded-full mx-auto mb-6" />
          <Skeleton className="h-8 w-64 mx-auto mb-4" />
          <Skeleton className="h-4 w-48 mx-auto" />
        </div>
      </div>
    );
  }

  if (error || !data?.connected) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-spotify-black via-background to-spotify-black flex items-center justify-center px-6">
        <div className="text-center max-w-md">
          <div className="w-24 h-24 rounded-full bg-destructive/10 flex items-center justify-center mx-auto mb-6">
            <AlertCircle className="w-12 h-12 text-destructive" />
          </div>
          <h1 className="text-3xl font-bold mb-4" data-testid="text-error-title">
            Spotify Connection Required
          </h1>
          <p className="text-muted-foreground mb-8">
            {data?.error || "Unable to connect to Spotify. Please ensure the Spotify integration is properly configured in your Replit project."}
          </p>
          <Button
            onClick={() => refetch()}
            className="hover-elevate active-elevate-2"
            data-testid="button-retry-connection"
          >
            Retry Connection
          </Button>
          <p className="text-sm text-muted-foreground mt-6">
            Need help? Check the Replit Secrets tab and ensure Spotify is connected.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-spotify-black via-background to-spotify-black flex items-center justify-center px-6">
      <div className="text-center max-w-md">
        <div className="w-24 h-24 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-6">
          <CheckCircle className="w-12 h-12 text-primary" />
        </div>
        <h1 className="text-3xl font-bold mb-4">
          Connected to Spotify
        </h1>
        <p className="text-lg text-muted-foreground mb-2">
          Welcome, {data.user?.name || 'Music Lover'}!
        </p>
        <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground mb-8">
          <Music className="w-4 h-4 text-primary" />
          <span>Ready to discover new music</span>
        </div>
      </div>
    </div>
  );
}
