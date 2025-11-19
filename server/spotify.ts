import { SpotifyApi, AccessToken } from "@spotify/web-api-ts-sdk";

const clientId = process.env.SPOTIFY_CLIENT_ID!;
const clientSecret = process.env.SPOTIFY_CLIENT_SECRET!;

// Get redirect URI based on environment
function getRedirectUri() {
  // Check if running in production (published deployment)
  if (process.env.REPLIT_DEPLOYMENT === '1') {
    if (!process.env.REPLIT_DOMAINS) {
      throw new Error('REPLIT_DOMAINS not set in published deployment');
    }
    
    // REPLIT_DOMAINS is a comma-separated list, filter out empty entries
    const domains = process.env.REPLIT_DOMAINS
      .split(',')
      .map(d => d.trim())
      .map(d => d.replace(/^https?:\/\//, '')) // Strip any accidental protocol prefix
      .filter(d => d.length > 0);
    
    if (domains.length === 0) {
      throw new Error('REPLIT_DOMAINS contains no valid domains');
    }
    
    const domain = domains[0];
    console.log(`[Spotify OAuth] Using production domain: ${domain}`);
    return `https://${domain}/api/auth/callback`;
  }
  
  // Check if running in development on Replit
  const replitDevDomain = process.env.REPLIT_DEV_DOMAIN;
  if (replitDevDomain) {
    console.log(`Using dev domain: ${replitDevDomain}`);
    return `https://${replitDevDomain}/api/auth/callback`;
  }
  
  // Fallback to localhost for local development
  console.log('Using localhost for local development');
  return 'http://localhost:5000/api/auth/callback';
}

// In-memory token storage (for demo purposes)
let userTokens: AccessToken | null = null;

// Generate authorization URL
export function getAuthorizationUrl(): string {
  const redirectUri = getRedirectUri();
  const scopes = [
    'playlist-read-private',
    'playlist-read-collaborative',
    'playlist-modify-private',
    'playlist-modify-public',
    'user-read-email',
    'user-read-private',
    'user-library-read',
    'user-library-modify',
    'user-read-playback-state',
    'user-modify-playback-state',
    'user-read-currently-playing',
    'user-read-recently-played',
    'user-top-read'
  ].join(' ');

  const authUrl = `https://accounts.spotify.com/authorize?` +
    `client_id=${clientId}&` +
    `response_type=code&` +
    `redirect_uri=${encodeURIComponent(redirectUri)}&` +
    `scope=${encodeURIComponent(scopes)}`;

  return authUrl;
}

// Exchange authorization code for access token
export async function exchangeCodeForToken(code: string): Promise<void> {
  const redirectUri = getRedirectUri();
  
  const response = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'Authorization': 'Basic ' + Buffer.from(`${clientId}:${clientSecret}`).toString('base64')
    },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: redirectUri
    })
  });

  if (!response.ok) {
    const error = await response.text();
    console.error('Token exchange failed:', error);
    throw new Error(`Failed to exchange code for token: ${error}`);
  }

  const data = await response.json();
  
  userTokens = {
    access_token: data.access_token,
    token_type: 'Bearer',
    expires_in: data.expires_in,
    refresh_token: data.refresh_token,
    expires: Date.now() + (data.expires_in * 1000)
  };
  
  console.log('Successfully authenticated with Spotify');
}

// Refresh access token
async function refreshAccessToken(): Promise<void> {
  if (!userTokens?.refresh_token) {
    throw new Error('No refresh token available');
  }

  const response = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'Authorization': 'Basic ' + Buffer.from(`${clientId}:${clientSecret}`).toString('base64')
    },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: userTokens.refresh_token
    })
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Failed to refresh token: ${error}`);
  }

  const data = await response.json();
  
  userTokens = {
    access_token: data.access_token,
    token_type: 'Bearer',
    expires_in: data.expires_in,
    refresh_token: data.refresh_token || userTokens.refresh_token,
    expires: Date.now() + (data.expires_in * 1000)
  };
}

// Check if user is authenticated
export function isAuthenticated(): boolean {
  return userTokens !== null;
}

// Get Spotify client (refreshes token if needed)
export async function getUncachableSpotifyClient(): Promise<SpotifyApi> {
  if (!userTokens) {
    throw new Error('User not authenticated');
  }

  // Check if token is expired or about to expire (within 5 minutes)
  if (userTokens.expires && userTokens.expires < Date.now() + 300000) {
    await refreshAccessToken();
  }

  const spotify = SpotifyApi.withAccessToken(clientId, userTokens);
  return spotify;
}

// Logout (clear tokens)
export function logout(): void {
  userTokens = null;
}
