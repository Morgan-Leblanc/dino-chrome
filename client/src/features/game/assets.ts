import forest from '../../assets/backgrounds/Forest.png';
import cloud from '../../assets/obstacles/cloud.png';
import hearth from '../../assets/obstacles/hearth.png';
import time from '../../assets/obstacles/time.png';
import scroll from '../../assets/others/scroll.png';
import music from '../../assets/music/longtrainrunning.mp3';
import type { ObstacleType } from './engine/types';

export const OBSTACLE_SPRITES: Record<ObstacleType, string> = { cloud, hearth, time };
export const SCROLL_SPRITE = scroll;
export const BACKGROUND_SPRITE = forest;
/** The background tile is twice as wide as it is tall (128 x 64). */
export const BACKGROUND_RATIO = 2;
export const GAME_MUSIC = music;
