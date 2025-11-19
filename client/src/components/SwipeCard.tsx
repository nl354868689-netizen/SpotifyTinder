import { motion, useMotionValue, useTransform, PanInfo } from "framer-motion";
import { Music, Play, Pause, X, Heart, Volume2, VolumeX } from "lucide-react";
import { SpotifyTrack } from "@shared/schema";
import { useState, useRef, useEffect } from "react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface SwipeCardProps {
  track: SpotifyTrack;
  onSwipe: (direction: "left" | "right") => void;
  style?: React.CSSProperties;
  isTop?: boolean;
}

export function SwipeCard({ track, onSwipe, style, isTop = false }: SwipeCardProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [exitX, setExitX] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const prevIsTopRef = useRef(false);
  const prevTrackIdRef = useRef(track.id);
  const currentPlaybackTokenRef = useRef(0);
  const { toast } = useToast();

  // Auto-play on Spotify when card becomes top card
  useEffect(() => {
    let isActive = true;
    const isNewTop = isTop && !prevIsTopRef.current;
    const isNewTrack = track.id !== prevTrackIdRef.current;
    const wasTop = prevIsTopRef.current;
    
    // Update refs
    prevIsTopRef.current = isTop;
    prevTrackIdRef.current = track.id;
    
    // If card was top and is no longer top, invalidate all in-flight requests
    if (wasTop && !isTop) {
      currentPlaybackTokenRef.current++;
    }
    
    if (isTop && (isNewTop || isNewTrack)) {
      // Generate a unique token for this playback attempt
      const playbackToken = ++currentPlaybackTokenRef.current;
      
      // Try to play full track on Spotify
      apiRequest("POST", `/api/play/${track.id}`)
        .then(() => {
          // Ignore if this is a stale request (token doesn't match)
          if (playbackToken !== currentPlaybackTokenRef.current) {
            console.log("Ignoring stale Spotify playback completion");
            return;
          }
          // Playback started successfully for current card
        })
        .catch((error: any) => {
          // Ignore if this is a stale request
          if (playbackToken !== currentPlaybackTokenRef.current) {
            return;
          }
          
          console.error("Failed to auto-play on Spotify:", error);
          // Only fall back to preview if this card is still active
          if (isActive && track.preview_url && !audioRef.current) {
            const audio = new Audio(track.preview_url);
            audioRef.current = audio;
            audio.play().catch(() => {
              setIsPlaying(false);
            });
            setIsPlaying(true);
            audio.onended = () => setIsPlaying(false);
          }
        });
    }

    // Cleanup always runs when effect re-runs or component unmounts
    return () => {
      isActive = false;
      // Invalidate token if this card was top when cleanup runs
      if (prevIsTopRef.current) {
        currentPlaybackTokenRef.current++;
      }
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
        setIsPlaying(false);
      }
    };
  }, [isTop, track.id, track.preview_url]);

  const x = useMotionValue(0);
  const rotate = useTransform(x, [-200, 200], [-25, 25]);
  const opacity = useTransform(x, [-200, -100, 0, 100, 200], [0, 1, 1, 1, 0]);

  const likeOpacity = useTransform(x, [0, 100], [0, 1]);
  const nopeOpacity = useTransform(x, [-100, 0], [1, 0]);

  const albumImage = track.album.images[0]?.url || "";
  const artistNames = track.artists.map((a) => a.name).join(", ");

  const handleDragEnd = (_: any, info: PanInfo) => {
    if (Math.abs(info.offset.x) > 100) {
      const direction = info.offset.x > 0 ? "right" : "left";
      setExitX(info.offset.x > 0 ? 200 : -200);
      
      setTimeout(() => {
        onSwipe(direction);
      }, 200);
    }
  };

  const playOnSpotify = async () => {
    try {
      // Play full track on user's Spotify device
      await apiRequest("POST", `/api/play/${track.id}`);
      
      toast({
        title: "Playing on Spotify",
        description: `Now playing: ${track.name}`,
      });
    } catch (error: any) {
      console.error("Failed to play on Spotify:", error);
      
      // Fallback to preview if available
      if (track.preview_url) {
        togglePreview();
      } else {
        toast({
          title: "Playback failed",
          description: error.message || "Make sure you have Spotify open and Premium account",
          variant: "destructive"
        });
      }
    }
  };

  const togglePreview = () => {
    if (!track.preview_url) return;

    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
        setIsPlaying(false);
      } else {
        audioRef.current.play();
        setIsPlaying(true);
      }
    } else {
      const audio = new Audio(track.preview_url);
      audioRef.current = audio;
      audio.play();
      setIsPlaying(true);
      audio.onended = () => setIsPlaying(false);
    }
  };

  return (
    <motion.div
      style={{
        x,
        rotate,
        opacity,
        ...style,
      }}
      drag={isTop ? "x" : false}
      dragConstraints={{ left: 0, right: 0 }}
      onDragEnd={handleDragEnd}
      animate={exitX !== 0 ? { x: exitX } : {}}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
      className="absolute w-full max-w-[85vw] h-[70vh] cursor-grab active:cursor-grabbing"
      data-testid={`card-track-${track.id}`}
    >
      <div className="relative w-full h-full rounded-3xl overflow-hidden shadow-card bg-card">
        {albumImage ? (
          <img
            src={albumImage}
            alt={track.album.name}
            className="w-full h-full object-cover"
            data-testid="img-album-art"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-primary/20 to-accent flex items-center justify-center">
            <Music className="w-24 h-24 text-muted-foreground" />
          </div>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />

        <motion.div
          style={{ opacity: likeOpacity }}
          className="absolute top-8 right-8 bg-primary text-primary-foreground px-6 py-3 rounded-lg font-bold text-2xl rotate-12 border-4 border-primary"
          data-testid="indicator-like"
        >
          <Heart className="w-8 h-8" fill="currentColor" />
        </motion.div>

        <motion.div
          style={{ opacity: nopeOpacity }}
          className="absolute top-8 left-8 bg-destructive text-destructive-foreground px-6 py-3 rounded-lg font-bold text-2xl -rotate-12 border-4 border-destructive"
          data-testid="indicator-nope"
        >
          <X className="w-8 h-8" />
        </motion.div>

        <div className="absolute bottom-0 left-0 right-0 p-6 text-white">
          <h2 className="text-2xl md:text-3xl font-bold mb-2 line-clamp-2" data-testid="text-song-title">
            {track.name}
          </h2>
          <p className="text-lg md:text-xl text-white/90 mb-4 line-clamp-1" data-testid="text-artist-name">
            {artistNames}
          </p>
          <p className="text-sm text-white/70 line-clamp-1" data-testid="text-album-name">
            {track.album.name}
          </p>
        </div>

        <button
          onClick={playOnSpotify}
          className="absolute bottom-6 right-6 w-12 h-12 rounded-full bg-primary hover-elevate active-elevate-2 flex items-center justify-center transition-all shadow-lg"
          data-testid="button-play-spotify"
          title="Play on Spotify"
        >
          <Play className="w-6 h-6 text-primary-foreground" fill="currentColor" />
        </button>
      </div>
    </motion.div>
  );
}
