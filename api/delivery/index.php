<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

require_role(['admin', 'delivery_staff']);

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $stmt = db()->query("SELECT o.*, d.status AS delivery_status, d.estimated_time FROM orders o JOIN deliveries d ON d.order_id = o.id WHERE o.status NOT IN ('Delivered','Cancelled') ORDER BY o.created_at DESC");
    json_response(['ok' => true, 'deliveries' => $stmt->fetchAll()]);
}
require_method(['POST']);

$data = read_json();
$status = clean_string($data['status'] ?? 'Out for Delivery');
if (!in_array($status, ['Preparing', 'Out for Delivery', 'Delivered', 'Failed'], true)) {
    json_response(['ok' => false, 'message' => 'Invalid delivery status.'], 422);
}
$orderId = (int) ($data['orderId'] ?? 0);
if (!$orderId) {
    json_response(['ok' => false, 'message' => 'Order id is required.'], 422);
}
$stmt = db()->prepare('UPDATE deliveries SET status = ? WHERE order_id = ?');
$stmt->execute([$status, $orderId]);
$orderStatus = $status === 'Delivered' ? 'Delivered' : ($status === 'Out for Delivery' ? 'Out for Delivery' : 'Preparing');
db()->prepare('UPDATE orders SET status = ? WHERE id = ?')->execute([$orderStatus, $orderId]);
json_response(['ok' => true]);
