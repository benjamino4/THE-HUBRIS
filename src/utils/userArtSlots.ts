import { Character } from '../types';

export interface ImageAssetSpec {
  id: string;
  fileName: string;
  publicPath: string;
  aspectRatio: string;
  artStyle: string;
  usage: string;
  required: boolean;
}

export const NEBULA_BG_PATH = '';
export const KNIGHT_ART_PATH = '';

export function resolveUserUploadedCharacterArt(
  character: Pick<Character, 'id' | 'imageUrl' | 'isMonster' | 'monsterTier'>
): {
  customUrl: string | null;
  localPublicPath: string | null;
} {
  const trimmed = character.imageUrl?.trim() ?? '';
  if (trimmed) {
    return {
      customUrl: trimmed,
      localPublicPath: null,
    };
  }

  return {
    customUrl: null,
    localPublicPath: null,
  };
}

export const USER_IMAGE_ASSET_MANIFEST: ImageAssetSpec[] = [];
