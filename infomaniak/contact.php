<?php
// Formulaire de contact pour l'Hébergement Web Infomaniak (Apache + PHP 8.4 ; compatible dès PHP 8.1).
// Même contrat que api/contact.ts (fonction Vercel) : mêmes champs, limites et réponses JSON.
// Envoi par mail() de PHP, sans mot de passe : l'hébergement relaie le message.

declare(strict_types=1);

ini_set('display_errors', '0');

const CONTACT_TO = 'info@swissecogestes.ch';
const CONTACT_FROM = 'info@swissecogestes.ch';
const CONTACT_FROM_NAME = 'Site Swiss Ecogestes';

// Dossier des compteurs par IP. L'utilisateur FTP du déploiement est cantonné à la racine web,
// le dossier y est donc placé : interdit en HTTP (voir rateLimitDirReady) et exclu du
// « mirror --delete » du workflow de déploiement, qui ne l'efface pas.
const RATE_LIMIT_DIR = __DIR__ . '/../.contact-rate-limit';

const REQUEST_TYPES = ['Villa', 'Entreprise', 'Gérance/Régie', 'Propriétaire', 'Collectivité', 'Autre'];
const LANGUAGES = ['fr', 'en', 'de'];
const MIN_FILL_TIME_MS = 3000;
const RATE_LIMIT_WINDOW_S = 600;
const RATE_LIMIT_MAX = 5;
const MAX_BODY_BYTES = 16 * 1024;

const EMAIL_RE = "/^[a-zA-Z0-9.!#$%&'*+\\/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/";
const PHONE_RE = '/^\+?[0-9]{7,15}$/';

// « singleLine » : le champ peut finir dans un en-tête d'e-mail (nom, sujet, Reply-To),
// donc tout retour à la ligne et tout caractère de contrôle en est retiré avant validation.
const SCHEMA = [
    'fullName' => ['min' => 2, 'max' => 100, 'singleLine' => true, 'pattern' => null],
    'email' => ['min' => 3, 'max' => 254, 'singleLine' => true, 'pattern' => EMAIL_RE],
    'phone' => ['min' => 0, 'max' => 30, 'singleLine' => true, 'pattern' => null],
    'message' => ['min' => 10, 'max' => 2000, 'singleLine' => false, 'pattern' => null],
];

function respond(int $status, array $body, array $headers = []): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    foreach ($headers as $name => $value) {
        header("$name: $value");
    }
    echo json_encode($body);
    exit;
}

// (*UCP) : \s couvre aussi les espaces Unicode, comme \s et trim() en JavaScript.
function trimUnicode(string $value): string
{
    return preg_replace('/(*UCP)^\s+|\s+$/u', '', $value) ?? '';
}

function toSingleLine(string $value): string
{
    $value = preg_replace('/[\x{0000}-\x{001f}\x{007f}\x{2028}\x{2029}]+/u', ' ', $value) ?? '';
    return preg_replace('/(*UCP)\s{2,}/u', ' ', $value) ?? '';
}

function length(string $value): int
{
    return preg_match_all('/./su', $value);
}

function pick(mixed $value, array $allowed, string $fallback): string
{
    return in_array($value, $allowed, true) ? $value : $fallback;
}

// Renvoie null au premier champ invalide : la réponse reste générique, sans dire lequel.
function validate(array $body): ?array
{
    $fields = [];
    foreach (SCHEMA as $name => $rule) {
        $raw = $body[$name] ?? '';
        if (!is_string($raw)) {
            return null;
        }
        $value = trimUnicode($rule['singleLine'] ? toSingleLine($raw) : $raw);
        $size = length($value);
        if ($size > $rule['max'] || $size < $rule['min']) {
            return null;
        }
        if ($value !== '' && $rule['pattern'] !== null && !preg_match($rule['pattern'], $value)) {
            return null;
        }
        $fields[$name] = $value;
    }
    $fields['phone'] = preg_replace('/(*UCP)\s/u', '', $fields['phone']) ?? '';
    if ($fields['phone'] !== '' && !preg_match(PHONE_RE, $fields['phone'])) {
        return null;
    }
    return $fields;
}

