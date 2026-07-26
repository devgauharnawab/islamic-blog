// ============================================
// routes/blog.routes.js - Blog CRUD Operations
// ============================================
// CRUD = Create, Read, Update, Delete
//
// GET    /api/blogs           → get all published blogs (with filters)
// GET    /api/blogs/:id       → get one blog by its ID
// POST   /api/blogs           → create a new blog (must be logged in)
// PUT    /api/blogs/:id       → update a blog (only the author can)
// DELETE /api/blogs/:id       → delete a blog (only the author can)
// POST   /api/blogs/:id/like  → toggle like on a blog

const express  = require('express');
const Blog     = require('../models/Blog');
const { protect } = require('../middleware/auth.middleware');

const router = express.Router();

// ==========================================
// ROUTE: GET /api/blogs
// ==========================================
// Returns all published blogs.
// Supports: ?category=Quran  ?search=prayer  ?page=1
router.get('/', async (req, res) => {
  try {
    const { category, search, page = 1, limit = 9 } = req.query;

    // Build a query filter object
    const filter = { status: 'published' };

    // Filter by category if provided
    if (category && category !== 'All') {
      filter.category = category;
    }

    // Search in title or content if search term provided
    if (search) {
      filter.$or = [
        { title:   { $regex: search, $options: 'i' } }, // case-insensitive
        { content: { $regex: search, $options: 'i' } },
        { tags:    { $regex: search, $options: 'i' } },
      ];
    }

    // How many blogs to skip (for pagination)
    const skip = (page - 1) * limit;

    // Find blogs with filter, sort by newest first
    // .populate('author', 'name') replaces the author ID with {name: "..."}
    const blogs = await Blog.find(filter)
      .populate('author', 'name bio')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit))
      .select('-content'); // don't send full content in list view (saves bandwidth)

    // Total count for pagination
    const total = await Blog.countDocuments(filter);

    res.json({
      blogs,
      pagination: {
        total,
        page:       Number(page),
        pages:      Math.ceil(total / limit),
        hasMore:    skip + blogs.length < total,
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to get blogs.', error: error.message });
  }
});

// ==========================================
// ROUTE: GET /api/blogs/user/bookmarks
// ==========================================
// Returns user's bookmarked blogs
router.get('/user/bookmarks', protect, async (req, res) => {
  try {
    const user = await req.user.populate({
      path: 'bookmarks',
      populate: { path: 'author', select: 'name bio' },
    });

    res.json({ blogs: user.bookmarks || [] });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch bookmarks.', error: error.message });
  }
});

// ==========================================
// ROUTE: GET /api/blogs/:id
// ==========================================
// Returns one specific blog post with full content
router.get('/:id', async (req, res) => {
  try {
    const blog = await Blog.findById(req.params.id)
      .populate('author', 'name bio');

    if (!blog) {
      return res.status(404).json({ message: 'Blog not found.' });
    }

    // Increment view count every time someone opens this blog
    blog.views += 1;
    await blog.save();

    res.json({ blog });
  } catch (error) {
    res.status(500).json({ message: 'Failed to get blog.', error: error.message });
  }
});

// ==========================================
// ROUTE: POST /api/blogs
// ==========================================
// Creates a new blog post (must be logged in)
router.post('/', protect, async (req, res) => {
  try {
    const { title, content, excerpt, category, tags, coverImage, status } = req.body;

    const blog = await Blog.create({
      title,
      content,
      excerpt:    excerpt || content.replace(/<[^>]*>?/gm, '').substring(0, 200) + '...', // auto-generate plain text excerpt
      category,
      tags:       tags || [],
      coverImage: coverImage || '',
      status:     status || 'published',
      author:     req.user._id, // req.user comes from protect middleware
    });

    // Track user post activity and streak
    await req.user.updateStreakAndActivity('post');

    // Populate author info before returning
    await blog.populate('author', 'name');

    res.status(201).json({
      message: 'Blog created successfully!',
      blog,
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to create blog.', error: error.message });
  }
});

// ==========================================
// ROUTE: PUT /api/blogs/:id
// ==========================================
// Update a blog post (only the original author can edit)
router.put('/:id', protect, async (req, res) => {
  try {
    const blog = await Blog.findById(req.params.id);

    if (!blog) {
      return res.status(404).json({ message: 'Blog not found.' });
    }

    // Check ownership — convert ObjectId to string for comparison
    if (blog.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'You can only edit your own blogs.' });
    }

    // Update allowed fields
    const { title, content, excerpt, category, tags, coverImage, status } = req.body;
    Object.assign(blog, { title, content, excerpt, category, tags, coverImage, status });

    await blog.save();

    res.json({ message: 'Blog updated!', blog });
  } catch (error) {
    res.status(500).json({ message: 'Failed to update blog.', error: error.message });
  }
});

// ==========================================
// ROUTE: DELETE /api/blogs/:id
// ==========================================
// Delete a blog (only the original author can delete)
router.delete('/:id', protect, async (req, res) => {
  try {
    const blog = await Blog.findById(req.params.id);

    if (!blog) {
      return res.status(404).json({ message: 'Blog not found.' });
    }

    // Check ownership
    if (blog.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'You can only delete your own blogs.' });
    }

    await blog.deleteOne();

    res.json({ message: 'Blog deleted successfully.' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to delete blog.', error: error.message });
  }
});

// ==========================================
// ROUTE: POST /api/blogs/:id/like
// ==========================================
// Toggle like on a blog (like if not liked, unlike if already liked)
router.post('/:id/like', protect, async (req, res) => {
  try {
    const blog = await Blog.findById(req.params.id);

    if (!blog) {
      return res.status(404).json({ message: 'Blog not found.' });
    }

    const userId     = req.user._id.toString();
    const alreadyLiked = blog.likes.some(id => id.toString() === userId);

    if (alreadyLiked) {
      // Remove like
      blog.likes = blog.likes.filter(id => id.toString() !== userId);
    } else {
      // Add like
      blog.likes.push(req.user._id);
    }

    await blog.save();

    // Track like activity
    if (!alreadyLiked) {
      await req.user.updateStreakAndActivity('like');
    }

    res.json({
      liked:     !alreadyLiked,
      likeCount: blog.likes.length,
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to toggle like.', error: error.message });
  }
});

// ==========================================
// ROUTE: POST /api/blogs/:id/comments
// ==========================================
// Add a comment to a blog post
router.post('/:id/comments', protect, async (req, res) => {
  try {
    const { text } = req.body;
    if (!text || !text.trim()) {
      return res.status(400).json({ message: 'Comment text is required.' });
    }

    const blog = await Blog.findById(req.params.id);
    if (!blog) {
      return res.status(404).json({ message: 'Blog not found.' });
    }

    const comment = {
      user: req.user._id,
      userName: req.user.name,
      text: text.trim(),
      createdAt: new Date(),
    };

    blog.comments.push(comment);
    await blog.save();

    // Track comment activity
    await req.user.updateStreakAndActivity('comment');

    res.status(201).json({
      message: 'Comment added successfully',
      comments: blog.comments,
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to add comment.', error: error.message });
  }
});

// ==========================================
// ROUTE: DELETE /api/blogs/:id/comments/:commentId
// ==========================================
// Delete a comment (by comment owner or blog author)
router.delete('/:id/comments/:commentId', protect, async (req, res) => {
  try {
    const blog = await Blog.findById(req.params.id);
    if (!blog) {
      return res.status(404).json({ message: 'Blog not found.' });
    }

    const comment = blog.comments.id(req.params.commentId);
    if (!comment) {
      return res.status(404).json({ message: 'Comment not found.' });
    }

    // Check if user is comment author or blog author
    const isCommentAuthor = comment.user.toString() === req.user._id.toString();
    const isBlogAuthor = blog.author.toString() === req.user._id.toString();

    if (!isCommentAuthor && !isBlogAuthor) {
      return res.status(403).json({ message: 'Not authorized to delete this comment.' });
    }

    blog.comments.pull(req.params.commentId);
    await blog.save();

    res.json({ message: 'Comment removed.', comments: blog.comments });
  } catch (error) {
    res.status(500).json({ message: 'Failed to delete comment.', error: error.message });
  }
});

// ==========================================
// ROUTE: POST /api/blogs/:id/bookmark
// ==========================================
// Toggle bookmark for a blog post
router.post('/:id/bookmark', protect, async (req, res) => {
  try {
    const blogId = req.params.id;
    const blog = await Blog.findById(blogId);
    if (!blog) {
      return res.status(404).json({ message: 'Blog not found.' });
    }

    const user = req.user;
    if (!user.bookmarks) {
      user.bookmarks = [];
    }

    const existingIndex = user.bookmarks.findIndex(
      (bId) => bId.toString() === blogId
    );

    let bookmarked = false;
    if (existingIndex > -1) {
      user.bookmarks.splice(existingIndex, 1);
      bookmarked = false;
    } else {
      user.bookmarks.push(blogId);
      bookmarked = true;
      await user.updateStreakAndActivity('bookmark');
    }

    await user.save();

    res.json({
      bookmarked,
      bookmarks: user.bookmarks,
      message: bookmarked ? 'Article bookmarked!' : 'Bookmark removed.',
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to toggle bookmark.', error: error.message });
  }
});

module.exports = router;
