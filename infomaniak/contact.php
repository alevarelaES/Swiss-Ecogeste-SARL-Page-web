<?php
// Formulaire de contact pour l'Hébergement Web Infomaniak (Apache + PHP 8.4 ; compatible dès PHP 8.1).
// Même contrat que api/contact.ts (fonction Vercel) : mêmes champs, limites et réponses JSON.
// Envoi par le SMTP Infomaniak (TLS implicite, AUTH LOGIN), avec les identifiants de
// contact-config.php ; à défaut de ce fichier, par mail() si l'hébergement le permet.

declare(strict_types=1);

ini_set('display_errors', '0');

const CONTACT_TO = 'info@swissecogestes.ch';
const CONTACT_FROM = 'info@swissecogestes.ch';
const CONTACT_FROM_NAME = 'Site Swiss Ecogestes';

// Identifiants SMTP, hors dépôt : déposé par le propriétaire à la racine du site, interdit en HTTP
// par .htaccess et exclu du « mirror --delete » du déploiement. Il retourne un tableau :
// smtp_user, smtp_pass, et en option smtp_host, smtp_port, to, smtp_cafile.
const CONFIG_FILE = __DIR__ . '/../contact-config.php';
const SMTP_TIMEOUT_S = 15;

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
final class SmtpException extends RuntimeException
{
}

// Une erreur fatale imprévue ne doit pas laisser un 500 au corps vide : le front attend du JSON.
register_shutdown_function(static function (): void {
    $error = error_get_last();
    if ($error !== null && in_array($error['type'], [E_ERROR, E_PARSE, E_CORE_ERROR, E_COMPILE_ERROR], true) && !headers_sent()) {
        http_response_code(502);
        header('Content-Type: application/json; charset=utf-8');
        header('Cache-Control: no-store');
        echo json_encode(['ok' => false, 'error' => 'server_error']);
    }
});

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

// Lit contact-config.php. Absent : null. Présent mais incomplet : exception, pour ne pas
// basculer en silence sur mail().
function loadConfig(): ?array
{
    if (!is_file(CONFIG_FILE)) {
        return null;
    }
    $config = require CONFIG_FILE;
    if (!is_array($config)
        || !is_string($config['smtp_user'] ?? null) || $config['smtp_user'] === ''
        || !is_string($config['smtp_pass'] ?? null) || $config['smtp_pass'] === '') {
        throw new SmtpException('contact-config.php invalide');
    }
    return [
        'user' => $config['smtp_user'],
        'pass' => $config['smtp_pass'],
        'host' => is_string($config['smtp_host'] ?? null) ? $config['smtp_host'] : 'mail.infomaniak.com',
        'port' => is_int($config['smtp_port'] ?? null) ? $config['smtp_port'] : 465,
        'to' => is_string($config['to'] ?? null) ? $config['to'] : CONTACT_TO,
        'cafile' => is_string($config['smtp_cafile'] ?? null) ? $config['smtp_cafile'] : null,
    ];
}

// Lit une réponse SMTP (éventuellement sur plusieurs lignes) et vérifie son code.
function smtpExpect($socket, array $codes, string $step): void
{
    do {
        $line = fgets($socket, 1024);
        if ($line === false) {
            $timedOut = stream_get_meta_data($socket)['timed_out'] ?? false;
            throw new SmtpException($step . ($timedOut ? ' : délai dépassé' : ' : connexion fermée'));
        }
    } while (strlen($line) > 3 && $line[3] === '-');
    $code = (int) substr($line, 0, 3);
    if (!in_array($code, $codes, true)) {
        throw new SmtpException("$step : code $code");
    }
}

function smtpCommand($socket, string $command, array $codes, string $step): void
{
    if (fwrite($socket, $command . "\r\n") === false) {
        throw new SmtpException("$step : écriture impossible");
    }
    smtpExpect($socket, $codes, $step);
}

// Client SMTP minimal : TLS implicite (port 465) avec certificat vérifié, AUTH LOGIN, un destinataire.
function smtpSend(array $config, string $subject, array $headers, string $body): void
{
    $context = stream_context_create(['ssl' => array_filter([
        'verify_peer' => true,
        'verify_peer_name' => true,
        'peer_name' => $config['host'],
        'cafile' => $config['cafile'],
    ], static fn ($value) => $value !== null)]);
    $socket = @stream_socket_client(
        "ssl://{$config['host']}:{$config['port']}",
        $errno,
        $errstr,
        SMTP_TIMEOUT_S,
        STREAM_CLIENT_CONNECT,
        $context,
    );
    if ($socket === false) {
        throw new SmtpException("connexion impossible (code $errno)");
    }
    stream_set_timeout($socket, SMTP_TIMEOUT_S);
    try {
        $helo = preg_replace('/[^A-Za-z0-9.-]/', '', (string) ($_SERVER['SERVER_NAME'] ?? '')) ?: 'localhost';
        smtpExpect($socket, [220], 'accueil');
        smtpCommand($socket, "EHLO $helo", [250], 'EHLO');
        smtpCommand($socket, 'AUTH LOGIN', [334], 'AUTH');
        smtpCommand($socket, base64_encode($config['user']), [334], 'AUTH utilisateur');
        smtpCommand($socket, base64_encode($config['pass']), [235], 'AUTH mot de passe');
        smtpCommand($socket, "MAIL FROM:<{$config['user']}>", [250], 'MAIL FROM');
        smtpCommand($socket, "RCPT TO:<{$config['to']}>", [250, 251], 'RCPT TO');
        smtpCommand($socket, 'DATA', [354], 'DATA');

        $lines = [
            'Date: ' . date(DATE_RFC2822),
            'Message-ID: <' . bin2hex(random_bytes(16)) . '@' . substr(strrchr($config['user'], '@') ?: '@localhost', 1) . '>',
            'From: ' . encodeHeader(CONTACT_FROM_NAME) . ' <' . $config['user'] . '>',
            'To: <' . $config['to'] . '>',
            'Subject: ' . $subject,
        ];
        foreach ($headers as $name => $value) {
            if ($name !== 'From') {
                $lines[] = "$name: $value";
            }
        }
        $message = implode("\r\n", $lines) . "\r\n\r\n" . preg_replace('/\r\n?|\n/', "\r\n", $body);
        // Transparence SMTP (RFC 5321) : un point en début de ligne est doublé.
        $message = preg_replace('/^\./m', '..', $message);
        smtpCommand($socket, rtrim($message, "\r\n") . "\r\n.", [250], 'fin du message');
        @fwrite($socket, "QUIT\r\n");
    } finally {
        fclose($socket);
    }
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

// Aucune donnée du formulaire ni aucun secret dans le journal : seulement l'étape en échec.
try {
    $config = loadConfig();
    if ($config !== null) {
        smtpSend($config, $subject, $headers, quoted_printable_encode($text));
    } elseif (function_exists('mail')) {
        if (!mail(CONTACT_TO, $subject, quoted_printable_encode($text), $headers)) {
            throw new SmtpException('mail() a refusé le message');
        }
    } else {
        error_log('[contact] configuration SMTP absente');
        respond(502, ['ok' => false, 'error' => 'server_error']);
    }
} catch (SmtpException $error) {
    error_log("[contact] échec de l'envoi : " . $error->getMessage());
    respond(502, ['ok' => false, 'error' => 'server_error']);
} catch (Throwable $error) {
    error_log("[contact] échec de l'envoi : " . get_class($error));
    respond(502, ['ok' => false, 'error' => 'server_error']);
}
respond(200, ['ok' => true]);
