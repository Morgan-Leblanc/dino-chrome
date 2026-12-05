import { resolveApiUrl } from './env';

describe('resolveApiUrl', () => {
  it('prefers VITE_API_URL and strips the trailing slash', () => {
    expect(resolveApiUrl({ VITE_API_URL: 'https://api.example.com/', REACT_APP_API_URL: 'https://old.example.com' }))
      .toBe('https://api.example.com');
  });

  it('falls back to REACT_APP_API_URL', () => {
    expect(resolveApiUrl({ REACT_APP_API_URL: ' https://old.example.com ' })).toBe('https://old.example.com');
  });

  it('ignores empty or stringified undefined values', () => {
    expect(resolveApiUrl({ VITE_API_URL: 'undefined', REACT_APP_API_URL: '' })).toBe('');
    expect(resolveApiUrl({})).toBe('');
  });
});
