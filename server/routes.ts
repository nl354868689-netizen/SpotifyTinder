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

      await exchangeCodeForToken(req.session, code);
      
      res.redirect('/');
    } catch (error: any) {
      console.error("OAuth callback error:", error);
      res.status(500).send(`Authentication failed: ${error.message}`);
    }
  });

  app.get("/api/auth/status", async (req, res) => {
    try {
      if (!isAuthenticated(req.session)) {
        return res.json({ connected: false });
      }

      const spotify = await getUncachableSpotifyClient(req.session);
      const user = await spotify.currentUser.profile();
      res.json({ connected: true, user: { name: user.display_name, id: user.id } });
    } catch (error: any) {
      console.error("Spotify connection error:", error);
      res.json({ connected: false, error: error.message });
    }
  });

  // Play track on user's Spotify device
  app.post("/api/play/:trackId", async (req, res) => {
    try {
      // Check authentication first
      if (!isAuthenticated(req.session)) {
        return res.status(401).json({ 
          error: "Not authenticated",
          details: "Please connect your Spotify account first"
        });
      }

      const { trackId } = req.params;
      const spotify = await getUncachableSpotifyClient(req.session);

      // Start playback of the track on user's active device
      // Parameters: device_id, context_uri, uris, offset, position_ms
      await (spotify.player.startResumePlayback as any)(
        undefined, // device_id (use active device)
        undefined, // context_uri (not playing from context)
        [`spotify:track:${trackId}`] // uris array
      );
      
      res.json({ success: true });
    } catch (error: any) {
      console.error("Failed to play track:", error, "Status:", error.statusCode, "Body:", error.body);
      
      // Extract Spotify error status code
      const statusCode = error.statusCode || error.body?.error?.status || 500;
      let userMessage = "Failed to start playback";
      let details = "";
      
      // Map Spotify errors to user-friendly messages
      if (statusCode === 403) {
        userMessage = "Spotify Premium Required";
        details = "Controlling playback requires a Spotify Premium account";
      } else if (statusCode === 404) {
        userMessage = "No Active Device";
        details = "Please open Spotify on your phone, computer, or web player first";
      } else if (statusCode === 502 || error.message?.includes("Restricted device")) {
        userMessage = "Device Unavailable";
        details = "The active device cannot be controlled remotely";
      } else {
        // Preserve original error message for unknown cases
        details = error.body?.error?.message || error.message || "Make sure you have Spotify Premium and an active device";
      }
      
      res.status(statusCode).json({ 
        error: userMessage,
        details: details
      });
    }
  });

  app.get("/api/playlists", async (req, res) => {
    try {
      const spotify = await getUncachableSpotifyClient(req.session);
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
      const spotify = await getUncachableSpotifyClient(req.session);
      
      // Fetch ALL tracks from playlist (pagination support)
      let allPlaylistTracks: any[] = [];
      let offset = 0;
      const limit = 50; // Max allowed by Spotify API
      let hasMore = true;
      
      // Fetch all tracks without limit (pagination handles large playlists)
      while (hasMore) {
        const playlistTracks = await spotify.playlists.getPlaylistItems(playlistId, undefined, undefined, limit, offset);
        allPlaylistTracks = allPlaylistTracks.concat(playlistTracks.items);
        hasMore = playlistTracks.items.length === limit;
        offset += limit;
        
        // Safety check: if we've fetched over 10,000 tracks, something might be wrong
        if (offset > 10000) {
          console.warn(`Playlist ${playlistId} has over 10,000 tracks - stopping fetch`);
          break;
        }
      }
      
      const artistIds = new Set<string>();
      const trackIds = new Set<string>();
      
      allPlaylistTracks.forEach((item) => {
        if (item.track && 'artists' in item.track) {
          // Collect track ID
          trackIds.add(item.track.id);
          
          // Collect artist IDs
          item.track.artists.forEach((artist: any) => {
            artistIds.add(artist.id);
          });
        }
      });

      const uniqueArtistIds = Array.from(artistIds);
      const existingTrackIds = Array.from(trackIds);
      
      console.log(`Found ${uniqueArtistIds.length} unique artists and ${existingTrackIds.length} existing tracks in playlist`);
      
      res.json({ 
        artistIds: uniqueArtistIds,
        existingTrackIds: existingTrackIds
      });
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

      const spotify = await getUncachableSpotifyClient(req.session);
      
      const allTracks: any[] = [];
      const seenTrackIds = new Set<string>();

      // SMART LEARNING: Get user's artist preferences from session
      const sessionId = req.session.id;
      const session = await storage.getSwipeSession(sessionId, playlistId);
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

      // HYBRID APPROACH: Weighted random + short-term exclusion for variety
      const artistsPerFetch = 10;
      const tracksPerArtist = 3;
      
      // Get recently served artists to avoid immediate repeats
      const recentlyServed = new Set(session?.recentlyServedArtists || []);
      
      // Filter out recently served artists (unless pool is too small)
      const availablePool = weightedArtistPool.filter(id => !recentlyServed.has(id));
      const poolToUse = availablePool.length >= artistsPerFetch ? availablePool : weightedArtistPool;
      
      // Random selection from filtered pool
      const shuffled = [...poolToUse].sort(() => Math.random() - 0.5);
      const selectedArtists = Array.from(new Set(shuffled.slice(0, artistsPerFetch)));
      
      // Track these artists as recently served (keep last 30)
      const updatedRecent = [...selectedArtists, ...Array.from(recentlyServed)].slice(0, 30);
      await storage.updateSwipeSession(sessionId, playlistId, { recentlyServedArtists: updatedRecent });

      const topLikedCount = Object.keys(artistPreferences).length;
      console.log(`Smart selection (offset ${offset}): ${selectedArtists.length} artists (learned from ${topLikedCount} liked artists)`);

      // CONCURRENT API CALLS with timeout: Fetch tracks from all artists in parallel
      const trackPromises = selectedArtists.map(async (artistId) => {
        try {
          const timeout = new Promise((_, reject) => 
            setTimeout(() => reject(new Error('Timeout')), 5000)
          );
          const request = spotify.artists.topTracks(artistId, 'US');
          const topTracks = await Promise.race([request, timeout]) as any;
          return topTracks.tracks.slice(0, tracksPerArtist);
        } catch (err) {
          console.error(`Failed to get top tracks for artist ${artistId}`);
          return [];
        }
      });

      const trackResults = await Promise.allSettled(trackPromises);
      trackResults.forEach(result => {
        if (result.status === 'fulfilled') {
          result.value.forEach((track: any) => {
            if (!seenTrackIds.has(track.id)) {
              seenTrackIds.add(track.id);
              if (track.preview_url) {
                allTracks.unshift(track);
              } else {
                allTracks.push(track);
              }
            }
          });
        }
      });

      // SMART DISCOVERY: Only discover related artists occasionally (every 3rd fetch) to reduce API calls
      if (offset % 3 === 0 && Object.keys(artistPreferences).length > 0) {
        const sortedByLikes = Object.entries(artistPreferences)
          .sort(([, a], [, b]) => b - a)
          .slice(0, 2) // Only top 2 artists
          .map(([id]) => id);

        // Concurrent related artist discovery with timeout
        const relatedPromises = sortedByLikes.map(async (artistId) => {
          try {
            const timeout = new Promise((_, reject) => 
              setTimeout(() => reject(new Error('Timeout')), 5000)
            );
            const request = spotify.artists.relatedArtists(artistId);
            const relatedArtists = await Promise.race([request, timeout]) as any;
            return relatedArtists.artists.slice(0, 3).map((a: any) => a.id);
          } catch {
            return [];
          }
        });

        const relatedResults = await Promise.allSettled(relatedPromises);
        const newRelatedIds = new Set<string>();
        
        relatedResults.forEach(result => {
          if (result.status === 'fulfilled') {
            result.value.forEach((id: string) => newRelatedIds.add(id));
          }
        });

        if (newRelatedIds.size > 0) {
          const currentDiscovered = session?.discoveredRelatedArtists || [];
          const updatedDiscovered = Array.from(new Set([...currentDiscovered, ...Array.from(newRelatedIds)]));
          await storage.updateSwipeSession(sessionId, playlistId, { discoveredRelatedArtists: updatedDiscovered });
          console.log(`Discovered ${newRelatedIds.size} new related artists`);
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
      // Check authentication first
      if (!isAuthenticated(req.session)) {
        return res.status(401).json({ 
          error: "Not authenticated",
          details: "Please connect your Spotify account first"
        });
      }

      const { playlistId } = req.params;
      const { trackId, artistIds } = req.body;

      if (!trackId) {
        return res.status(400).json({ error: "Missing trackId" });
      }

      const spotify = await getUncachableSpotifyClient(req.session);
      
      const trackUri = `spotify:track:${trackId}`;
      const response = await spotify.playlists.addItemsToPlaylist(playlistId, [trackUri]);

      // Learn from this like: track artist preferences
      if (artistIds && Array.isArray(artistIds)) {
        const sessionId = req.session.id;
        let session = await storage.getSwipeSession(sessionId, playlistId);
        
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
            discoveredRelatedArtists: [],
            recentlyServedArtists: []
          };
          await storage.saveSwipeSession(sessionId, session);
        }
        
        const preferences = session.artistPreferences || {};
        artistIds.forEach((artistId: string) => {
          preferences[artistId] = (preferences[artistId] || 0) + 1;
        });
        await storage.updateSwipeSession(sessionId, playlistId, { artistPreferences: preferences });
        console.log(`✨ Learning: Artist preferences updated (${artistIds.join(', ')} now have ${artistIds.map(id => preferences[id]).join(', ')} likes)`);
      }

      res.json({ success: true, snapshot_id: (response as any)?.snapshot_id });
    } catch (error: any) {
      console.error("Error adding track to playlist:", error, "Status:", error.statusCode, "Body:", error.body);
      
      // Extract Spotify error status code
      const statusCode = error.statusCode || error.body?.error?.status || 500;
      let userMessage = "Failed to add track to playlist";
      let details = "";
      
      // Map Spotify errors to user-friendly messages
      if (statusCode === 403) {
        userMessage = "Permission Denied";
        details = "This playlist may not be yours, or you don't have permission to modify it. Try selecting a playlist you own.";
      } else if (statusCode === 401) {
        userMessage = "Authentication Error";
        details = "Your Spotify session has expired. Please reconnect your account.";
      } else if (statusCode === 404) {
        userMessage = "Playlist Not Found";
        details = "The playlist could not be found. It may have been deleted.";
      } else {
        // Preserve original error message for unknown cases
        details = error.body?.error?.message || error.message || "An unexpected error occurred";
      }
      
      res.status(statusCode).json({ 
        error: userMessage,
        details: details
      });
    }
  });

  app.delete("/api/playlists/:playlistId/tracks/:trackId", async (req, res) => {
    try {
      const { playlistId, trackId } = req.params;

      const spotify = await getUncachableSpotifyClient(req.session);
      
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
