// ============================================
// routes/auth.routes.js - Register & Login
// ============================================
// These routes handle user accounts.
// POST /api/auth/register  →  create a new account
// POST /api/auth/login     →  login and get a token
// GET  /api/auth/me        →  get current logged-in user info

const express = require('express');
const jwt     = require('jsonwebtoken');
const User    = require('../models/User');
const { protect } = require('../middleware/auth.middleware');

const router = express.Router();

// --------------------
// Helper: Generate JWT Token
// --------------------
// A JWT token is like a secure ID card. It expires in 7 days.
const generateToken = (userId) => {
  return jwt.sign(
    { userId },                // data stored inside the token
    process.env.JWT_SECRET,    // secret key used to sign it
    { expiresIn: '7d' }        // token expires after 7 days
  );
};

// Helper to format user response safely
const formatUserPayload = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  bio: user.bio || '',
  streakCount: user.streakCount || 0,
  longestStreak: user.longestStreak || 0,
  lastActiveDate: user.lastActiveDate || '',
  activityLog: user.activityLog || [],
  bookmarks: user.bookmarks || [],
});

// ==========================================
// ROUTE: POST /api/auth/register
// ==========================================
// Creates a new user account
router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // Check if email already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'Email already registered.' });
    }

    // Create new user (password is hashed automatically by User model)
    const user = await User.create({ name, email, password });

    // Track initial activity streak
    await user.updateStreakAndActivity('register');

    // Generate token for immediate login after registration
    const token = generateToken(user._id);

    res.status(201).json({
      message: 'Account created successfully!',
      token,
      user: formatUserPayload(user),
    });
  } catch (error) {
    res.status(500).json({ message: 'Registration failed.', error: error.message });
  }
});

// ==========================================
// ROUTE: POST /api/auth/login
// ==========================================
// Logs in an existing user and returns a token
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // Find user by email
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    // Check password using the comparePassword method we defined in User model
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    // Update login activity & daily streak
    await user.updateStreakAndActivity('login');

    // Generate token
    const token = generateToken(user._id);

    res.json({
      message: 'Login successful!',
      token,
      user: formatUserPayload(user),
    });
  } catch (error) {
    res.status(500).json({ message: 'Login failed.', error: error.message });
  }
});

// ==========================================
// ROUTE: GET /api/auth/me
// ==========================================
// Returns the currently logged-in user's info & refreshes streak
// Protected — user must send a valid token
router.get('/me', protect, async (req, res) => {
  try {
    const user = req.user;
    if (user) {
      await user.updateStreakAndActivity('checkin');
      res.json({ user: formatUserPayload(user) });
    } else {
      res.status(404).json({ message: 'User not found.' });
    }
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch user profile.', error: error.message });
  }
});

// ==========================================
// ROUTE: GET /api/auth/profile/stats
// ==========================================
// Get profile stats and activity graph data for dashboard
router.get('/profile/stats', protect, async (req, res) => {
  try {
    const user = req.user;
    res.json({
      streakCount: user.streakCount || 0,
      longestStreak: user.longestStreak || 0,
      lastActiveDate: user.lastActiveDate || '',
      activityLog: user.activityLog || [],
      bookmarksCount: (user.bookmarks || []).length,
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to load stats.', error: error.message });
  }
});

module.exports = router;
