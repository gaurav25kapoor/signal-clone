# Signal Messenger Clone (Secure Messaging Platform)

This is a production-quality, clean-architecture clone of the Signal Desktop Messenger, featuring a Next.js (TypeScript, Zustand, Tailwind) frontend and a FastAPI (SQLAlchemy, SQLite, Alembic, WebSockets) backend.

## Architecture

This project follows **Clean Architecture** patterns, maintaining a strict separation of concerns, decoupling UI components, API routes, services, repositories, and models.

```
                  ┌────────────────────────────────────────┐
                  │               Frontend                 │
                  │   (Next.js App Router / Zustand / WS)  │
                  └───────────────────┬────────────────────┘
                                      │ REST API / WebSockets
                                      ▼
                  ┌────────────────────────────────────────┐
                  │              FastAPI API               │
                  │        (REST & WebSocket Routes)       │
                  └───────────────────┬────────────────────┘
                                      │ Uses Services
                                      ▼
                  ┌────────────────────────────────────────┐
                  │           Business Services            │
                  │ (Auth, Contacts, Groups, WebSocket Msg)│
                  └───────────────────┬────────────────────┘
                                      │ Uses Repositories
                                      ▼
                  ┌────────────────────────────────────────┐
                  │          CRUD Repositories             │
                  │         (Database Abstractions)        │
                  └───────────────────┬────────────────────┘
                                      │ Queries Models
                                      ▼
                  ┌────────────────────────────────────────┐
                  │             SQLite Database            │
                  │           (SQLAlchemy / Alembic)       │
                  └────────────────────────────────────────┘
```

## Folder Structure

```
signal-clone/
├── backend/
│   ├── app/
│   │   ├── api/            # API endpoints (Auth, Contacts, Conversations, Messages, WebSockets)
│   │   ├── core/           # Config and Security helpers (JWT, passlib)
│   │   ├── db/             # Database session manager & declarative base
│   │   ├── models/         # SQLAlchemy models (User, Contact, Message, etc.)
│   │   ├── repositories/   # Database access layer (CRUD methods)
│   │   ├── schemas/        # Pydantic validation schemas
│   │   ├── seed/           # Seed script populating initial user/message history
│   │   ├── services/       # Core business logic services
│   │   ├── websocket/      # Connection manager mapping live user sockets
│   │   └── main.py         # Application entrypoint configuring CORS and middleware
│   ├── alembic/            # Alembic migrations folder
│   ├── alembic.ini         # Alembic database configuration
│   └── requirements.txt    # Backend dependencies
├── frontend/
│   ├── app/                # Next.js App router (dashboard, login, register, styles)
│   ├── components/         # UI Elements, dialogs, composer, chat pane layout
│   ├── hooks/              # Custom reusable hooks
│   ├── services/           # Axios HTTP API Client & Websocket connection manager
│   ├── store/              # Zustand stores (Auth, Chat sync, online registry)
│   ├── types/              # TypeScript declarations
│   ├── utils/              # Formatter and sorting helpers
│   ├── public/             # Static resource assets
│   └── package.json        # Frontend package manifest
├── README.md               # Documentation guide
└── .gitignore              # Project exclusions
```

---

## Database Schema & ER Diagram

The database uses SQLite with SQLAlchemy and Alembic. The schema is normalized to 3NF: user identity, sessions, settings, contact edges, conversation membership, group metadata, messages, delivery/read state, attachments, replies, reactions, and notifications are stored independently with foreign keys, composite keys, unique constraints, check constraints, cascade behavior, timestamps, and indexes for chat loading/search paths.

