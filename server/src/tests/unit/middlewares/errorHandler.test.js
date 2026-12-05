import { jest } from '@jest/globals';
import { errorHandler } from '../../../middlewares/errorHandler.js';
import { HttpError } from '../../../lib/httpError.js';

const run = (err) => {
  const res = { status: jest.fn().mockReturnThis(), json: jest.fn().mockReturnThis() };
  errorHandler(err, {}, res, () => {});
  return { status: res.status.mock.calls[0][0], body: res.json.mock.calls[0][0] };
};

describe('errorHandler', () => {
  it('exposes HttpError messages', () => {
    expect(run(new HttpError(409, 'Déjà pris'))).toEqual({ status: 409, body: { success: false, error: 'Déjà pris' } });
  });

  it('hides unexpected errors behind a generic 500', () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    expect(run(new Error('SELECT failed: secret details'))).toEqual({
      status: 500,
      body: { success: false, error: 'Erreur serveur' }
    });
  });

  it('does not leak messages of non exposed 4xx errors', () => {
    expect(run(Object.assign(new Error('internal'), { status: 403 }))).toEqual({
      status: 403,
      body: { success: false, error: 'Requête invalide' }
    });
  });
});
