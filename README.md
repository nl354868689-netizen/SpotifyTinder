# SwipeTune - Spotify Playlist Maker

A Tinder-style music discovery app that helps you find and add songs to your Spotify playlists through an intuitive swipe interface.

![SwipeTune](https://img.shields.io/badge/Spotify-1DB954?style=for-the-badge&logo=spotify&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-43853D?style=for-the-badge&logo=node.js&logoColor=white)

## Features

- **Spotify Authentication**: Secure OAuth 2.0 login with your Spotify account
- **Playlist Selection**: Browse and select from your Spotify playlists
- **Swipe Interface**: Tinder-style card swipes with smooth animations
- **Smart Discovery**: Finds music from playlist artists and related artists that evolves as you like songs
- **Auto-Play**: Songs automatically play on your Spotify device when cards appear
- **Track Filtering**: Never shows songs already in your playlist or previously rejected
- **Undo Functionality**: Undo your last swipe and remove the song from the playlist
- **Swipe History**: View all your liked and rejected songs
- **Advanced Filtering**: Filter by genre, popularity, and release date

## Prerequisites

Before you begin, ensure you have the following installed:

- [Node.js](https://nodejs.org/) (v18 or higher)
- [npm](https://www.npmjs.com/) (comes with Node.js)
- A [Spotify Developer Account](https://developer.spotify.com/)

## Spotify App Setup

1. Go to the [Spotify Developer Dashboard](https://developer.spotify.com/dashboard)
2. Click "Create App"
3. Fill in the app details:
   - **App Name**: SwipeTune (or any name you prefer)
   - **App Description**: Music discovery app
   - **Redirect URI**: `http://localhost:5000/api/auth/callback`
   - **APIs used**: Check "Web API"
4. Click "Save"
5. Go to your app's settings and note down:
   - **Client ID**
   - **Client Secret** (click "View Client Secret")

### Important: Add Test Users (Development Mode)

While your Spotify app is in Development Mode, only users explicitly added can use it:

1. In your Spotify app dashboard, go to "Settings"
2. Scroll to "User Management"
3. Add the email addresses of anyone who will use the app

## Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/YOUR_USERNAME/swipetune.git
   cd swipetune
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Create environment file**
   
   Create a `.env` file in the root directory:
   ```env
   SPOTIFY_CLIENT_ID=your_spotify_client_id_here
   SPOTIFY_CLIENT_SECRET=your_spotify_client_secret_here
   SESSION_SECRET=any_random_string_for_session_encryption
   ```

   Replace the values with your actual Spotify credentials.

4. **Start the development server**
   ```bash
   npm run dev
   ```

5. **Open the app**
   
   Navigate to `http://localhost:5000` in your browser.

## Project Structure

```
swipetune/
├── client/                 # Frontend React application
│   └── src/
│       ├── components/     # Reusable UI components
│       ├── pages/          # Route pages
│       ├── hooks/          # Custom React hooks
│       └── lib/            # Utilities
├── server/                 # Backend Express server
│   ├── routes.ts           # API endpoints
│   ├── spotify.ts          # Spotify client setup
│   └── storage.ts          # In-memory session storage
├── shared/                 # Shared types and schemas
│   └── schema.ts           # TypeScript types
└── package.json
```

## How It Works

1. **Connect Spotify**: Log in with your Spotify account
2. **Select Playlist**: Choose which playlist to add songs to
3. **Discover Music**: Swipe through song recommendations
   - **Swipe Right** or tap the heart: Add song to your playlist
   - **Swipe Left** or tap X: Skip the song
4. **Smart Learning**: The app learns your preferences and shows more songs from artists you like
5. **Listen While Swiping**: Songs auto-play on your active Spotify device

## Tech Stack

- **Frontend**: React, TypeScript, Tailwind CSS, shadcn/ui, Framer Motion
- **Backend**: Express.js, TypeScript
- **API**: Spotify Web API
- **State Management**: TanStack Query (React Query v5)
- **Build Tool**: Vite
- **Authentication**: OAuth 2.0 with Authorization Code Flow

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/auth/status` | GET | Check Spotify connection status |
| `/api/auth/login` | GET | Initiate Spotify OAuth login |
| `/api/auth/callback` | GET | OAuth callback handler |
| `/api/auth/logout` | POST | Log out and clear session |
| `/api/playlists` | GET | Get user's playlists |
| `/api/playlists/:id/artists` | GET | Get artists from playlist |
| `/api/recommendations` | GET | Get song recommendations |
| `/api/playlists/:id/tracks` | POST | Add track to playlist |
| `/api/playlists/:id/tracks/:trackId` | DELETE | Remove track from playlist |
| `/api/playback/play` | POST | Start playback on Spotify |

## Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `SPOTIFY_CLIENT_ID` | Your Spotify app's Client ID | Yes |
| `SPOTIFY_CLIENT_SECRET` | Your Spotify app's Client Secret | Yes |
| `SESSION_SECRET` | Secret for session encryption | Yes |
| `PORT` | Server port (default: 5000) | No |

## Troubleshooting

### "Invalid redirect URI" error
- Make sure `http://localhost:5000/api/auth/callback` is added to your Spotify app's Redirect URIs in the dashboard

### "User not registered" error
- Your Spotify app is in Development Mode
- Add your Spotify email to the app's User Management section

### Songs won't play automatically
- Open Spotify on your phone, desktop, or web player first
- The app needs an active Spotify device to play tracks
- Full track playback requires Spotify Premium (falls back to 30-second previews)

### Session expires after server restart
- Sessions are stored in memory and reset when the server restarts
- Simply log in again with Spotify

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is open source and available under the [MIT License](LICENSE).

## Acknowledgments

- [Spotify Web API](https://developer.spotify.com/documentation/web-api/) for music data
- [shadcn/ui](https://ui.shadcn.com/) for beautiful UI components
- [Framer Motion](https://www.framer.com/motion/) for smooth animations
