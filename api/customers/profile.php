<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

require_auth();

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $user = current_user();
    json_response(['ok' => true, 'profile' => [
        'id' => $user['id'],
        'name' => $user['name'],
        'email' => $user['email'],
        'phone' => $user['phone'] ?? '',
        'address' => $user['address'] ?? '',
        'role' => $user['role'],
        'created_at' => $user['created_at'],
    ]]);
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_response(['ok' => false, 'message' => 'Method not allowed.'], 405);
}

$data = read_json();
$userId = (int) ($_SESSION['user_id'] ?? 0);
if (!$userId) {
    json_response(['ok' => false, 'message' => 'Authentication required.'], 401);
}

$fields = [];
$params = [];

if (isset($data['name'])) {
    $name = clean_string($data['name']);
    if (!$name || strlen($name) < 2) {
        json_response(['ok' => false, 'message' => 'Name must be at least 2 characters.'], 422);
    }
    $fields[] = 'name = ?';
    $params[] = $name;
}

if (isset($data['email'])) {
    $email = clean_string($data['email']);
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        json_response(['ok' => false, 'message' => 'Invalid email address.'], 422);
    }
    $check = db()->prepare('SELECT id FROM users WHERE email = ? AND id != ? LIMIT 1');
    $check->execute([$email, $userId]);
    if ($check->fetchColumn()) {
        json_response(['ok' => false, 'message' => 'Email is already in use.'], 422);
    }
    $fields[] = 'email = ?';
    $params[] = $email;
}

if (isset($data['phone'])) {
    $phone = clean_string($data['phone']);
    $fields[] = 'phone = ?';
    $params[] = $phone;
}

if (isset($data['address'])) {
    $address = clean_string($data['address']);
    $fields[] = 'address = ?';
    $params[] = $address;
}

if (empty($fields)) {
    json_response(['ok' => false, 'message' => 'No fields to update.'], 422);
}

$params[] = $userId;
$stmt = db()->prepare('UPDATE users SET ' . implode(', ', $fields) . ' WHERE id = ?');
$stmt->execute($params);

$updated = current_user();
json_response(['ok' => true, 'message' => 'Profile updated.', 'profile' => [
    'id' => $updated['id'],
    'name' => $updated['name'],
    'email' => $updated['email'],
    'phone' => $updated['phone'] ?? '',
    'address' => $updated['address'] ?? '',
    'role' => $updated['role'],
    'created_at' => $updated['created_at'],
]]);
