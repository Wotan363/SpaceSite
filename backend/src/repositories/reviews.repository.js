function getBookReviews(db, bookId) {
    return db.prepare(`
        SELECT users.username, reviews.rating, reviews.comment
        FROM reviews
        JOIN users ON users.id = reviews.user_id
        WHERE reviews.book_id = ?
        ORDER BY reviews.user_id
    `).all(bookId);
}

function saveReview(db, bookId, userId, rating, comment) {
    return db.prepare(`
        INSERT INTO reviews (book_id, user_id, rating, comment)
        VALUES (?, ?, ?, ?)
        ON CONFLICT(book_id, user_id) DO UPDATE
        SET rating = excluded.rating, comment = excluded.comment
    `).run(bookId, userId, rating, comment);
}

function deleteReview(db, bookId, userId) {
    return db.prepare('DELETE FROM reviews WHERE book_id = ? AND user_id = ?').run(bookId, userId);
}

module.exports = { getBookReviews, saveReview, deleteReview };
