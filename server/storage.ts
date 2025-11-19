import { SwipeSession } from "@shared/schema";

export interface IStorage {
  getSwipeSession(sessionId: string, playlistId: string): Promise<SwipeSession | undefined>;
  saveSwipeSession(sessionId: string, session: SwipeSession): Promise<void>;
  updateSwipeSession(sessionId: string, playlistId: string, updates: Partial<SwipeSession>): Promise<void>;
  deleteSwipeSession(sessionId: string, playlistId: string): Promise<void>;
}

export class MemStorage implements IStorage {
  private sessions: Map<string, SwipeSession>;

  constructor() {
    this.sessions = new Map();
  }

  private getKey(sessionId: string, playlistId: string): string {
    return `${sessionId}:${playlistId}`;
  }

  async getSwipeSession(sessionId: string, playlistId: string): Promise<SwipeSession | undefined> {
    return this.sessions.get(this.getKey(sessionId, playlistId));
  }

  async saveSwipeSession(sessionId: string, session: SwipeSession): Promise<void> {
    this.sessions.set(this.getKey(sessionId, session.playlistId), session);
  }

  async updateSwipeSession(sessionId: string, playlistId: string, updates: Partial<SwipeSession>): Promise<void> {
    const key = this.getKey(sessionId, playlistId);
    const existing = this.sessions.get(key);
    if (existing) {
      this.sessions.set(key, { ...existing, ...updates });
    }
  }

  async deleteSwipeSession(sessionId: string, playlistId: string): Promise<void> {
    this.sessions.delete(this.getKey(sessionId, playlistId));
  }
}

export const storage = new MemStorage();
