const express = require('express');
const usersController = require('../controllers/users.controller');
const { requireAuth, requireCsrf } = require('../middleware/session.middleware');

const router = express.Router();

router.post('/register', usersController.register);
router.post('/login', usersController.login);
router.post('/logout', requireAuth, requireCsrf, usersController.logout);
router.get('/me', usersController.me);

module.exports = router;
