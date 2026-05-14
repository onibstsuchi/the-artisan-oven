<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

require_method(['GET']);
$id = clean_string($_GET['id'] ?? '');
if (!$id) {
    json_response(['ok' => false, 'message' => 'Product id is required.'], 422);
}
$sql = 'SELECT p.*, c.slug AS category, c.name AS category_name FROM pastries p JOIN categories c ON c.id = p.category_id WHERE (p.id = ? OR p.slug = ?) AND p.is_active = 1 LIMIT 1';
$stmt = db()->prepare($sql);
$stmt->execute([$id, $id]);
$product = $stmt->fetch();

json_response(['ok' => (bool) $product, 'product' => $product ? normalize_product($product) : null]);