```mermaid
erDiagram
    users {
        int id PK
        string phone_number UK
        string username UK
        string display_name
        string avatar_url
        string hashed_password
        boolean is_online
        datetime last_seen
        datetime created_at
        datetime updated_at
    }
    sessions {
        int id PK
        int user_id FK
        string token_hash UK
        string device_name
        datetime expires_at
        boolean is_active
    }
    user_settings {
        int user_id PK, FK
        string theme
        boolean read_receipts
        boolean typing_indicators
        boolean desktop_notifications
        boolean notification_sounds
    }
    contacts {
        int user_id PK, FK
        int contact_id PK, FK
        datetime created_at
    }
    conversations {
        int id PK
        string name
        boolean is_group
        string avatar_url
        string description
        datetime created_at
        datetime updated_at
    }
    conversation_members {
        int conversation_id PK, FK
        int user_id PK, FK
        boolean is_admin
        boolean is_pinned
        datetime joined_at
    }
    groups {
        int id PK
        int conversation_id FK, UK
        int owner_id FK
        string name
        string description
        string avatar_url
    }
    group_members {
        int group_id PK, FK
        int user_id PK, FK
        boolean is_admin
    }
    messages {
        int id PK
        int conversation_id FK
        int sender_id FK
        string content
        string message_type
        boolean is_deleted
        datetime disappears_at
        datetime created_at
    }
    message_statuses {
        int id PK
        int message_id FK
        int user_id FK
        string status
        datetime updated_at
    }
    attachments {
        int id PK
        int message_id FK
        string file_name
        string file_url
        string mime_type
        int file_size
    }
    replies {
        int id PK
        int message_id FK, UK
        int reply_to_message_id FK
    }
    message_reactions {
        int id PK
        int message_id FK
        int user_id FK
        string emoji
    }
    notifications {
        int id PK
        int user_id FK
        int conversation_id FK
        int message_id FK
        boolean is_read
    }

    users ||--o{ contacts : "has contacts"
    users ||--o{ sessions : "has sessions"
    users ||--|| user_settings : "has settings"
    users ||--o{ conversation_members : "member of"
    conversations ||--o{ conversation_members : "has members"
    conversations ||--o| groups : "group metadata"
    groups ||--o{ group_members : "has group members"
    conversations ||--o{ messages : "has messages"
    users ||--o{ messages : "sends"
    messages ||--o{ message_statuses : "has status"
    messages ||--o{ attachments : "has files"
    messages ||--o{ replies : "is replied to"
    messages ||--o{ message_reactions : "has reactions"
    users ||--o{ notifications : "receives"
    users ||--o{ message_statuses : "recipient status"
```

---

## Relationship Documentation

- `users` is the identity root. Phone number and username are unique and indexed for login, search, and contact discovery.
- `sessions` stores mock desktop sessions separately from users so logout/revocation does not mutate identity data.
- `contacts` is a directed many-to-many edge with `(user_id, contact_id)` as a composite primary key.
- `conversations` stores both direct and group threads. `conversation_members` is the canonical membership table used for fast conversation loading, unread counts, pinned chats, and admin checks.
- `groups` stores group-only metadata with a one-to-one relationship to `conversations`; `group_members` mirrors group membership for explicit assignment coverage and group lookup documentation.
- `messages` belongs to one conversation and sender. `message_statuses` stores per-recipient sent/delivered/read state with a unique `(message_id, user_id)` constraint.
- `attachments`, `replies`, and `message_reactions` are separate tables so message content remains atomic and bonus features stay queryable without JSON blobs.
- `user_settings` stores profile/privacy/notification/appearance preferences; `notifications` stores unread desktop-style alerts.

## Database Optimization

- Conversation loading: `conversation_members(user_id, is_pinned)`, `messages(conversation_id, created_at)`, and `conversations(is_group, updated_at)`.
- Message history: `messages(conversation_id, created_at)` plus cascading message child tables.
- Unread counts: `message_statuses(user_id, status)` joined to `messages`.
- User search: unique indexes on `users.phone_number` and `users.username`.
- Group lookups: `groups(conversation_id)` unique and `group_members(user_id)`.

## Render Deployment

This repository is ready to deploy on Render without splitting it into multiple repositories.

### Render service configuration
- Root Directory: `backend`
- Build Command: `pip install --only-binary=:all: -r requirements.txt -c constraints.txt`
- Start Command: `sh -c 'alembic upgrade head && if [ "$SEED_DB" = "true" ]; then python -m app.seed.seed; fi && uvicorn app.main:app --host 0.0.0.0 --port $PORT'`

### Required environment variables
- `SECRET_KEY`: a strong secret value for JWT signing
- `FRONTEND_URL`: the public URL of the frontend app, for example `https://your-frontend.onrender.com`
- `SEED_DB`: set to `true` only for the initial deployment if you want the demo dataset created

Render will run migrations automatically before the app starts, and the seed script is safe to re-run because it skips seeding once data already exists.

## API Documentation

FastAPI automatically exposes interactive swagger documentation at `http://localhost:8000/docs`.

