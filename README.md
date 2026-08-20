# Express + Prisma REST API Skeleton

REST API skeleton menggunakan **Node.js + Express**, **MySQL via Prisma ORM**, autentikasi **JWT**, CRUD lengkap, dan **graceful shutdown**.

## Struktur Folder

```
config/         -> config/database.js (Prisma client singleton)
controllers/    -> logic request/response (authController, itemController)
middleware/     -> auth middleware (protect, authorize), error handler (termasuk Prisma error codes), validator
models/         -> index.js: re-export prisma client + helper (toSafeUser)
prisma/         -> schema.prisma (definisi model User & Item) + folder migrations (dibuat otomatis)
routes/         -> route definitions (authRoutes, itemRoutes, index.js)
utils/          -> jwt, response, pagination (skip/take), password helper
app.js          -> setup express app (middleware & routes)
server.js       -> entrypoint: connect DB, listen, graceful shutdown
```

> Catatan: Prisma tidak memakai folder `models/` berisi class model seperti Sequelize/Mongoose.
> Skema didefinisikan di `prisma/schema.prisma`, lalu Prisma men-generate **Prisma Client**
> yang diakses lewat `prisma.user.*` / `prisma.item.*`. Folder `models/` di skeleton ini
> dipertahankan sebagai titik akses terpusat (re-export client + helper) supaya strukturnya
> tetap konsisten dengan skeleton Sequelize.

## Instalasi

```bash
npm install
cp .env.example .env
# sesuaikan DATABASE_URL dan JWT_SECRET di .env
```

Pastikan database MySQL dengan nama sesuai di `DATABASE_URL` sudah dibuat.

```bash
npx prisma generate       # generate Prisma Client dari schema.prisma
npx prisma migrate dev    # buat & jalankan migration (membuat tabel users & items)
```

Jalankan server:

```bash
npm run dev   # development, pakai nodemon
npm start     # production
```

Script tambahan yang tersedia di `package.json`:

- `npm run prisma:generate` — generate ulang Prisma Client
- `npm run prisma:migrate` — buat migration baru berdasarkan perubahan schema
- `npm run prisma:studio` — buka Prisma Studio (GUI untuk lihat/edit data)

## Autentikasi

Semua endpoint kecuali `/api/auth/register`, `/api/auth/login`, dan `/api/health` membutuhkan header:

```
Authorization: Bearer <token>
```

## Endpoints

### Auth

| Method | Endpoint             | Auth | Deskripsi                   |
| ------ | -------------------- | ---- | --------------------------- |
| POST   | `/api/auth/register` | ❌   | Daftar user baru            |
| POST   | `/api/auth/login`    | ❌   | Login, return JWT token     |
| GET    | `/api/auth/me`       | ✅   | Data user yang sedang login |

**Register**

```json
POST /api/auth/register
{
  "name": "Romi",
  "email": "romi@example.com",
  "password": "secret123"
}
```

**Login**

```json
POST /api/auth/login
{
  "email": "romi@example.com",
  "password": "secret123"
}
```

### Items (CRUD)

| Method | Endpoint         | Auth | Deskripsi                              |
| ------ | ---------------- | ---- | -------------------------------------- |
| GET    | `/api/items`     | ✅   | List item (pagination, search, filter) |
| GET    | `/api/items/:id` | ✅   | Detail item                            |
| POST   | `/api/items`     | ✅   | Buat item baru (owner = user login)    |
| PUT    | `/api/items/:id` | ✅   | Update item (hanya owner / admin)      |
| DELETE | `/api/items/:id` | ✅   | Hapus item (hanya owner / admin)       |

**Query params untuk GET /api/items**

- `page` (default 1)
- `limit` (default 10, max 100)
- `search` (cari berdasarkan `name`, pakai `contains`)
- `category`
- `status` (`active` | `inactive`)

**Create Item**

```json
POST /api/items
{
  "name": "Kaos Polos",
  "description": "Kaos katun combed 30s",
  "category": "Fashion",
  "price": 75000,
  "stock": 50,
  "status": "active"
}
```

## Format Response

Sukses:

```json
{
  "success": true,
  "message": "Items fetched successfully",
  "data": [...],
  "meta": { "page": 1, "limit": 10, "total": 25, "totalPages": 3, "hasNextPage": true, "hasPrevPage": false }
}
```

Gagal:

```json
{
    "success": false,
    "message": "Duplicate value for unique field: email",
    "errors": null
}
```

## Penanganan Error Prisma

`middleware/errorMiddleware.js` menangani kode error umum Prisma:

- `P2002` — unique constraint (mis. email sudah terdaftar) → `409 Conflict`
- `P2025` — record tidak ditemukan saat update/delete → `404 Not Found`
- `P2003` — foreign key constraint gagal → `400 Bad Request`
- `PrismaClientValidationError` — input tidak sesuai tipe schema → `422 Unprocessable Entity`

## Graceful Shutdown

`server.js` menangani `SIGTERM`, `SIGINT`, `unhandledRejection`, dan `uncaughtException`:

1. Berhenti menerima koneksi baru (`server.close`)
2. Menunggu request yang sedang berjalan selesai
3. Menutup koneksi database (`prisma.$disconnect()`)
4. Exit process (force-exit setelah 10 detik jika macet)

Berguna terutama saat deploy di Docker/Kubernetes agar tidak ada request yang terputus paksa saat pod di-restart.
