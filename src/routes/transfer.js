const express = require('express');
const router = express.Router();
const { sendTransfer, getTransaction } = require('../controllers/transferController');
const { authenticate } = require('../middleware/auth');
const { validate, transferSchema } = require('../utils/validation');

router.post('/send', authenticate, validate(transferSchema), sendTransfer);
router.get('/:id', authenticate, getTransaction);

module.exports = router;
