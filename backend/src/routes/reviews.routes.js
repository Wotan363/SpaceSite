const express = require('express');
const reviewsController = require('../controllers/reviews.controller');
const { requireAuth, requireCsrf } = require('../middleware/session.middleware');

const router = express.Router({ mergeParams: true });

router.get('/', reviewsController.getBookReviews);
router.put('/', requireAuth, requireCsrf, reviewsController.saveMyReview);
router.delete('/', requireAuth, requireCsrf, reviewsController.deleteMyReview);

module.exports = router;
