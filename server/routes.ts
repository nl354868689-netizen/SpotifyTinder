import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { getUncachableSpotifyClient, getAuthorizationUrl, exchangeCodeForToken, isAuthenticated } from "./spotify";

export async function registerRoutes(app: Express): Promise<Server> {
  app.get("/api/auth/login", (_req, res) => {
    const authUrl = getAuthorizationUrl();
    res.json({ authUrl });
  });

  app.get("/api/auth/callback", async (req, res) => {
    try {
      const code = req.query.code as string;
      
      if (!code) {
        return res.status(400).send('Missing authorization code');
      }

      await exchangeCodeForToken(code);
      
      res.redirect('/');
    } catch (error: any) {
      console.error("OAuth callback error:", error);
      res.status(500).send(`Authentication failed: ${error.message}`);
    }
  });

  app.get("/api/auth/status", async (_req, res) => {
    try {
      if (!isAuthenticated()) {
        return res.json({ connected: false });
      }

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
        tracks: { total: p.tracks?.total || 0 },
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
      const minPopularity = parseInt(req.query.minPopularity as string) || 0;
      const maxPopularity = parseInt(req.query.maxPopularity as string) || 100;
      const minYear = req.query.minYear ? parseInt(req.query.minYear as string) : null;
      const maxYear = req.query.maxYear ? parseInt(req.query.maxYear as string) : null;
      const genres = req.query.genres ? (req.query.genres as string).split(',') : [];
      
      if (!playlistId || !seedArtistIds) {
        return res.status(400).json({ error: "Missing required query parameters" });
      }

      const artistIdArray = seedArtistIds.split(',').slice(0, 5);
      
      const spotify = await getUncachableSpotifyClient();
      
      const targetEnergy = 0.3 + (offset % 7) * 0.1;
      const targetDanceability = 0.3 + ((offset + 2) % 7) * 0.1;
      
      // Ensure we have at least one seed
      if (artistIdArray.length === 0 && genres.length === 0) {
        return res.status(400).json({ error: "No seeds available for recommendations" });
      }

      const seedArtists = genres.length === 0 ? artistIdArray : artistIdArray.slice(0, 5 - genres.length);
      const seedGenres = genres.slice(0, 5);

      const recommendationParams: any = {
        limit: 50,
        min_popularity: minPopularity,
        max_popularity: maxPopularity,
        target_energy: targetEnergy,
        target_danceability: targetDanceability,
      };

      if (seedArtists.length > 0) {
        recommendationParams.seed_artists = seedArtists;
      }

      if (seedGenres.length > 0) {
        recommendationParams.seed_genres = seedGenres;
      }

      console.log('Fetching recommendations with params:', recommendationParams);

      const recommendations = await spotify.recommendations.get(recommendationParams);

      let tracks = recommendations.tracks.map((track) => ({
        id: track.id,
        name: track.name,
        artists: track.artists.map((a) => ({ id: a.id, name: a.name })),
        album: {
          id: track.album.id,
          name: track.album.name,
          images: track.album.images,
          release_date: track.album.release_date,
        },
        preview_url: track.preview_url,
        uri: track.uri,
        duration_ms: track.duration_ms,
      }));

      if (minYear !== null || maxYear !== null) {
        tracks = tracks.filter((track) => {
          const releaseYear = track.album.release_date 
            ? parseInt(track.album.release_date.split('-')[0]) 
            : null;
          
          if (!releaseYear) return false;
          
          if (minYear && releaseYear < minYear) return false;
          if (maxYear && releaseYear > maxYear) return false;
          
          return true;
        });
      }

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

      res.json({ success: true, snapshot_id: response?.snapshot_id });
    } catch (error: any) {
      console.error("Error adding track to playlist:", error);
      res.status(500).json({ error: error.message || "Failed to add track to playlist" });
    }
  });

  app.delete("/api/playlists/:playlistId/tracks/:trackId", async (req, res) => {
    try {
      const { playlistId, trackId } = req.params;

      const spotify = await getUncachableSpotifyClient();
      
      const trackUri = `spotify:track:${trackId}`;
      const response = await spotify.playlists.removeItemsFromPlaylist(playlistId, {
        tracks: [{ uri: trackUri }]
      });

      res.json({ success: true, snapshot_id: response?.snapshot_id });
    } catch (error: any) {
      console.error("Error removing track from playlist:", error);
      res.status(500).json({ error: error.message || "Failed to remove track from playlist" });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
