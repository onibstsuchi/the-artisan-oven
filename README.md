# The Artisan Oven

Premium artisan bakery ecommerce platform built with HTML5, CSS3, vanilla JavaScript modules, PHP 8+, and MySQL.

## Current System

- Preserved premium storefront UI, animations, reusable components, customer pages, admin dashboard, and delivery dashboard.
- PHP REST API layer for authentication, products, carts, orders, payments, admin analytics, and delivery updates.
- MySQL schema with normalized tables, foreign keys, indexes, timestamps, and seed bakery data.
- Session-based authentication with `password_hash()`, `password_verify()`, role guards, and PDO prepared statements.
- Frontend services now use `fetch()` instead of third-party backend SDKs.

## XAMPP Setup

1. Copy this folder to `xampp/htdocs/the-artisan-oven`.
2. Start Apache and MySQL in XAMPP.
3. Create the database by importing `database/database.sql` in phpMyAdmin.
4. If your MySQL credentials differ from XAMPP defaults, set environment variables or edit `config/database.php`:
   - `DB_HOST`
   - `DB_PORT`
   - `DB_NAME`
   - `DB_USER`
   - `DB_PASS`
5. Open `http://localhost/the-artisan-oven`.

Seed accounts:

- Admin: `admin@artisanoven.test` / `password`
- Delivery: `delivery@artisanoven.test` / `password`

## API Structure

- `api/auth`: register, login, logout, session, forgot password token structure
- `api/products`: catalog listing and product details
- `api/cart`: persistent session/user carts
- `api/orders`: checkout, order creation, order lookup
- `api/payments`: payment verification foundation
- `api/admin`: analytics and product management foundation
- `api/delivery`: assigned deliveries and status updates

## Database Tables

`users`, `categories`, `pastries`, `carts`, `cart_items`, `orders`, `order_items`, `payments`, `deliveries`, `notifications`, and `reviews`.
