CREATE DATABASE IF NOT EXISTS artisan_oven CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE artisan_oven;

CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('customer','admin','delivery_staff') NOT NULL DEFAULT 'customer',
  phone VARCHAR(40) NULL,
  status ENUM('active','disabled') NOT NULL DEFAULT 'active',
  reset_token VARCHAR(128) NULL,
  reset_expires_at DATETIME NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_users_role (role),
  INDEX idx_users_status (status)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS categories (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(80) NOT NULL UNIQUE,
  name VARCHAR(120) NOT NULL,
  description TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS pastries (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  category_id INT UNSIGNED NOT NULL,
  title VARCHAR(160) NOT NULL,
  slug VARCHAR(180) NOT NULL UNIQUE,
  description TEXT NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  rating DECIMAL(3,2) NOT NULL DEFAULT 0,
  stock INT UNSIGNED NOT NULL DEFAULT 0,
  image VARCHAR(255) NOT NULL,
  ingredients TEXT NULL,
  flavors TEXT NULL,
  featured TINYINT(1) NOT NULL DEFAULT 0,
  trending TINYINT(1) NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_pastries_category FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT,
  INDEX idx_pastries_category (category_id),
  INDEX idx_pastries_featured (featured),
  INDEX idx_pastries_trending (trending),
  FULLTEXT INDEX ft_pastries_search (title, description)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS carts (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NULL,
  session_id VARCHAR(128) NULL,
  coupon_code VARCHAR(60) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_carts_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_carts_user (user_id),
  INDEX idx_carts_session (session_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS cart_items (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  cart_id INT UNSIGNED NOT NULL,
  pastry_id INT UNSIGNED NOT NULL,
  quantity INT UNSIGNED NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_cart_items_cart FOREIGN KEY (cart_id) REFERENCES carts(id) ON DELETE CASCADE,
  CONSTRAINT fk_cart_items_pastry FOREIGN KEY (pastry_id) REFERENCES pastries(id) ON DELETE CASCADE,
  UNIQUE KEY uq_cart_pastry (cart_id, pastry_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS orders (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NULL,
  reference VARCHAR(40) NOT NULL UNIQUE,
  customer_name VARCHAR(120) NOT NULL,
  phone VARCHAR(40) NOT NULL,
  address TEXT NOT NULL,
  status ENUM('Pending','Confirmed','Preparing','Out for Delivery','Delivered','Cancelled') NOT NULL DEFAULT 'Pending',
  subtotal DECIMAL(10,2) NOT NULL DEFAULT 0,
  discount DECIMAL(10,2) NOT NULL DEFAULT 0,
  delivery_fee DECIMAL(10,2) NOT NULL DEFAULT 0,
  total DECIMAL(10,2) NOT NULL DEFAULT 0,
  estimated_delivery VARCHAR(80) NOT NULL DEFAULT '45-70 minutes',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_orders_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_orders_status (status),
  INDEX idx_orders_created (created_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS order_items (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_id INT UNSIGNED NOT NULL,
  pastry_id INT UNSIGNED NULL,
  title VARCHAR(160) NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  quantity INT UNSIGNED NOT NULL,
  CONSTRAINT fk_order_items_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  CONSTRAINT fk_order_items_pastry FOREIGN KEY (pastry_id) REFERENCES pastries(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS payments (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_id INT UNSIGNED NOT NULL,
  method ENUM('cod','gcash') NOT NULL,
  transaction_reference VARCHAR(80) NULL,
  amount DECIMAL(10,2) NOT NULL,
  status ENUM('Due on delivery','Awaiting verification','Verified','Failed','Refunded') NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_payments_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  INDEX idx_payments_status (status)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS deliveries (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_id INT UNSIGNED NOT NULL,
  delivery_staff_id INT UNSIGNED NULL,
  status ENUM('Assigned','Preparing','Out for Delivery','Delivered','Failed') NOT NULL DEFAULT 'Assigned',
  estimated_time VARCHAR(80) NULL,
  completed_at DATETIME NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_deliveries_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  CONSTRAINT fk_deliveries_staff FOREIGN KEY (delivery_staff_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_deliveries_status (status)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS notifications (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NULL,
  title VARCHAR(160) NOT NULL,
  body TEXT NOT NULL,
  is_read TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_notifications_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_notifications_user_read (user_id, is_read)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS reviews (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  pastry_id INT UNSIGNED NOT NULL,
  rating TINYINT UNSIGNED NOT NULL,
  comment TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_reviews_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_reviews_pastry FOREIGN KEY (pastry_id) REFERENCES pastries(id) ON DELETE CASCADE,
  UNIQUE KEY uq_review_user_pastry (user_id, pastry_id)
) ENGINE=InnoDB;

INSERT INTO categories (slug, name, description) VALUES
('buns', 'Buns', 'Soft, golden bakery buns and laminated favorites.'),
('tarts', 'Tarts', 'Fruit and custard tartlets.'),
('cakes', 'Cakes', 'Layered patisserie slices.'),
('boxes', 'Boxes', 'Curated pastry collections.')
ON DUPLICATE KEY UPDATE name = VALUES(name), description = VALUES(description);

INSERT INTO pastries (category_id, title, slug, description, price, rating, stock, image, ingredients, flavors, featured, trending) VALUES
((SELECT id FROM categories WHERE slug='buns'), 'Almond Croissant', 'almond-croissant', 'Twice-baked croissant with almond cream, toasted flakes, and a soft vanilla finish.', 185, 4.9, 18, 'assets/images/pastry-collection.png', 'European butter, Almond cream, Stone-milled flour', 'Buttery, Nutty, Vanilla', 1, 1),
((SELECT id FROM categories WHERE slug='tarts'), 'Rose Berry Tart', 'rose-berry-tart', 'Crisp sable shell, rose custard, berry compote, and glazed seasonal fruit.', 240, 4.8, 9, 'assets/images/about-bakery.png', 'Berry compote, Rose custard, Sable shell', 'Floral, Bright, Creamy', 1, 1),
((SELECT id FROM categories WHERE slug='cakes'), 'Chocolate Opera Slice', 'chocolate-opera-slice', 'Layered almond sponge, espresso syrup, ganache, and glossy chocolate glaze.', 295, 4.9, 12, 'assets/images/hero-bakery.png', 'Dark chocolate, Espresso, Almond sponge', 'Chocolate, Coffee, Silky', 1, 0),
((SELECT id FROM categories WHERE slug='boxes'), 'Artisan Breakfast Box', 'artisan-breakfast-box', 'A curated dozen of morning pastries for slow weekends and shared tables.', 1350, 5.0, 6, 'assets/images/bakery-interior.png', 'Seasonal selection, Butter pastry, Fruit preserves', 'Varied, Golden, Fresh', 0, 1)
ON DUPLICATE KEY UPDATE title = VALUES(title), description = VALUES(description), price = VALUES(price), rating = VALUES(rating), image = VALUES(image), ingredients = VALUES(ingredients), flavors = VALUES(flavors), featured = VALUES(featured), trending = VALUES(trending), is_active = 1;

INSERT INTO users (name, email, password_hash, role) VALUES
('Bakery Admin', 'admin@artisanoven.test', '$2y$10$oRVllAVnM17WLVsVoygffOTCb.N2RAha7X5JvjUeDiCxramDjrb9G', 'admin'),
('Delivery Lead', 'delivery@artisanoven.test', '$2y$10$oRVllAVnM17WLVsVoygffOTCb.N2RAha7X5JvjUeDiCxramDjrb9G', 'delivery_staff')
ON DUPLICATE KEY UPDATE name = VALUES(name), password_hash = VALUES(password_hash), role = VALUES(role), status = 'active';
