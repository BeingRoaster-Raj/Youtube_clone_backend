# YouTube Clone Backend

A backend API for a YouTube-like video streaming platform built with Node.js, Express, and MongoDB.

## Features

- User registration and login with password hashing (bcrypt)
- JWT authentication with access and refresh tokens
- Secure cookies (httpOnly) and `Authorization: Bearer` header support
- Update account details, avatar, cover image and password
- Video upload, update, delete and publish/unpublish
- Video search, sorting and pagination
- View counts and watch history
- Subscribe / unsubscribe and channel profiles with subscriber counts
- Comments on videos
- Likes on videos and comments
- Playlists
- File storage on Cloudinary
- Centralized error handling with consistent JSON responses

## Tech Stack

- **Runtime:** Node.js
- **Framework:** Express.js (v5)
- **Database:** MongoDB with Mongoose ODM
- **Authentication:** JWT (jsonwebtoken)
- **Password Hashing:** bcrypt
- **File Upload:** Multer + Cloudinary
- **Pagination:** mongoose-aggregate-paginate-v2

## Installation

### Prerequisites
- Node.js (v20.19 or higher)
- MongoDB (local or MongoDB Atlas)
- Cloudinary account (for file uploads)

### Setup

1. Clone the repository
```bash
git clone https://github.com/BeingRoaster-Raj/Youtube_clone_backend.git
cd Youtube_clone_backend
```

2. Install dependencies
```bash
npm install
```

3. Create a `.env` file in the root directory (copy `.env.example`) and fill in your values:
```bash
cp .env.example .env
```

Required environment variables:
```
PORT=8000
MONGODB_URL=your-mongodb-connection-string
CORS_ORIGIN=http://localhost:5173

ACCESS_TOKEN_SECRET=your-access-token-secret
ACCESS_TOKEN_EXPIRY=1d
REFRESH_TOKEN_SECRET=your-refresh-token-secret
REFRESH_TOKEN_EXPIRY=10d

CLOUDINARY_CLOUD_NAME=your-cloudinary-cloud-name
CLOUDINARY_API_KEY=your-cloudinary-api-key
CLOUDINARY_API_SECRET=your-cloudinary-api-secret
```

## Running the Project

```bash
npm run dev    # development (auto-restarts on file save)
npm start      # production
```

The server will start on the port specified in your `.env` file (for example, 8000).

## Project Structure

```
public/
└── temp/                  # Temporary storage for uploads before Cloudinary
src/
├── app.js                 # Express app configuration
├── index.js               # Server entry point
├── constants.js           # Application constants
├── controllers/           # Business logic
│   ├── user.controller.js
│   ├── video.controller.js
│   ├── subscription.controller.js
│   ├── comment.controller.js
│   ├── like.controller.js
│   └── playlist.controller.js
├── models/                # MongoDB schemas
│   ├── user.model.js
│   ├── video.model.js
│   ├── subscription.model.js
│   ├── comment.model.js
│   ├── like.model.js
│   └── playlist.model.js
├── routes/                # API endpoints
│   ├── user.routes.js
│   ├── video.routes.js
│   ├── subscription.routes.js
│   ├── comment.routes.js
│   ├── like.routes.js
│   └── playlist.routes.js
├── middlewares/           # Custom middleware
│   ├── auth.middleware.js
│   └── Multer.middleware.js
├── db/                    # Database connection
│   └── index.js
└── utils/                 # Utility functions
    ├── asyncHandler.js
    ├── ApiResponse.js
    ├── ApiError.js
    └── cloudinary.js
```

## API Endpoints

Base URL: `http://localhost:8000/api/v1`

### Users (`/users`)

| Method | Endpoint | Description | Login needed |
|---|---|---|---|
| POST | `/register` | Register (form-data: fullName, email, username, password, avatar, coverImage) | No |
| POST | `/login` | Login with username or email | No |
| POST | `/logout` | Logout | Yes |
| POST | `/refresh-token` | Get new tokens (needs the refresh token) | No |
| POST | `/change-password` | Change password (oldPassword, newPassword) | Yes |
| GET | `/current-user` | Get the logged-in user | Yes |
| PATCH | `/update-account` | Update full name and email | Yes |
| PATCH | `/update-avatar` | Update avatar (form-data: avatar) | Yes |
| DELETE | `/delete-avatar` | Delete avatar | Yes |
| PATCH | `/cover-image` | Update cover image (form-data: coverImage) | Yes |
| GET | `/c/:username` | Get a channel profile | Yes |
| GET | `/history` | Get watch history | Yes |

All the routes below need login.

### Videos (`/videos`)

| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | List videos |
| POST | `/` | Upload a video (form-data: title, description, videoFile, thumbnail) |
| GET | `/:videoId` | Get a video |
| PATCH | `/:videoId` | Update title, description or thumbnail |
| DELETE | `/:videoId` | Delete a video |
| PATCH | `/:videoId/toggle-publish` | Publish or unpublish a video |

Query options for `GET /videos`: `page`, `limit` (max 50), `query`, `sortBy`, `sortType`, `userId`

Example: `/videos?page=1&limit=10&query=node`

### Subscriptions (`/subscriptions`)

| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | Channels you subscribed to |
| GET | `/c/:channelId` | Subscribers of a channel |
| POST | `/c/:channelId` | Subscribe or unsubscribe |

### Comments (`/comments`)

| Method | Endpoint | Description |
|---|---|---|
| GET | `/:videoId` | Get comments on a video (`page`, `limit`) |
| POST | `/:videoId` | Add a comment (content) |
| PATCH | `/c/:commentId` | Edit your comment (content) |
| DELETE | `/c/:commentId` | Delete a comment |

### Likes (`/likes`)

| Method | Endpoint | Description |
|---|---|---|
| GET | `/videos` | Videos you liked |
| POST | `/v/:videoId` | Like or unlike a video |
| POST | `/c/:commentId` | Like or unlike a comment |

### Playlists (`/playlists`)

| Method | Endpoint | Description |
|---|---|---|
| POST | `/` | Create a playlist (name, description) |
| GET | `/user/:userId` | Get a user's playlists |
| GET | `/:playlistId` | Get a playlist |
| PATCH | `/:playlistId` | Update name or description |
| DELETE | `/:playlistId` | Delete a playlist |
| POST | `/:playlistId/videos/:videoId` | Add a video to a playlist |
| DELETE | `/:playlistId/videos/:videoId` | Remove a video from a playlist |

## Database Models

- **User:** account details, avatar, cover image, hashed password, watch history
- **Video:** video file, thumbnail, title, description, duration, views, publish status, owner
- **Subscription:** links a subscriber to a channel
- **Comment:** content, video, owner
- **Like:** links a user to a liked video or comment
- **Playlist:** name, description, videos, owner

## Authentication

After login, tokens are sent as httpOnly cookies and in the response. You can also send the access token in the Authorization header:
```
Authorization: Bearer <your-access-token>
```

When the access token expires, call `POST /api/v1/users/refresh-token` to get new tokens.

## Response Format

Success:
```json
{ "statusCode": 200, "data": {}, "message": "...", "success": true }
```

Error:
```json
{ "statusCode": 401, "message": "...", "errors": [], "success": false }
```

## File Uploads

Multer saves files to `public/temp`, then they are uploaded to Cloudinary and removed from the server.

## Author

Raj Anand

## Contributing

Feel free to submit issues and enhancement requests!