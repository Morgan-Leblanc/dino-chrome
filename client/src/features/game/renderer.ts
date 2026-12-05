import { BACKGROUND_RATIO, OBSTACLE_SPRITES, SCROLL_SPRITE } from './assets';
import { characterX, obstacleSpriteX, scrollBox } from './engine/collisions';
import { GAME_CONFIG } from './engine/config';
import type { EngineState, Obstacle } from './engine/types';

interface ObstacleNodes {
  root: HTMLDivElement;
  scroll: HTMLImageElement;
}

export interface SceneSize {
  /** Scene width in world pixels (CSS width divided by the scale). */
  worldWidth: number;
  scale: number;
}

const place = (element: HTMLElement, x: number, bottom: number, scale: number) => {
  element.style.transform = `translate3d(${(x * scale).toFixed(2)}px, ${(-bottom * scale).toFixed(2)}px, 0)`;
};

const sizeTo = (element: HTMLElement, size: number, scale: number) => {
  element.style.width = `${size * scale}px`;
  element.style.height = `${size * scale}px`;
};

const sprite = (src: string, className: string) => {
  const image = document.createElement('img');
  image.src = src;
  image.alt = '';
  image.draggable = false;
  image.className = className;
  return image;
};

/**
 * Draws the engine state with plain DOM transforms: no React render per frame.
 * Obstacles are DOM nodes created and removed as they enter and leave the scene.
 */
export class SceneRenderer {
  private readonly nodes = new Map<number, ObstacleNodes>();
  private size: SceneSize = { worldWidth: 0, scale: 1 };
  private height = 0;

  constructor(
    private readonly scene: HTMLElement,
    private readonly character: HTMLElement,
    private readonly layer: HTMLElement
  ) {}

  /** Reads the scene size; small screens are scaled down so the jump stays visible. */
  measure(): SceneSize {
    const width = this.scene.clientWidth;
    this.height = this.scene.clientHeight;
    const scale = Math.min(1, Math.max(GAME_CONFIG.MIN_SCALE, this.height / GAME_CONFIG.REFERENCE_HEIGHT));
    this.size = { worldWidth: width / scale, scale };
    this.scene.style.setProperty('--scale', String(scale));
    sizeTo(this.character, GAME_CONFIG.CHARACTER_SIZE, scale);
    for (const { root } of this.nodes.values()) this.sizeObstacle(root);
    return this.size;
  }

  render(state: EngineState): void {
    const { scale } = this.size;
    const ground = GAME_CONFIG.GROUND_HEIGHT;

    this.scene.dataset.status = state.status;
    const tile = this.height * BACKGROUND_RATIO;
    const offset = tile > 0 ? (state.backgroundOffset * scale) % tile : 0;
    this.scene.style.backgroundPositionX = `${-offset.toFixed(2)}px`;

    place(this.character, characterX(state.width), ground + state.playerY, scale);

    const alive = new Set<number>();
    for (const obstacle of state.obstacles) {
      alive.add(obstacle.id);
      const nodes = this.nodes.get(obstacle.id) ?? this.createObstacle(obstacle);
      place(nodes.root, obstacleSpriteX(obstacle), ground, scale);
      nodes.scroll.hidden = !obstacle.hasScroll;
    }
    for (const [id, nodes] of this.nodes) {
      if (!alive.has(id)) {
        nodes.root.remove();
        this.nodes.delete(id);
      }
    }
  }

  clear(): void {
    for (const nodes of this.nodes.values()) nodes.root.remove();
    this.nodes.clear();
  }

  private sizeObstacle(root: HTMLElement) {
    sizeTo(root, GAME_CONFIG.OBSTACLE_SIZE, this.size.scale);
  }

  private createObstacle(obstacle: Obstacle): ObstacleNodes {
    const root = document.createElement('div');
    root.className = 'scene-obstacle';
    root.dataset.obstacleId = String(obstacle.id);
    this.sizeObstacle(root);
    root.append(sprite(OBSTACLE_SPRITES[obstacle.type], 'scene-obstacle__sprite'));

    // Scroll position relative to the obstacle sprite, in world pixels.
    const box = scrollBox({ x: 0 });
    const scroll = sprite(SCROLL_SPRITE, 'scene-scroll');
    scroll.style.left = `calc(${box.left - obstacleSpriteX({ x: 0 })}px * var(--scale))`;
    scroll.style.bottom = `calc(${box.bottom}px * var(--scale))`;
    scroll.style.width = `calc(${GAME_CONFIG.SCROLL_SIZE}px * var(--scale))`;
    scroll.style.height = `calc(${GAME_CONFIG.SCROLL_SIZE}px * var(--scale))`;
    root.append(scroll);

    this.layer.append(root);
    const nodes = { root, scroll };
    this.nodes.set(obstacle.id, nodes);
    return nodes;
  }
}
