/** Error with an HTTP status and a message safe to show to the player. */
export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.expose = true;
  }
}

/** Every error response has the same shape: { success: false, error }. */
export const sendError = (res, status, message) => res.status(status).json({ success: false, error: message });
