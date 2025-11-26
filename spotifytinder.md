# SwipeTune - Spotify Playlist Maker

A Tinder-style music discovery app that helps users find and add songs to their Spotify playlists through an intuitive swipe interface.

## Project Overview

SwipeTune integrates with Spotify using Replit's Spotify connector to provide personalized song recommendations. Users can swipe right to add songs to their playlist or swipe left to skip them.

## Key Features

### Core Functionality
- **Spotify Authentication**: Seamless authentication using Replit Spotify connector
- **Playlist Selection**: Browse and select from user's Spotify playlists
- **Swipe Interface**: Tinder-style card swipes with smooth animations (framer-motion)
- **Smart Discovery**: Finds music from playlist artists and their related artists that evolves as you like songs
- **Track Filtering**: Never shows songs already in the playlist, previously liked, or previously rejected
- **Progress Tracking**: Visual indicator showing songs added to playlist
- **Onboarding**: First-time user tutorial explaining swipe gestures

### Extended Features
- **Auto-Play on Spotify**: Songs automatically play on user's Spotify device when cards become visible, letting users listen while deciding whether to swipe. Falls back to 30-second preview if Spotify playback fails (requires Spotify Premium for full tracks).
- **Undo Functionality**: Undo button that restores the last swiped card and removes it from Spotify playlist if applicable
- **Swipe History View**: Dedicated page showing all liked and rejected songs with album art, organized in tabs
- **Advanced Filtering**: Filter recommendations by genre (multi-select), popularity range (0-100), and release date range

## Architecture

### Frontend (React + TypeScript)
- **Pages**:
  - `home.tsx`: Main router handling auth state and navigation
  - `spotify-connect.tsx`: Auth status and connection UI
  - `playlist-selection.tsx`: Grid view of user's playlists
  - `swipe-view.tsx`: Main swipe interface with card stack, undo button, and filter dialog
  - `swipe-history.tsx`: History view with liked/rejected tabs

- **Components**:
  - `SwipeCard`: Draggable card with album art, song info, preview playback
  - `ActionButtons`: Skip/Like buttons below cards
  - `FilterDialog`: Advanced filtering UI with genre, popularity, and date controls
  - `ProgressBar`: Shows number of songs added
  - `PlaylistGrid`: Grid layout of playlists
  - `EmptyState`: Shown when recommendations run out
  - `OnboardingOverlay`: Tutorial for first-time users

### Backend (Express + TypeScript)
- **API Routes**:
  - `GET /api/auth/status`: Check Spotify connection status
  - `GET /api/playlists`: Fetch user's Spotify playlists
  - `GET /api/playlists/:id/artists`: Extract artist IDs and existing track IDs from playlist (with pagination)
  - `GET /api/recommendations`: Smart recommendations with learning
    - Builds weighted pool from playlist artists (liked artists get 2-5x weight)
    - Filters out recently served artists (last 30)
    - Fetches 10 artists concurrently with timeouts
    - Every 3rd fetch: discovers related artists from top liked artists
  - `POST /api/playlists/:id/tracks`: Add track to playlist AND update artist preferences
  - `DELETE /api/playlists/:playlistId/tracks/:trackId`: Remove track from playlist (undo)

- **Spotify Integration**:
  - Uses `@spotify/web-api-ts-sdk`
  - Direct OAuth 2.0 implementation with automatic token refresh
  - Discovery system uses Artist Top Tracks and Related Artists APIs
  - Supports popularity range and release year filtering

### State Management
- React Query for API calls and caching
- Local state for swipe session (liked/rejected tracks, current seeds)
- localStorage for onboarding completion

## Design System

**Colors** (Spotify brand):
- Primary Green: #1DB954
- Black: #191414
- Uses shadcn/ui components with Tailwind CSS

