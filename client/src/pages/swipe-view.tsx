import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { SpotifyPlaylist, SpotifyTrack } from "@shared/schema";
import { SwipeCard } from "@/components/SwipeCard";
import { ActionButtons } from "@/components/ActionButtons";
import { ProgressBar } from "@/components/ProgressBar";
import { EmptyState } from "@/components/EmptyState";
import { OnboardingOverlay } from "@/components/OnboardingOverlay";
import { SwipeCardSkeleton } from "@/components/LoadingSkeleton";
import { ArrowLeft, Music } from "lucide-react";
import { Button } from "@/components/ui/button";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface SwipeViewProps {
  playlist: SpotifyPlaylist;
  onBack: () => void;
}

export default function SwipeView({ playlist, onBack }: SwipeViewProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [addedCount, setAddedCount] = useState(0);
  const [showOnboarding, setShowOnboarding] = useState(true);
  const [seedArtistIds, setSeedArtistIds] = useState<string[]>([]);
  const [allTracks, setAllTracks] = useState<SpotifyTrack[]>([]);
  const [likedTrackIds, setLikedTrackIds] = useState<string[]>([]);
  const [rejectedTrackIds, setRejectedTrackIds] = useState<string[]>([]);
  const [fetchCounter, setFetchCounter] = useState(0);
  const isLoadingMoreRef = useRef(false);
  const { toast } = useToast();

  const { data, isLoading } = useQuery<{ tracks: SpotifyTrack[] }>({
    queryKey: ["/api/recommendations", playlist.id, seedArtistIds.join(','), fetchCounter],
    queryFn: async () => {
      const params = new URLSearchParams({
        playlistId: playlist.id,
        seedArtistIds: seedArtistIds.join(','),
        offset: fetchCounter.toString(),
      });
      const response = await fetch(`/api/recommendations?${params}`);
      if (!response.ok) throw new Error("Failed to fetch recommendations");
      return response.json();
    },
    enabled: seedArtistIds.length > 0,
  });

  useEffect(() => {
    if (data?.tracks) {
      const existingIds = new Set(allTracks.map(t => t.id));
      const likedIds = new Set(likedTrackIds);
      const rejectedIds = new Set(rejectedTrackIds);
      
      const newTracks = data.tracks.filter(
        track => !likedIds.has(track.id) && !rejectedIds.has(track.id) && !existingIds.has(track.id)
      );
      
      if (newTracks.length > 0) {
        setAllTracks(prev => [...prev, ...newTracks]);
      }
    }
  }, [data, likedTrackIds, rejectedTrackIds, allTracks]);

  const addTrackMutation = useMutation({
    mutationFn: async (trackId: string) => {
      return apiRequest("POST", `/api/playlists/${playlist.id}/tracks`, { trackId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/playlists"] });
    },
  });

  useEffect(() => {
    const hasSeenOnboarding = localStorage.getItem("hasSeenOnboarding");
    if (hasSeenOnboarding) {
      setShowOnboarding(false);
    }

    const fetchInitialSeeds = async () => {
      try {
        const response = await fetch(`/api/playlists/${playlist.id}/artists`);
        const data = await response.json();
        if (data.artistIds && data.artistIds.length > 0) {
          setSeedArtistIds(data.artistIds.slice(0, 5));
        } else {
          setSeedArtistIds(["4NHQUGzhtTLFvgF5SZesLK", "6eUKZXaKkcviH0Ku9w2n3V", "1Xyo4u8uXC1ZmMpatF05PJ"]);
          toast({
            title: "Using Default Seeds",
            description: "Your playlist doesn't have enough tracks. Using popular artists instead.",
          });
        }
      } catch (error) {
        console.error("Failed to fetch initial seeds:", error);
        setSeedArtistIds(["4NHQUGzhtTLFvgF5SZesLK", "6eUKZXaKkcviH0Ku9w2n3V", "1Xyo4u8uXC1ZmMpatF05PJ"]);
        toast({
          title: "Using Default Seeds",
          description: "Failed to load your playlist. Using popular artists instead.",
        });
      }
    };

    fetchInitialSeeds();
  }, [playlist.id, toast]);

  useEffect(() => {
    const remainingCards = allTracks.length - currentIndex;
    
    if (remainingCards < 10 && !isLoadingMoreRef.current && seedArtistIds.length > 0) {
      isLoadingMoreRef.current = true;
      setFetchCounter(prev => prev + 1);
      setTimeout(() => {
        isLoadingMoreRef.current = false;
      }, 1000);
    }
  }, [currentIndex, allTracks.length, seedArtistIds]);

  const handleDismissOnboarding = () => {
    setShowOnboarding(false);
    localStorage.setItem("hasSeenOnboarding", "true");
  };

  const handleSwipe = async (direction: "left" | "right") => {
    if (!allTracks[currentIndex]) return;

    const currentTrack = allTracks[currentIndex];
    setCurrentIndex((prev) => prev + 1);

    if (direction === "right") {
      try {
        await addTrackMutation.mutateAsync(currentTrack.id);
        setAddedCount((prev) => prev + 1);
        setLikedTrackIds(prev => [...prev, currentTrack.id]);

        const newArtistIds = currentTrack.artists.map((a) => a.id);
        const updatedSeeds = [...new Set([...seedArtistIds, ...newArtistIds])].slice(-5);
        
        setSeedArtistIds(updatedSeeds);

        toast({
          title: "Added!",
          description: `${currentTrack.name} added to ${playlist.name}`,
        });
      } catch (error) {
        toast({
          title: "Error",
          description: "Failed to add track. Please try again.",
          variant: "destructive",
        });
      }
    } else {
      setRejectedTrackIds(prev => [...prev, currentTrack.id]);
    }
  };

  const handleSkip = () => handleSwipe("left");
  const handleLike = () => handleSwipe("right");

  const handleReset = async () => {
    setCurrentIndex(0);
    setAddedCount(0);
    setAllTracks([]);
    setLikedTrackIds([]);
    setRejectedTrackIds([]);
    setFetchCounter(0);
    
    try {
      const response = await fetch(`/api/playlists/${playlist.id}/artists`);
      const data = await response.json();
      if (data.artistIds && data.artistIds.length > 0) {
        setSeedArtistIds(data.artistIds.slice(0, 5));
      } else {
        setSeedArtistIds(["4NHQUGzhtTLFvgF5SZesLK", "6eUKZXaKkcviH0Ku9w2n3V", "1Xyo4u8uXC1ZmMpatF05PJ"]);
      }
    } catch (error) {
      setSeedArtistIds(["4NHQUGzhtTLFvgF5SZesLK", "6eUKZXaKkcviH0Ku9w2n3V", "1Xyo4u8uXC1ZmMpatF05PJ"]);
    }
  };

  if (isLoading && allTracks.length === 0) {
    return (
      <div className="min-h-screen bg-background">
        <header className="h-16 flex items-center justify-between border-b border-border px-4">
          <Button variant="ghost" size="icon" onClick={onBack} data-testid="button-back">
            <ArrowLeft className="w-6 h-6" />
          </Button>
          <h1 className="text-lg font-semibold truncate max-w-[60vw]">
            {playlist.name}
          </h1>
          <div className="w-10" />
        </header>
        <SwipeCardSkeleton />
      </div>
    );
  }

  const currentTrack = allTracks[currentIndex];
  const hasMoreTracks = currentIndex < allTracks.length;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {showOnboarding && <OnboardingOverlay onDismiss={handleDismissOnboarding} />}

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
        <div className="flex items-center gap-2">
          <Music className="w-5 h-5 text-primary" />
          <h1 className="text-lg font-semibold truncate max-w-[50vw]" data-testid="text-playlist-name">
            {playlist.name}
          </h1>
        </div>
        <div className="w-10" />
      </header>

      <ProgressBar current={addedCount} total={20} />

      <div className="flex-1 flex flex-col items-center justify-center p-4 relative overflow-hidden">
        {hasMoreTracks ? (
          <>
            <div className="relative w-full max-w-[85vw] h-[70vh] flex items-center justify-center">
              {allTracks.slice(currentIndex, currentIndex + 3).map((track, index) => (
                <SwipeCard
                  key={track.id}
                  track={track}
                  onSwipe={handleSwipe}
                  isTop={index === 0}
                  style={{
                    zIndex: 10 - index,
                    scale: 1 - index * 0.05,
                    opacity: 1 - index * 0.3,
                  }}
                />
              ))}
            </div>

            <ActionButtons
              onSkip={handleSkip}
              onLike={handleLike}
              disabled={addTrackMutation.isPending}
            />
          </>
        ) : (
          <EmptyState onReset={handleReset} />
        )}
      </div>
    </div>
  );
}
