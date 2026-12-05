import { act, renderHook } from '@testing-library/react';
import { useGameMusic } from './useGameMusic';

const param = () => ({
  value: 0,
  setValueAtTime: vi.fn(),
  linearRampToValueAtTime: vi.fn(),
  exponentialRampToValueAtTime: vi.fn()
});

const node = () => ({ connect: vi.fn(), disconnect: vi.fn() });

class MockAudioContext {
  static instances: MockAudioContext[] = [];
  currentTime = 0;
  sampleRate = 8000;
  state: AudioContextState = 'suspended';
  destination = node();
  oscillators: { start: ReturnType<typeof vi.fn> }[] = [];
  gains: (ReturnType<typeof node> & { gain: ReturnType<typeof param> })[] = [];
  resume = vi.fn(() => {
    this.state = 'running';
    return Promise.resolve();
  });
  suspend = vi.fn(() => {
    this.state = 'suspended';
    return Promise.resolve();
  });
  close = vi.fn(() => {
    this.state = 'closed';
    return Promise.resolve();
  });

  constructor() {
    MockAudioContext.instances.push(this);
  }

  createGain() {
    const gain = { ...node(), gain: param() };
    this.gains.push(gain);
    return gain;
  }
  createOscillator() {
    const osc = { ...node(), type: 'sine', frequency: param(), setPeriodicWave: vi.fn(), start: vi.fn(), stop: vi.fn() };
    this.oscillators.push(osc);
    return osc;
  }
  createBufferSource() {
    return { ...node(), buffer: null, start: vi.fn(), stop: vi.fn() };
  }
  createBiquadFilter() {
    return { ...node(), type: 'lowpass', frequency: param() };
  }
  createPeriodicWave() {
    return {};
  }
  createBuffer(_channels: number, length: number) {
    const data = new Float32Array(length);
    return { getChannelData: () => data };
  }
}

const lastContext = () => MockAudioContext.instances.at(-1) as MockAudioContext;
/** The first gain created after the voices is the master bus. */
const busOf = (ctx: MockAudioContext) => ctx.gains.find((gain) => gain.connect.mock.calls[0]?.[0] === ctx.destination);

describe('useGameMusic', () => {
  beforeEach(() => {
    MockAudioContext.instances = [];
    vi.stubGlobal('AudioContext', MockAudioContext);
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('creates no AudioContext before the first play', () => {
    const { result } = renderHook(() => useGameMusic());
    act(() => {
      result.current.pause();
      result.current.stop();
    });
    expect(MockAudioContext.instances).toHaveLength(0);
  });

  it('starts the loop on play and keeps scheduling notes ahead of time', () => {
    const { result } = renderHook(() => useGameMusic());
    act(() => result.current.play());
    expect(MockAudioContext.instances).toHaveLength(1);
    const ctx = lastContext();
    expect(ctx.resume).toHaveBeenCalled();
    const first = ctx.oscillators.length;
    expect(first).toBeGreaterThan(0);

    ctx.currentTime = 0.15;
    act(() => {
      vi.advanceTimersByTime(100);
    });
    expect(ctx.oscillators.length).toBeGreaterThan(first);
  });

  it('pauses by freezing the context and resumes without a new context', () => {
    const { result } = renderHook(() => useGameMusic());
    act(() => result.current.play());
    const ctx = lastContext();
    act(() => result.current.pause());
    expect(ctx.suspend).toHaveBeenCalled();

    const count = ctx.oscillators.length;
    ctx.currentTime = 5;
    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(ctx.oscillators.length).toBe(count);

    act(() => result.current.play());
    expect(MockAudioContext.instances).toHaveLength(1);
    expect(ctx.resume).toHaveBeenCalledTimes(2);
  });

  it('stop cuts the queued notes and restarts the loop from the top', () => {
    const { result } = renderHook(() => useGameMusic());
    act(() => result.current.play());
    const ctx = lastContext();
    const bus = busOf(ctx);
    act(() => result.current.stop());
    expect(bus?.disconnect).toHaveBeenCalled();
    expect(ctx.suspend).toHaveBeenCalled();

    act(() => result.current.play());
    const buses = ctx.gains.filter((gain) => gain.connect.mock.calls[0]?.[0] === ctx.destination);
    expect(buses).toHaveLength(2);
  });

  it('mute pauses, remembers the choice and blocks play; unmute restarts a running game', () => {
    const { result } = renderHook(() => useGameMusic());
    act(() => result.current.play());
    const ctx = lastContext();

    act(() => result.current.toggleMuted(true));
    expect(result.current.muted).toBe(true);
    expect(localStorage.getItem('dino:muted')).toBe('1');
    expect(ctx.suspend).toHaveBeenCalled();

    ctx.resume.mockClear();
    act(() => result.current.play());
    expect(ctx.resume).not.toHaveBeenCalled();

    act(() => result.current.toggleMuted(true));
    expect(result.current.muted).toBe(false);
    expect(localStorage.getItem('dino:muted')).toBe('0');
    expect(ctx.resume).toHaveBeenCalled();
  });

  it('never creates a context when muted from a previous visit', () => {
    localStorage.setItem('dino:muted', '1');
    const { result } = renderHook(() => useGameMusic());
    expect(result.current.muted).toBe(true);
    act(() => result.current.play());
    expect(MockAudioContext.instances).toHaveLength(0);
  });

  it('stops the scheduler and closes the context on unmount', () => {
    const { result, unmount } = renderHook(() => useGameMusic());
    act(() => result.current.play());
    const ctx = lastContext();
    unmount();
    expect(ctx.close).toHaveBeenCalled();
    expect(busOf(ctx)?.disconnect).toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('stays silent without crashing when Web Audio is unavailable', () => {
    vi.stubGlobal('AudioContext', undefined);
    const { result } = renderHook(() => useGameMusic());
    expect(() => act(() => result.current.play())).not.toThrow();
  });
});
