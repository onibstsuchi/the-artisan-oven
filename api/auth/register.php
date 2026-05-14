<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

require_method(['POST']);

$data = read_json();
$name = clean_string($data['name'] ?? '');
$email = filter_var($data['email'] ?? '', FILTER_VALIDATE_EMAIL);
$password = (string) ($data['password'] ?? '');
$requestedRole = (string) ($data['role'] ?? 'customer');
$role = 'customer';
if (in_array($requestedRole, ['admin', 'delivery_staff'], true)) {
    require_role(['admin']);
    $role = $requestedRole;
}

if (!$name || !$email || strlen($password) < 6) {
    json_response(['ok' => false, 'message' => 'Name, valid email, and a 6+ character password are required.'], 422);
}

$stmt = db()->prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)');
try {
    $stmt->execute([$name, $email, password_hash($password, PASSWORD_DEFAULT), $role]);
} catch (PDOException $error) {
    json_response(['ok' => false, 'message' => 'That email is already registered.'], 409);
}

$_SESSION['user_id'] = (int) db()->lastInsertId();
session_regenerate_id(true);
json_response(['ok' => true, 'user' => current_user()]);
