const express = require('express');
const controller = require('../controllers/user-books.controller');
const { requireAuth, requireCsrf } = require('../middleware/session.middleware');

const router = express.Router();

router.use('/me/books', requireAuth);
router.get('/me/books', controller.getMyBooks);
router.put('/me/books/:bookId', requireCsrf, controller.setBookStatus);
router.delete('/me/books/:bookId', requireCsrf, controller.removeBook);

module.exports = router;
