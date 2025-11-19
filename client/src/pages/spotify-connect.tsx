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

  const handleConnect = async () => {
    try {
      const response = await fetch('/api/auth/login');
      const { authUrl } = await response.json();
      window.location.href = authUrl;
    } catch (err) {
      console.error('Failed to get auth URL:', err);
    }
  };

  if (error || !data?.connected) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-spotify-black via-background to-spotify-black flex items-center justify-center px-6">
        <div className="text-center max-w-md">
          <div className="w-24 h-24 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-6">
            <Music className="w-12 h-12 text-primary" />
          </div>
          <h1 className="text-3xl font-bold mb-4" data-testid="text-error-title">
            Connect to Spotify
          </h1>
          <p className="text-muted-foreground mb-8">
            Sign in with your Spotify account to start discovering new music for your playlists.
          </p>
          <Button
            onClick={handleConnect}
            className="bg-primary hover-elevate active-elevate-2 text-primary-foreground"
            data-testid="button-connect-spotify"
          >
            Connect with Spotify
          </Button>
          {data?.error && (
            <p className="text-sm text-destructive mt-6">
              {data.error}
            </p>
          )}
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
