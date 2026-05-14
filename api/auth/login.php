<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

require_method(['POST']);

$data = read_json();
$email = filter_var($data['email'] ?? '', FILTER_VALIDATE_EMAIL);
$password = (string) ($data['password'] ?? '');

$stmt = db()->prepare('SELECT id, password_hash, status FROM users WHERE email = ? LIMIT 1');
$stmt->execute([$email]);
$user = $stmt->fetch();

if (!$user || $user['status'] !== 'active' || !password_verify($password, $user['password_hash'])) {
    json_response(['ok' => false, 'message' => 'Invalid email or password.'], 401);
}

$_SESSION['user_id'] = (int) $user['id'];
session_regenerate_id(true);
json_response(['ok' => true, 'user' => current_user()]);
