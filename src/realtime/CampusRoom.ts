import type { RealtimeChannel } from '@supabase/supabase-js';
import type { CampusPlayer } from '../game/world/campus-player';
import type { GridPoint } from '../game/world/isometric';
import { DEFAULT_AVATAR_PALETTE, type AvatarPalette } from '../game/world/avatar';
import { getSupabaseClient } from './client';
import {
  parseCampusChatMessage,
  parseCampusPlayer,
  type CampusChatMessage,
  type CampusConnectionStatus
} from './protocol';

export const CAMPUS_ROOM_TOPIC = 'campus:public:patio-principal';

export interface CampusRoomCallbacks {
  onPlayersChanged: (players: CampusPlayer[]) => void;
  onChatMessage: (message: CampusChatMessage) => void;
  onConnectionStatus: (status: CampusConnectionStatus) => void;
}

export class CampusRoom {
  private channel: RealtimeChannel | null = null;
  private client: ReturnType<typeof getSupabaseClient> = null;
  private userId: string | null = null;
  private connected = false;
  private currentTile: GridPoint = { col: 10, row: 13 };
  private readonly displayName: string;
  private readonly callbacks: CampusRoomCallbacks;
  private avatarPalette: AvatarPalette;
  private players = new Map<string, CampusPlayer>();
  private lastPositionSentAt = 0;
  private pendingPositionTimer: number | null = null;

  constructor(
    displayName: string,
    callbacks: CampusRoomCallbacks,
    avatarPalette: AvatarPalette = DEFAULT_AVATAR_PALETTE
  ) {
    this.displayName = displayName.trim().slice(0, 20) || 'Visitante';
    this.callbacks = callbacks;
    this.avatarPalette = { ...avatarPalette };
  }

  get isConnected(): boolean {
    return this.connected;
  }

  async connect(initialTile: GridPoint): Promise<boolean> {
    this.currentTile = { ...initialTile };
    const client = getSupabaseClient();

    if (!client) {
      this.callbacks.onConnectionStatus('demo');
      return false;
    }

    this.callbacks.onConnectionStatus('connecting');
    this.client = client;

    try {
      const { data: sessionData, error: sessionError } = await client.auth.getSession();
      if (sessionError) throw sessionError;

      let user = sessionData.session?.user ?? null;
      if (!user) {
        const { data, error } = await client.auth.signInAnonymously();
        if (error) throw error;
        user = data.user;
      }
      if (!user) throw new Error('Não foi possível iniciar uma sessão de visitante.');

      this.userId = user.id;
      const channel = client.channel(CAMPUS_ROOM_TOPIC, {
        config: {
          private: true,
          broadcast: { self: false }
        }
      });
      this.channel = channel;

      channel
        .on('presence', { event: 'sync' }, () => this.syncPresence())
        .on('presence', { event: 'join' }, () => {
          void this.publishPosition(this.currentTile);
        })
        .on('broadcast', { event: 'player-move' }, ({ payload }) => {
          const player = parseCampusPlayer(payload);
          if (!player || player.userId === this.userId) return;
          this.players.set(player.userId, player);
          this.notifyPlayers();
        })
        .on('broadcast', { event: 'chat-message' }, ({ payload }) => {
          const message = parseCampusChatMessage(payload);
          if (!message || message.userId === this.userId) return;
          this.callbacks.onChatMessage(message);
        });

      await new Promise<void>((resolve, reject) => {
        let settled = false;
        let timeoutId = 0;

        const finishWithError = (error: Error): void => {
          if (settled) return;
          settled = true;
          window.clearTimeout(timeoutId);
          reject(error);
        };

        timeoutId = window.setTimeout(() => {
          finishWithError(new Error('Tempo esgotado ao conectar ao pátio.'));
        }, 12000);

        channel.subscribe(async (status, error) => {
          if (status === 'SUBSCRIBED' && !settled) {
            try {
              const trackStatus = await channel.track({
                userId: user.id,
                displayName: this.displayName,
                tile: this.currentTile,
                avatar: this.avatarPalette
              });
              if (trackStatus !== 'ok') {
                throw new Error('Não foi possível publicar sua presença no campus.');
              }

              settled = true;
              this.connected = true;
              window.clearTimeout(timeoutId);
              this.callbacks.onConnectionStatus('connected');
              this.syncPresence();
              await this.publishPosition(this.currentTile);
              resolve();
            } catch (trackError) {
              finishWithError(
                trackError instanceof Error
                  ? trackError
                  : new Error('Falha ao registrar presença no campus.')
              );
            }
          } else if (
            status === 'CHANNEL_ERROR' ||
            status === 'TIMED_OUT' ||
            status === 'CLOSED'
          ) {
            const connectionError = error instanceof Error
              ? error
              : new Error('O canal do campus não autorizou a conexão.');

            if (settled) {
              if (this.channel === channel) {
                this.connected = false;
                this.callbacks.onConnectionStatus('offline');
                this.players.clear();
                this.notifyPlayers();
              }
            } else {
              finishWithError(connectionError);
            }
          }
        });
      });

      return true;
    } catch (error) {
      this.callbacks.onConnectionStatus('offline');
      await this.disconnect();
      throw error;
    }
  }

