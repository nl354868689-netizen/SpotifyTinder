import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { getUncachableSpotifyClient } from "./spotify";

export async function registerRoutes(app: Express): Promise<Server> {
  app.get("/api/auth/status", async (_req, res) => {
    try {
      const spotify = await getUncachableSpotifyClient();
      const user = await spotify.currentUser.profile();
      res.json({ connected: true, user: { name: user.display_name, id: user.id } });
    } catch (error: any) {
      console.error("Spotify connection error:", error);
      res.json({ connected: false, error: error.message });
    }
  });

  app.get("/api/playlists", async (req, res) => {
    try {
      const spotify = await getUncachableSpotifyClient();
      const response = await spotify.currentUser.playlists.playlists(50);
      
      const playlists = response.items.map((p) => ({
        id: p.id,
        name: p.name,
        description: p.description,
        images: p.images,
        tracks: { total: p.tracks.total },
        uri: p.uri,
      }));

      res.json({ playlists });
    } catch (error: any) {
      console.error("Error fetching playlists:", error);
      res.status(500).json({ error: error.message || "Failed to fetch playlists" });
    }
  });

  app.get("/api/playlists/:playlistId/artists", async (req, res) => {
    try {
      const { playlistId } = req.params;
      const spotify = await getUncachableSpotifyClient();
      
      const playlistTracks = await spotify.playlists.getPlaylistItems(playlistId, undefined, undefined, 50);
      
      const artistIds = new Set<string>();
      playlistTracks.items.forEach((item) => {
        if (item.track && 'artists' in item.track) {
          item.track.artists.forEach((artist) => {
            artistIds.add(artist.id);
          });
        }
      });

      const uniqueArtistIds = Array.from(artistIds).slice(0, 5);
      
      res.json({ artistIds: uniqueArtistIds });
    } catch (error: any) {
      console.error("Error fetching playlist artists:", error);
      res.status(500).json({ error: error.message || "Failed to fetch playlist artists" });
    }
  });

  app.get("/api/recommendations", async (req, res) => {
    try {
      const playlistId = req.query.playlistId as string;
      const seedArtistIds = req.query.seedArtistIds as string;
      const offset = parseInt(req.query.offset as string) || 0;
      
      if (!playlistId || !seedArtistIds) {
        return res.status(400).json({ error: "Missing required query parameters" });
      }

      const artistIdArray = seedArtistIds.split(',').slice(0, 5);
      
      const spotify = await getUncachableSpotifyClient();
      
      const targetEnergy = 0.3 + (offset % 7) * 0.1;
      const targetDanceability = 0.3 + ((offset + 2) % 7) * 0.1;
      const minPopularity = 20 + (offset % 4) * 10;
      
      const recommendations = await spotify.recommendations.get({
        seed_artists: artistIdArray,
        limit: 50,
        min_popularity: minPopularity,
        target_energy: targetEnergy,
        target_danceability: targetDanceability,
      });

      const tracks = recommendations.tracks.map((track) => ({
        id: track.id,
        name: track.name,
        artists: track.artists.map((a) => ({ id: a.id, name: a.name })),
        album: {
          id: track.album.id,
          name: track.album.name,
          images: track.album.images,
        },
        preview_url: track.preview_url,
        uri: track.uri,
        duration_ms: track.duration_ms,
      }));

      res.json({ tracks });
    } catch (error: any) {
      console.error("Error fetching recommendations:", error);
      res.status(500).json({ error: error.message || "Failed to fetch recommendations" });
    }
  });

  app.post("/api/playlists/:playlistId/tracks", async (req, res) => {
    try {
      const { playlistId } = req.params;
      const { trackId } = req.body;

      if (!trackId) {
        return res.status(400).json({ error: "Missing trackId" });
      }

      const spotify = await getUncachableSpotifyClient();
      
      const trackUri = `spotify:track:${trackId}`;
      const response = await spotify.playlists.addItemsToPlaylist(playlistId, [trackUri]);

      res.json({ success: true, snapshot_id: response.snapshot_id });
    } catch (error: any) {
      console.error("Error adding track to playlist:", error);
      res.status(500).json({ error: error.message || "Failed to add track to playlist" });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