### Authentication
- `POST /api/auth/register`: Create a new user profile.
- `POST /api/auth/login`: Authenticate and receive a JWT token.
- `POST /api/auth/verify-otp`: Mock OTP verification (Fixed value: `123456`).
- `GET /api/auth/me`: Fetch details of the currently authenticated session.
- `PUT /api/auth/me`: Update display name or username.

### Contacts
- `GET /api/contacts`: List all current contacts.
- `POST /api/contacts/add`: Add a contact by phone number or username.
- `DELETE /api/contacts/delete/{contact_id}`: Remove contact (bidirectional).
- `GET /api/contacts/search`: Search non-contact users to start chats.

### Conversations
- `GET /api/conversations`: Get all chats with preview messaging and unread counts.
- `POST /api/conversations/direct/{user_id}`: Start/retrieve a 1-to-1 conversation.
- `POST /api/conversations/group`: Create a group chat (name, description, avatar, member list).
- `POST /api/conversations/{id}/members/add`: Add member to group (Admin only).
- `POST /api/conversations/{id}/members/remove`: Remove member from group (Admin only).
- `POST /api/conversations/{id}/leave`: Leave a group chat.
- `PUT /api/conversations/{id}/rename`: Rename a group and broadcast the update.

### Messages
- `GET /api/messages/{conversation_id}?limit=50&offset=0`: Paginated message history.
- `POST /api/messages/send`: Send text, reply, attachment metadata, or disappearing-message payloads.
- `POST /api/messages/read/{conversation_id}`: Mark all recipient statuses as read.
- `POST /api/messages/{message_id}/reactions`: Toggle an emoji reaction.

### WebSockets
- `WebSocket /api/ws`: Live websocket channel (requires auth query token `?token=JWT`).
  - Supports typing events (`typing`), read syncs (`read`), message broadcasts (`message`), emoji reaction broadcasts (`reaction` / `message_reaction`), group rename syncs, and receipt updates (`delivery_receipt` / `read_receipt`).

---

## Installation & Setup

### Requirements
- Python 3.12+ recommended
- Node.js 20+

### Backend Setup
1. Open a terminal and navigate to the backend folder:
   ```bash
   cd backend
   ```
2. Create and activate a Python virtual environment:
   ```bash
   python3 -m venv .venv
   source .venv/bin/activate
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Run migrations to create database tables:
   ```bash
   alembic upgrade head
   ```
5. Seed initial data (users, messages, groups):
   ```bash
   python3 -m app.seed.seed
   ```
6. Start the FastAPI Uvicorn backend server:
   ```bash
   uvicorn app.main:app --reload
   ```
   The backend API will run at `http://localhost:8000`.

### Frontend Setup
1. Open another terminal and navigate to the frontend folder:
   ```bash
   cd ../frontend
   ```
2. Install Node packages:
   ```bash
   npm install
   ```
3. Start the Next.js development server:
   ```bash
   npm run dev
   ```
   The frontend application will run at `http://localhost:3000`.

---

## Environment Variables

### Frontend (`frontend/.env.local`)
```env
NEXT_PUBLIC_API_URL=http://localhost:8000/api
NEXT_PUBLIC_WS_URL=ws://localhost:8000/api
```

### Backend (`backend/.env`)
```env
SECRET_KEY=supersecretkeythatsignalisknownfor
ACCESS_TOKEN_EXPIRE_MINUTES=1440
```

---

## Deployment

### Backend Deployment
1. Build a Docker image or run directly on a VM (like AWS EC2, GCP Compute Engine, or render.com).
2. Configure a reverse proxy like Nginx to route traffic to uvicorn, ensuring WebSocket headers (`Upgrade` and `Connection`) are properly forwarded:
   ```nginx
   location /api/ws {
       proxy_pass http://localhost:8000;
       proxy_http_version 1.1;
       proxy_set_header Upgrade $http_upgrade;
       proxy_set_header Connection "Upgrade";
       proxy_set_header Host $host;
   }
   ```
3. Use a persistent volume for the SQLite database or switch the database connection URI to PostgreSQL.

### Frontend Deployment
1. Deploy to Vercel, Netlify, or AWS Amplify.
2. Configure the production build variables:
   - `NEXT_PUBLIC_API_URL`: Direct link to your deployed backend api endpoint.
   - `NEXT_PUBLIC_WS_URL`: Direct link to your backend WebSocket address.