function readBody(): ?array
{
    if ((int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > MAX_BODY_BYTES) {
        return null;
    }
    $raw = file_get_contents('php://input', false, null, 0, MAX_BODY_BYTES + 1);
    if ($raw === false || strlen($raw) > MAX_BODY_BYTES) {
        return null;
    }
    if ($raw === '') {
        return [];
    }
    try {
        $parsed = json_decode($raw, false, 32, JSON_THROW_ON_ERROR);
    } catch (JsonException) {
        return null;
    }
    // Décodé en objet : un tableau JSON, même vide, est ainsi refusé.
    return $parsed instanceof stdClass ? get_object_vars($parsed) : null;
}

// Équivalent de Number(value) en JavaScript pour les valeurs attendues ; 0 sinon.
function toNumber(mixed $value): float
{
    if (is_int($value) || is_float($value)) {
        return (float) $value;
    }
    return is_string($value) && is_numeric(trim($value)) ? (float) trim($value) : 0.0;
}

// Crée le dossier au besoin, avec un .htaccess qui en interdit l'accès en HTTP même si la règle
// générale de .htaccess sur les fichiers cachés venait à changer.
function rateLimitDirReady(): bool
{
    if (!is_dir(RATE_LIMIT_DIR) && !@mkdir(RATE_LIMIT_DIR, 0700, true) && !is_dir(RATE_LIMIT_DIR)) {
        return false;
    }
    $guard = RATE_LIMIT_DIR . '/.htaccess';
    return is_file($guard) || @file_put_contents($guard, "Require all denied\n") !== false;
}

// Fenêtre glissante par IP, dans un fichier par IP (empreinte, jamais l'adresse en clair).
// Si le dossier est inutilisable, le formulaire reste ouvert : mieux vaut un message de trop
// qu'un client qui ne peut plus écrire.
function rateLimited(string $ip): bool
{
    if (!rateLimitDirReady()) {
        error_log('[contact] dossier de limitation du débit inutilisable');
        return false;
    }
    $now = time();
    $file = RATE_LIMIT_DIR . '/' . hash('sha256', $ip);
    $handle = @fopen($file, 'c+');
    if ($handle === false) {
        error_log('[contact] compteur de limitation du débit inutilisable');
        return false;
    }
    flock($handle, LOCK_EX);
    $times = json_decode((string) stream_get_contents($handle), true);
    $recent = array_values(array_filter(
        is_array($times) ? $times : [],
        fn ($time) => is_int($time) && $now - $time < RATE_LIMIT_WINDOW_S,
    ));
    $recent[] = $now;
    ftruncate($handle, 0);
    rewind($handle);
    fwrite($handle, json_encode($recent));
    flock($handle, LOCK_UN);
    fclose($handle);

    if (random_int(1, 50) === 1) {
        foreach (glob(RATE_LIMIT_DIR . '/*') ?: [] as $old) {
            if ($now - (int) @filemtime($old) >= RATE_LIMIT_WINDOW_S) {
                @unlink($old);
            }
        }
    }
    return count($recent) > RATE_LIMIT_MAX;
}

// En-tête encodé selon la RFC 2047, découpé entre caractères pour rester sous 75 octets par mot.
function encodeHeader(string $value): string
{
    $words = [];
    $chunk = '';
    foreach (preg_split('//u', $value, -1, PREG_SPLIT_NO_EMPTY) ?: [] as $char) {
        if (strlen($chunk . $char) > 45) {
            $words[] = $chunk;
            $chunk = '';
        }
        $chunk .= $char;
    }
    $words[] = $chunk;
    return implode(' ', array_map(fn ($word) => '=?UTF-8?B?' . base64_encode($word) . '?=', $words));
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    respond(405, ['ok' => false, 'error' => 'method_not_allowed'], ['Allow' => 'POST']);
}

$body = readBody();
if ($body === null) {
    respond(400, ['ok' => false, 'error' => 'invalid_request']);
}

// Pièges à robots : champ caché rempli, ou formulaire envoyé trop vite.
// On répond « ok » pour ne pas leur indiquer qu'ils sont détectés.
$startedAt = toNumber($body['startedAt'] ?? null);
$honeypot = is_string($body['website'] ?? null) ? trimUnicode($body['website']) : '';
if ($honeypot !== '' || !$startedAt || microtime(true) * 1000 - $startedAt < MIN_FILL_TIME_MS) {
    respond(200, ['ok' => true]);
}

if (rateLimited((string) ($_SERVER['REMOTE_ADDR'] ?? 'unknown'))) {
    respond(429, ['ok' => false, 'error' => 'too_many_requests'], ['Retry-After' => (string) RATE_LIMIT_WINDOW_S]);
}

$fields = validate($body);
if ($fields === null) {
    respond(400, ['ok' => false, 'error' => 'invalid_request']);
}
$requestType = pick($body['requestType'] ?? null, REQUEST_TYPES, 'Autre');
$language = pick($body['language'] ?? null, LANGUAGES, 'fr');

$rows = [
    'Type de demande' => $requestType,
    'Nom' => $fields['fullName'],
    'Email' => $fields['email'],
    'Téléphone' => $fields['phone'] !== '' ? $fields['phone'] : '—',
    'Langue du site' => strtoupper($language),
];
$lines = [];
foreach ($rows as $label => $value) {
    $lines[] = "$label : $value";
}
array_push($lines, '', 'Message :', $fields['message']);
// Corps en text/plain : rien n'y est interprété comme du HTML, il est donc transmis tel quel.
$text = preg_replace('/\r\n?|\n/', "\r\n", implode("\n", $lines)) ?? '';

$headers = [
    'From' => encodeHeader(CONTACT_FROM_NAME) . ' <' . CONTACT_FROM . '>',
    'Reply-To' => encodeHeader($fields['fullName']) . ' <' . $fields['email'] . '>',
    'MIME-Version' => '1.0',
    'Content-Type' => 'text/plain; charset=UTF-8',
    'Content-Transfer-Encoding' => 'quoted-printable',
];
$subject = encodeHeader("[Site] $requestType – {$fields['fullName']}");

if (!mail(CONTACT_TO, $subject, quoted_printable_encode($text), $headers)) {
    // Aucune donnée du formulaire dans le journal.
    error_log("[contact] échec de l'envoi");
    respond(502, ['ok' => false, 'error' => 'server_error']);
}
respond(200, ['ok' => true]);
