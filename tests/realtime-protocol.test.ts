import { describe, expect, it } from 'vitest';
import { parseCampusChatMessage, parseCampusPlayer } from '../src/realtime/protocol';

describe('parseCampusPlayer', () => {
  it('accepts a valid player presence payload', () => {
    expect(parseCampusPlayer({
      userId: 'student-123',
      displayName: 'João',
      tile: { col: 10, row: 13 }
    })).toEqual({
      userId: 'student-123',
      displayName: 'João',
      tile: { col: 10, row: 13 }
    });
  });

  it('rejects positions outside the campus grid', () => {
    expect(parseCampusPlayer({
      userId: 'student-123',
      displayName: 'João',
      tile: { col: 22, row: 13 }
    })).toBeNull();
  });

  it('rejects incomplete or malformed presence payloads', () => {
    expect(parseCampusPlayer(null)).toBeNull();
    expect(parseCampusPlayer({ userId: 'student-123', displayName: '   ', tile: { col: 1, row: 1 } })).toBeNull();
  });

  it('limits display names to twenty characters', () => {
    const player = parseCampusPlayer({
      userId: 'student-123',
      displayName: 'Nome muito comprido para o jogo',
      tile: { col: 1, row: 1 }
    });
    expect(player?.displayName).toHaveLength(20);
  });
});

describe('parseCampusChatMessage', () => {
  it('accepts a valid chat message', () => {
    expect(parseCampusChatMessage({
      id: 'message-1',
      userId: 'student-123',
      displayName: 'João',
      message: 'Bora pra cantina?',
      sentAt: '2026-12-02T14:00:00.000Z'
    })?.message).toBe('Bora pra cantina?');
  });

  it('rejects empty messages and invalid timestamps', () => {
    expect(parseCampusChatMessage({
      id: 'message-1',
      userId: 'student-123',
      displayName: 'João',
      message: '   ',
      sentAt: 'not-a-date'
    })).toBeNull();
  });

  it('limits incoming messages to 120 characters', () => {
    const message = parseCampusChatMessage({
      id: 'message-1',
      userId: 'student-123',
      displayName: 'João',
      message: 'a'.repeat(160),
      sentAt: '2026-12-02T14:00:00.000Z'
    });
    expect(message?.message).toHaveLength(120);
  });
});
