// ============================================
// models/User.js - User Database Model
// ============================================
// This defines what a "User" looks like in our MongoDB database.
// Think of this as a form/blueprint for every user we store.

const mongoose = require('mongoose');
const bcrypt   = require('bcryptjs');

// Schema = the shape/structure of the data
const UserSchema = new mongoose.Schema(
  {
    // User's display name (e.g. "Abdullah Ahmed")
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,         // removes extra spaces
      minlength: 2,
      maxlength: 50,
    },

    // User's email — must be unique, no two users can share one
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,   // always saved in lowercase
      trim: true,
    },

    // Hashed password — we NEVER store plain text passwords
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: 6,
    },

    // Short bio the user can write about themselves
    bio: {
      type: String,
      default: '',
      maxlength: 300,
    },

    // Role controls what the user can do
    // 'reader' = can only read blogs
    // 'author' = can write and manage their own blogs
    // 'admin'  = full control
    // Role controls what the user can do
    // 'reader' = can only read blogs
    // 'author' = can write and manage their own blogs
    // 'admin'  = full control
    role: {
      type: String,
      enum: ['reader', 'author', 'admin'],
      default: 'author',
    },

    // Daily streak & activity tracking
    streakCount: {
      type: Number,
      default: 0,
    },
    longestStreak: {
      type: Number,
      default: 0,
    },
    lastActiveDate: {
      type: String, // Format: YYYY-MM-DD
      default: '',
    },
    activityLog: [
      {
        date: { type: String, required: true }, // YYYY-MM-DD
        count: { type: Number, default: 1 },
        types: [{ type: String }],
      },
    ],

    // Bookmarked blogs (saved for later)
    bookmarks: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Blog',
      },
    ],
  },
  {
    // timestamps: true automatically adds createdAt and updatedAt fields
    timestamps: true,
  }
);

// --------------------
// HASH PASSWORD BEFORE SAVING
// --------------------
// This runs automatically before every save() call.
// It converts the plain password into a secure hash.
UserSchema.pre('save', async function (next) {
  // Only hash if password was changed (avoid double-hashing)
  if (!this.isModified('password')) return next();

  // bcrypt.hash(password, saltRounds) — 10 is a safe default
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

// --------------------
// METHOD: comparePassword
// --------------------
// Call this to check if a plain password matches the stored hash.
// Usage: const isMatch = await user.comparePassword('plainPassword');
UserSchema.methods.comparePassword = async function (plainPassword) {
  return bcrypt.compare(plainPassword, this.password);
};

// --------------------
// METHOD: updateStreakAndActivity
// --------------------
// Call this whenever user performs active operations (login, posting, commenting)
UserSchema.methods.updateStreakAndActivity = async function (type = 'active') {
  const today = new Date().toISOString().split('T')[0]; // "YYYY-MM-DD"

  // Calculate Yesterday's date string
  const yesterdayObj = new Date();
  yesterdayObj.setDate(yesterdayObj.getDate() - 1);
  const yesterday = yesterdayObj.toISOString().split('T')[0];

  if (this.lastActiveDate === today) {
    // Already active today — streak remains unchanged
  } else if (this.lastActiveDate === yesterday) {
    // Active yesterday — increment streak
    this.streakCount += 1;
    this.lastActiveDate = today;
  } else {
    // Missed a day or first activity — reset streak to 1
    this.streakCount = 1;
    this.lastActiveDate = today;
  }

  // Update longest streak record
  if (this.streakCount > this.longestStreak) {
    this.longestStreak = this.streakCount;
  }

  // Update activity log for today
  if (!this.activityLog) {
    this.activityLog = [];
  }

  let todayLog = this.activityLog.find((log) => log.date === today);
  if (todayLog) {
    todayLog.count += 1;
    if (type && !todayLog.types.includes(type)) {
      todayLog.types.push(type);
    }
  } else {
    this.activityLog.push({
      date: today,
      count: 1,
      types: type ? [type] : ['active'],
    });
  }

  // Keep only last 30 days of log
  if (this.activityLog.length > 30) {
    this.activityLog = this.activityLog.slice(-30);
  }

  await this.save();
  return this;
};

module.exports = mongoose.model('User', UserSchema);
