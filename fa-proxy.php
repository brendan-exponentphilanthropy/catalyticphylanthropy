<?php
// FormAssembly full-submission proxy
// Fetches fresh session + tokens from FA, then submits on behalf of the browser.
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { exit; }

// ── Step 1: Fetch FA form to get fresh session cookies + CSRF tokens ─────
$cookieJar = tempnam(sys_get_temp_dir(), 'fa_sess_');

$ch = curl_init('https://exponentphilanthropy.tfaforms.net/rest/forms/view/11');
curl_setopt_array($ch, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_COOKIEFILE     => $cookieJar,
    CURLOPT_COOKIEJAR      => $cookieJar,
    CURLOPT_FOLLOWLOCATION => true,
    CURLOPT_USERAGENT      => 'Mozilla/5.0 (compatible; CatalyticPhilanthropy/1.0)',
]);
$html = curl_exec($ch);
curl_close($ch);

if (!$html) {
    @unlink($cookieJar);
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => 'Could not reach FormAssembly']);
    exit;
}

// Extract tokens
function extractVal($html, $name) {
    if (preg_match('/name="'.preg_quote($name,'/').'"\s[^>]*value="([^"]*)"/', $html, $m)) return $m[1];
    if (preg_match('/value="([^"]*)"\s[^>]*name="'.preg_quote($name,'/').'\"/', $html, $m)) return $m[1];
    return '';
}

$control  = extractVal($html, 'tfa_dbControl');
$counters = extractVal($html, 'tfa_dbCounters');
$version  = extractVal($html, 'tfa_dbVersionId') ?: '36';

// ── Step 2: Build FA submission from our POST data ────────────────────────
$p = $_POST;
$faFields = [
    'tfa_1'                      => $p['firstName']    ?? '',
    'tfa_17'                     => $p['lastName']     ?? '',
    'tfa_2'                      => $p['email']        ?? '',
    'tfa_614'                    => $p['foundation']   ?? '',
    'tfa_4'                      => $p['foundationType'] ?? '',
    'tfa_593'                    => $p['assetSize']    ?? '',
    'tfa_12'                     => $p['score1']       ?? '',
    'tfa_13'                     => $p['score2']       ?? '',
    'tfa_15'                     => $p['score3']       ?? '',
    'tfa_16'                     => $p['score4']       ?? '',
    'tfa_608'                    => 'Catalytic Philanthropy Self-Assessment',
    'tfa_612'                    => '012VE000007DbgrYAC',
    'tfa_618'                    => 'Catalytic Philanthropy Assessment',
    'tfa_dbControl'              => $control,
    'tfa_dbCounters'             => $counters,
    'tfa_dbFormId'               => '11',
    'tfa_dbVersionId'            => $version,
    'tfa_dbTimeStarted'          => (string) time(),
    'tfa_dbElapsedJsTime'        => '5',
    'tfa_dbResponseId'           => '',
    'tfa_dbWorkflowSessionUuid'  => '',
    'tfa_switchedoff'            => '',
];

// ── Step 3: Submit to FA using the same session cookies ───────────────────
$ch2 = curl_init('https://exponentphilanthropy.tfaforms.net/api_v2/rest/workflow/processor');
curl_setopt_array($ch2, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_POST           => true,
    CURLOPT_POSTFIELDS     => http_build_query($faFields),
    CURLOPT_COOKIEFILE     => $cookieJar,
    CURLOPT_COOKIEJAR      => $cookieJar,
    CURLOPT_FOLLOWLOCATION => true,
    CURLOPT_HTTPHEADER     => ['Content-Type: application/x-www-form-urlencoded'],
    CURLOPT_USERAGENT      => 'Mozilla/5.0 (compatible; CatalyticPhilanthropy/1.0)',
]);
curl_exec($ch2);
$finalUrl = curl_getinfo($ch2, CURLINFO_EFFECTIVE_URL);
curl_close($ch2);
@unlink($cookieJar);

$success = strpos($finalUrl, 'last_success') !== false;
echo json_encode(['success' => $success]);
