const express = require('express');
const cors = require('cors');
const fileUpload = require('express-fileupload');
const morgan = require('morgan');
const path = require('node:path');
const { createSessionMiddleware } = require('./middleware/session.middleware');

function createApp({ dbConnection, allowedOrigins } = {}) {
    if (!dbConnection) throw new TypeError('dbConnection is required');

    dbConnection.exec(`
        CREATE TABLE IF NOT EXISTS sessions (
            token_hash TEXT PRIMARY KEY,
            user_id INTEGER NOT NULL,
            csrf_token TEXT NOT NULL,
            expires_at INTEGER NOT NULL,
            created_at INTEGER NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );
        CREATE INDEX IF NOT EXISTS sessions_expires_at_idx ON sessions(expires_at);
    `);

    const app = express();
    app.locals.dbConnection = dbConnection;
    app.use(express.static(path.join(__dirname, 'public')));
    app.use(fileUpload({
        createParentPath: true,
        limits: { fileSize: 2 * 1024 * 1024 * 1024 }
    }));
    app.use(cors({
        origin(origin, callback) {
            if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
            return callback(new Error('Origin is not allowed by CORS'));
        },
        credentials: true,
        methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'X-CSRF-Token']
    }));
    app.use(express.urlencoded({ extended: true }));
    app.use(express.json({ limit: '32kb' }));
    app.use(createSessionMiddleware({ dbConnection }));
    app.use(morgan('dev'));

    app.use('/api/auth', require('./routes/users.routes'));
    app.use('/api/users', require('./routes/user-books.routes'));
    app.use('/api/books', require('./routes/books.routes'));
    app.use((request, response) => response.status(404).json({ fehler: true, nachricht: 'Resource nicht gefunden' }));
    app.use((error, request, response, next) => {
        if (response.headersSent) return next(error);
        if (error.message === 'Origin is not allowed by CORS') {
            return response.status(403).json({ fehler: true, nachricht: 'Origin is not allowed' });
        }
        if (error.type === 'entity.parse.failed') {
            return response.status(400).json({ fehler: true, nachricht: 'Invalid JSON body' });
        }
        console.error(error);
        response.status(500).json({ fehler: true, nachricht: 'Internal server error' });
    });
    return app;
}

const configuredOrigins = (process.env.CLIENT_ORIGINS || 'http://localhost:3000,http://localhost:5173')
    .split(',').map(origin => origin.trim()).filter(Boolean);

module.exports = (options = {}) => createApp({
    ...options,
    allowedOrigins: options.allowedOrigins || configuredOrigins
});
