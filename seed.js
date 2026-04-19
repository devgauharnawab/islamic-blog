// ============================================
// seed.js - Sample Data for Testing
// ============================================
// Run this ONCE to fill your database with sample Islamic blogs.
// Usage: cd server && node seed.js

const mongoose = require('mongoose');
const bcrypt   = require('bcryptjs');
require('dotenv').config();

// Import models
const User = require('./models/User');
const Blog = require('./models/Blog');

const sampleUser = {
  name:     'Gauhar Nawab',
  email:    'admin@islamicblog.com',
  password: 'password123',
  bio:      'Islamic scholar and writer sharing knowledge of the Deen.',
  role:     'author',
};

const sampleBlogs = [
  {
    title:    'The Importance of Salah in Islam',
    category: 'Quran',
    excerpt:  'Salah is the second pillar of Islam and the first act that a Muslim will be questioned about on the Day of Judgement.',
    content: `
      <h2>The Second Pillar of Islam</h2>
      <p>Salah (prayer) is the second pillar of Islam and one of the most important obligations upon every Muslim. Allah (SWT) says in the Quran:</p>
      <blockquote>"Indeed, prayer has been decreed upon the believers a decree of specified times." — Surah An-Nisa (4:103)</blockquote>
      <h2>The Five Daily Prayers</h2>
      <p>Muslims are required to pray five times daily: Fajr (dawn), Dhuhr (midday), Asr (afternoon), Maghrib (sunset), and Isha (night). Each prayer serves as a reminder of our purpose and connection to Allah.</p>
      <h2>Benefits of Salah</h2>
      <p>Regular prayer purifies the heart, instils discipline, and keeps a Muslim connected to their Creator throughout the day. The Prophet (PBUH) said: "The first matter that the slave will be brought to account for on the Day of Judgement is the prayer."</p>
    `,
    tags:   ['salah', 'prayer', 'pillars of islam', 'worship'],
    views:  120,
    status: 'published',
  },
  {
    title:    'Understanding the Concept of Tawakkul (Trust in Allah)',
    category: 'Aqeedah',
    excerpt:  'Tawakkul means placing complete trust in Allah while taking the necessary means in our lives.',
    content: `
      <h2>What is Tawakkul?</h2>
      <p>Tawakkul is an Arabic word that means complete reliance and trust in Allah (SWT). It is one of the highest stations of faith and a core concept in Islamic theology.</p>
      <blockquote>"And whoever relies upon Allah — then He is sufficient for him." — Surah At-Talaq (65:3)</blockquote>
      <h2>Tawakkul Does Not Mean Laziness</h2>
      <p>A common misunderstanding is that Tawakkul means doing nothing and waiting for Allah to solve your problems. This is incorrect. The Prophet (PBUH) told a man who left his camel untied: "Tie your camel, then put your trust in Allah."</p>
      <h2>How to Develop Tawakkul</h2>
      <p>Developing true trust in Allah requires strengthening your relationship with Him through prayer, remembrance (dhikr), reading the Quran, and reflecting on His attributes and names.</p>
    `,
    tags:   ['tawakkul', 'trust', 'aqeedah', 'faith'],
    views:  85,
    status: 'published',
  },
  {
    title:    'The Life of Prophet Muhammad (PBUH) — Early Years',
    category: 'Seerah',
    excerpt:  'An exploration of the Prophet\'s early life in Makkah before the revelation, and the qualities that made him Al-Amin.',
    content: `
      <h2>Birth and Early Childhood</h2>
      <p>The Prophet Muhammad (PBUH) was born in Makkah in the Year of the Elephant (approximately 570 CE). He was born into the noble tribe of Quraysh, specifically the Banu Hashim clan.</p>
      <h2>Al-Amin — The Trustworthy</h2>
      <p>Even before prophethood, Muhammad (PBUH) was known throughout Makkah as Al-Amin (the Trustworthy) and As-Sadiq (the Truthful). His character was so exemplary that people would entrust him with their valuables and disputes.</p>
      <h2>Marriage to Khadijah (RA)</h2>
      <p>At the age of 25, Muhammad (PBUH) married Khadijah bint Khuwaylid (RA), a successful businesswoman who was 40 years old. She was the first to believe in his prophethood and his greatest supporter.</p>
    `,
    tags:   ['seerah', 'prophet', 'muhammad', 'makkah'],
    views:  200,
    status: 'published',
  },
  {
    title:    'Dua for Protection — Morning and Evening Adhkar',
    category: 'Dua',
    excerpt:  'A collection of authentic morning and evening supplications (adhkar) from the Sunnah for daily protection and blessings.',
    content: `
      <h2>The Power of Morning and Evening Dhikr</h2>
      <p>The Prophet Muhammad (PBUH) taught us specific supplications to say in the morning and evening. These adhkar act as a shield of protection and bring barakah (blessing) into our day.</p>
      <h2>Morning Dua — Ayat al-Kursi</h2>
      <p>Recite Ayat al-Kursi (2:255) after every obligatory prayer. The Prophet (PBUH) said: "Whoever recites Ayat al-Kursi after every obligatory prayer, nothing prevents him from entering Paradise except death."</p>
      <h2>Evening Protection</h2>
      <blockquote>"Bismillahil-lathi la yadurru ma'asmihi shay'un fil-ardi wa la fis-sama'i wa Huwas-Sami'ul-'Alim" — In the name of Allah with whose name nothing is harmed on earth or in the heavens, and He is the All-Hearing, All-Knowing. (3 times)</blockquote>
      <p>Recite this three times each morning and evening. The Prophet (PBUH) said nothing will harm the one who says this.</p>
    `,
    tags:   ['dua', 'dhikr', 'adhkar', 'morning', 'evening', 'protection'],
    views:  310,
    status: 'published',
  },
  {
    title:    'The Story of Prophet Yusuf (AS) — Patience and Trust',
    category: 'Stories',
    excerpt:  'Allah calls the story of Yusuf "the best of stories" in the Quran. It teaches us about patience, forgiveness, and trust in Allah\'s plan.',
    content: `
      <h2>The Best of Stories</h2>
      <p>Allah says in the Quran: "We relate to you, [O Muhammad], the best of stories in what We have revealed to you of this Quran." (12:3). The story of Yusuf (AS) spans an entire chapter of the Quran.</p>
      <h2>From the Well to the Palace</h2>
      <p>Yusuf (AS) was thrown into a well by his jealous brothers, sold into slavery, falsely accused and imprisoned — yet through it all, he maintained his faith and trust in Allah. Eventually, Allah elevated him to become the Treasurer of Egypt.</p>
      <h2>Lessons We Learn</h2>
      <p>The story teaches us that Allah's plan is always greater than our own understanding. What appears as a hardship may in fact be the pathway to something magnificent. Patience (sabr) and gratitude (shukr) are the keys to navigating life's trials.</p>
    `,
    tags:   ['yusuf', 'prophet', 'stories', 'patience', 'quran'],
    views:  175,
    status: 'published',
  },
  {
    title:    'Basics of Wudu (Ablution) — A Step-by-Step Guide',
    category: 'Fiqh',
    excerpt:  'A beginner-friendly guide to performing wudu correctly according to the Sunnah, including its conditions, obligatory acts, and Sunnah acts.',
    content: `
      <h2>What is Wudu?</h2>
      <p>Wudu (ablution) is the ritual purification required before performing Salah. Allah says: "O you who have believed, when you rise to [perform] prayer, wash your faces and your forearms to the elbows and wipe over your heads and wash your feet to the ankles." (5:6)</p>
      <h2>Steps of Wudu</h2>
      <p><strong>1. Intention (Niyyah)</strong> — Make intention in your heart to perform wudu for the sake of Allah.</p>
      <p><strong>2. Say Bismillah</strong> — Begin with "Bismillah".</p>
      <p><strong>3. Wash hands</strong> — Wash both hands up to the wrists three times.</p>
      <p><strong>4. Rinse mouth</strong> — Rinse the mouth three times.</p>
      <p><strong>5. Rinse nose</strong> — Sniff water into the nose and blow it out three times.</p>
      <p><strong>6. Wash face</strong> — Wash the entire face three times.</p>
      <p><strong>7. Wash arms</strong> — Wash both arms up to and including the elbows three times, starting with the right.</p>
      <p><strong>8. Wipe head</strong> — Wipe the entire head once with wet hands.</p>
      <p><strong>9. Wipe ears</strong> — Wipe both ears once.</p>
      <p><strong>10. Wash feet</strong> — Wash both feet up to and including the ankles three times, starting with the right.</p>
      <h2>Dua After Wudu</h2>
      <blockquote>"Ashhadu an la ilaha illallahu wahdahu la sharika lahu, wa ashhadu anna Muhammadan abduhu wa rasuluh." — I testify that there is no god but Allah alone, with no partner, and I testify that Muhammad is His slave and messenger.</blockquote>
    `,
    tags:   ['wudu', 'fiqh', 'purification', 'salah', 'beginners'],
    views:  250,
    status: 'published',
  },
];

async function seed() {
  try {
    console.log('🔌 Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected!');

    // Clear existing data
    console.log('🗑️  Clearing existing data...');
    await User.deleteMany({});
    await Blog.deleteMany({});

    // Create sample user
    console.log('👤 Creating sample user...');
    const user = await User.create(sampleUser);
    console.log(`   Created: ${user.name} (${user.email})`);
    console.log(`   Password: password123`);

    // Create sample blogs
    console.log('📝 Creating sample blogs...');
    for (const blogData of sampleBlogs) {
      const blog = await Blog.create({ ...blogData, author: user._id });
      console.log(`   ✅ ${blog.title}`);
    }

    console.log('\n🎉 Database seeded successfully!');
    console.log('👉 Login with: admin@islamicblog.com / password123');
    process.exit(0);
  } catch (error) {
    console.error('❌ Seed failed:', error.message);
    process.exit(1);
  }
}

seed();
