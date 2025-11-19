import { SpotifyPlaylist } from "@shared/schema";
import { Music } from "lucide-react";
import { Card } from "./ui/card";

interface PlaylistGridProps {
  playlists: SpotifyPlaylist[];
  onSelectPlaylist: (playlist: SpotifyPlaylist) => void;
}

export function PlaylistGrid({ playlists, onSelectPlaylist }: PlaylistGridProps) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 p-4">
      {playlists.map((playlist) => {
        const coverImage = playlist.images?.[0]?.url || "";

        return (
          <Card
            key={playlist.id}
            onClick={() => onSelectPlaylist(playlist)}
            className="cursor-pointer hover-elevate active-elevate-2 transition-all overflow-hidden group"
            data-testid={`card-playlist-${playlist.id}`}
          >
            <div className="aspect-square relative overflow-hidden">
              {coverImage ? (
                <img
                  src={coverImage}
                  alt={playlist.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  data-testid="img-playlist-cover"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-primary/20 to-accent flex items-center justify-center">
                  <Music className="w-16 h-16 text-muted-foreground" />
                </div>
              )}
            </div>
            <div className="p-4">
              <h3 className="font-semibold text-sm line-clamp-2 mb-1" data-testid="text-playlist-name">
                {playlist.name}
              </h3>
              <p className="text-xs text-muted-foreground" data-testid="text-track-count">
                {playlist.tracks.total} {playlist.tracks.total === 1 ? "track" : "tracks"}
              </p>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
