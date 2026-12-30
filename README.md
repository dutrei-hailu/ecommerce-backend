# E-Commerce Backend API

A simple, beginner-friendly REST API for an e-commerce application built with Node.js, Express, MongoDB, and Stripe. It supports user authentication, product management, shopping cart, order management, and Stripe Checkout payments.

## Tech Stack

- **Node.js** + **Express.js** (v5) — server and routing
- **MongoDB** + **Mongoose** — database and ODM
- **JSON Web Tokens (JWT)** — authentication
- **bcryptjs** — password hashing
- **Stripe** — payment processing (test mode)
- **dotenv** — environment variables
- **CORS** — cross-origin requests
- **Nodemon** — development auto-reload

## Project Structure

```
ecommerce-backend/
├── config/
│   ├── db.js                 # MongoDB connection
│   └── stripe.js             # Stripe client helper
├── controllers/
│   ├── authController.js     # Register, login, profile, logout
│   ├── productController.js  # Product CRUD, search, filter
│   ├── cartController.js     # Cart operations
│   └── orderController.js    # Orders + Stripe checkout/webhook
├── middleware/
│   ├── asyncHandler.js       # Async error wrapper
│   ├── authMiddleware.js     # JWT protect middleware
│   ├── adminMiddleware.js    # Admin role guard
│   └── errorMiddleware.js    # 404 + centralized error handler
├── models/
│   ├── User.js
│   ├── Product.js
│   ├── Cart.js
│   └── Order.js
├── routes/
│   ├── authRoutes.js
│   ├── productRoutes.js
│   ├── cartRoutes.js
│   └── orderRoutes.js
├── utils/
│   └── generateToken.js
├── .env.example
├── .gitignore
├── docker-compose.yml        # Local MongoDB container + named volume
├── package.json
├── README.md
└── server.js
```

## Features

- **Auth**: Register, login, JWT-protected routes, role-based access (`customer`, `admin`), logout (token discard)
- **Products**: List, search by name, filter by category/price, get by ID, admin CRUD, stock & price updates
- **Cart**: Per-user cart, add/update/remove/clear items, stock validation, server-side totals (prices never trusted from client)
- **Orders**: Create order from cart, backend total calculation, stock deduction on order, order history, admin order management & status updates
- **Payments**: Stripe Checkout Session creation, webhook signature verification, order marked paid only via webhook

## Setup

### 1. Prerequisites

- Node.js (v18+ recommended)
- Docker Desktop with Docker Compose (MongoDB runs locally in Docker; no MongoDB Atlas account is needed)
- A Stripe account (test mode) for payments

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Copy the example file and fill in your values:

```bash
cp .env.example .env
```

`.env` variables (placeholders only in `.env.example`):

```env
PORT=5000
MONGO_INITDB_ROOT_USERNAME=your_mongo_username_here
MONGO_INITDB_ROOT_PASSWORD=your_mongo_password_here
MONGO_URI=mongodb://your_mongo_username_here:your_mongo_password_here@127.0.0.1:27017/ecommerce_db?authSource=admin
JWT_SECRET=your_jwt_secret_here
STRIPE_SECRET_KEY=sk_test_your_stripe_secret_key_here
STRIPE_WEBHOOK_SECRET=whsec_your_stripe_webhook_secret_here
CLIENT_URL=http://localhost:3000

# Optional: secure admin registration
ALLOW_ADMIN_REGISTRATION=false
ADMIN_SETUP_KEY=your_admin_setup_key_here
```

`MONGO_INITDB_ROOT_USERNAME` and `MONGO_INITDB_ROOT_PASSWORD` are read by Docker Compose to create the MongoDB root user; `MONGO_URI` must use the same username and password. `authSource=admin` is required because the root user is created in the `admin` authentication database while application collections live in `ecommerce_db`.

> Never commit your real `.env` file (it is excluded in `.gitignore`).

### 4. Start MongoDB (Docker Compose)

