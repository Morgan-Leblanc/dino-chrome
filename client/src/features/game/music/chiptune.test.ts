import { BASS, BPM, LEAD, LOOP_DURATION, LOOP_STEPS } from './chiptune';

describe('chiptune score', () => {
  it('is an 8-bar loop at 140 BPM', () => {
    expect(BPM).toBe(140);
    expect(LOOP_STEPS).toBe(128);
    expect(LOOP_DURATION).toBeCloseTo(13.71, 2);
  });

  it('keeps every note inside the loop and in an audible range', () => {
    for (const map of [LEAD, BASS]) {
      for (const event of map.values()) {
        expect(event.step + event.steps).toBeLessThanOrEqual(LOOP_STEPS);
        expect(event.frequency).toBeGreaterThan(60);
        expect(event.frequency).toBeLessThan(1300);
      }
    }
    expect(BASS.size).toBe(64);
    expect(LEAD.size).toBeGreaterThan(40);
  });
});
