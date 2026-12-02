# Espresso Yourself — Backend

A full-stack coffee and food ordering portfolio application. This repository contains the Express REST API and server-rendered EJS administration interface.

[React storefront](https://github.com/ulugbek-lab/espresso-yourself-frontend) · [Developer portfolio](https://chris-portfolio-iota.vercel.app)

## Features and stack

- Express.js and TypeScript with routers, controllers, services and Mongoose schemas.
- MongoDB persistence for members, products, orders, order items and product views.
- JWT customer authentication, bcrypt password hashing and MongoDB-backed administration sessions.
- Product browsing, filtering, order history and loyalty points.
- Upstash Redis cache-aside product queries with a five-minute TTL; login rate limiting using a sliding window of five requests per minute per IP.
- Multer and Cloudinary image uploads.
- EJS administration pages for product and member management.

## Architecture

```mermaid
flowchart TD
  UI["React storefront"] -->|REST| API["Express router"]
  Admin["EJS admin interface"] --> AR["Admin router"]
  API --> C["Controllers and authentication"]
  AR --> C
  C --> S["Domain services"]
  S --> DB[("MongoDB / Mongoose")]
  S --> R[("Upstash Redis")]
  C --> IMG["Cloudinary"]
```

## Source guide

| Area | Source |
| --- | --- |
| Application configuration | [app.ts](src/app.ts) |
| Customer routes | [router.ts](src/router.ts) |
| Admin routes | [router-admin.ts](src/router-admin.ts) |
| Catalog and Redis | [Product service](src/models/Product.service.ts) |
| Orders | [Order service](src/models/Order.service.ts) |
| Login throttling | [Rate limiter](src/middleware/rateLimiter.ts) |

## Local development

Use a compatible Node.js installation and a dedicated development MongoDB database.

```bash
git clone https://github.com/ulugbek-lab/espresso-yourself.git
cd espresso-yourself
npm ci
mkdir -p uploads/members uploads/products
```

Create a local untracked `.env` file and supply your own credentials:

```dotenv
PORT=3055
MONGO_URL=mongodb://127.0.0.1:27017/espresso
SESSION_SECRET=
SECRET_TOKEN=
UPSTASH_REDIS_REST_URL=
UPSTASH_REDIS_REST_TOKEN=
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
```

```bash
npm run start:dev
```

The API defaults to port 3055, the administration interface is at http://localhost:3055/admin, and the development storefront runs on port 3066. The server seeds sample products on startup; use a dedicated development database.

## Build and limitations

```bash
npm run build
```

The backend currently has a placeholder test script. Build and test success have not been independently established. This is a portfolio ordering application, not a verified production payment or inventory system. No payment provider, production throughput or measured performance improvement is claimed.
