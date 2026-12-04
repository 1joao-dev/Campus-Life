import type { CampusPlayer } from '../game/world/campus-player';
import type { GridPoint } from '../game/world/isometric';
import { normalizeAvatarPalette, type AvatarPalette } from '../game/world/avatar';

export interface CampusChatMessage {
  id: string;
  userId: string;
  displayName: string;
  message: string;
  sentAt: string;
}

export type CampusConnectionStatus = 'connecting' | 'connected' | 'demo' | 'offline';

const CAMPUS_COLUMNS = 22;
const CAMPUS_ROWS = 16;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseTile(value: unknown): GridPoint | null {
  if (!isRecord(value)) return null;
  const col = value.col;
  const row = value.row;

  if (
    typeof col !== 'number' ||
    typeof row !== 'number' ||
    !Number.isInteger(col) ||
    !Number.isInteger(row) ||
    col < 0 ||
    row < 0 ||
    col >= CAMPUS_COLUMNS ||
    row >= CAMPUS_ROWS
  ) return null;

  return { col, row };
}

export function parseCampusPlayer(value: unknown): CampusPlayer | null {
  if (!isRecord(value)) return null;
  const userId = value.userId;
  const displayName = value.displayName;
  const tile = parseTile(value.tile);

  if (
    typeof userId !== 'string' ||
    userId.length === 0 ||
    userId.length > 80 ||
    typeof displayName !== 'string' ||
    displayName.trim().length === 0 ||
    !tile
  ) return null;

  const avatar: AvatarPalette | undefined = isRecord(value.avatar)
    ? normalizeAvatarPalette(value.avatar)
    : undefined;

  return {
    userId,
    displayName: displayName.trim().slice(0, 20),
    tile,
    ...(avatar ? { avatar } : {})
  };
}

export function parseCampusChatMessage(value: unknown): CampusChatMessage | null {
  if (!isRecord(value)) return null;
  const id = value.id;
  const userId = value.userId;
  const displayName = value.displayName;
  const message = value.message;
  const sentAt = value.sentAt;

  if (
    typeof id !== 'string' ||
    id.length === 0 ||
    id.length > 100 ||
    typeof userId !== 'string' ||
    userId.length === 0 ||
    userId.length > 80 ||
    typeof displayName !== 'string' ||
    displayName.trim().length === 0 ||
    typeof message !== 'string' ||
    message.trim().length === 0 ||
    typeof sentAt !== 'string' ||
    !Number.isFinite(Date.parse(sentAt))
  ) return null;

  return {
    id,
    userId,
    displayName: displayName.trim().slice(0, 20),
    message: message.trim().slice(0, 120),
    sentAt
  };
}
