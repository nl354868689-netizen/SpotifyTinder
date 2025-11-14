import { useState } from "react";
import { SpotifyTrack } from "@shared/schema";
import { ArrowLeft, Music, X, Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";

interface SwipeHistoryProps {
  likedTracks: SpotifyTrack[];
  rejectedTracks: SpotifyTrack[];
  onBack: () => void;
}

export default function SwipeHistory({ likedTracks, rejectedTracks, onBack }: SwipeHistoryProps) {
  const [activeTab, setActiveTab] = useState<string>("liked");

  const TrackItem = ({ track, icon }: { track: SpotifyTrack; icon: React.ReactNode }) => {
    const albumImage = track.album.images[2]?.url || track.album.images[0]?.url || "";
    const artistNames = track.artists.map((a) => a.name).join(", ");

    return (
      <div
        className="flex items-center gap-3 p-3 rounded-lg hover-elevate active-elevate-2 bg-card"
        data-testid={`track-item-${track.id}`}
      >
        <div className="w-12 h-12 rounded-md overflow-hidden flex-shrink-0 bg-muted">
          {albumImage ? (
            <img src={albumImage} alt={track.album.name} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <Music className="w-6 h-6 text-muted-foreground" />
            </div>
          )}
        </div>
        
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-sm truncate text-foreground" data-testid={`text-track-name-${track.id}`}>
            {track.name}
          </h3>
          <p className="text-xs text-muted-foreground truncate">{artistNames}</p>
          <p className="text-xs text-muted-foreground/70 truncate">{track.album.name}</p>
        </div>

        <div className="flex-shrink-0">
          {icon}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="h-16 flex items-center justify-between border-b border-border px-4 bg-background sticky top-0 z-10">
        <Button
          variant="ghost"
          size="icon"
          onClick={onBack}
          className="hover-elevate active-elevate-2"
          data-testid="button-back"
        >
          <ArrowLeft className="w-6 h-6" />
        </Button>
        <h1 className="text-lg font-semibold" data-testid="text-history-title">
          Swipe History
        </h1>
        <div className="w-10" />
      </header>

      <div className="flex-1 flex flex-col p-4">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col">
          <TabsList className="grid w-full grid-cols-2 mb-4" data-testid="tabs-history">
            <TabsTrigger value="liked" data-testid="tab-liked">
              <Heart className="w-4 h-4 mr-2" />
              Liked ({likedTracks.length})
            </TabsTrigger>
            <TabsTrigger value="rejected" data-testid="tab-rejected">
              <X className="w-4 h-4 mr-2" />
              Skipped ({rejectedTracks.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="liked" className="flex-1 mt-0">
            <ScrollArea className="h-[calc(100vh-12rem)]">
              <div className="space-y-2 pr-4">
                {likedTracks.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <Heart className="w-16 h-16 text-muted-foreground/30 mb-4" />
                    <p className="text-muted-foreground" data-testid="text-no-liked">
                      No liked songs yet
                    </p>
                    <p className="text-sm text-muted-foreground/70 mt-1">
                      Swipe right on songs you love
                    </p>
                  </div>
                ) : (
                  likedTracks.map((track) => (
                    <TrackItem
                      key={track.id}
                      track={track}
                      icon={<Heart className="w-5 h-5 text-primary fill-primary" />}
                    />
                  ))
                )}
              </div>
            </ScrollArea>
          </TabsContent>

          <TabsContent value="rejected" className="flex-1 mt-0">
            <ScrollArea className="h-[calc(100vh-12rem)]">
              <div className="space-y-2 pr-4">
                {rejectedTracks.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <X className="w-16 h-16 text-muted-foreground/30 mb-4" />
                    <p className="text-muted-foreground" data-testid="text-no-rejected">
                      No skipped songs yet
                    </p>
                    <p className="text-sm text-muted-foreground/70 mt-1">
                      Swipe left to skip songs
                    </p>
                  </div>
                ) : (
                  rejectedTracks.map((track) => (
                    <TrackItem
                      key={track.id}
                      track={track}
                      icon={<X className="w-5 h-5 text-destructive" />}
                    />
                  ))
                )}
              </div>
            </ScrollArea>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
