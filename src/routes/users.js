const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Wallet = require('../models/Wallet');
const { authenticate } = require('../middleware/auth');

router.post('/lookup', authenticate, async (req, res, next) => {
  try {
    const { identifier } = req.body;
    
    let user = await User.findByEmail(identifier);
    if (!user) {
      user = await User.findByPhone(identifier);
    }
    
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    
    if (user.id === req.user.id) {
      return res.status(400).json({ success: false, message: 'Cannot transfer to yourself' });
    }
    
    res.json({
      success: true,
      data: {
        id: user.id,
        fullName: user.full_name,
        email: user.email,
      },
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;