`docker-compose.yml` uses the official `mongo:8.0` image, maps `127.0.0.1:27017:27017`, enables authentication, sets `MONGO_INITDB_DATABASE=ecommerce_db`, and persists data in the named volume `mongodb_data` mounted at `/data/db` (data survives container restarts and removal).

Start MongoDB from the project root (Docker Desktop must be running):

```bash
docker compose up -d mongodb
```

Check status and logs:

```bash
docker compose ps
docker compose logs -f mongodb
```

Verify MongoDB is accepting authenticated connections:

```bash
docker compose exec mongodb mongosh --eval "db.adminCommand('ping')"
docker compose exec mongodb mongosh -u <your_mongo_username> -p --authenticationDatabase admin ecommerce_db
```

The second command prompts for the password interactively (avoid putting credentials in shell history). To check the named volume:

```bash
docker volume ls
docker volume inspect ecommerce-backend_mongodb_data
```

Stop or shut down MongoDB:

```bash
docker compose stop mongodb   # stop container, keep data
docker compose down           # remove container/network, keep named volume
docker compose down -v        # WARNING: deletes the named volume and all database data
```

Restarting with `docker compose up -d mongodb` after `stop` or `down` reuses the existing `mongodb_data` volume.

### 5. Run the app

Development (auto-reload):

```bash
npm run dev
```

Production:

```bash
npm start
```

Server runs at: `http://localhost:5000`

Root endpoint: `GET /` returns a welcome message and endpoint map.  
Health check: `GET /api/health`

On startup, `config/db.js` logs `MongoDB connected: <host>`. If it logs `MongoDB connection failed`, check that Docker Desktop is running, the `mongodb` container is healthy (`docker compose ps`), and the credentials in `MONGO_URI` match `MONGO_INITDB_ROOT_USERNAME` / `MONGO_INITDB_ROOT_PASSWORD` in `.env`.

## Authentication

- Protected routes require a JWT in the `Authorization` header:
  ```
  Authorization: Bearer <your_token>
  ```
- Tokens are returned on register/login and expire in 30 days.
- **Logout** is stateless for JWTs: the client should delete the token (the `/api/auth/logout` endpoint is provided as a convenience).

### Creating an admin user (securely)

Public registration always creates a `customer`. To create an admin:

1. In `.env`, set:
   - `ALLOW_ADMIN_REGISTRATION=true`
   - `ADMIN_SETUP_KEY=some_long_random_secret`
2. Restart the server.
3. Register with the extra header `x-admin-setup-key: <your ADMIN_SETUP_KEY>` and `"role": "admin"` in the body.
4. **Immediately** set `ALLOW_ADMIN_REGISTRATION=false` and restart.

Alternatively, promote a user directly in MongoDB:

```js
db.users.updateOne({ email: "admin@example.com" }, { $set: { role: "admin" } })
```

## API Endpoints

### Auth
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/api/auth/register` | Public | Register a new user |
| POST | `/api/auth/login` | Public | Login and receive token |
| GET | `/api/auth/me` | Private | Get current user profile |
| POST | `/api/auth/logout` | Private | Logout (client discards token) |

### Products
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/api/products` | Public | List products (`?search=&category=&minPrice=&maxPrice=&page=&limit=`) |
| GET | `/api/products/:id` | Public | Get a single product |
| POST | `/api/products` | Admin | Create a product |
| PUT | `/api/products/:id` | Admin | Update a product (price/stock/etc.) |
| DELETE | `/api/products/:id` | Admin | Delete a product |

### Cart (all require auth)
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/api/cart` | Private | View my cart |
| POST | `/api/cart` | Private | Add item `{ productId, quantity }` |
| PUT | `/api/cart/:productId` | Private | Update item quantity `{ quantity }` |
| DELETE | `/api/cart/:productId` | Private | Remove an item |
| DELETE | `/api/cart` | Private | Clear cart |

### Orders
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/api/orders` | Private | Create order from cart |
| GET | `/api/orders/myorders` | Private | My order history |
| GET | `/api/orders/:id` | Private | Get order (owner or admin) |
| GET | `/api/orders` | Admin | List all orders |
| PUT | `/api/orders/:id/status` | Admin | Update status `{ status }` |
| POST | `/api/orders/:id/pay` | Private | Create Stripe Checkout Session |
| POST | `/api/orders/webhook` | Stripe | Stripe webhook (signature verified) |

