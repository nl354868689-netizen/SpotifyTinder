import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { SpotifyPlaylist } from "@shared/schema";
import PlaylistSelection from "./playlist-selection";
import SwipeView from "./swipe-view";
import SpotifyConnect from "./spotify-connect";

export default function Home() {
  const [selectedPlaylist, setSelectedPlaylist] = useState<SpotifyPlaylist | null>(null);

  const { data: authStatus, isLoading } = useQuery<{ connected: boolean }>({
    queryKey: ["/api/auth/status"],
    retry: 1,
  });

  if (isLoading || !authStatus?.connected) {
    return <SpotifyConnect />;
  }

  if (selectedPlaylist) {
    return (
      <SwipeView
        playlist={selectedPlaylist}
        onBack={() => setSelectedPlaylist(null)}
      />
    );
  }

  return <PlaylistSelection onSelectPlaylist={setSelectedPlaylist} />;
}
