import boy from '../../assets/characters/boy.gif';
import girl from '../../assets/characters/girl.gif';

export type CharacterId = 'boy' | 'girl';

export interface Character {
  id: CharacterId;
  name: string;
  sprite: string;
}

export const CHARACTERS: readonly Character[] = [
  { id: 'boy', name: 'Scott', sprite: boy },
  { id: 'girl', name: 'Belinda', sprite: girl }
];

export const isCharacterId = (value: unknown): value is CharacterId =>
  CHARACTERS.some((character) => character.id === value);

export const getCharacter = (id: CharacterId): Character =>
  CHARACTERS.find((character) => character.id === id) ?? (CHARACTERS[0] as Character);
