const express = require('express');
const path = require('path');
const cors = require('cors');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

const authRoutes = require('./routes/auth');
const postRoutes = require('./routes/posts');
const commentRoutes = require('./routes/comments');
const User = require('./models/User');
const Post = require('./models/Post');

const app = express();
const PORT = process.env.PORT || 3001;
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret';

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.use('/api/auth', authRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/comments', commentRoutes);

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

async function seedSampleContent() {
  const sampleUser = await User.findOne({ email: 'admin@example.com' });
  if (!sampleUser) {
    return;
  }

  const existingPost = await Post.findOne({ title: 'Welcome to the Blog Platform' });
  if (existingPost) {
    return;
  }

  await Post.create({
    title: 'Welcome to the Blog Platform',
    content: 'This sample post shows how authors can publish updates and readers can join the conversation in the comments section.',
    author: sampleUser._id
  });
}

async function ensureAdminUser() {
  const existing = await User.findOne({ email: 'admin@example.com' });
  if (existing) {
    return;
  }

  await User.create({
    name: 'Platform Admin',
    email: 'admin@example.com',
    password: 'admin123',
    role: 'admin'
  });
}

async function connectDatabase() {
  if (process.env.MONGODB_URI) {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB using MONGODB_URI');
    return;
  }

  const memoryServer = await MongoMemoryServer.create();
  const uri = memoryServer.getUri();
  await mongoose.connect(uri);
  console.log('Connected to in-memory MongoDB server');
}

async function start() {
  try {
    await connectDatabase();
    await ensureAdminUser();
    await seedSampleContent();

    app.listen(PORT, () => {
      console.log(`Server listening on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

start();

module.exports = { app, JWT_SECRET };
