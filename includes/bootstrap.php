<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/database.php';

ini_set('display_errors', '0');
ini_set('log_errors', '1');

$sessionPath = __DIR__ . '/../storage/sessions';
if (!is_dir($sessionPath)) {
    mkdir($sessionPath, 0775, true);
}
session_save_path($sessionPath);

$isSecure = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off');
session_set_cookie_params([
    'lifetime' => 0,
    'path' => '/',
    'secure' => $isSecure,
    'httponly' => true,
    'samesite' => 'Lax',
]);

if (session_status() !== PHP_SESSION_ACTIVE) {
    session_start();
}

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: strict-origin-when-cross-origin');

set_exception_handler(function (Throwable $error): void {
    error_log($error->getMessage());
    json_response(['ok' => false, 'message' => 'A server error occurred.'], 500);
});

function json_response(array $payload, int $status = 200): void
{
    http_response_code($status);
    $json = json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
    echo $json;
    exit;
}

function read_json(): array
{
    $raw = file_get_contents('php://input');
    if (!$raw) {
        return $_POST ?: [];
    }
    $data = json_decode($raw, true);
    return is_array($data) ? $data : [];
}

function require_method(array $methods): void
{
    if (!in_array($_SERVER['REQUEST_METHOD'], $methods, true)) {
        json_response(['ok' => false, 'message' => 'Method not allowed.'], 405);
    }
}

function clean_string(?string $value): string
{
    return trim(strip_tags((string) $value));
}

function clean_slug(?string $value): string
{
    $slug = strtolower(trim((string) $value));
    $slug = preg_replace('/[^a-z0-9-]+/', '-', $slug);
    return trim((string) $slug, '-');
}

function current_user(): ?array
{
    if (empty($_SESSION['user_id'])) {
        return null;
    }

    $stmt = db()->prepare('SELECT id, name, email, role, created_at FROM users WHERE id = ? LIMIT 1');
    $stmt->execute([$_SESSION['user_id']]);
    $user = $stmt->fetch();

    return $user ?: null;
}

function require_auth(): array
{
    $user = current_user();
    if (!$user) {
        json_response(['ok' => false, 'message' => 'Authentication required.'], 401);
    }
    return $user;
}

function require_role(array $roles): array
{
    $user = require_auth();
    if (!in_array($user['role'], $roles, true)) {
        json_response(['ok' => false, 'message' => 'Insufficient permissions.'], 403);
    }
    return $user;
}

function normalize_product(array $row): array
{
    $row['id'] = (string) $row['id'];
    $row['price'] = (float) $row['price'];
    $row['rating'] = (float) $row['rating'];
    $row['stock'] = (int) $row['stock'];
    $row['featured'] = (bool) $row['featured'];
    $row['trending'] = (bool) $row['trending'];
    $row['ingredients'] = $row['ingredients'] ? array_map('trim', explode(',', $row['ingredients'])) : [];
    $row['flavors'] = $row['flavors'] ? array_map('trim', explode(',', $row['flavors'])) : [];
    return $row;
}
