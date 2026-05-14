<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

function totals(array $items): array {
    $subtotal = array_reduce($items, fn($sum, $item) => $sum + ((float) $item['price'] * (int) $item['quantity']), 0.0);
    $discount = $subtotal >= 1500 ? round($subtotal * 0.08, 2) : 0;
    $delivery = $subtotal >= 1200 || $subtotal == 0 ? 0 : 120;
    return ['subtotal' => $subtotal, 'discount' => $discount, 'delivery' => $delivery, 'total' => $subtotal - $discount + $delivery];
}

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $user = current_user();
    if (!$user) {
        json_response(['ok' => true, 'orders' => []]);
    }
    if (in_array($user['role'], ['admin', 'delivery_staff'], true)) {
        $stmt = db()->query('SELECT * FROM orders ORDER BY created_at DESC');
    } else {
        $stmt = db()->prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC');
        $stmt->execute([$user['id']]);
    }
    json_response(['ok' => true, 'orders' => $stmt->fetchAll()]);
}
require_method(['POST']);

$data = read_json();
$requestedItems = $data['items'] ?? [];
if (!$requestedItems) {
    json_response(['ok' => false, 'message' => 'Cart is empty.'], 422);
}
$customerName = clean_string($data['name'] ?? '');
$phone = clean_string($data['phone'] ?? '');
$address = clean_string($data['address'] ?? '');
if (!$customerName || !$phone || !$address) {
    json_response(['ok' => false, 'message' => 'Name, phone, and delivery address are required.'], 422);
}

$user = current_user();
$reference = 'AO-' . date('ymd') . '-' . strtoupper(substr(bin2hex(random_bytes(4)), 0, 6));
$paymentMethod = ($data['paymentMethod'] ?? 'cod') === 'gcash' ? 'gcash' : 'cod';
$paymentStatus = $paymentMethod === 'cod' ? 'Due on delivery' : 'Awaiting verification';

$pdo = db();
$pdo->beginTransaction();
try {
    $ids = array_values(array_unique(array_map(fn($item) => (int) ($item['id'] ?? 0), $requestedItems)));
    $ids = array_filter($ids);
    if (!$ids) {
        throw new RuntimeException('No valid items.');
    }
    $placeholders = implode(',', array_fill(0, count($ids), '?'));
    $productStmt = $pdo->prepare("SELECT id, title, price, stock, image FROM pastries WHERE id IN ({$placeholders}) AND is_active = 1 FOR UPDATE");
    $productStmt->execute($ids);
    $products = [];
    foreach ($productStmt->fetchAll() as $product) {
        $products[(int) $product['id']] = $product;
    }

    $items = [];
    foreach ($requestedItems as $requestItem) {
        $productId = (int) ($requestItem['id'] ?? 0);
        $quantity = max(1, (int) ($requestItem['quantity'] ?? 1));
        if (empty($products[$productId])) {
            throw new RuntimeException('A product in your cart is no longer available.');
        }
        if ((int) $products[$productId]['stock'] < $quantity) {
            throw new RuntimeException($products[$productId]['title'] . ' does not have enough stock.');
        }
        $items[] = [
            'id' => (string) $productId,
            'title' => $products[$productId]['title'],
            'price' => (float) $products[$productId]['price'],
            'image' => $products[$productId]['image'],
            'quantity' => $quantity,
        ];
    }
    $orderTotals = totals($items);

    $stmt = $pdo->prepare('INSERT INTO orders (user_id, reference, customer_name, phone, address, subtotal, discount, delivery_fee, total) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');
    $stmt->execute([$user['id'] ?? null, $reference, $customerName, $phone, $address, $orderTotals['subtotal'], $orderTotals['discount'], $orderTotals['delivery'], $orderTotals['total']]);
    $orderId = (int) $pdo->lastInsertId();

    $itemStmt = $pdo->prepare('INSERT INTO order_items (order_id, pastry_id, title, price, quantity) VALUES (?, ?, ?, ?, ?)');
    $stockStmt = $pdo->prepare('UPDATE pastries SET stock = stock - ? WHERE id = ?');
    foreach ($items as $item) {
        $itemStmt->execute([$orderId, (int) $item['id'], clean_string($item['title']), (float) $item['price'], (int) $item['quantity']]);
        $stockStmt->execute([(int) $item['quantity'], (int) $item['id']]);
    }

    $payStmt = $pdo->prepare('INSERT INTO payments (order_id, method, amount, status, transaction_reference) VALUES (?, ?, ?, ?, ?)');
    $payStmt->execute([$orderId, $paymentMethod, $orderTotals['total'], $paymentStatus, $paymentMethod === 'gcash' ? 'GCASH-' . strtoupper(bin2hex(random_bytes(3))) : null]);
    $pdo->prepare('INSERT INTO deliveries (order_id, status, estimated_time) VALUES (?, ?, ?)')->execute([$orderId, 'Assigned', '45-70 minutes']);
    $pdo->commit();
} catch (Throwable $error) {
    $pdo->rollBack();
    json_response(['ok' => false, 'message' => $error->getMessage() ?: 'Order could not be created.'], 422);
}

json_response(['ok' => true, 'order' => ['id' => (string) $orderId, 'reference' => $reference, 'status' => 'Pending', 'paymentStatus' => $paymentStatus, 'estimatedDelivery' => '45-70 minutes', 'items' => $items, 'totals' => $orderTotals]]);
