-- =============================================
-- ShopEasy E-Commerce Database Schema
-- MySQL 8.0+
-- =============================================

-- Create database
CREATE DATABASE IF NOT EXISTS shopeasy_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE shopeasy_db;

-- =============================================
-- USERS TABLE
-- =============================================
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    is_admin BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- =============================================
-- PRODUCTS TABLE
-- =============================================
CREATE TABLE IF NOT EXISTS products (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    description TEXT,
    price DECIMAL(10,2) NOT NULL,
    image VARCHAR(500) DEFAULT 'default.jpg',
    category VARCHAR(100) DEFAULT 'General',
    stock INT DEFAULT 100,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- =============================================
-- CART TABLE
-- =============================================
CREATE TABLE IF NOT EXISTS cart (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    product_id INT NOT NULL,
    quantity INT DEFAULT 1,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    UNIQUE KEY unique_cart_item (user_id, product_id)
) ENGINE=InnoDB;

-- =============================================
-- ORDERS TABLE
-- =============================================
CREATE TABLE IF NOT EXISTS orders (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    total_price DECIMAL(10,2) NOT NULL,
    status VARCHAR(50) DEFAULT 'confirmed',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
) ENGINE=InnoDB;

-- =============================================
-- ORDER ITEMS TABLE
-- =============================================
CREATE TABLE IF NOT EXISTS order_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_id INT NOT NULL,
    product_id INT NOT NULL,
    quantity INT NOT NULL,
    price DECIMAL(10,2) NOT NULL,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id)
) ENGINE=InnoDB;

-- =============================================
-- SAMPLE DATA
-- =============================================

-- Admin user (password: admin123 - bcrypt hashed)
-- Regular user (password: user123 - bcrypt hashed)
-- Note: Actual password hashing is done by Django. These are placeholders
-- that will be replaced when you run the Django setup command.

-- =============================================
-- SAMPLE PRODUCTS (20 products across 5 categories)
-- =============================================

INSERT INTO products (name, description, price, image, category, stock) VALUES
-- Electronics
('Wireless Bluetooth Headphones', 'Premium noise-cancelling wireless headphones with 30-hour battery life. Features deep bass, crystal clear audio, and comfortable over-ear design.', 2499.00, 'headphones.jpg', 'Electronics', 50),
('Smart Watch Pro', 'Advanced fitness tracker with heart rate monitor, GPS, sleep tracking, and 7-day battery life. Water resistant up to 50 meters.', 3999.00, 'smartwatch.jpg', 'Electronics', 35),
('Portable Bluetooth Speaker', 'Waterproof portable speaker with 360-degree surround sound. 12-hour playtime with built-in microphone for calls.', 1799.00, 'speaker.jpg', 'Electronics', 60),
('USB-C Fast Charger', 'Ultra-fast 65W GaN charger compatible with laptops, tablets, and phones. Compact foldable design with dual ports.', 1299.00, 'charger.jpg', 'Electronics', 100),

-- Clothing
('Classic Cotton T-Shirt', 'Premium 100% organic cotton t-shirt with a modern slim fit. Available in multiple colors. Breathable and comfortable for everyday wear.', 599.00, 'tshirt.jpg', 'Clothing', 200),
('Denim Jacket', 'Vintage-style denim jacket with a modern twist. Features button closure, chest pockets, and adjustable waist tabs. Perfect for layering.', 2199.00, 'jacket.jpg', 'Clothing', 40),
('Running Shoes', 'Lightweight performance running shoes with responsive cushioning and breathable mesh upper. Ideal for daily training and races.', 3499.00, 'shoes.jpg', 'Clothing', 75),
('Aviator Sunglasses', 'Classic aviator sunglasses with UV400 protection and polarized lenses. Lightweight metal frame with spring hinges.', 899.00, 'sunglasses.jpg', 'Clothing', 90),

-- Home & Living
('Ceramic Coffee Mug Set', 'Set of 4 handcrafted ceramic mugs in earthy tones. Microwave and dishwasher safe. 350ml capacity each.', 799.00, 'mugs.jpg', 'Home', 80),
('LED Desk Lamp', 'Adjustable LED desk lamp with 5 brightness levels and 3 color temperatures. USB charging port and touch controls.', 1499.00, 'lamp.jpg', 'Home', 55),
('Scented Candle Collection', 'Luxury soy wax candle set with 3 fragrances: Vanilla Bean, Fresh Lavender, and Ocean Breeze. 40-hour burn time each.', 999.00, 'candles.jpg', 'Home', 120),
('Indoor Plant Pot Set', 'Modern geometric plant pots in matte finish. Set of 3 with bamboo trays. Perfect for succulents and small plants.', 649.00, 'plantpots.jpg', 'Home', 65),

-- Books
('The Art of Programming', 'Comprehensive guide to modern software development practices. Covers algorithms, data structures, and clean code principles. 450 pages.', 499.00, 'book1.jpg', 'Books', 150),
('Mindful Living', 'A practical guide to mindfulness and meditation for busy professionals. Learn stress management and improve focus. Bestseller.', 349.00, 'book2.jpg', 'Books', 200),
('World Cuisine Cookbook', 'Explore 200+ recipes from around the world. Full-color photographs, step-by-step instructions, and tips from master chefs.', 799.00, 'book3.jpg', 'Books', 85),
('Space Exploration', 'Journey through the cosmos with stunning photography and accessible explanations of the latest discoveries in astronomy.', 599.00, 'book4.jpg', 'Books', 110),

-- Sports & Fitness
('Yoga Mat Premium', 'Extra-thick 6mm yoga mat with non-slip surface. Eco-friendly TPE material with alignment guides. Includes carry strap.', 1299.00, 'yogamat.jpg', 'Sports', 70),
('Stainless Steel Water Bottle', 'Double-walled vacuum insulated bottle. Keeps drinks cold 24hrs or hot 12hrs. BPA-free, 750ml capacity.', 699.00, 'bottle.jpg', 'Sports', 150),
('Resistance Band Set', 'Complete set of 5 resistance bands with different tension levels. Includes door anchor, handles, and ankle straps. With carry bag.', 899.00, 'bands.jpg', 'Sports', 95),
('Digital Jump Rope', 'Smart jump rope with LCD display showing calories, count, and time. Adjustable length, weighted handles, and cordless mode option.', 599.00, 'jumprope.jpg', 'Sports', 80);