---

## Future Improvements
- **End-to-End Encryption (E2EE)**: Integrate libsignal-protocol-javascript to perform key exchanges, session setups, and local encryption/decryption of messages.
- **Voice/Video Calls**: Support real WebRTC connections mediated by a STUN/TURN server.
- **Shared Media Storage**: Replace URL-based attachment metadata with signed uploads and object storage.
- **Disappearing Message Worker**: Add a scheduled hard-delete worker for messages whose `disappears_at` has elapsed; expired messages are already hidden from chat history and unread-count queries.

## Seed Data

`python -m app.seed.seed` creates 15 users, 10 conversations, 4 groups, 285 messages, direct and group memberships, online/offline users, unread statuses, replies, emoji reactions, attachments, disappearing-message expirations, sessions, settings, and notifications. The database is seeded with 15 users, 10 conversations (6 direct + 4 groups), 285 realistic messages, replies, reactions, attachments, notifications, sessions, unread states, and user settings.

For evaluation, log in using:

- **Username:** `alice`
- **Phone Number:** `+1111111111`
- **Password:** `password123`

Alice is the recommended demo account because it participates in every seeded conversation and showcases all implemented features immediately after login.

## Testing Credentials

The application ships with a fully seeded database to simplify evaluation. After running the seed script, you can immediately log in using any of the seeded accounts.

### Recommended Demo Account

Use the following account for the complete walkthrough:

| Field | Value |
|-------|-------|
| Username | `alice` |
| Phone Number | `+1111111111` |
| Password | `password123` |

**Alice** is the primary demo account and participates in **all seeded conversations**, making it the best account for evaluation.

After logging in as Alice, you should immediately see:

- 10 pre-populated conversations (6 direct chats + 4 group chats)
- 285 realistic seeded messages
- Replies
- Emoji reactions
- Attachments
- Read/Unread states
- Group conversations
- Online/Offline users
- Notifications
- User settings

### Other Seeded Accounts

All seeded users use the same password:

```text
password123
```

| Username | Phone Number |
|----------|--------------|
| alice | +1111111111 |
| bob | +2222222222 |
| charlie | +3333333333 |
| david | +4444444444 |
| eva | +5555555555 |
| frank | +6666666666 |
| grace | +7777777777 |
| henry | +8888888888 |
| ivy | +9999999999 |
| jack | +1010101010 |
| karen | +1212121212 |
| leo | +1313131313 |
| mia | +1414141414 |
| nathan | +1515151515 |
| olivia | +1616161616 |

> **Note:** Users can log in using either their **Username** or **Phone Number**, along with the common password shown above.

## Major Architectural Decisions

- FastAPI routes stay thin and delegate business behavior to services.
- Repositories own database query details so route/service code remains readable.
- WebSocket events reuse the same message service as REST sends, keeping persistence and realtime behavior consistent.
- SQLite is kept for the assignment, while Alembic preserves a production-style migration path.
- Frontend state is split between auth/session and chat state in Zustand; API calls use Axios and realtime updates use a small socket service.

## Completion Checklist

- [x] Next.js 16, React 19, TypeScript, Tailwind, Zustand, TanStack Query, React Hook Form, Zod, Axios, Framer Motion, Lucide.
- [x] FastAPI, SQLAlchemy, Alembic, SQLite, Pydantic, WebSockets.
- [x] Register, login, logout, mock OTP, session persistence, profile fields.
- [x] Contacts add/delete/search/profile.
- [x] Conversations with avatars, previews, timestamps, unread counts, online/last-seen, sorting/search, pinned membership data.
- [x] One-to-one and group real-time messaging with typing, delivery/read receipts, replies, timestamps, storage, and autoscroll.
- [x] Groups with create, rename, avatar, description, member management, admins, persistent messaging.
- [x] Settings for profile, privacy, notifications, appearance; calls/stories/linked devices/E2EE remain labeled as coming soon.
- [x] Bonus attachments, emoji reactions, replies/quoted context, functional disappearing-message filtering, responsive UI, toasts, and keyboard shortcuts.
- [x] Normalized schema with required tables, constraints, indexes, cascades, timestamps, ER diagram, and documentation.
- [x] Seed data exceeds assignment counts and covers realistic states.
- [x] Verified migrations, seed script, Python compilation, frontend lint, and frontend production build.
