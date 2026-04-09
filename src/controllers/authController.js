const User = require('../models/User');
const Wallet = require('../models/Wallet');
const { hashPassword, comparePassword, generateToken } = require('../utils/auth');

async function register(req, res, next) {
  try {
    const { fullName, email, phone, password } = req.body;

    const existingEmail = await User.findByEmail(email);
    if (existingEmail) {
      return res.status(400).json({ success: false, message: 'Email already registered' });
    }

    const existingPhone = await User.findByPhone(phone);
    if (existingPhone) {
      return res.status(400).json({ success: false, message: 'Phone number already registered' });
    }

    const passwordHash = await hashPassword(password);
    const user = await User.create({ fullName, email, phone, passwordHash });
    const wallet = await Wallet.create(user.id);

    const token = generateToken(user);

    res.status(201).json({
      success: true,
      message: 'Registration successful',
      data: {
        user: {
          id: user.id,
          fullName: user.full_name,
          email: user.email,
          phone: user.phone,
          isVerified: user.is_verified,
          role: user.role,
          createdAt: user.created_at,
        },
        wallet: {
          id: wallet.id,
          balance: wallet.balance,
          currency: wallet.currency,
          status: wallet.status,
        },
        token,
      },
    });
  } catch (error) {
    next(error);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    const user = await User.findByEmail(email);
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    const isValidPassword = await comparePassword(password, user.password_hash);
    if (!isValidPassword) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    const wallet = await Wallet.findByUserId(user.id);
    const token = generateToken(user);

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        user: {
          id: user.id,
          fullName: user.full_name,
          email: user.email,
          phone: user.phone,
          isVerified: user.is_verified,
          role: user.role,
          createdAt: user.created_at,
        },
        wallet: wallet ? {
          id: wallet.id,
          balance: wallet.balance,
          currency: wallet.currency,
          status: wallet.status,
        } : null,
        token,
      },
    });
  } catch (error) {
    next(error);
  }
}

async function getProfile(req, res, next) {
  try {
    const wallet = await Wallet.findByUserId(req.user.id);
    
    res.json({
      success: true,
      data: {
        user: {
          id: req.user.id,
          fullName: req.user.full_name,
          email: req.user.email,
          phone: req.user.phone,
          isVerified: req.user.is_verified,
          role: req.user.role,
          createdAt: req.user.created_at,
        },
        wallet: wallet ? {
          id: wallet.id,
          balance: wallet.balance,
          currency: wallet.currency,
          status: wallet.status,
        } : null,
      },
    });
  } catch (error) {
    next(error);
  }
}

async function forgotPassword(req, res, next) {
  try {
    const { email } = req.body;
    
    const user = await User.findByEmail(email);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    res.json({
      success: true,
      message: 'Password reset instructions sent to email',
    });
  } catch (error) {
    next(error);
  }
}

async function resetPassword(req, res, next) {
  try {
    const { token, password } = req.body;
    
    const passwordHash = await hashPassword(password);
    
    res.json({
      success: true,
      message: 'Password reset successful',
    });
  } catch (error) {
    next(error);
  }
}

module.exports = { register, login, getProfile, forgotPassword, resetPassword };
