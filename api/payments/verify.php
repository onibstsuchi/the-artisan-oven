<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

require_method(['POST']);
require_role(['admin']);
$data = read_json();
$stmt = db()->prepare('UPDATE payments SET status = ? WHERE id = ?');
$stmt->execute([clean_string($data['status'] ?? 'Verified'), (int) $data['paymentId']]);
json_response(['ok' => true]);
