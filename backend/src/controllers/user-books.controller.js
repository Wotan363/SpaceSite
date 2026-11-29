const booksRepository = require('../repositories/books.repository');
const userBooksRepository = require('../repositories/user-books.repository');

function parseBookId(value) {
    const id = Number(value);
    return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function getMyBooks(request, response, next) {
    try {
        response.json(userBooksRepository.getForUser(request.app.locals.dbConnection, request.auth.userId));
    } catch (error) { next(error); }
}

function setBookStatus(request, response, next) {
    const bookId = parseBookId(request.params.bookId);
    if (!bookId) return response.status(400).json({ fehler: true, nachricht: 'Invalid book ID' });
    if (!request.body || typeof request.body.is_read !== 'boolean') {
        return response.status(400).json({ fehler: true, nachricht: 'is_read must be a boolean' });
    }
    try {
        const db = request.app.locals.dbConnection;
        if (!booksRepository.getBook(db, bookId)) return response.status(404).json({ fehler: true, nachricht: 'Book not found' });
        userBooksRepository.setReadStatus(db, request.auth.userId, bookId, request.body.is_read);
        response.json({ book_id: bookId, is_read: request.body.is_read });
    } catch (error) { next(error); }
}

function removeBook(request, response, next) {
    const bookId = parseBookId(request.params.bookId);
    if (!bookId) return response.status(400).json({ fehler: true, nachricht: 'Invalid book ID' });
    try {
        const result = userBooksRepository.remove(request.app.locals.dbConnection, request.auth.userId, bookId);
        if (!result.changes) return response.status(404).json({ fehler: true, nachricht: 'Book is not in your list' });
        response.status(204).end();
    } catch (error) { next(error); }
}

module.exports = { getMyBooks, setBookStatus, removeBook };
