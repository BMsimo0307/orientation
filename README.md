# Orientation Universitaire

Catalog of university programs (filières), a side-by-side comparator, and a RAG chatbot. Seed data covers institutions in Morocco and France. The interface is available in French (default), Arabic, and English.

## Stack

| Service | Tech | Port |
| --- | --- | --- |
| Frontend | Next.js 14 (App Router), Tailwind CSS, next-intl, React Query, Zustand | 3000 |
| Backend | FastAPI, SQLAlchemy, JWT (PyJWT), passlib | 8000 |
| Database | PostgreSQL 16 | 5432 |
| Vectors | Qdrant 1.9 | 6333, 6334 |

Embeddings use `sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2`. The chat LLM defaults to Gemini (`gemini-1.5-flash`); OpenAI is supported by setting `LLM_PROVIDER=openai`.

## Run with Docker

From the repository root:

```bash
cp backend/.env.example backend/.env
# Set GEMINI_API_KEY or OPENAI_API_KEY in backend/.env (or export them)

docker compose up --build
```

Compose reads `GEMINI_API_KEY`, `OPENAI_API_KEY`, `LLM_PROVIDER`, `LLM_MODEL`, `SECRET_KEY`, and `EMBEDDING_MODEL` from the shell environment. The first backend start is slow: it installs the embedding model, creates tables, seeds programs, and reindexes Qdrant.

| URL | What |
| --- | --- |
| http://localhost:3000 | App (redirects to `/fr`) |
| http://localhost:8000/docs | OpenAPI |
| http://localhost:8000/api/health | Health check |

Locales: `/fr`, `/ar`, `/en`. Pages: home, `/programs`, `/compare`, `/chat`.

## What the app does

- **Catalog.** Filter programs by domain, level, and city. Save favorites when signed in.
- **Comparator.** Compare up to five programs (degree, city, outcomes, compatibility).
- **Chat.** Retrieval over program embeddings, then an LLM answer with cited sources. Authenticated (`POST /api/chat/ask`) or anonymous (`POST /api/chat/ask-anonymous`).
- **Compatibility.** Indicative match (0–1) between a student profile (level, interests, city, GPA) and a program. Levels: élevé, moyen, faible.

On startup the API creates tables, seeds institutions and programs if the database is empty, and reindexes the Qdrant collection `orientation_programs`.

## API

All routes are under `/api`.

| Area | Endpoints |
| --- | --- |
| Auth | `POST /auth/register`, `POST /auth/login`, `GET /auth/me`, `PUT /auth/me` |
| Programs | `GET /programs`, `GET /programs/domains`, `GET /programs/levels`, `GET /programs/cities`, `GET /programs/{id}`, favorites |
| Users | `GET /users/dashboard`, `GET /users/compare` |
| Chat | `POST /chat/ask`, `POST /chat/ask-anonymous` |
| Compatibility | `GET /compatibility/program/{id}`, `GET /compatibility/batch`, `GET /compatibility/top-recommendations` |

Auth is a Bearer JWT. Tokens last 24 hours (`ACCESS_TOKEN_EXPIRE_MINUTES`).

## Data model

- **Institution** — university, grande école, or centre (city, country, type).
- **Program** — filière: domain, level (`licence`, `master`, `doctorat`, `ingenieur`, BTS/DUT), degree, duration, language, admission type, description, careers, keywords.
- **User** — email, profile (current program, level, interests, city, GPA, language).
- **UserProgram** — saved favorites.

## Local development

Backend (Postgres and Qdrant still need to be reachable; Compose can run only those two):

```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# Point DATABASE_URL at Postgres, for example:
# postgresql+psycopg2://postgres:postgres@localhost:5432/orientation
uvicorn app.main:app --reload --port 8000
```

Frontend:

```bash
cd frontend
npm install
NEXT_PUBLIC_API_URL=http://localhost:8000/api npm run dev
```

## Configuration

See `backend/.env.example`. Important variables:

| Variable | Default | Role |
| --- | --- | --- |
| `DATABASE_URL` | Postgres on host `db` | SQLAlchemy URL. Use the `postgresql+psycopg2://` scheme. |
| `SECRET_KEY` | dev placeholder | JWT signing. Change it outside local use. |
| `LLM_PROVIDER` | `gemini` | `gemini` or `openai` |
| `LLM_MODEL` | `gemini-1.5-flash` | Chat model |
| `QDRANT_URL` | `http://qdrant:6333` | Vector store |
| `EMBEDDING_MODEL` | multilingual MiniLM | Sentence-transformers model id |
| `CORS_ORIGINS` | localhost 3000 and 8000 | JSON list of allowed origins |
| `NEXT_PUBLIC_API_URL` | `http://localhost:8000/api` | Browser-facing API base (baked in at frontend build) |

Chat answers require a provider API key. Catalog, auth, and compatibility scoring work without one.
