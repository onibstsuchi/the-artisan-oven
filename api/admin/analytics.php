<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

require_role(['admin']);
$revenue = db()->query('SELECT COALESCE(SUM(total),0) FROM orders')->fetchColumn();
$orders = db()->query('SELECT COUNT(*) FROM orders')->fetchColumn();
$lowStock = db()->query('SELECT COUNT(*) FROM pastries WHERE stock <= 10')->fetchColumn();
$best = db()->query('SELECT MAX(rating) FROM pastries')->fetchColumn();
json_response(['ok' => true, 'analytics' => ['revenue' => (float) $revenue, 'orders' => (int) $orders, 'lowStock' => (int) $lowStock, 'bestRating' => (float) $best]]);
