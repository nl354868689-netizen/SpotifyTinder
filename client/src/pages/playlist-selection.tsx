import { useQuery } from "@tanstack/react-query";
import { SpotifyPlaylist } from "@shared/schema";
import { PlaylistGrid } from "@/components/PlaylistGrid";
import { PlaylistGridSkeleton } from "@/components/LoadingSkeleton";
import { Music, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

interface PlaylistSelectionProps {
  onSelectPlaylist: (playlist: SpotifyPlaylist) => void;
}

export default function PlaylistSelection({ onSelectPlaylist }: PlaylistSelectionProps) {
  const { data, isLoading, error, refetch } = useQuery<{ playlists: SpotifyPlaylist[] }>({
    queryKey: ["/api/playlists"],
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <header className="h-16 flex items-center justify-center border-b border-border px-4">
          <h1 className="text-xl font-bold" data-testid="text-header-title">
            Select a Playlist
          </h1>
        </header>
        <PlaylistGridSkeleton />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-6">
        <div className="text-center max-w-md" data-testid="container-error">
          <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="w-8 h-8 text-destructive" />
          </div>
          <h2 className="text-2xl font-bold mb-3">Connection Error</h2>
          <p className="text-muted-foreground mb-6">
            Unable to load your Spotify playlists. Please check your connection and try again.
          </p>
          <Button onClick={() => refetch()} className="hover-elevate active-elevate-2" data-testid="button-retry">
            Retry
          </Button>
        </div>
      </div>
    );
  }

  if (!data?.playlists || data.playlists.length === 0) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-6">
        <div className="text-center max-w-md">
          <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
            <Music className="w-8 h-8 text-primary" />
          </div>
          <h2 className="text-2xl font-bold mb-3">No Playlists Found</h2>
          <p className="text-muted-foreground mb-6">
            Create a playlist in Spotify first, then come back to discover new music!
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="h-16 flex items-center justify-center border-b border-border px-4 sticky top-0 bg-background/95 backdrop-blur-sm z-10">
        <div className="flex items-center gap-3">
          <Music className="w-6 h-6 text-primary" />
          <h1 className="text-xl font-bold" data-testid="text-header-title">
            Choose Your Playlist
          </h1>
        </div>
      </header>

      <div className="py-4">
        <p className="text-center text-muted-foreground mb-6 px-4">
          Select a playlist to discover similar songs
        </p>
        <PlaylistGrid playlists={data.playlists} onSelectPlaylist={onSelectPlaylist} />
      </div>
    </div>
  );
}
