import { pickQuote, QUOTES } from './quotes';

describe('pickQuote', () => {
  it('returns a text with its own author', () => {
    expect(pickQuote(() => 0.2)).toEqual(QUOTES[1]);
    expect(pickQuote(() => 0.999)).toEqual(QUOTES[QUOTES.length - 1]);
  });
});
