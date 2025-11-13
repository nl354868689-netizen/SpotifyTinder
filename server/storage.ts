import { SwipeSession } from "@shared/schema";

export interface IStorage {
  getSwipeSession(playlistId: string): Promise<SwipeSession | undefined>;
  saveSwipeSession(session: SwipeSession): Promise<void>;
  updateSwipeSession(playlistId: string, updates: Partial<SwipeSession>): Promise<void>;
  deleteSwipeSession(playlistId: string): Promise<void>;
}

export class MemStorage implements IStorage {
  private sessions: Map<string, SwipeSession>;

  constructor() {
    this.sessions = new Map();
  }

  async getSwipeSession(playlistId: string): Promise<SwipeSession | undefined> {
    return this.sessions.get(playlistId);
  }

  async saveSwipeSession(session: SwipeSession): Promise<void> {
    this.sessions.set(session.playlistId, session);
  }

  async updateSwipeSession(playlistId: string, updates: Partial<SwipeSession>): Promise<void> {
    const existing = this.sessions.get(playlistId);
    if (existing) {
      this.sessions.set(playlistId, { ...existing, ...updates });
    }
  }

  async deleteSwipeSession(playlistId: string): Promise<void> {
    this.sessions.delete(playlistId);
  }
}

export const storage = new MemStorage();
