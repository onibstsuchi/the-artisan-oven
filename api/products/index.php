<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

require_method(['GET']);
$category = clean_string($_GET['category'] ?? '');
$search = clean_string($_GET['search'] ?? '');
$featured = isset($_GET['featured']) ? (int) $_GET['featured'] : null;
$trending = isset($_GET['trending']) ? (int) $_GET['trending'] : null;
$limit = max(0, min(48, (int) ($_GET['limit'] ?? 0)));
$sort = clean_string($_GET['sortBy'] ?? 'title');
$sortMap = [
    'price-asc' => 'p.price ASC',
    'price-desc' => 'p.price DESC',
    'rating' => 'p.rating DESC',
    'title' => 'p.title ASC',
];

$where = ['p.is_active = 1'];
$params = [];
if ($category) {
    $where[] = 'c.slug = ?';
    $params[] = $category;
}
if ($featured !== null) {
    $where[] = 'p.featured = ?';
    $params[] = $featured;
}
if ($trending !== null) {
    $where[] = 'p.trending = ?';
    $params[] = $trending;
}
if ($search) {
    $where[] = '(p.title LIKE ? OR p.description LIKE ? OR c.name LIKE ?)';
    array_push($params, "%{$search}%", "%{$search}%", "%{$search}%");
}

$sql = 'SELECT p.*, c.slug AS category, c.name AS category_name FROM pastries p JOIN categories c ON c.id = p.category_id WHERE ' . implode(' AND ', $where) . ' ORDER BY ' . ($sortMap[$sort] ?? $sortMap['title']);
if ($limit) {
    $sql .= ' LIMIT ?';
    $params[] = $limit;
}

$stmt = db()->prepare($sql);
$stmt->execute($params);
$products = array_map('normalize_product', $stmt->fetchAll());
json_response(['ok' => true, 'products' => $products]);
