<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

require_method(['GET']);
$id = clean_string($_GET['id'] ?? '');
if (!$id) {
    json_response(['ok' => false, 'message' => 'Order reference is required.'], 422);
}
$stmt = db()->prepare('SELECT o.*, p.status AS paymentStatus FROM orders o LEFT JOIN payments p ON p.order_id = o.id WHERE o.id = ? OR o.reference = ? LIMIT 1');
$stmt->execute([$id, $id]);
$order = $stmt->fetch();
if (!$order) {
    json_response(['ok' => false, 'order' => null], 404);
}
$user = current_user();
$isOwner = $user && (int) $order['user_id'] === (int) $user['id'];
$isStaff = $user && in_array($user['role'] ?? '', ['admin', 'delivery_staff', 'delivery'], true);
if (!$isOwner && !$isStaff) {
    unset($order['customer_name'], $order['phone'], $order['address'], $order['user_id']);
}
$items = db()->prepare('SELECT pastry_id AS id, title, price, quantity FROM order_items WHERE order_id = ?');
$items->execute([$order['id']]);
$order['items'] = $items->fetchAll();
$order['totals'] = ['subtotal' => (float) $order['subtotal'], 'discount' => (float) $order['discount'], 'delivery' => (float) $order['delivery_fee'], 'total' => (float) $order['total']];
$order['estimatedDelivery'] = $order['estimated_delivery'];
json_response(['ok' => true, 'order' => $order]);
