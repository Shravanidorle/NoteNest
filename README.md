# NoteNest – Personal Notes Management System

NoteNest is a full-stack MERN application that allows users to create, organize, search, and manage personal notes through a clean and responsive interface. Notes are stored persistently in MongoDB Atlas.

## Features

- Create, view, edit, and delete notes.
- Search notes by title, content, and tags.
- Organize notes using categories and tags.
- Pin and favourite important notes.
- Archive and restore notes.
- Move deleted notes to Trash, restore them, or permanently delete them.
- Dashboard with note statistics and recently updated notes.
- Responsive user interface with validation and notifications.

## Technologies Used

| Layer             | Technologies                                            |
| ----------------- | ------------------------------------------------------- |
| Frontend          | React 19, Vite, JavaScript, HTML, CSS                   |
| Backend           | Node.js, Express.js                                     |
| Database          | MongoDB Atlas, Mongoose                                 |
| Libraries & Tools | Axios, React Router, Lucide React, Postman, Git, GitHub |
| Code Quality      | Node.js Test Runner, Oxlint                             |

## Application Architecture

NoteNest follows a modular monolithic architecture with separate frontend and backend applications.

```text
User
  |
  v
React Frontend (client/)
  |
  | REST API (Axios)
  v
Express Backend (server/)
  |
  v
Controllers and Routes
  |
  v
Mongoose Models
  |
  v
MongoDB Atlas
```

## Project Structure

```text
NoteNest/
├── client/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── context/
│   │   ├── constants/
│   │   └── styles/
│   └── package.json
│
├── server/
│   ├── config/
│   ├── models/
│   ├── controllers/
│   ├── routes/
│   ├── middleware/
│   ├── tests/
│   └── package.json
│
├── docs/
│   └── screenshots/
├── .gitignore
└── README.md
```

## Setup and Installation

### Prerequisites

- Node.js and npm
- MongoDB Atlas account
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/Shravanidorle/NoteNest.git
cd NoteNest
```

### 2. Install Dependencies

```bash
cd server
npm install

cd ../client
npm install
```

### 3. Configure Environment Variables

Create `server/.env`:

```env
PORT=5000
NODE_ENV=development
CLIENT_ORIGIN=http://localhost:5173
MONGO_URI=your_mongodb_atlas_connection_string
```

Create `client/.env`:

```env
VITE_API_URL=http://localhost:5000/api
```

### Remember:

Replace the MongoDB URI with your own Atlas connection string. Never upload actual `.env` files or database credentials to GitHub.

### 4. Run the Application

Open two terminals from the project root

**Terminal 1 – Backend**

```bash
cd server
npm run dev
```

**Terminal 2 – Frontend**

```bash
cd client
npm run dev
```

Open the frontend URL:

`http://localhost:5173`

## Screenshots

### Dashboard

![Dashboard](docs/screenshots/dashboard.png)

### All Notes

![All Notes](docs/screenshots/all-notes.png)

### Create / Edit Note

![Note Editor](docs/screenshots/note-editor.png)

### Favourites

![Favourites](docs/screenshots/favorites.png)

### Archive

![Archive](docs/screenshots/archive.png)

### Trash

![Trash](docs/screenshots/trash.png)

## AI-Assisted Development Experience

Code0 was used as an AI-assisted development tool within VS Code
throughout the development of NoteNest.

It helped with understanding the project architecture, reviewing
backend implementation, identifying bugs, analyzing API test cases,
and reviewing code quality and security.

I learned that AI-generated code and recommendations need to be checked against the actual implementation and tested before being accepted.

### Code0 Activities

Work Performed and Outcome

## 1.Project Architecture Review

Asked Code0 to analyze the client/ and server/ folder structures, explain file responsibilities, and identify architectural gaps. It identified missing backend routes, models, controllers, API integration, and centralized error handling during the initial setup.

## 2.MongoDB Atlas Connection Debugging

Used Code0 to investigate MongoDB connection errors by examining .env, server.js, and config/db.js. It identified an incorrect placeholder in the MongoDB connection URI as the cause of the connection issue.

## 3.Frontend Phase 2 Code Review

Asked Code0 to review React components, navigation, note operations, state management, responsive design, and backend integration readiness. It provided a review of implemented functionality and identified potential issues and improvements, including API loading/error handling and security recommendations.

## 4.Project Documentation Generation

Used Code0 to inspect the project and prepare README.md, API_DOCUMENTATION.md, and INSTALLATION_GUIDE.md. The documentation covered project features, architecture, API endpoints, installation, configuration, and execution instructions.

## Testing

The project includes backend tests and frontend quality checks.

```bash
# Backend tests
cd server
npm test

# Frontend lint
cd ../client
npm run lint

# Production build
npm run build
```

## Future Enhancements

- User authentication and authorization.
- Dark mode.
- Rich-text note editor.
- Export notes to PDF or Markdown.
- Multi-user support.

---
