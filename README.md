# Blog Platform

A full-stack blogging platform with user authentication, post management, and comments.

## Features
- User registration and login
- Create, edit, and delete blog posts
- Comment on posts
- In-memory MongoDB for local development

## Run locally
1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the server:
   ```bash
   npm start
   ```
3. Open http://localhost:3001

> The default port is set to `3001` so it does not conflict with other local demo apps.

## Default demo account
- Email: `admin@example.com`
- Password: `admin123`

## Environment variables
- `MONGODB_URI`: optional external MongoDB connection string
- `JWT_SECRET`: optional JWT secret
