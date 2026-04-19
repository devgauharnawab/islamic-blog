// ============================================
// server.js - Main Entry Point of the Backend
// ============================================
// This file starts the server and connects everything together

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const app = express();

// --------------------
// MIDDLEWARE
// --------------------
// cors() allows Angular (running on port 4200) to talk to this server (port 3000)
app.use(cors());

// express.json() lets us read JSON data sent in requests
app.use(express.json());

// --------------------
// IMPORT ROUTES
// --------------------
const authRoutes  = require('./routes/auth.routes');
const blogRoutes  = require('./routes/blog.routes');

// --------------------
// USE ROUTES
// --------------------

// --------------------
// SUBSCRIBE ROUTE (Newsletter)
// --------------------
app.post('/api/subscribe', async (req, res) => {
  try {
    const fetch = globalThis.fetch ?? (await import('node-fetch')).default;
    const { email, message } = req.body;

    if (!email) {
      return res.status(400).json({ success: false, message: 'Email is required' });
    }

    if (!process.env.WEB3FORMS_KEY) {
      return res.status(500).json({ success: false, message: 'Newsletter provider key is not configured' });
    }

    const response = await fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        access_key: process.env.WEB3FORMS_KEY,
        email,
        message: message || 'Subscribed to newsletter',
        subject: 'New Newsletter Subscriber - Islamic Blog',
        from_name: 'Islamic Blog'
      })
    });

  const text = await response.text();
  console.log("API RESPONSE:", text);

let data;

try {
  data = JSON.parse(text); // try JSON
} catch (err) {
  console.error("Not JSON response:", text); // 👈 yaha HTML dikhega
  return res.status(502).json({
    error: "Invalid response from external API",
    raw: text.substring(0, 200) // optional debug
  });
}

res.status(response.ok ? 200 : 502).json(data);

  } catch (error) {
    console.error('Subscribe Error:', error);
    res.status(500).json({ success: false, message: 'Server Error' });
  }
});

// All auth routes start with /api/auth  (e.g. /api/auth/register)
app.use('/api/auth', authRoutes);

// All blog routes start with /api/blogs (e.g. /api/blogs, /api/blogs/:id)
app.use('/api/blogs', blogRoutes);

// --------------------
// TEST ROUTE
// --------------------
app.get('/', (req, res) => {
  res.json({ message: 'Islamic Blog API is running!' });
});

// --------------------
// CONNECT TO MONGODB
// --------------------
mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => {
    console.log('✅ Connected to MongoDB');
    // Start server only after DB connection succeeds
    app.listen(process.env.PORT, () => {
      console.log(`🚀 Server running on http://localhost:${process.env.PORT}`);
    });
  })
  .catch((error) => {
    console.error('❌ MongoDB connection failed:', error.message);
  });
