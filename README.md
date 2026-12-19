# SpaceSite

University web applications project: a shared book catalogue with user accounts, personal reading lists, and reviews.

The backend uses Node.js, Express, and SQLite with separate routes, controllers, repositories, and database configuration. It provides catalogue browsing, search, account registration and login, persistent cookie sessions, per-user reading lists, and reviews.

## Backend setup

Use Node.js 20 or later:

```bash
cd backend
npm ci
npm run db:setup
npm run dev
```

The API starts at `http://localhost:8000/api`. Set `PORT` to change the port. `CLIENT_ORIGINS` optionally overrides the default browser origins (`http://localhost:3000,http://localhost:5173`).

`backend/db/library.db` is the current project catalogue and is tracked in Git. The cover images it references are stored in `backend/src/public/covers/`. `npm run db:setup` creates missing tables and imports `backend/db/books1.csv`; it preserves existing rows and does not rebuild or migrate an existing database. `backend/db/books.csv` is a separate semicolon-delimited source and is not imported by this command.

## Catalogue data notice

Some catalogue ISBNs and cover references were researched and entered with assistance from AI tools, using bibliographic catalogues, publisher pages, and ebook files as sources. AI assistance can introduce incorrect or edition-mismatched metadata. Please verify a record against the book itself or a trusted catalogue before relying on it. See [catalogue data notes](docs/CATALOGUE_DATA.md) for the scope, remaining gaps, and review files.

## Documentation

- [Backend commands and setup](backend/README.md)
- [Frontend setup and pages](frontend/README.md)
- [Importable Postman collection](backend/postman/SpaceSite.postman_collection.json)
- [Catalogue data notes and AI assistance disclosure](docs/CATALOGUE_DATA.md)

The backend regression tests use an in-memory database and temporary local HTTP ports. Run them with `npm test` from `backend/`; they do not modify the development database.
