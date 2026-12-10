# Trello Clone

Web Development Fall 26

React + Vite frontend (`client/`) and Node/Express + MongoDB backend (`server/`).

This README is the team guide: how to run the project, what M1 (Foundation, Auth & Profile) provides, and how to plug your own feature into it.

---

## 1. Quick start

### Prerequisites
- Node.js 18+ and npm
- MongoDB: either a local install (`mongodb://127.0.0.1:27017/trello-clone`) or a free MongoDB Atlas cluster
- Git

### Backend (`server/`)

```bash
cd server
npm install
cp .env.example .env      # Windows: copy .env.example .env
```

Open `server/.env` and fill in:

| Variable | Meaning |
|---|---|
| `PORT` | API port, default `5000` |
| `MONGO_URI` | Your MongoDB connection string |
| `JWT_SECRET` | Any long random string (used to sign login tokens) |

Start it:

```bash
npm run dev      # auto-restarts on changes (nodemon)
```

You should see `MongoDB connected successfully` and `Server running on port 5000`.
Opening http://localhost:5000 shows "Trello Clone API is running".

### Frontend (`client/`)

```bash
cd client
npm install
npm run dev
```

Open http://localhost:5173. The client talks to `http://localhost:5000/api` by default. To change that, create `client/.env` with `VITE_API_URL=http://localhost:5000/api`.

> The backend only accepts requests from `http://localhost:5173` (CORS). If Vite starts on another port, update the `origin` in `server/server.js`.

**Run both at the same time** (two terminals). Sign up on `/signup`, and you are in.

---

## 2. Project structure

```text
client/src/
├── components/
│   ├── common/        Button, Input, Avatar, Modal, Toast, ConnectionStatus  (shared, M1)
│   ├── layout/        AppLayout, navbar                                      (M1)
│   ├── board/ boards/ card-modal/ ...                                        (M2-M6)
├── context/           AuthContext, ToastContext (+ board contexts)
├── routes/            ProtectedRoute
├── services/          api.js  (shared Axios instance)
├── utils/             tokenStorage.js  (where the JWT is saved)
└── pages/             auth/, profile/, boards/

server/
├── config/db.js       MongoDB connection
├── models/            Mongoose models (User.js)
├── controllers/       Request handlers (authController, userController)
├── middleware/        authMiddleware.js  (protect)
├── routes/            Express routers (authRoutes, userRoutes)
└── server.js          App setup; every router is registered here
```

---

## 3. Frontend: what M1 gives you

### Shared components (`src/components/common/`)

| Component | Props | Example |
|---|---|---|
| `Button` | `children`, `variant` (`primary` / `secondary` / `danger`), `size` (`small` / `medium` / `large`), `type`, `disabled`, `onClick` | `<Button variant="danger" onClick={del}>Delete</Button>` |
| `Input` | `label`, `type`, `name`, `value`, `onChange`, `placeholder`, `error`, `required`, `disabled` | `<Input label="Title" name="title" value={t} onChange={h} error={errors.title} />` |
| `Avatar` | `name`, `imageUrl`, `size` (`small` / `medium` / `large`); shows initials when there is no image | `<Avatar name={user.name} imageUrl={user.avatar} />` |
| `Modal` | `isOpen`, `onClose`, `title`, `children`; closes on overlay click | `<Modal isOpen={open} onClose={close} title="Create board">...</Modal>` |
| `Toast` | Do not use directly. Use `useToast()` below. | |

Import example: `import Button from '../../components/common/button'` (file names are lowercase).

### Toast notifications

```jsx
import { useToast } from '../../context/ToastContext'

const { showToast } = useToast()
showToast('Board created!', 'success')
showToast('Something went wrong.', 'error')
```

### Auth state: `useAuth()`

```jsx
import { useAuth } from '../../context/AuthContext'

const { currentUser, isAuthenticated, loading, login, register, logout, updateUser } = useAuth()
```

`currentUser` looks like `{ id, name, email, avatar, bio }`.
**Note:** the user's identifier is `id` (not `_id`). Use `currentUser.id` when comparing owners, members, authors and so on.

| | |
|---|---|
| `login(email, password, remember)` | `remember = true` keeps the session after the browser closes (`localStorage`); `false` ends it when the tab closes (`sessionStorage`) |
| `register(name, email, password)` | Creates the account and logs in |
| `logout()` | Clears the token and user (client-side only) |
| `updateUser({ name, bio, avatar })` | Saves the profile to the backend |

### Calling the backend: use the shared `api` instance

```jsx
import api from '../../services/api'

const res = await api.get('/boards')            // GET  http://localhost:5000/api/boards
await api.post('/boards', { title, background })
```

`api` automatically attaches `Authorization: Bearer <token>`. **Do not create your own Axios instance and do not read the token yourself.**

Handle errors like this (the backend always returns `{ message }`):

```jsx
try {
  await api.post('/boards', data)
} catch (error) {
  showToast(error.response?.data?.message || 'Something went wrong', 'error')
}
```

### Protected pages
Add your page as a child of the `ProtectedRoute` + `AppLayout` block in `src/App.jsx`. Logged-out users are redirected to `/login` and your page gets the shared navbar.

```jsx
<Route element={<ProtectedRoute />}>
  <Route element={<AppLayout />}>
    <Route path="/boards" element={<Boards />} />
    <Route path="/my-new-page" element={<MyNewPage />} />   {/* add here */}
  </Route>
</Route>
```

