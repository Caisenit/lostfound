<?php
header('Access-Control-Allow-Origin: http://localhost:5173');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

require 'db.php';

$method   = $_SERVER['REQUEST_METHOD'];
$id       = isset($_GET['id']) ? (int) $_GET['id'] : null;
$input    = json_decode(file_get_contents('php://input'), true) ?? [];
$statuses = ['Lost', 'Found', 'Claimed'];

function respond($code, $data) {
    http_response_code($code);
    echo json_encode($data);
    exit;
}

function validate($d, $statuses) {
    $errors = [];
    if (trim($d['item_name'] ?? '') === '') $errors[] = 'Item name is required.';
    if (trim($d['location'] ?? '') === '')  $errors[] = 'Location is required.';
    if (!in_array($d['status'] ?? '', $statuses, true)) $errors[] = 'Status must be Lost, Found, or Claimed.';
    return $errors;
}

function findItem($pdo, $id) {
    $stmt = $pdo->prepare('SELECT * FROM items WHERE id = ?');
    $stmt->execute([$id]);
    return $stmt->fetch();
}

switch ($method) {
    case 'GET':
        $stmt = $pdo->query('SELECT * FROM items ORDER BY created_at DESC, id DESC');
        respond(200, $stmt->fetchAll());

    case 'POST':
        if ($errors = validate($input, $statuses)) respond(400, ['errors' => $errors]);
        $stmt = $pdo->prepare('INSERT INTO items (item_name, description, location, status) VALUES (?, ?, ?, ?)');
        $stmt->execute([trim($input['item_name']), trim($input['description'] ?? ''), trim($input['location']), $input['status']]);
        respond(201, findItem($pdo, $pdo->lastInsertId()));

    case 'PUT':
        if (!$id) respond(400, ['errors' => ['Item id is required.']]);
        if (!findItem($pdo, $id)) respond(404, ['errors' => ['Item not found.']]);
        if ($errors = validate($input, $statuses)) respond(400, ['errors' => $errors]);
        $stmt = $pdo->prepare('UPDATE items SET item_name = ?, description = ?, location = ?, status = ? WHERE id = ?');
        $stmt->execute([trim($input['item_name']), trim($input['description'] ?? ''), trim($input['location']), $input['status'], $id]);
        respond(200, findItem($pdo, $id));

    case 'DELETE':
        if (!$id) respond(400, ['errors' => ['Item id is required.']]);
        $stmt = $pdo->prepare('DELETE FROM items WHERE id = ?');
        $stmt->execute([$id]);
        if ($stmt->rowCount() === 0) respond(404, ['errors' => ['Item not found.']]);
        respond(200, ['message' => 'Item deleted.', 'id' => $id]);

    default:
        respond(405, ['errors' => ['Method not allowed.']]);
}