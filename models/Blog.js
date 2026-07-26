// ============================================
// models/Blog.js - Blog Post Database Model
// ============================================
// This defines what a "Blog Post" looks like in MongoDB.

const mongoose = require('mongoose');

const BlogSchema = new mongoose.Schema(
  {
    // Title of the blog post
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      minlength: 5,
      maxlength: 200,
    },

    // The full article content (can be HTML from rich text editor)
    content: {
      type: String,
      required: [true, 'Content is required'],
      minlength: 50,
    },

    // A short preview shown on the blog list page (max 300 chars)
    excerpt: {
      type: String,
      maxlength: 300,
    },

    // Islamic categories to help readers find relevant content
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: [
        'Quran',        // Quranic verses and tafsir
        'Hadith',       // Prophetic traditions
        'Fiqh',         // Islamic jurisprudence
        'Aqeedah',      // Islamic beliefs and creed
        'Seerah',       // Prophet's biography
        'Stories',      // Islamic stories and parables
        'Dua',          // Supplications and prayers
        'General',      // General Islamic topics
      ],
    },

    // Tags for more specific searching (e.g. ['ramadan', 'fasting'])
    tags: [String],

    // Who wrote this blog — references the User model
    // 'ref: User' means Mongoose will link this to the User collection
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    // URL-friendly image for the blog post header
    coverImage: {
      type: String,
      default: '',
    },

    // Whether the blog is visible to readers or still being written
    status: {
      type: String,
      enum: ['draft', 'published'],
      default: 'published',
    },

    // Number of times the blog has been viewed
    views: {
      type: Number,
      default: 0,
    },

    // Users who liked this blog post (array of User IDs)
    likes: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],

    // Article comments
    comments: [
      {
        user: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
          required: true,
        },
        userName: {
          type: String,
          required: true,
        },
        text: {
          type: String,
          required: true,
          trim: true,
        },
        createdAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
  },
  {
    timestamps: true, // Adds createdAt and updatedAt automatically
  }
);

// --------------------
// VIRTUAL FIELD: likeCount
// --------------------
// This isn't stored in DB — it's computed on the fly
// Usage: blog.likeCount  →  returns number of likes
BlogSchema.virtual('likeCount').get(function () {
  return this.likes.length;
});

// Make virtuals show up in JSON responses
BlogSchema.set('toJSON', { virtuals: true });

module.exports = mongoose.model('Blog', BlogSchema);
