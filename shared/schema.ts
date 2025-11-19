import { z } from "zod";

// Spotify Track from API
export const spotifyTrackSchema = z.object({
  id: z.string(),
  name: z.string(),
  artists: z.array(z.object({
    id: z.string(),
    name: z.string(),
  })),
  album: z.object({
    id: z.string(),
    name: z.string(),
    images: z.array(z.object({
      url: z.string(),
      height: z.number().optional(),
      width: z.number().optional(),
    })),
  }),
  preview_url: z.string().nullable(),
  uri: z.string(),
  duration_ms: z.number(),
});

export type SpotifyTrack = z.infer<typeof spotifyTrackSchema>;

// Spotify Playlist from API
export const spotifyPlaylistSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  images: z.array(z.object({
    url: z.string(),
    height: z.number().optional(),
    width: z.number().optional(),
  })),
  tracks: z.object({
    total: z.number(),
  }),
  uri: z.string(),
});

export type SpotifyPlaylist = z.infer<typeof spotifyPlaylistSchema>;

// Swipe Session - tracks current session state with learning
export const swipeSessionSchema = z.object({
  playlistId: z.string(),
  playlistName: z.string(),
  seedArtistIds: z.array(z.string()),
  addedTrackIds: z.array(z.string()),
  rejectedTrackIds: z.array(z.string()),
  currentRecommendations: z.array(spotifyTrackSchema),
  // Smart learning: track which artists the user likes
  artistPreferences: z.record(z.string(), z.number()).optional(), // artistId -> like count
  discoveredRelatedArtists: z.array(z.string()).optional(), // artists found via Related Artists API
  recentlyServedArtists: z.array(z.string()).optional(), // last 30 artists shown (for variety)
});

export type SwipeSession = z.infer<typeof swipeSessionSchema>;

// API Response schemas
export const playlistsResponseSchema = z.object({
  playlists: z.array(spotifyPlaylistSchema),
});

export const recommendationsResponseSchema = z.object({
  tracks: z.array(spotifyTrackSchema),
});

export const addTrackResponseSchema = z.object({
  success: z.boolean(),
  snapshot_id: z.string().optional(),
});
