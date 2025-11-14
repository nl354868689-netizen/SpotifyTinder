# SwipeTune - Spotify Playlist Maker

A Tinder-style music discovery app that helps users find and add songs to their Spotify playlists through an intuitive swipe interface.

## Project Overview

SwipeTune integrates with Spotify using Replit's Spotify connector to provide personalized song recommendations. Users can swipe right to add songs to their playlist or swipe left to skip them.

## Key Features

### Core Functionality
- **Spotify Authentication**: Seamless authentication using Replit Spotify connector
- **Playlist Selection**: Browse and select from user's Spotify playlists
- **Swipe Interface**: Tinder-style card swipes with smooth animations (framer-motion)
- **Smart Recommendations**: Artist-seeded recommendations that evolve based on liked songs
- **Track Filtering**: Never shows the same liked or rejected song twice in a session
- **Progress Tracking**: Visual indicator showing songs added to playlist
- **Onboarding**: First-time user tutorial explaining swipe gestures

### Extended Features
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
  - `GET /api/playlists/:id/artists`: Extract artist IDs from playlist
  - `GET /api/recommendations`: Get song recommendations with filter support (genre, popularity, year)
  - `POST /api/playlists/:id/tracks`: Add track to playlist
  - `DELETE /api/playlists/:playlistId/tracks/:trackId`: Remove track from playlist (undo)

- **Spotify Integration**:
  - Uses `@spotify/web-api-ts-sdk`
  - Replit connector handles OAuth and token refresh
  - Varies recommendation parameters (energy, danceability, popularity) for diversity
  - Supports genre seeds, popularity range, and release year filtering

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
- Spotify connector must be authorized in Replit
- Node.js 20+

### Running Locally
```bash
npm run dev
```
This starts both Express server (backend) and Vite dev server (frontend) on port 5000.

### Environment
- All Spotify credentials handled by Replit connector
- No manual API key configuration needed

## Tech Stack

- **Frontend**: React, TypeScript, Tailwind CSS, shadcn/ui, Framer Motion
- **Backend**: Express, TypeScript
- **API**: Spotify Web API SDK
- **State**: TanStack Query (React Query v5)
- **Build**: Vite
- **Auth**: Replit Spotify Connector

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

Tracked per playlist session (in-memory):
- `seedArtistIds`: Current 5 artists used for recommendations (evolves as user likes songs)
- `likedTrackIds`: All tracks added to playlist (prevents re-showing)
- `rejectedTrackIds`: All tracks swiped left (prevents re-showing)
- `allTracks`: Queue of recommendation tracks to display
- `currentIndex`: Position in the deck
- `fetchCounter`: Offset for API parameter variation

## Testing

The app has been tested for:
- Authentication flow
- Playlist loading and selection
- Swipe gestures and button interactions
- Track adding to Spotify
- Seed evolution based on likes
- Error handling and loading states

## Recent Changes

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
If you encounter OAuth errors ("Bad OAuth request"), ensure your Spotify app is properly configured:
1. Go to https://developer.spotify.com/dashboard
2. Select your Spotify app
3. Under Settings → User Management, add your Spotify account email address
4. Re-authorize the Replit Spotify connector
5. Restart the application workflow

This is required when your Spotify app is in Development Mode, which limits access to explicitly whitelisted users.

## Credits

Built using:
- Replit's Spotify connector for seamless auth
- Spotify Web API for music data
- shadcn/ui for beautiful, accessible components
- Framer Motion for smooth swipe animations
