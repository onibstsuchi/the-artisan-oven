<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

require_role(['admin']);
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $stmt = db()->query('SELECT p.*, c.slug AS category, c.name AS category_name FROM pastries p JOIN categories c ON c.id = p.category_id ORDER BY p.created_at DESC');
    json_response(['ok' => true, 'products' => array_map('normalize_product', $stmt->fetchAll())]);
}

$data = read_json();
$action = clean_string($data['action'] ?? 'create');

if ($action === 'delete') {
    $id = (int) ($data['id'] ?? 0);
    if (!$id) {
        json_response(['ok' => false, 'message' => 'Product id is required.'], 422);
    }
    $stmt = db()->prepare('UPDATE pastries SET is_active = 0 WHERE id = ?');
    $stmt->execute([$id]);
    json_response(['ok' => true, 'message' => 'Product archived.']);
}

if ($action === 'update') {
    $id = (int) ($data['id'] ?? 0);
    if (!$id) {
        json_response(['ok' => false, 'message' => 'Product id is required.'], 422);
    }

    $fields = [];
    $params = [];

    if (isset($data['title'])) {
        $title = clean_string($data['title']);
        if (!$title) json_response(['ok' => false, 'message' => 'Title cannot be empty.'], 422);
        $fields[] = 'title = ?';
        $params[] = $title;
        $fields[] = 'slug = ?';
        $params[] = clean_slug($title);
    }
    if (isset($data['price'])) {
        $price = (float) $data['price'];
        if ($price <= 0) json_response(['ok' => false, 'message' => 'Price must be positive.'], 422);
        $fields[] = 'price = ?';
        $params[] = $price;
    }
    if (isset($data['stock'])) {
        $stock = max(0, (int) $data['stock']);
        $fields[] = 'stock = ?';
        $params[] = $stock;
    }
    if (isset($data['image'])) {
        $image = clean_string($data['image']);
        if (str_contains($image, '..') || str_starts_with($image, '/') || !preg_match('/^assets\/images\/[A-Za-z0-9._\/-]+\.(png|jpe?g|webp)$/i', $image)) {
            json_response(['ok' => false, 'message' => 'Image path must point to a PNG, JPG, JPEG, or WEBP file inside assets/images.'], 422);
        }
        $fields[] = 'image = ?';
        $params[] = $image;
    }
    if (isset($data['category'])) {
        $category = clean_slug($data['category']);
        $catStmt = db()->prepare('SELECT id FROM categories WHERE slug = ? LIMIT 1');
        $catStmt->execute([$category]);
        $categoryId = $catStmt->fetchColumn();
        if (!$categoryId) {
            json_response(['ok' => false, 'message' => 'Category does not exist.'], 422);
        }
        $fields[] = 'category_id = ?';
        $params[] = $categoryId;
    }
    if (isset($data['description'])) {
        $desc = clean_string($data['description']);
        if (!$desc) json_response(['ok' => false, 'message' => 'Description cannot be empty.'], 422);
        $fields[] = 'description = ?';
        $params[] = $desc;
    }

    if (empty($fields)) {
        json_response(['ok' => false, 'message' => 'No fields to update.'], 422);
    }

    $params[] = $id;
    $stmt = db()->prepare('UPDATE pastries SET ' . implode(', ', $fields) . ' WHERE id = ?');
    $stmt->execute($params);
    json_response(['ok' => true, 'message' => 'Product updated.']);
}

$title = clean_string($data['title'] ?? '');
$category = clean_slug($data['category'] ?? 'buns');
$price = (float) ($data['price'] ?? 0);
$stock = max(0, (int) ($data['stock'] ?? 0));
$description = clean_string($data['description'] ?? '');
$image = clean_string($data['image'] ?? 'assets/images/pastry-collection.png');

if (!$title || !$description || $price <= 0) {
    json_response(['ok' => false, 'message' => 'Title, description, and valid price are required.'], 422);
}

if (!$image) {
    $image = 'assets/images/pastry-collection.png';
}

if (str_contains($image, '..') || str_starts_with($image, '/') || !preg_match('/^assets\/images\/[A-Za-z0-9._\/-]+\.(png|jpe?g|webp)$/i', $image)) {
    json_response(['ok' => false, 'message' => 'Image path must point to a PNG, JPG, JPEG, or WEBP file inside assets/images.'], 422);
}

$categoryStmt = db()->prepare('SELECT id FROM categories WHERE slug = ? LIMIT 1');
$categoryStmt->execute([$category]);
$categoryId = $categoryStmt->fetchColumn();
if (!$categoryId) {
    json_response(['ok' => false, 'message' => 'Category does not exist.'], 422);
}

$slug = clean_slug($data['slug'] ?? $title);
$stmt = db()->prepare('INSERT INTO pastries (category_id, title, slug, description, price, stock, image, featured, trending) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');
$stmt->execute([$categoryId, $title, $slug, $description, $price, $stock, $image, !empty($data['featured']) ? 1 : 0, !empty($data['trending']) ? 1 : 0]);
json_response(['ok' => true, 'message' => 'Product created.', 'id' => (int) db()->lastInsertId()]);
