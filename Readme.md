# YouTube Clone Backend

A backend API for a YouTube-like video streaming platform built with Node.js, Express, and MongoDB.

## Features

- User authentication and authorization (JWT access + refresh tokens)
- User registration and login with password hashing (bcrypt)
- Secure cookies (httpOnly) and `Authorization: Bearer` header support
- Avatar and cover image uploads to Cloudinary
- Update account details, avatar, cover image and password
- User channel profile with subscriber counts
- Watch history
- Secure API endpoints with JWT middleware
- Centralized error handling with consistent JSON responses

### Planned
- Video upload and management (model ready, routes in progress)
- Subscribe / unsubscribe (model ready, routes in progress)
- Paginated video queries using mongoose-aggregate-paginate-v2
- Comments, likes and playlists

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
- Node.js (v20 or higher)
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

The server will start on the port specified in your `.env` file (default: 8000).

## Project Structure

```
public/
└── temp/                  # Temporary storage for uploads before Cloudinary
src/
├── app.js                 # Express app configuration
├── index.js               # Server entry point
├── constants.js           # Application constants
├── controllers/           # Business logic
│   └── user.controller.js
├── models/                # MongoDB schemas
│   ├── user.model.js
│   ├── video.model.js
│   └── subscription.model.js
├── routes/                # API endpoints
│   └── user.routes.js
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

### User Routes (`/api/v1/users`)

| Method | Endpoint | Description | Protected |
|---|---|---|---|
| POST | `/register` | Register new user (form-data: avatar, coverImage) | No |
| POST | `/login` | Login with username or email | No |
| POST | `/logout` | Logout user | Yes |
| POST | `/refresh-token` | Get a new access token | No |
| POST | `/change-password` | Change password | Yes |
| GET | `/current-user` | Get logged-in user | Yes |
| PATCH | `/update-account` | Update full name and email | Yes |
| PATCH | `/update-avatar` | Update avatar (form-data: avatar) | Yes |
| DELETE | `/delete-avatar` | Delete avatar | Yes |
| PATCH | `/cover-image` | Update cover image (form-data: coverImage) | Yes |
| GET | `/c/:username` | Get channel profile with subscriber counts | Yes |
| GET | `/history` | Get watch history | Yes |

## Database Models

### User Model
- Stores user information (username, email, full name, avatar, cover image)
- Password hashing using a bcrypt pre-save hook
- Methods to generate JWT access and refresh tokens
- Watch history (list of videos)

### Video Model
- Video metadata (file, thumbnail, title, description, duration, views)
- Aggregation queries with pagination support

### Subscription Model
- Subscriber → channel relationships

## Authentication

The API uses JWT (JSON Web Tokens). After login, tokens are sent as httpOnly cookies. You can also send the access token in the Authorization header:
```
Authorization: Bearer <your-access-token>
```

When the access token expires, call `POST /api/v1/users/refresh-token` to get a new one.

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

Files are uploaded via Multer to `public/temp`, then uploaded to Cloudinary and removed from the server. Configure Cloudinary credentials in `.env`.

## Author

Raj Anand

## Contributing

Feel free to submit issues and enhancement requests!