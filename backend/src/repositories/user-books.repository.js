function getForUser(db, userId) {
    return db.prepare(`
        SELECT books.*, user_booklist.is_read
        FROM user_booklist
        JOIN books ON books.id = user_booklist.book_id
        WHERE user_booklist.user_id = ?
        ORDER BY books.title COLLATE NOCASE, books.id
    `).all(userId);
}

function setReadStatus(db, userId, bookId, isRead) {
    return db.prepare(`
        INSERT INTO user_booklist (user_id, book_id, is_read)
        VALUES (?, ?, ?)
        ON CONFLICT(user_id, book_id) DO UPDATE SET is_read = excluded.is_read
    `).run(userId, bookId, isRead ? 1 : 0);
}

function remove(db, userId, bookId) {
    return db.prepare('DELETE FROM user_booklist WHERE user_id = ? AND book_id = ?').run(userId, bookId);
}

module.exports = { getForUser, setReadStatus, remove };
