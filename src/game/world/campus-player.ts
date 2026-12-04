import type { AvatarPalette } from './avatar';
import type { GridPoint } from './isometric';

export interface CampusPlayer {
  userId: string;
  displayName: string;
  tile: GridPoint;
  avatar?: AvatarPalette;
}