**Typography**:
- Font: Circular (Spotify's brand font)
- Fallbacks: system sans-serif

## Known Limitations

### Spotify API Constraints
The Spotify Recommendations API has inherent limitations:
- Returns a maximum of 50 tracks per request
- May return duplicate tracks across multiple requests with same seeds
- Limited to 5 seed artists per request

### Current Behavior
- App filters out previously liked/rejected tracks to avoid duplicates
- When Spotify returns only tracks already seen, the deck may become empty
- Users can click "Start Over" to reset and get fresh recommendations with original seeds
- This is a known limitation of the Spotify API, not a bug

### Potential Enhancements (Future)
- Implement seed rotation algorithm to try different artist combinations
- Add genre/mood filters to expand recommendation diversity
- Cache more historical data to better avoid duplicates
- Implement "refresh" mechanism that tries alternative seed strategies

## Development

### Prerequisites
- Spotify Developer app with Client ID and Secret stored in Replit Secrets
- Node.js 20+

### Running Locally
```bash
npm run dev
```
This starts both Express server (backend) and Vite dev server (frontend) on port 5000.

### Environment
- `SPOTIFY_CLIENT_ID`: Your Spotify app's Client ID (stored in Replit Secrets)
- `SPOTIFY_CLIENT_SECRET`: Your Spotify app's Client Secret (stored in Replit Secrets)
- OAuth redirect URI must be configured in Spotify Developer Dashboard

### Spotify App Setup
1. Create a Spotify app at https://developer.spotify.com/dashboard
2. Add your Spotify account email to User Management (required for Development Mode)
3. Add the OAuth redirect URI to your app settings:
   - Format: `https://<your-replit-domain>/api/auth/callback`
4. Store Client ID and Secret in Replit Secrets

## Tech Stack

- **Frontend**: React, TypeScript, Tailwind CSS, shadcn/ui, Framer Motion
- **Backend**: Express, TypeScript
- **API**: Spotify Web API SDK
- **State**: TanStack Query (React Query v5)
- **Build**: Vite
- **Auth**: Direct Spotify OAuth 2.0 with Authorization Code Flow

## File Structure
```
client/
  src/
    components/     # Reusable UI components
    pages/          # Route pages
    lib/            # Utilities (queryClient, etc.)
server/
  routes.ts         # API endpoints
  spotify.ts        # Spotify client setup
  storage.ts        # In-memory session storage
shared/
  schema.ts         # TypeScript types and Zod schemas
```

## User Journey

1. User lands on app → Auth status checked
2. If connected → Show playlist selection screen
3. User selects playlist → Extract artist seeds from playlist tracks
4. Load initial recommendations → Show swipe cards
5. User swipes:
   - Right: Add to playlist + update seeds with song's artists
   - Left: Mark as rejected + never show again
6. As deck thins (<10 cards) → Auto-fetch more recommendations with varied parameters
7. When no new tracks available → Show "Start Over" option

## Session Data

### User Sessions
Each visitor gets a unique session (managed by express-session) that stores:
- Spotify OAuth tokens (access token, refresh token, expiry)
- Session ID (used to isolate swipe session data)
- Session expires after 7 days or on browser close

### Swipe Session Data
Tracked per user + playlist combination (in-memory, keyed by `sessionId:playlistId`):
- `seedArtistIds`: Initial artist seeds from playlist
- `addedTrackIds`: All tracks added to playlist (prevents re-showing)
- `rejectedTrackIds`: All tracks swiped left (prevents re-showing)
- `artistPreferences`: Map of artistId → like count (learning signal)
- `discoveredRelatedArtists`: Artists found via Related Artists API
- `recentlyServedArtists`: Last 30 artists shown (prevents immediate repeats)

## Testing

The app has been tested for:
- Authentication flow
- Playlist loading and selection
- Swipe gestures and button interactions
- Track adding to Spotify
- Seed evolution based on likes
- Error handling and loading states

## Recent Changes

### November 19, 2025 (Latest)
- **Duplicate Track Filtering**: Prevents songs already in the playlist from being recommended
  - Backend fetches all existing tracks from playlist (up to 10,000 tracks with pagination)
  - Frontend maintains `existingTrackIds` state that filters out tracks already in playlist
  - When user likes a song, it's immediately added to existingTrackIds to prevent re-recommendation
  - When user undoes, track is removed from existingTrackIds so it can be recommended again
  - On reset, existingTrackIds is refreshed from playlist without clearing (prevents race condition)
  - Recommendations filter against: existing playlist tracks + liked + rejected + current deck
  - Solves issue where users would see songs they already have in their playlist

- **Multi-User Session Support**: Complete rewrite from single-user to multi-user architecture
  - Added express-session middleware for session-based authentication
  - Each visitor gets their own isolated session with separate Spotify tokens
  - Swipe session data (liked/rejected tracks, artist preferences) now scoped per user session
  - Sessions expire after 7 days or on browser close
  - **Note**: Sessions are stored in-memory and reset on server restart (users simply re-authenticate)
  - **Shareable**: App link can now be shared - each person connects with their own Spotify account

- **Session Persistence Fix**: Fixed OAuth authentication loop caused by session cookie issues
  - Added `app.set('trust proxy', 1)` to enable secure cookies behind Replit's proxy
  - Configured `sameSite: 'none'` for production OAuth redirects across domains
  - Sessions now persist correctly after Spotify OAuth callback
  - Users no longer get stuck in authentication loop

- **Playback API Fix**: Fixed Spotify playback control to work correctly
  - Corrected `startResumePlayback` API call to use positional parameters instead of object
  - Added authentication guard to prevent playback calls when not logged in
  - Implemented proper HTTP status codes (401/403/404) for different error scenarios
  - Enhanced error messages with specific guidance:
    - 403: "Spotify Premium Required" 
    - 404: "No Active Device" - open Spotify app first
    - 401: "Not authenticated" - connect Spotify account
  - Added detailed error logging for diagnostics

- **Production OAuth Fix**: Fixed OAuth redirect URI for published deployments
  - Updated `getRedirectUri()` to use correct Replit environment variables (`REPLIT_DEPLOYMENT` and `REPLIT_DOMAINS`)
  - Added robust validation: filters empty domains, strips protocol prefixes, fails fast on misconfiguration
  - Includes logging for visibility into which domain is being used
  - Ensures OAuth works correctly on published app (https://spotifytinder.replit.app)
  - **Action Required**: User must republish app for fix to take effect in production

- **Auto-Play on Swipe**: Implemented automatic Spotify playback when cards become visible
  - Songs automatically start playing when card appears at the top of the stack
  - Users can listen while deciding whether to swipe left or right
  - Token-based system prevents stale playback from processing for cards that are no longer visible
  - Gracefully falls back to 30-second preview if Spotify playback fails or user doesn't have Premium
  - Requires active Spotify device (phone, desktop, or web player) for full track playback

- **Smart Learning Algorithm**: Implemented intelligent recommendation system that learns from user behavior
  - Tracks artist preferences: counts how many times user likes songs from each artist
  - Weighted random selection: liked artists appear 2-5x more often in recommendations
  - Related artist discovery: finds similar artists from user's top 3 most-liked artists
  - Short-term exclusion: tracks last 30 served artists to prevent immediate repeats
  - Performance optimized: 10 concurrent API calls with 5-second timeouts
  - Continuous improvement: recommendations get better as user swipes more

- **Direct OAuth Implementation**: Migrated from Replit connector to direct Spotify OAuth 2.0
  - Uses custom credentials stored in Replit Secrets for full control
  - Implements authorization code flow with automatic token refresh

### November 14, 2025
- **Undo Functionality**: Added undo button to restore last swiped card and remove from Spotify playlist
- **Swipe History View**: Created history page with liked/rejected song tabs and album art display
- **Advanced Filtering**: Implemented filter dialog with genre multi-select, popularity slider, and date range
- Fixed query cache invalidation to prevent stale data issues
- Enhanced seed update logic to use newly liked song's artists
- Improved Button component usage to follow Shadcn best practices

### Earlier
- Implemented rejected track filtering to never repeat skipped songs
- Added parameter variation (energy, danceability) based on fetch offset for diversity
- Fixed action buttons to use proper Shadcn component wrapping
- Added comprehensive error handling and fallback mechanisms
- Improved reset functionality to clear all session tracking

## Known Issues

### Spotify OAuth Configuration
If you encounter OAuth errors, ensure your Spotify app is properly configured:

**Development Mode Requirements:**
1. Go to https://developer.spotify.com/dashboard
2. Select your app
3. Under Settings → User Management, add your Spotify account email
4. Under Settings → Redirect URIs, add your Replit callback URL:
   - Format: `https://<your-replit-domain>/api/auth/callback`
5. Save changes and click "Connect with Spotify" in the app

Development Mode limits access to explicitly whitelisted users.

## Credits

Built using:
- Spotify Web API for music data and OAuth authentication
- shadcn/ui for beautiful, accessible components
- Framer Motion for smooth swipe animations
