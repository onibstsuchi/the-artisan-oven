<?php
require_once __DIR__ . '/../../includes/bootstrap.php';

json_response(['ok' => true, 'user' => current_user()]);
