<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

function cart_id(): int {
    $user = current_user();
    $session = session_id();
    if ($user) {
        $stmt = db()->prepare('SELECT id FROM carts WHERE user_id = ? LIMIT 1');
        $stmt->execute([$user['id']]);
    } else {
        $stmt = db()->prepare('SELECT id FROM carts WHERE session_id = ? LIMIT 1');
        $stmt->execute([$session]);
    }
    $id = $stmt->fetchColumn();
    if ($id) return (int) $id;

    $stmt = db()->prepare('INSERT INTO carts (user_id, session_id) VALUES (?, ?)');
    $stmt->execute([$user['id'] ?? null, $user ? null : $session]);
    return (int) db()->lastInsertId();
}

function cart_items(int $cartId): array {
    $stmt = db()->prepare('SELECT p.id, p.title, p.price, p.image, ci.quantity FROM cart_items ci JOIN pastries p ON p.id = ci.pastry_id WHERE ci.cart_id = ? ORDER BY ci.created_at');
    $stmt->execute([$cartId]);
    return array_map(fn($row) => ['id' => (string) $row['id'], 'title' => $row['title'], 'price' => (float) $row['price'], 'image' => $row['image'], 'quantity' => (int) $row['quantity']], $stmt->fetchAll());
}

$cartId = cart_id();
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    json_response(['ok' => true, 'items' => cart_items($cartId)]);
}
require_method(['POST']);

$data = read_json();
$action = $data['action'] ?? 'replace';

if ($action === 'add') {
    if (empty($data['productId'])) {
        json_response(['ok' => false, 'message' => 'Product id is required.'], 422);
    }
    $stmt = db()->prepare('INSERT INTO cart_items (cart_id, pastry_id, quantity) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE quantity = quantity + VALUES(quantity)');
    $stmt->execute([$cartId, (int) $data['productId'], max(1, (int) ($data['quantity'] ?? 1))]);
} elseif ($action === 'quantity') {
    if (empty($data['productId'])) {
        json_response(['ok' => false, 'message' => 'Product id is required.'], 422);
    }
    $qty = max(0, (int) ($data['quantity'] ?? 0));
    if ($qty === 0) {
        $stmt = db()->prepare('DELETE FROM cart_items WHERE cart_id = ? AND pastry_id = ?');
        $stmt->execute([$cartId, (int) $data['productId']]);
    } else {
        $stmt = db()->prepare('UPDATE cart_items SET quantity = ? WHERE cart_id = ? AND pastry_id = ?');
        $stmt->execute([$qty, $cartId, (int) $data['productId']]);
    }
} elseif ($action === 'clear') {
    $stmt = db()->prepare('DELETE FROM cart_items WHERE cart_id = ?');
    $stmt->execute([$cartId]);
} else {
    $stmt = db()->prepare('DELETE FROM cart_items WHERE cart_id = ?');
    $stmt->execute([$cartId]);
    foreach (($data['items'] ?? []) as $item) {
        $stmt = db()->prepare('INSERT INTO cart_items (cart_id, pastry_id, quantity) VALUES (?, ?, ?)');
        $stmt->execute([$cartId, (int) $item['id'], max(1, (int) $item['quantity'])]);
    }
}

json_response(['ok' => true, 'items' => cart_items($cartId)]);
