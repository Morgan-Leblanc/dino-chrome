import { renderHook } from '@testing-library/react';
import { useCollisionHandler } from './useCollisionHandler';

const endAnimation = (element: HTMLElement) => {
  element.dispatchEvent(new Event('animationend'));
};

const renderCollisionHandler = (resetGame: () => void) => renderHook(
  ({ isRunning, reset }) => useCollisionHandler({ isRunning, resetGame: reset }),
  { initialProps: { isRunning: true, reset: resetGame } }
);

describe('useCollisionHandler', () => {
  let character: HTMLElement;

  beforeEach(() => {
    character = document.createElement('div');
    character.setAttribute('data-character', '');
    document.body.appendChild(character);
  });

  afterEach(() => {
    character.remove();
  });

  it('ends the game once even when the collision is detected on several frames', () => {
    const resetGame = jest.fn();
    const { result } = renderCollisionHandler(resetGame);

    result.current.handleCollision();
    result.current.handleCollision();
    result.current.handleCollision();
    endAnimation(character);

    expect(resetGame).toHaveBeenCalledTimes(1);
  });

  it('ignores a collision detected by a late frame after the game was reset', () => {
    const resetGame = jest.fn();
    const { result } = renderCollisionHandler(resetGame);

    result.current.handleCollision();
    endAnimation(character);
    result.current.handleCollision();
    endAnimation(character);

    expect(resetGame).toHaveBeenCalledTimes(1);
  });

  it('handles the collision of the next game', () => {
    const resetGame = jest.fn();
    const { result, rerender } = renderCollisionHandler(resetGame);

    result.current.handleCollision();
    endAnimation(character);
    rerender({ isRunning: false, reset: resetGame });
    rerender({ isRunning: true, reset: resetGame });
    result.current.handleCollision();
    endAnimation(character);

    expect(resetGame).toHaveBeenCalledTimes(2);
  });

  it('uses the latest resetGame passed by the component', () => {
    const first = jest.fn();
    const second = jest.fn();
    const { result, rerender } = renderCollisionHandler(first);

    result.current.handleCollision();
    rerender({ isRunning: true, reset: second });
    endAnimation(character);

    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });

  it('removes its listener on unmount', () => {
    const resetGame = jest.fn();
    const { result, unmount } = renderCollisionHandler(resetGame);

    result.current.handleCollision();
    unmount();
    endAnimation(character);

    expect(resetGame).not.toHaveBeenCalled();
  });
});