  updatePosition(tile: GridPoint): void {
    this.currentTile = { ...tile };
    this.schedulePositionBroadcast();
  }

  async updateAvatar(palette: AvatarPalette): Promise<void> {
    this.avatarPalette = { ...palette };
    const channel = this.channel;
    const userId = this.userId;
    if (!channel || !userId || !this.connected) return;

    const status = await channel.track({
      userId,
      displayName: this.displayName,
      tile: this.currentTile,
      avatar: this.avatarPalette
    });
    if (status !== 'ok') {
      console.warn('Não foi possível sincronizar a aparência do avatar:', status);
      return;
    }
    await this.publishPosition(this.currentTile);
  }

  async sendChat(rawMessage: string): Promise<CampusChatMessage | null> {
    const channel = this.channel;
    const userId = this.userId;
    const message = rawMessage.trim().replace(/\s+/g, ' ').slice(0, 120);
    if (!channel || !userId || !this.connected || message.length === 0) return null;

    const chatMessage: CampusChatMessage = {
      id: this.createMessageId(),
      userId,
      displayName: this.displayName,
      message,
      sentAt: new Date().toISOString()
    };

    const status = await channel.send({
      type: 'broadcast',
      event: 'chat-message',
      payload: chatMessage
    });

    return status === 'ok' ? chatMessage : null;
  }

  async disconnect(): Promise<void> {
    const channel = this.channel;
    const client = this.client;
    this.channel = null;
    this.client = null;
    this.userId = null;
    this.connected = false;
    if (this.pendingPositionTimer !== null) {
      window.clearTimeout(this.pendingPositionTimer);
      this.pendingPositionTimer = null;
    }
    this.players.clear();
    this.notifyPlayers();

    if (channel) {
      await channel.untrack().catch(() => undefined);
      if (client) await client.removeChannel(channel);
    }
  }

  private schedulePositionBroadcast(): void {
    if (!this.connected) return;
    const intervalMs = 250;
    const elapsed = Date.now() - this.lastPositionSentAt;

    if (elapsed >= intervalMs) {
      this.lastPositionSentAt = Date.now();
      void this.publishPosition(this.currentTile);
      return;
    }

    if (this.pendingPositionTimer !== null) return;
    this.pendingPositionTimer = window.setTimeout(() => {
      this.pendingPositionTimer = null;
      this.lastPositionSentAt = Date.now();
      void this.publishPosition(this.currentTile);
    }, intervalMs - elapsed);
  }

  private async publishPosition(tile: GridPoint): Promise<void> {
    const channel = this.channel;
    const userId = this.userId;
    if (!channel || !userId || !this.connected) return;

    const player: CampusPlayer = {
      userId,
      displayName: this.displayName,
      tile: { ...tile },
      avatar: this.avatarPalette
    };

    const status = await channel.send({
      type: 'broadcast',
      event: 'player-move',
      payload: player
    });

    if (status === 'ok') {
      this.lastPositionSentAt = Date.now();
    } else {
      console.warn('Não foi possível sincronizar a posição do jogador:', status);
    }
  }

  private syncPresence(): void {
    if (!this.channel || !this.userId) return;
    const state = this.channel.presenceState() as Record<string, unknown[]>;
    const nextPlayers = new Map<string, CampusPlayer>();

    for (const presences of Object.values(state)) {
      for (const presence of presences) {
        const player = parseCampusPlayer(presence);
        if (!player || player.userId === this.userId) continue;
        const latest = this.players.get(player.userId);
        nextPlayers.set(player.userId, latest ? { ...player, tile: latest.tile } : player);
      }
    }

    this.players = nextPlayers;
    this.notifyPlayers();
  }

  private notifyPlayers(): void {
    this.callbacks.onPlayersChanged([...this.players.values()]);
  }

  private createMessageId(): string {
    if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
      return crypto.randomUUID();
    }
    return Date.now().toString(36) + Math.random().toString(36).slice(2);
  }
}
