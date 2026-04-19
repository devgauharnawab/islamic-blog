// ============================================
// middleware/auth.middleware.js - JWT Protection
// ============================================
// Middleware = a function that runs BETWEEN the request and the route handler.
// This middleware checks if the user has a valid login token.
// Protected routes use this to block unauthorized access.

const jwt  = require('jsonwebtoken');
const User = require('../models/User');

const protect = async (req, res, next) => {
  try {
    // --------------------
    // STEP 1: Get the token from the request header
    // --------------------
    // Angular sends the token like this:
    // Headers: { Authorization: "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6..." }
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'No token provided. Please log in.' });
    }

    // Extract just the token part (remove "Bearer ")
    const token = authHeader.split(' ')[1];

    // --------------------
    // STEP 2: Verify the token is valid and not expired
    // --------------------
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    // decoded = { userId: '...', iat: ..., exp: ... }

    // --------------------
    // STEP 3: Find the user in the database
    // --------------------
    // .select('-password') means "get everything EXCEPT the password field"
    const user = await User.findById(decoded.userId).select('-password');

    if (!user) {
      return res.status(401).json({ message: 'User no longer exists.' });
    }

    // --------------------
    // STEP 4: Attach user to the request
    // --------------------
    // Now any route that uses this middleware can access req.user
    req.user = user;

    // --------------------
    // STEP 5: Pass control to the next function (the actual route handler)
    // --------------------
    next();
  } catch (error) {
    // Token was invalid or expired
    res.status(401).json({ message: 'Invalid or expired token. Please log in again.' });
  }
};

module.exports = { protect };
