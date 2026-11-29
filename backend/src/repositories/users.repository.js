function getByUsername(db, username) {
    return db.prepare('SELECT id, username, password_hash FROM users WHERE username = ?').get(username);
}

function getPublicById(db, userId) {
    return db.prepare('SELECT id, username FROM users WHERE id = ?').get(userId);
}

function create(db, username, passwordHash) {
    return db.prepare('INSERT INTO users (username, password_hash) VALUES (?, ?)').run(username, passwordHash);
}

module.exports = { getByUsername, getPublicById, create };
