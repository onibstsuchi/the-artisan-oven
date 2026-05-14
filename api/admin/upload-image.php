<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

require_role(['admin']);
require_method(['POST']);

$maxBytes = 4 * 1024 * 1024;
$allowedTypes = [
    'image/png' => 'png',
    'image/jpeg' => 'jpg',
    'image/webp' => 'webp',
];

if (empty($_FILES['image']) || !is_array($_FILES['image'])) {
    json_response(['ok' => false, 'message' => 'Image file is required.'], 422);
}

$file = $_FILES['image'];
if (($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
    json_response(['ok' => false, 'message' => 'Image upload failed.'], 422);
}

if (($file['size'] ?? 0) <= 0 || $file['size'] > $maxBytes) {
    json_response(['ok' => false, 'message' => 'Image must be 4MB or smaller.'], 422);
}

$tmpPath = (string) ($file['tmp_name'] ?? '');
if (!$tmpPath || !is_uploaded_file($tmpPath)) {
    json_response(['ok' => false, 'message' => 'Invalid upload request.'], 422);
}

$finfo = new finfo(FILEINFO_MIME_TYPE);
$mime = $finfo->file($tmpPath) ?: '';
if (!array_key_exists($mime, $allowedTypes)) {
    json_response(['ok' => false, 'message' => 'Only PNG, JPG, JPEG, and WEBP images are allowed.'], 422);
}

if (@getimagesize($tmpPath) === false) {
    json_response(['ok' => false, 'message' => 'Uploaded file is not a valid image.'], 422);
}

$uploadDir = realpath(__DIR__ . '/../../assets/images');
if (!$uploadDir) {
    json_response(['ok' => false, 'message' => 'Image directory is unavailable.'], 500);
}

$targetDir = $uploadDir . DIRECTORY_SEPARATOR . 'uploads';
if (!is_dir($targetDir) && !mkdir($targetDir, 0775, true)) {
    json_response(['ok' => false, 'message' => 'Upload directory could not be created.'], 500);
}

$targetRoot = realpath($targetDir);
if (!$targetRoot || strpos($targetRoot, $uploadDir) !== 0) {
    json_response(['ok' => false, 'message' => 'Unsafe upload path.'], 500);
}

$extension = $allowedTypes[$mime];
$filename = bin2hex(random_bytes(16)) . '.' . $extension;
$targetPath = $targetRoot . DIRECTORY_SEPARATOR . $filename;

if (!move_uploaded_file($tmpPath, $targetPath)) {
    json_response(['ok' => false, 'message' => 'Image could not be saved.'], 500);
}

json_response([
    'ok' => true,
    'image' => 'assets/images/uploads/' . $filename,
]);
