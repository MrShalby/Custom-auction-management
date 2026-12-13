import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

const COOKIE = 'auction_operator';
const SESSION_MS = 12 * 60 * 60 * 1000;
const ATTEMPT_WINDOW_MS = 60 * 1000;
const MAX_ATTEMPTS = 10;
const digest = value => createHash('sha256').update(value).digest();
const readMethods = new Set(['GET', 'HEAD', 'OPTIONS']);

export function configureOperatorAuth(app, password) {
  const passwordHash = password ? digest(password) : null;
  const sessions = new Map();
  const attempts = new Map();

  setInterval(() => {
    const now = Date.now();
    for (const [token, expires] of sessions) {
      if (expires <= now) sessions.delete(token);
    }
    for (const [ip, attempt] of attempts) {
      if (attempt.expires <= now) attempts.delete(ip);
    }
  }, ATTEMPT_WINDOW_MS).unref();

  function sessionToken(req) {
    return req.get('cookie')?.match(/(?:^|;\s*)auction_operator=([a-f0-9]{64})(?:;|$)/)?.[1];
  }

  function isAuthenticated(req) {
    return (sessions.get(sessionToken(req)) ?? 0) > Date.now();
  }

  function cookieOptions(req) {
    return { httpOnly: true, sameSite: 'strict', secure: req.secure, path: '/api' };
  }

  app.use('/api', (req, res, next) => {
    const origin = req.get('origin');
    if (readMethods.has(req.method) || !origin || origin === `${req.protocol}://${req.get('host')}`) return next();
    res.status(403).json({ error: 'Open the auction app to make changes.' });
  });

  app.use('/api/operator', (_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });

  app.get('/api/operator/session', (req, res) => {
    res.json({ authenticated: isAuthenticated(req) });
  });

  app.post('/api/operator/login', (req, res) => {
    if (!passwordHash) return res.status(503).json({ error: 'Set OPERATOR_PASSWORD on the auction server to enable operator sign-in.' });

    const now = Date.now();
    const previous = attempts.get(req.ip);
    const attempt = previous?.expires > now ? previous : { count: 0, expires: now + ATTEMPT_WINDOW_MS };
    if (attempt.count >= MAX_ATTEMPTS) {
      res.set('Retry-After', String(Math.ceil((attempt.expires - now) / 1000)));
      return res.status(429).json({ error: 'Too many attempts. Try again in a minute.' });
    }

    const submitted = req.body?.password;
    if (typeof submitted !== 'string' || !timingSafeEqual(digest(submitted), passwordHash)) {
      attempt.count++;
      attempts.set(req.ip, attempt);
      return res.status(401).json({ error: 'Incorrect operator password.' });
    }

    attempts.delete(req.ip);
    sessions.delete(sessionToken(req));
    const token = randomBytes(32).toString('hex');
    sessions.set(token, now + SESSION_MS);
    res.cookie(COOKIE, token, { ...cookieOptions(req), maxAge: SESSION_MS });
    res.json({ authenticated: true });
  });

  app.post('/api/operator/logout', (req, res) => {
    sessions.delete(sessionToken(req));
    res.clearCookie(COOKIE, cookieOptions(req));
    res.json({ authenticated: false });
  });

  app.use('/api', (req, res, next) => {
    if (readMethods.has(req.method) || isAuthenticated(req)) return next();
    res.status(401).json({ error: 'Sign in as the auction operator to make changes.' });
  });
}
