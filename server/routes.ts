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

      // Return all unique artists, not just first 5
      const uniqueArtistIds = Array.from(artistIds);
      
      console.log(`Found ${uniqueArtistIds.length} unique artists in playlist`);
      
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
      
      if (!playlistId || !seedArtistIds) {
        return res.status(400).json({ error: "Missing required query parameters" });
      }

      const artistIdArray = seedArtistIds.split(',').filter(id => id.length > 0);
      
      if (artistIdArray.length === 0) {
        return res.status(400).json({ error: "No seed artists available" });
      }

      const spotify = await getUncachableSpotifyClient();
      
      const allTracks: any[] = [];
      const seenTrackIds = new Set<string>();

      // SMART LEARNING: Get user's artist preferences from session
      const session = await storage.getSwipeSession(playlistId);
      const artistPreferences = session?.artistPreferences || {};
      const discoveredRelated = session?.discoveredRelatedArtists || [];

      // Weighted random selection based on user likes
      const weightedArtistPool: string[] = [];
      
      artistIdArray.forEach(artistId => {
        const likeCount = artistPreferences[artistId] || 0;
        // Artists they've liked get added multiple times (weight = likes + 1)
        const weight = Math.min(likeCount + 1, 5); // Cap at 5x weight
        for (let i = 0; i < weight; i++) {
          weightedArtistPool.push(artistId);
        }
      });

      // Add discovered related artists to the pool (they get weight 2)
      discoveredRelated.forEach(artistId => {
        if (!artistIdArray.includes(artistId)) {
          weightedArtistPool.push(artistId);
          weightedArtistPool.push(artistId); // 2x weight
        }
      });

      // Shuffle and select artists (heavily weighted toward liked artists)
      const artistsPerFetch = 25;
      const tracksPerArtist = 2;
      const shuffledPool = [...weightedArtistPool].sort(() => Math.random() - 0.5);
      const selectedArtistsWithDupes = shuffledPool.slice(0, artistsPerFetch);
      // Remove duplicates but keep order
      const selectedArtists = Array.from(new Set(selectedArtistsWithDupes));

      const topLikedCount = Object.keys(artistPreferences).length;
      console.log(`Smart selection: ${selectedArtists.length} artists (learned from ${topLikedCount} liked artists)`);

      // Get just a few top tracks from EACH artist for variety
      for (const artistId of selectedArtists) {
        try {
          const topTracks = await spotify.artists.topTracks(artistId, 'US');
          // Only take first 2 tracks from each artist
          topTracks.tracks.slice(0, tracksPerArtist).forEach((track: any) => {
            if (!seenTrackIds.has(track.id)) {
              seenTrackIds.add(track.id);
              // Prioritize tracks with preview URLs
              if (track.preview_url) {
                allTracks.unshift(track); // Add to front
              } else {
                allTracks.push(track); // Add to back
              }
            }
          });
        } catch (err) {
          console.error(`Failed to get top tracks for artist ${artistId}:`, err);
        }
      }

      // SMART DISCOVERY: Get related artists from the TOP liked artists
      const relatedArtistIds = new Set<string>();
      const sortedByLikes = Object.entries(artistPreferences)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 3)
        .map(([id]) => id);

      // Discover related artists from user's favorites
      for (const artistId of sortedByLikes) {
        try {
          const relatedArtists = await spotify.artists.relatedArtists(artistId);
          const newRelated = relatedArtists.artists.slice(0, 5).map(a => a.id);
          newRelated.forEach(id => relatedArtistIds.add(id));
          
          // Save discovered artists to session for future use
          const currentDiscovered = session?.discoveredRelatedArtists || [];
          const updatedDiscovered = Array.from(new Set([...currentDiscovered, ...newRelated]));
          await storage.updateSwipeSession(playlistId, { discoveredRelatedArtists: updatedDiscovered });
          
          console.log(`Discovered ${newRelated.length} related artists from liked artist`);
        } catch (err) {
          // Related Artists API might fail, continue silently
        }
      }

      // Get tracks from related artists if available
      for (const relatedArtistId of Array.from(relatedArtistIds).slice(0, 3)) {
        try {
          const topTracks = await spotify.artists.topTracks(relatedArtistId, 'US');
          topTracks.tracks.forEach((track: any) => {
            if (!seenTrackIds.has(track.id)) {
              seenTrackIds.add(track.id);
              if (track.preview_url) {
                allTracks.unshift(track);
              } else {
                allTracks.push(track);
              }
            }
          });
        } catch (err) {
          // Continue even if one artist fails
        }
      }

      // Map tracks to our format
      let tracks = allTracks.map((track) => ({
        id: track.id,
        name: track.name,
        artists: track.artists.map((a: any) => ({ id: a.id, name: a.name })),
        album: {
          id: track.album.id,
          name: track.album.name,
          images: track.album.images,
          release_date: track.album.release_date,
        },
        preview_url: track.preview_url,
        uri: track.uri,
        duration_ms: track.duration_ms,
        popularity: track.popularity,
      }));

      // Apply filters
      tracks = tracks.filter((track) => {
        if (track.popularity < minPopularity || track.popularity > maxPopularity) {
          return false;
        }

        if (minYear !== null || maxYear !== null) {
          const releaseYear = track.album.release_date 
            ? parseInt(track.album.release_date.split('-')[0]) 
            : null;
          
          if (!releaseYear) return false;
          if (minYear && releaseYear < minYear) return false;
          if (maxYear && releaseYear > maxYear) return false;
        }

        return true;
      });

      // Separate tracks with and without previews
      const tracksWithPreviews = tracks.filter(t => t.preview_url);
      const tracksWithoutPreviews = tracks.filter(t => !t.preview_url);

      // Shuffle each group
      const shuffledWithPreviews = tracksWithPreviews.sort(() => Math.random() - 0.5);
      const shuffledWithoutPreviews = tracksWithoutPreviews.sort(() => Math.random() - 0.5);

      // Prioritize tracks with previews
      const finalTracks = [...shuffledWithPreviews, ...shuffledWithoutPreviews].slice(0, 50);

      console.log(`Returning ${finalTracks.length} tracks (${tracksWithPreviews.length} with previews, ${tracksWithoutPreviews.length} without)`);

      res.json({ tracks: finalTracks });
    } catch (error: any) {
      console.error("Error fetching recommendations:", error);
      res.status(500).json({ error: error.message || "Failed to fetch recommendations" });
    }
  });

  app.post("/api/playlists/:playlistId/tracks", async (req, res) => {
    try {
      const { playlistId } = req.params;
      const { trackId, artistIds } = req.body;

      if (!trackId) {
        return res.status(400).json({ error: "Missing trackId" });
      }

      const spotify = await getUncachableSpotifyClient();
      
      const trackUri = `spotify:track:${trackId}`;
      const response = await spotify.playlists.addItemsToPlaylist(playlistId, [trackUri]);

      // Learn from this like: track artist preferences
      if (artistIds && Array.isArray(artistIds)) {
        let session = await storage.getSwipeSession(playlistId);
        
        // Create session if it doesn't exist
        if (!session) {
          session = {
            playlistId,
            playlistName: "Playlist",
            seedArtistIds: [],
            addedTrackIds: [trackId],
            rejectedTrackIds: [],
            currentRecommendations: [],
            artistPreferences: {},
            discoveredRelatedArtists: []
          };
          await storage.saveSwipeSession(session);
        }
        
        const preferences = session.artistPreferences || {};
        artistIds.forEach((artistId: string) => {
          preferences[artistId] = (preferences[artistId] || 0) + 1;
        });
        await storage.updateSwipeSession(playlistId, { artistPreferences: preferences });
        console.log(`✨ Learning: Artist preferences updated (${artistIds.join(', ')} now have ${artistIds.map(id => preferences[id]).join(', ')} likes)`);
      }

      res.json({ success: true, snapshot_id: (response as any)?.snapshot_id });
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

      res.json({ success: true, snapshot_id: (response as any)?.snapshot_id });
    } catch (error: any) {
      console.error("Error removing track from playlist:", error);
      res.status(500).json({ error: error.message || "Failed to remove track from playlist" });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
