import { buildSocialProviders, isPlaceholderEmail } from '../../../lib/socialProviders.js';
import { accountNameBase, generateAccountName } from '../../../lib/accountName.js';

describe('buildSocialProviders', () => {
  it('enables nothing without variables', () => {
    expect(buildSocialProviders({})).toEqual({});
  });

  it('needs both the client id and the secret of a provider', () => {
    expect(buildSocialProviders({ GOOGLE_CLIENT_ID: 'id', DISCORD_CLIENT_SECRET: 'secret' })).toEqual({});
    expect(buildSocialProviders({ GOOGLE_CLIENT_ID: ' ', GOOGLE_CLIENT_SECRET: 'secret' })).toEqual({});
  });

  it('enables each configured provider', () => {
    const providers = buildSocialProviders({
      GOOGLE_CLIENT_ID: 'gid',
      GOOGLE_CLIENT_SECRET: 'gsecret',
      DISCORD_CLIENT_ID: 'did',
      DISCORD_CLIENT_SECRET: 'dsecret'
    });
    expect(Object.keys(providers)).toEqual(['google', 'discord']);
    expect(providers.google).toMatchObject({ clientId: 'gid', clientSecret: 'gsecret' });
    expect(providers.discord).toMatchObject({ clientId: 'did', clientSecret: 'dsecret' });
  });

  it('replaces unverified or missing e-mails by a placeholder so they never link accounts', () => {
    const { google, discord } = buildSocialProviders({
      GOOGLE_CLIENT_ID: 'a', GOOGLE_CLIENT_SECRET: 'b', DISCORD_CLIENT_ID: 'c', DISCORD_CLIENT_SECRET: 'd'
    });

    expect(discord.mapProfileToUser({ email: 'a@b.c', verified: true })).toEqual({});
    expect(google.mapProfileToUser({ email: 'a@b.c', email_verified: true })).toEqual({});

    const unverified = discord.mapProfileToUser({ email: 'a@b.c', verified: false });
    expect(isPlaceholderEmail(unverified.email)).toBe(true);
    expect(unverified.emailVerified).toBe(false);
    expect(isPlaceholderEmail(discord.mapProfileToUser({ email: null }).email)).toBe(true);
    expect(isPlaceholderEmail(google.mapProfileToUser({ email: 'a@b.c', email_verified: false }).email)).toBe(true);
  });
});

describe('account names for social sign-ups', () => {
  it('derives a valid base from the name, then the e-mail', () => {
    expect(accountNameBase({ name: 'Élodie Lefèvre-Dupont' })).toBe('elodielefevredupont');
    expect(accountNameBase({ name: '李', email: 'jean.d@example.com' })).toBe('jean.d');
    expect(accountNameBase({ name: '', email: 'x@users.dino-chrome.invalid' })).toBe('joueur');
    expect(accountNameBase({ name: 'a'.repeat(40) })).toHaveLength(20);
  });

  it('adds a random suffix and retries on collisions', async () => {
    const taken = new Set();
    const isTaken = async (candidate) => {
      if (taken.size < 3) {
        taken.add(candidate);
        return true;
      }
      return false;
    };

    const name = await generateAccountName({ name: 'Marie' }, isTaken);
    expect(name).toMatch(/^marie_[0-9a-f]{4}$/);
    expect(taken.has(name)).toBe(false);
  });

  it('falls back to a longer suffix, still within 30 characters', async () => {
    const name = await generateAccountName({ name: 'b'.repeat(40) }, async () => true);
    expect(name).toMatch(/^b{20}_[0-9a-f]{8}$/);
    expect(name.length).toBeLessThanOrEqual(30);
  });
});
