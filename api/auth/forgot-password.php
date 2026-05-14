<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

require_method(['POST']);
$data = read_json();
$email = filter_var($data['email'] ?? '', FILTER_VALIDATE_EMAIL);
if ($email) {
    $token = bin2hex(random_bytes(32));
    $stmt = db()->prepare('UPDATE users SET reset_token = ?, reset_expires_at = DATE_ADD(NOW(), INTERVAL 1 HOUR) WHERE email = ?');
    $stmt->execute([$token, $email]);
}

json_response(['ok' => true, 'message' => 'If the account exists, password reset instructions can be sent from this tokenized flow.']);
