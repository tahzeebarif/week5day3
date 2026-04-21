# Week 3 Hackathon — NestJS Reviews Service

## What was added

This extends the existing Tea E-Commerce app with a brand-new **NestJS microservice**
that runs alongside the Express backend, sharing the same MongoDB database.

---

## Project structure (new files)

```
nestjs-reviews/               ← New NestJS service (port 4000)
  src/
    main.ts                   ← Entry point, enables CORS + ValidationPipe
    app.module.ts             ← Root module wiring everything together
    auth/
      auth.module.ts          ← Registers JwtModule with same secret as Express
      jwt.strategy.ts         ← Reads { id, role } from Express-issued tokens
      jwt-auth.guard.ts       ← @UseGuards(JwtAuthGuard) on protected routes
      roles.guard.ts          ← @UseGuards(RolesGuard) for admin routes
      roles.decorator.ts      ← @Roles('admin', 'superadmin')
    notifications/
      notifications.gateway.ts  ← Socket.IO server — broadcast & direct events
      notifications.module.ts
    reviews/
      review.schema.ts        ← Mongoose schema: productId, userId, rating, text, likes[]
      create-review.dto.ts    ← Validates POST /reviews body
      reviews.service.ts      ← Business logic + triggers socket events
      reviews.controller.ts   ← REST routes
      reviews.module.ts
    replies/
      reply.schema.ts
      create-reply.dto.ts
      replies.service.ts      ← Sends direct socket notification to review owner
      replies.controller.ts
      replies.module.ts
    likes/
      likes.service.ts        ← Toggles like, notifies review author directly
      likes.controller.ts
      likes.module.ts

tea-frontend/src/
  context/SocketContext.jsx   ← Connects to Socket.IO, handles all notification toasts
  utils/reviewsApi.js         ← Axios helpers pointing at port 4000
  components/ReviewsSection.jsx  ← Full reviews UI: write, read, like, reply, admin controls
  pages/ProductPage.jsx       ← (patched) now includes <ReviewsSection />
  App.jsx                     ← (patched) now wraps app in <SocketProvider>
  package.json                ← (patched) added socket.io-client
```

---

## How to run

### 1. Express backend (existing — no changes needed)
```bash
cd backend
cp .env.example .env    # fill MONGODB_URI and JWT_SECRET
npm install
npm run dev             # runs on port 5000
```

### 2. NestJS reviews service (new)
```bash
cd nestjs-reviews
cp .env.example .env    # use the SAME MONGODB_URI and JWT_SECRET as Express
npm install
npm run start:dev       # runs on port 4000
```

### 3. React frontend
```bash
cd tea-frontend
npm install             # installs socket.io-client too
npm start               # runs on port 3000
```

---

## API routes (NestJS — port 4000)

| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| POST | /reviews | JWT required | Post a review → broadcasts `review:new` to all |
| GET | /reviews/:productId | Public | Get all reviews for a product |
| DELETE | /reviews/:id | Admin only | Delete review → notifies author via `review:moderated` |
| PATCH | /reviews/:id/flag | Admin only | Flag review → notifies author via `review:moderated` |
| POST | /replies | JWT required | Reply to a review → notifies review owner via `reply:new` |
| GET | /replies/:reviewId | Public | Get all replies for a review |
| POST | /likes/:reviewId | JWT required | Toggle like → notifies author via `review:liked` |

---

## Socket.IO events

| Event | Direction | Triggered when |
|-------|-----------|---------------|
| `review:new` | Broadcast → all users | A new review is posted |
| `reply:new` | Direct → review owner | Someone replies to their review |
| `review:liked` | Direct → review author | Someone likes their review |
| `review:moderated` | Direct → review author | Admin deletes or flags their review |
| `product:updated` | Direct → past reviewers | (Bonus) product price/stock changes |

---

## Key design decisions

**Why same JWT secret?**
Express signs tokens with `JWT_SECRET`. NestJS reads and verifies the same tokens
using the same secret — so users log in once and both services trust the token.

**Why a separate port (4000)?**
The assignment says "build a new NestJS service". Running it on a separate port
makes the microservice boundary clear without breaking the existing Express app.

**How does Socket.IO know WHO to notify?**
On connection, the frontend sends the JWT via `socket = io(url, { auth: { token } })`.
The gateway verifies it and stores `userId → socketId` in a Map.
When a reply/like happens, we look up the socketId for that userId and emit directly to it.
