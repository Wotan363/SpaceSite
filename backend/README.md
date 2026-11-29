# Backend

Use Node.js 20 or later. From this directory:

```bash
npm install
npm run db:setup
npm run dev
```

The API runs at `http://localhost:8000/api`.

`db:setup` creates missing tables in `db/library.db` and imports `db/books1.csv`.
It preserves existing tables and skips imported books with the same title and author.
It does not migrate existing table definitions.

Available commands:

| Command | Purpose |
| --- | --- |
| `npm start` | Start the server; restart manually after changes. |
| `npm run dev` | Start with automatic restarts. |
| `npm run db:create` | Create missing database tables. |
| `npm run db:import` | Import catalogue books from `db/books1.csv`. |
| `npm run db:setup` | Create tables, then import books. |
| `npm test` | Run read API regression tests with an in-memory database. |

Tests use temporary local HTTP ports and do not modify `db/library.db`.
They cover catalogue filters, search, selected books, validation, reviews, and database errors.

## Accounts and sessions

Accounts use a username (3–32 letters, numbers, dots, underscores, or hyphens) and a password (8–128 characters). Passwords are stored as salted scrypt hashes; the plaintext password is never written to SQLite. Registration and login create a seven-day server-side session. The browser receives only an HttpOnly `spacesite_session` cookie; `/auth/me` returns the current user and a CSRF token for write requests. The cookie uses `SameSite=Lax` and is marked `Secure` when `NODE_ENV=production`.

The default credentialed browser origins are `http://localhost:3000` and `http://localhost:5173`. Set `CLIENT_ORIGINS` to a comma-separated list of exact frontend origins when using another host. Browser requests from a separate frontend origin must use `credentials: 'include'`; authenticated `POST`, `PUT`, and `DELETE` requests must send the current CSRF token in `X-CSRF-Token`.

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/auth/register` | Create account and sign in. JSON: `{ "username": "alice", "password": "..." }` |
| `POST` | `/auth/login` | Sign in; returns `user` and `csrfToken` and sets the session cookie. |
| `POST` | `/auth/logout` | End the session. Requires cookie and `X-CSRF-Token`. |
| `GET` | `/auth/me` | Return `{ user, csrfToken }`, or nulls when signed out. |
| `GET` | `/users/me/books` | List the signed-in user’s reading list. |
| `PUT` | `/users/me/books/:bookId` | Add/update a book’s read status. JSON: `{ "is_read": true }`. |
| `DELETE` | `/users/me/books/:bookId` | Remove a book from the user’s list. |
| `GET` | `/books/:id/reviews` | Read public reviews. |
| `PUT` | `/books/:id/reviews` | Create/update your review. JSON: `{ "rating": 1, "comment": "..." }`. |
| `DELETE` | `/books/:id/reviews` | Delete your review. |

All list/review writes require a valid login and CSRF token. User lists and reviews are scoped to the authenticated user. The `sessions` table is created automatically when the app starts and by `npm run db:create`.

Import `postman/SpaceSite.postman_collection.json` for manual API requests. Cover images are served from the backend static directory at `/covers/...`; the database stores paths relative to that public root.

Catalogue metadata and images are maintained in the root `README.md` and [catalogue data notes](../docs/CATALOGUE_DATA.md), including an AI assistance disclosure and the current known gaps.
