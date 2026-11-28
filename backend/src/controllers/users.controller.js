const { hashPassword, verifyPassword } = require('../services/passwords');
const usersRepository = require('../repositories/users.repository');
const {
    createSession, setSessionCookie, clearSessionCookie
} = require('../middleware/session.middleware');

const USERNAME_PATTERN = /^[a-zA-Z0-9_.-]{3,32}$/;

function getCredentials(body) {
    if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
    const username = typeof body.username === 'string' ? body.username.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    if (!USERNAME_PATTERN.test(username) || password.length < 8 || password.length > 128) return null;
    return { username, password };
}

function replaceExistingSession(db, request) {
    if (request.auth) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(request.auth.tokenHash);
}

function issueLogin(db, response, user) {
    const session = createSession(db, user.id);
    setSessionCookie(response, session.rawToken);
    response.setHeader('Cache-Control', 'no-store');
    response.json({ user: { id: user.id, username: user.username }, csrfToken: session.csrfToken });
}

async function register(request, response, next) {
    const credentials = getCredentials(request.body);
    if (!credentials) {
        return response.status(400).json({
            fehler: true,
            nachricht: 'Username must be 3–32 letters, numbers, dots, underscores, or hyphens; password must be 8–128 characters'
        });
    }
    const db = request.app.locals.dbConnection;
    try {
        const passwordHash = await hashPassword(credentials.password);
        const result = db.transaction(() => {
            replaceExistingSession(db, request);
            return usersRepository.create(db, credentials.username, passwordHash);
        })();
        issueLogin(db, response, { id: result.lastInsertRowid, username: credentials.username });
    } catch (error) {
        if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
            return response.status(409).json({ fehler: true, nachricht: 'Username is already taken' });
        }
        next(error);
    }
}

async function login(request, response, next) {
    const body = request.body;
    if (!body || typeof body !== 'object' || Array.isArray(body) ||
        typeof body.username !== 'string' || typeof body.password !== 'string') {
        return response.status(400).json({ fehler: true, nachricht: 'Username and password are required' });
    }
    const username = body.username.trim().toLowerCase();
    if (!USERNAME_PATTERN.test(username) || body.password.length > 128) {
        return response.status(401).json({ fehler: true, nachricht: 'Invalid username or password' });
    }
    const db = request.app.locals.dbConnection;
    try {
        const user = usersRepository.getByUsername(db, username);
        if (!user || !(await verifyPassword(body.password, user.password_hash))) {
            return response.status(401).json({ fehler: true, nachricht: 'Invalid username or password' });
        }
        replaceExistingSession(db, request);
        issueLogin(db, response, user);
    } catch (error) {
        next(error);
    }
}

function logout(request, response, next) {
    try {
        if (request.auth) {
            request.app.locals.dbConnection.prepare('DELETE FROM sessions WHERE token_hash = ?').run(request.auth.tokenHash);
        }
        clearSessionCookie(response);
        response.setHeader('Cache-Control', 'no-store');
        response.status(204).end();
    } catch (error) {
        next(error);
    }
}

function me(request, response) {
    response.setHeader('Cache-Control', 'no-store');
    if (!request.auth) return response.json({ user: null, csrfToken: null });
    response.json({
        user: { id: request.auth.userId, username: request.auth.username },
        csrfToken: request.auth.csrfToken
    });
}

module.exports = { register, login, logout, me };
