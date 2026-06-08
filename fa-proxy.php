<?php
// FormAssembly token proxy
// Fetches fresh CSRF tokens from the FA form so submissions pass validation.
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');

$html = @file_get_contents('https://exponentphilanthropy.tfaforms.net/rest/forms/view/11');
if (!$html) {
    http_response_code(500);
    echo json_encode(['error' => 'Could not reach FormAssembly']);
    exit;
}

function extractVal($html, $name) {
    // Try name="X" value="Y" pattern
    if (preg_match('/name="' . preg_quote($name, '/') . '"[^>]*value="([^"]*)"/', $html, $m)) return $m[1];
    // Try value="Y" name="X" pattern
    if (preg_match('/value="([^"]*)"[^>]*name="' . preg_quote($name, '/') . '"/', $html, $m)) return $m[1];
    return '';
}

echo json_encode([
    'tfa_dbControl'   => extractVal($html, 'tfa_dbControl'),
    'tfa_dbCounters'  => extractVal($html, 'tfa_dbCounters'),
    'tfa_dbVersionId' => extractVal($html, 'tfa_dbVersionId'),
    'tfa_dbFormId'    => '11',
    'tfa_dbTimeStarted' => (string) time(),
]);
