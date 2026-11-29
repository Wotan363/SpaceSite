const { createHash, randomBytes, timingSafeEqual } = require('node:crypto');

const COOKIE_NAME = 'spacesite_session';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function hashToken(token) {
    return createHash('sha256').update(token).digest('hex');
}

function parseCookies(header = '') {
    const cookies = {};
    for (const part of header.split(';')) {
        const index = part.indexOf('=');
        if (index < 0) continue;
        const key = part.slice(0, index).trim();
        const value = part.slice(index + 1).trim();
        try { cookies[key] = decodeURIComponent(value); } catch { /* Ignore malformed cookies. */ }
    }
    return cookies;
}

function cookieOptions(maxAgeSeconds) {
    return [
        `${COOKIE_NAME}=`, 'Path=/', 'HttpOnly', 'SameSite=Lax',
        `Max-Age=${maxAgeSeconds}`,
        ...(process.env.NODE_ENV === 'production' ? ['Secure'] : [])
    ].join('; ');
}

function setSessionCookie(response, rawToken) {
    const maxAge = Math.floor(SESSION_TTL_MS / 1000);
    const attributes = [
        `${COOKIE_NAME}=${encodeURIComponent(rawToken)}`,
        'Path=/', 'HttpOnly', 'SameSite=Lax', `Max-Age=${maxAge}`,
        ...(process.env.NODE_ENV === 'production' ? ['Secure'] : [])
    ];
    response.setHeader('Set-Cookie', attributes.join('; '));
}

function clearSessionCookie(response) {
    response.setHeader('Set-Cookie', cookieOptions(0));
}

function createSession(db, userId) {
    const now = Date.now();
    const rawToken = randomBytes(32).toString('base64url');
    const tokenHash = hashToken(rawToken);
    const csrfToken = randomBytes(32).toString('base64url');
    db.prepare(`
        INSERT INTO sessions (token_hash, user_id, csrf_token, expires_at, created_at)
        VALUES (?, ?, ?, ?, ?)
    `).run(tokenHash, userId, csrfToken, now + SESSION_TTL_MS, now);
    db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(now);
    return { rawToken, csrfToken };
}

function createSessionMiddleware({ dbConnection }) {
    return (request, response, next) => {
        request.auth = null;
        const token = parseCookies(request.headers.cookie)[COOKIE_NAME];
        if (!token || token.length > 256) return next();

        try {
            const session = dbConnection.prepare(`
                SELECT sessions.token_hash, sessions.csrf_token, sessions.expires_at,
                       users.id AS user_id, users.username
                FROM sessions JOIN users ON users.id = sessions.user_id
                WHERE sessions.token_hash = ?
            `).get(hashToken(token));
            if (!session) return next();
            if (session.expires_at <= Date.now()) {
                dbConnection.prepare('DELETE FROM sessions WHERE token_hash = ?').run(session.token_hash);
                return next();
            }
            request.auth = {
                userId: session.user_id,
                username: session.username,
                csrfToken: session.csrf_token,
                tokenHash: session.token_hash
            };
            next();
        } catch (error) {
            next(error);
        }
    };
}

function requireAuth(request, response, next) {
    if (!request.auth) return response.status(401).json({ fehler: true, nachricht: 'Authentication required' });
    next();
}

function requireCsrf(request, response, next) {
    if (!request.auth) return response.status(401).json({ fehler: true, nachricht: 'Authentication required' });
    const supplied = request.get('X-CSRF-Token') || '';
    const expected = request.auth.csrfToken;
    const suppliedBuffer = Buffer.from(supplied);
    const expectedBuffer = Buffer.from(expected);
    if (suppliedBuffer.length !== expectedBuffer.length || !timingSafeEqual(suppliedBuffer, expectedBuffer)) {
        return response.status(403).json({ fehler: true, nachricht: 'Invalid CSRF token' });
    }
    next();
}

module.exports = {
    COOKIE_NAME,
    SESSION_TTL_MS,
    hashToken,
    createSession,
    createSessionMiddleware,
    setSessionCookie,
    clearSessionCookie,
    requireAuth,
    requireCsrf
};