**Order statuses:** `pending`, `processing`, `shipped`, `delivered`, `cancelled`  
**Payment statuses:** `unpaid`, `paid`, `failed`

## Example Requests (Postman / Thunder Client)

Set a collection variable `baseUrl = http://localhost:5000` and `token` after login.

### Register
`POST {{baseUrl}}/api/auth/register`
```json
{
  "name": "Jane Doe",
  "email": "jane@example.com",
  "password": "password123"
}
```

### Login
`POST {{baseUrl}}/api/auth/login`
```json
{
  "email": "jane@example.com",
  "password": "password123"
}
```
Response includes `data.token` — use it as `Bearer <token>`.

### Get profile
`GET {{baseUrl}}/api/auth/me` (Header: `Authorization: Bearer {{token}}`)

### Create product (admin)
`POST {{baseUrl}}/api/products`
```json
{
  "name": "Wireless Mouse",
  "description": "Ergonomic wireless mouse",
  "price": 29.99,
  "category": "electronics",
  "image": "https://example.com/mouse.jpg",
  "stock": 50
}
```

### List / search products
- `GET {{baseUrl}}/api/products`
- `GET {{baseUrl}}/api/products?search=mouse`
- `GET {{baseUrl}}/api/products?category=electronics&minPrice=10&maxPrice=100`

### Add to cart
`POST {{baseUrl}}/api/cart`
```json
{
  "productId": "<PRODUCT_ID>",
  "quantity": 2
}
```

### Update cart quantity
`PUT {{baseUrl}}/api/cart/<PRODUCT_ID>`
```json
{ "quantity": 3 }
```

### Create order (from cart)
`POST {{baseUrl}}/api/orders` (no body needed; uses your cart)

### Create Stripe Checkout Session
`POST {{baseUrl}}/api/orders/<ORDER_ID>/pay`
Response returns `data.url` — open it in a browser to pay.

### Admin: update order status
`PUT {{baseUrl}}/api/orders/<ORDER_ID>/status`
```json
{ "status": "shipped" }
```

## Stripe Test Payment

1. Use your Stripe **test** secret key in `STRIPE_SECRET_KEY`.
2. Create an order, then call `POST /api/orders/:id/pay` to get a Checkout URL.
3. Open the URL and pay with Stripe test card: `4242 4242 4242 4242`, any future expiry, any CVC, any ZIP.
4. For local webhook testing, install the Stripe CLI:
   ```bash
   stripe listen --forward-to localhost:5000/api/orders/webhook
   ```
   Copy the printed `whsec_...` into `STRIPE_WEBHOOK_SECRET` and restart the server.
5. After a successful payment, the webhook marks the order as `paid` and `processing`. (The order is **never** marked paid by the client.)

Other test cards: declined `4000 0000 0000 0002`, requires auth `4000 0025 0000 3155`.

## Error Response Format

All errors return JSON:

```json
{
  "success": false,
  "message": "Invalid email or password",
  "stack": "..." 
}
```

`stack` is hidden in production (`NODE_ENV=production`). Common cases:
- `400` validation/duplicate/invalid ID
- `401` missing or invalid token
- `403` admin/ownership forbidden
- `404` resource or route not found
- `500` server error

## Notes / Security

- Passwords are hashed with bcryptjs and never returned in responses.
- Prices and totals are calculated on the backend from database product prices.
- Stock is validated on cart add/update and decremented atomically when an order is created (with a safe fallback for standalone MongoDB).
- Stripe webhook signature is verified; payment status is updated only from verified webhook events.
- Do not expose `.env` or secret keys.

## License

ISC
