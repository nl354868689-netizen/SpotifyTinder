import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { SpotifyPlaylist, SpotifyTrack } from "@shared/schema";
import { SwipeCard } from "@/components/SwipeCard";
import { ActionButtons } from "@/components/ActionButtons";
import { ProgressBar } from "@/components/ProgressBar";
import { EmptyState } from "@/components/EmptyState";
import { OnboardingOverlay } from "@/components/OnboardingOverlay";
import { SwipeCardSkeleton } from "@/components/LoadingSkeleton";
import SwipeHistory from "./swipe-history";
import { FilterDialog, FilterOptions } from "@/components/FilterDialog";
import { ArrowLeft, Music, Undo2, History } from "lucide-react";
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
  const [showHistory, setShowHistory] = useState(false);
  const [seedArtistIds, setSeedArtistIds] = useState<string[]>([]);
  const [allTracks, setAllTracks] = useState<SpotifyTrack[]>([]);
  const [likedTrackIds, setLikedTrackIds] = useState<string[]>([]);
  const [rejectedTrackIds, setRejectedTrackIds] = useState<string[]>([]);
  const [existingTrackIds, setExistingTrackIds] = useState<string[]>([]); // Tracks already in playlist
  const [swipeHistory, setSwipeHistory] = useState<Array<{ track: SpotifyTrack; direction: "left" | "right" }>>([]);
  const [fetchCounter, setFetchCounter] = useState(0);
  const [filters, setFilters] = useState<FilterOptions>({
    minPopularity: 0,
    maxPopularity: 100,
    minYear: null,
    maxYear: null,
    genres: [],
  });
  const isLoadingMoreRef = useRef(false);
  const { toast} = useToast();

  const { data, isLoading } = useQuery<{ tracks: SpotifyTrack[] }>({
    queryKey: ["/api/recommendations", playlist.id, seedArtistIds.join(','), fetchCounter, JSON.stringify(filters)],
    queryFn: async () => {
      const params = new URLSearchParams({
        playlistId: playlist.id,
        seedArtistIds: seedArtistIds.join(','),
        offset: fetchCounter.toString(),
        minPopularity: filters.minPopularity.toString(),
        maxPopularity: filters.maxPopularity.toString(),
      });
      
      if (filters.minYear) params.append('minYear', filters.minYear.toString());
      if (filters.maxYear) params.append('maxYear', filters.maxYear.toString());
      if (filters.genres.length > 0) params.append('genres', filters.genres.join(','));
      
      const response = await fetch(`/api/recommendations?${params}`);
      if (!response.ok) throw new Error("Failed to fetch recommendations");
      return response.json();
    },
    enabled: seedArtistIds.length > 0,
  });

  useEffect(() => {
    if (data?.tracks) {
      const currentTrackIds = new Set(allTracks.map(t => t.id));
      const likedIds = new Set(likedTrackIds);
      const rejectedIds = new Set(rejectedTrackIds);
      const existingIds = new Set(existingTrackIds); // Filter out tracks already in playlist
      
      const newTracks = data.tracks.filter(
        track => !likedIds.has(track.id) && !rejectedIds.has(track.id) && !currentTrackIds.has(track.id) && !existingIds.has(track.id)
      );
      
      if (newTracks.length > 0) {
        setAllTracks(prev => [...prev, ...newTracks]);
      }
    }
  }, [data, likedTrackIds, rejectedTrackIds, existingTrackIds, allTracks]);

  const addTrackMutation = useMutation({
    mutationFn: async ({ trackId, artistIds }: { trackId: string; artistIds: string[] }) => {
      return apiRequest("POST", `/api/playlists/${playlist.id}/tracks`, { trackId, artistIds });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/playlists"] });
    },
  });

  const removeTrackMutation = useMutation({
    mutationFn: async (trackId: string) => {
      return apiRequest("DELETE", `/api/playlists/${playlist.id}/tracks/${trackId}`, {});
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
          // Use ALL artists from the playlist for maximum variety
          setSeedArtistIds(data.artistIds);
          
          // Store existing track IDs to prevent recommending duplicates
          if (data.existingTrackIds && data.existingTrackIds.length > 0) {
            setExistingTrackIds(data.existingTrackIds);
            console.log(`Loaded ${data.existingTrackIds.length} existing tracks from playlist - these will be filtered out from recommendations`);
          }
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
    setSwipeHistory(prev => [...prev, { track: currentTrack, direction }]);

    if (direction === "right") {
      try {
        // Send artist IDs so backend can learn preferences
        const artistIds = currentTrack.artists.map((a) => a.id);
        await addTrackMutation.mutateAsync({ trackId: currentTrack.id, artistIds });
        setAddedCount((prev) => prev + 1);
        setLikedTrackIds(prev => [...prev, currentTrack.id]);
        
        // Add to existing tracks so it won't be recommended again
        setExistingTrackIds(prev => [...prev, currentTrack.id]);

        // Add new artists to the pool (no limit)
        const updatedSeeds = Array.from(new Set([...seedArtistIds, ...artistIds]));
        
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

  const handleUndo = async () => {
    if (swipeHistory.length === 0 || currentIndex === 0) return;

    const lastSwipe = swipeHistory[swipeHistory.length - 1];
    const { track, direction } = lastSwipe;

    setCurrentIndex((prev) => prev - 1);
    setSwipeHistory(prev => prev.slice(0, -1));

    if (direction === "right") {
      try {
        await removeTrackMutation.mutateAsync(track.id);
        setAddedCount((prev) => Math.max(0, prev - 1));
        setLikedTrackIds(prev => prev.filter(id => id !== track.id));
        
        // Remove from existing tracks so it can be recommended again
        setExistingTrackIds(prev => prev.filter(id => id !== track.id));

        toast({
          title: "Undone!",
          description: `Removed ${track.name} from ${playlist.name}`,
        });
      } catch (error) {
        toast({
          title: "Error",
          description: "Failed to undo. Please try again.",
          variant: "destructive",
        });
        setCurrentIndex((prev) => prev + 1);
        setSwipeHistory(prev => [...prev, lastSwipe]);
      }
    } else {
      setRejectedTrackIds(prev => prev.filter(id => id !== track.id));
    }
  };

  const handleReset = async () => {
    // Don't clear existingTrackIds yet to prevent duplicates during async refetch
    setCurrentIndex(0);
    setAddedCount(0);
    setAllTracks([]);
    setLikedTrackIds([]);
    setRejectedTrackIds([]);
    setSwipeHistory([]);
    setFetchCounter(0);
    
    try {
      const response = await fetch(`/api/playlists/${playlist.id}/artists`);
      const data = await response.json();
      if (data.artistIds && data.artistIds.length > 0) {
        setSeedArtistIds(data.artistIds.slice(0, 5));
        
        // Refresh existing track IDs to include all tracks added during the session
        // This overwrites the old list with the updated one from the playlist
        if (data.existingTrackIds && data.existingTrackIds.length > 0) {
          setExistingTrackIds(data.existingTrackIds);
          console.log(`Reset: Refreshed ${data.existingTrackIds.length} existing tracks from playlist`);
        }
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

  const likedTracks = allTracks.filter(track => likedTrackIds.includes(track.id));
  const rejectedTracks = allTracks.filter(track => rejectedTrackIds.includes(track.id));

  if (showHistory) {
    return (
      <SwipeHistory
        likedTracks={likedTracks}
        rejectedTracks={rejectedTracks}
        onBack={() => setShowHistory(false)}
      />
    );
  }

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
          <h1 className="text-lg font-semibold truncate max-w-[35vw]" data-testid="text-playlist-name">
            {playlist.name}
          </h1>
        </div>
        <div className="flex items-center gap-1">
          <FilterDialog
            filters={filters}
            onApplyFilters={(newFilters) => {
              setFilters(newFilters);
              setAllTracks([]);
              setCurrentIndex(0);
              setFetchCounter(0);
            }}
          />
          <Button
            variant="ghost"
            size="icon"
            onClick={handleUndo}
            disabled={swipeHistory.length === 0 || removeTrackMutation.isPending}
            className="hover-elevate active-elevate-2"
            data-testid="button-undo"
          >
            <Undo2 className="w-5 h-5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setShowHistory(true)}
            className="hover-elevate active-elevate-2"
            data-testid="button-history"
          >
            <History className="w-5 h-5" />
          </Button>
        </div>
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
