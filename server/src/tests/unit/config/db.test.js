import { needsSsl } from '../../../db/index.js';

describe('needsSsl', () => {
  it.each([
    ['postgres://u@localhost:5432/dino_dev', false],
    ['postgres://u:p@ep-x-pooler.eu-central-1.aws.neon.tech/neondb?sslmode=require', true],
    ['postgres://u:p@db.example.com/app?sslmode=require', true],
    [undefined, false]
  ])('%s -> %s', (url, expected) => {
    expect(needsSsl(url)).toBe(expected);
  });
});
