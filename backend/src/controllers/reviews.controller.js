const booksRepository = require('../repositories/books.repository');
const reviewsRepository = require('../repositories/reviews.repository');

function getBookReviews(request, response, next) {
    const id = Number(request.params.id);
    if (!Number.isSafeInteger(id) || id <= 0) {
        return response.status(400).json({ fehler: true, nachricht: 'Invalid book ID' });
    }

    try {
        const db = request.app.locals.dbConnection;
        if (!booksRepository.getBook(db, id)) {
            return response.status(404).json({ fehler: true, nachricht: 'Book not found' });
        }
        response.json(reviewsRepository.getBookReviews(db, id));
    } catch (error) {
        next(error);
    }
}

function saveMyReview(request, response, next) {
    const id = Number(request.params.id);
    if (!Number.isSafeInteger(id) || id <= 0) {
        return response.status(400).json({ fehler: true, nachricht: 'Invalid book ID' });
    }
    const { rating, comment = null } = request.body || {};
    if (!Number.isInteger(rating) || rating < 1 || rating > 5 ||
        (comment !== null && (typeof comment !== 'string' || comment.length > 2000))) {
        return response.status(400).json({ fehler: true, nachricht: 'Rating must be 1–5 and comment must be at most 2000 characters' });
    }
    try {
        const db = request.app.locals.dbConnection;
        if (!booksRepository.getBook(db, id)) {
            return response.status(404).json({ fehler: true, nachricht: 'Book not found' });
        }
        reviewsRepository.saveReview(db, id, request.auth.userId, rating, comment);
        response.json({ book_id: id, username: request.auth.username, rating, comment });
    } catch (error) { next(error); }
}

function deleteMyReview(request, response, next) {
    const id = Number(request.params.id);
    if (!Number.isSafeInteger(id) || id <= 0) {
        return response.status(400).json({ fehler: true, nachricht: 'Invalid book ID' });
    }
    try {
        const result = reviewsRepository.deleteReview(request.app.locals.dbConnection, id, request.auth.userId);
        if (!result.changes) return response.status(404).json({ fehler: true, nachricht: 'Review not found' });
        response.status(204).end();
    } catch (error) { next(error); }
}

module.exports = { getBookReviews, saveMyReview, deleteMyReview };