### Navbar slots
The navbar has the search slot (M6's `SearchBar`) and the Create button (M2 connects board creation).

---

## 4. Backend: how to add your feature

The auth middleware is already written. To protect an endpoint, put `protect` before your handler. After it runs, `req.user` is the logged-in user's Mongoose document (use `req.user._id`).

**Example: adding a Board feature**

1. Model: `server/models/Board.js`
   ```js
   const mongoose = require('mongoose');
   const boardSchema = new mongoose.Schema({
     title: { type: String, required: true, trim: true },
     owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
     members: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
   }, { timestamps: true });
   module.exports = mongoose.model('Board', boardSchema);
   ```
2. Controller: `server/controllers/boardController.js`
   ```js
   const Board = require('../models/Board');
   const createBoard = async (req, res) => {
     try {
       const board = await Board.create({ title: req.body.title, owner: req.user._id, members: [req.user._id] });
       res.status(201).json({ board });
     } catch (error) {
       res.status(500).json({ message: 'Server error while creating board' });
     }
   };
   module.exports = { createBoard };
   ```
3. Routes: `server/routes/boardRoutes.js`
   ```js
   const router = require('express').Router();
   const protect = require('../middleware/authMiddleware');
   const { createBoard } = require('../controllers/boardController');
   router.post('/', protect, createBoard);
   module.exports = router;
   ```
4. Register it in `server/server.js`, next to the other routers:
   ```js
   app.use('/api/boards', require('./routes/boardRoutes'));
   ```

### Backend conventions
- Success responses return JSON: `{ message?, <resource> }`; errors return `{ message }` with the right status code: `400` bad input, `401` not logged in, `403` logged in but not allowed, `404` not found, `409` conflict, `500` server error.
- Mongoose update options: use `returnDocument: 'after'` (not the deprecated `new: true`) and `runValidators: true`.
- Request bodies are limited to 4 MB.
- Permission rules (owner vs member, comment author) belong in reusable middleware, not copied into each controller.

---

## 5. API reference: M1 (Auth & Profile)

Base URL: `http://localhost:5000/api`. "Bearer" means the header `Authorization: Bearer <token>` is required.

| Method | Path | Auth | Body | Success | Errors |
|---|---|---|---|---|---|
| POST | `/auth/register` | no | `{ name, email, password }` | 201 `{ message, token, user }` | 400 invalid input · 409 email already registered |
| POST | `/auth/login` | no | `{ email, password }` | 200 `{ message, token, user }` | 400 missing fields · 401 wrong email or password |
| GET | `/users/me` | Bearer | none | 200 `{ user }` | 401 missing, invalid or expired token |
| PUT | `/users/me` | Bearer | `{ name, bio, avatar }` | 200 `{ message, user }` | 400 invalid input · 401 not authenticated |

`user` is always `{ id, name, email, avatar, bio }`. Passwords are never returned.
Rules: password at least 6 characters, name required (max 50), bio max 250, avatar is a Base64 image data URL (the client shrinks it to 256×256 before upload). Tokens are valid for 7 days.

### How authentication works (short version)
1. Register/login: the server hashes the password with bcrypt, checks it, and returns a signed JWT.
2. The client stores the JWT (`localStorage` if "Remember me", otherwise `sessionStorage`).
3. Every request goes through the shared Axios instance, which adds the `Authorization` header.
4. The `protect` middleware verifies the JWT, loads the user, and sets `req.user`.
5. On page refresh, `AuthContext` calls `GET /users/me` to confirm the saved token. `ProtectedRoute` waits for that check before redirecting.

---

## 6. Git workflow

- `main` is protected. Work on branches named `feature/<name>-<task>`.
- Small pull requests, reviewed by at least one other member. Merge at least every two days.
- Never commit `server/.env`, `node_modules/` or passwords. If you add an environment variable, add it to `.env.example` too.
- If you change a data shape, prop or slot, tell the whole team the same day and update `mockData.js`.

```bash
git checkout main && git pull
git checkout -b feature/<name>-<task>
# work, then
git add .
git commit -m "feat(boards): add create board modal"
git push -u origin feature/<name>-<task>
# open a Pull Request on GitHub
```

---

## 7. Troubleshooting

| Problem | Fix |
|---|---|
| `MongoDB connection failed` | Check `MONGO_URI` in `server/.env`; make sure MongoDB is running (or your Atlas IP allow-list includes you) |
| Login or API calls fail with a CORS error | Backend allows only `http://localhost:5173`; run the client on that port |
| `401 Not authorized` everywhere | Token missing or expired. Log in again. Make sure you used `api` from `services/api.js` |
| `413 Payload Too Large` | Request body above 4 MB (usually a huge image) |
| `JWT_SECRET` errors / `jwt must be provided` | `server/.env` is missing or `JWT_SECRET` is empty; restart the server after editing `.env` |
| Page redirects to `/login` on refresh | Token expired or invalid, which is expected. Check `GET /users/me` in the Network tab |

---

## 8. Status

**M1 (Foundation, Authentication & Profile): complete**: shared components, auth context, protected routes, Axios client, sign up / log in / log out, remember me, profile view and edit (name, bio, avatar), and the backend (User model, bcrypt hashing, JWT, auth middleware, profile endpoints). Tested with Postman and in the browser.