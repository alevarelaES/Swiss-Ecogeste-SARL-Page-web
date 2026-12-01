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
const ACK_FROM_NAME = 'Swiss Ecogestes';
const SITE_URL = 'https://swissecogestes.ch';
// Logo joint à l'e-mail (image intégrée, cid:) et non chargé depuis le site : les messageries
// bloquent par défaut les images distantes, et le domaine peut ne pas encore servir le site.
const LOGO_FILE = __DIR__ . '/../Logo/Logo_EcoGeste_Sans_Fond.png';
const LOGO_CID = 'logo@swissecogestes.ch';
const LANGUAGE_NAMES = ['fr' => 'Français', 'en' => 'English', 'de' => 'Deutsch'];

// Accusé de réception au visiteur, texte validé par le client. Seul le nom du visiteur y est
// repris : aucun autre texte saisi, pour que le formulaire ne serve pas à envoyer du contenu
// arbitraire à une adresse tierce.
const ACK_TEXTS = [
    'fr' => [
        'subject' => 'Nous avons bien reçu votre demande – Swiss Ecogestes',
        'greeting' => 'Bonjour %s,',
        'lines' => ['Merci, nous avons bien reçu votre demande.', 'Elle sera traitée dans les meilleurs délais.'],
    ],
    'en' => [
        'subject' => 'We have received your request – Swiss Ecogestes',
        'greeting' => 'Hello %s,',
        'lines' => ['Thank you, we have received your request.', 'It will be handled as soon as possible.'],
    ],
    'de' => [
        'subject' => 'Wir haben Ihre Anfrage erhalten – Swiss Ecogestes',
        'greeting' => 'Guten Tag %s,',
        'lines' => ['Vielen Dank, wir haben Ihre Anfrage erhalten.', 'Sie wird so rasch wie möglich bearbeitet.'],
    ],
];
const ACK_SIGNATURE = 'Swiss Ecogestes Sàrl';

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
function smtpSend(array $config, string $fromName, string $to, string $subject, array $headers, string $body): void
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
        smtpCommand($socket, "RCPT TO:<$to>", [250, 251], 'RCPT TO');
        smtpCommand($socket, 'DATA', [354], 'DATA');

        $lines = [
            'Date: ' . date(DATE_RFC2822),
            'Message-ID: <' . bin2hex(random_bytes(16)) . '@' . substr(strrchr($config['user'], '@') ?: '@localhost', 1) . '>',
            'From: ' . encodeHeader($fromName) . ' <' . $config['user'] . '>',
            'To: <' . $to . '>',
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

function h(string $value): string
{
    return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE | ENT_HTML5, 'UTF-8');
}

// mailto: selon la RFC 6068 : partie locale et domaine encodés séparément, objet en paramètre.
function mailtoUrl(string $email, string $subject): string
{
    [$local, $domain] = explode('@', $email, 2);
    return 'mailto:' . rawurlencode($local) . '@' . rawurlencode($domain) . '?subject=' . rawurlencode($subject);
}

const FONT = 'font-family:Arial,Helvetica,sans-serif;';

// Logo joint (cid:) : la cellule HTML de l'en-tête et l'image à joindre. Sans fichier de logo
// (build incomplet), l'en-tête garde seulement le nom.
function logoParts(): array
{
    $png = is_file(LOGO_FILE) ? (string) file_get_contents(LOGO_FILE) : '';
    if ($png === '') {
        return ['', []];
    }
    return [
        '<td valign="middle" style="padding-right:12px;"><img src="cid:' . LOGO_CID . '" width="56" height="56" alt="SEG" style="display:block;border:0;outline:none;"></td>',
        [LOGO_CID => ['image/png', $png]],
    ];
}

// Gabarit commun des e-mails : tableaux, styles en ligne, 600 px au plus, couleurs du site.
// $content et $footer sont du HTML déjà échappé.
function emailLayout(string $lang, string $title, string $logo, string $content, string $footer): string
{
    $font = FONT;
    $titleHtml = h($title);
    return <<<HTML
<!DOCTYPE html>
<html lang="$lang">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>$titleHtml</title>
</head>
<body style="margin:0;padding:0;background-color:#f0f4f2;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f0f4f2;">
<tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;background-color:#ffffff;border:1px solid #dfe7e2;border-radius:8px;">
<tr><td style="height:5px;line-height:5px;font-size:0;background-color:#f59e0b;border-radius:8px 8px 0 0;">&nbsp;</td></tr>
<tr><td style="padding:20px 24px;border-bottom:1px solid #e6ece8;">
<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
$logo
<td valign="middle" style="{$font}font-size:18px;font-weight:bold;color:#1b5e39;">Swiss Ecogestes</td>
</tr></table>
</td></tr>
$content
<tr><td style="padding:14px 24px;background-color:#f6f9f7;border-top:1px solid #e6ece8;border-radius:0 0 8px 8px;{$font}font-size:12px;color:#7a8a82;">$footer</td></tr>
</table>
</td></tr>
</table>
</body>
</html>
HTML;
}

// Un message à envoyer : expéditeur affiché, destinataire (null = celui de la configuration),
// Reply-To, objet en clair, versions texte et HTML, images intégrées.
function notificationMessage(array $fields, string $requestType, string $language): array
{
    $name = $fields['fullName'];
    $subject = "Nouvelle demande – $requestType – $name";
    $phone = $fields['phone'];
    $languageName = LANGUAGE_NAMES[$language] . ' (' . strtoupper($language) . ')';

    $text = implode("\n", [
        'Type de demande : ' . $requestType,
        'Nom : ' . $name,
        'Email : ' . $fields['email'],
        'Téléphone : ' . ($phone !== '' ? $phone : '—'),
        'Langue du site : ' . strtoupper($language),
        '',
        'Message :',
        $fields['message'],
    ]);

    $font = FONT;
    $label = "padding:10px 12px 10px 0;width:120px;vertical-align:top;{$font}font-size:14px;color:#5b6b63;border-bottom:1px solid #e6ece8;";
    $cell = "padding:10px 0;vertical-align:top;{$font}font-size:15px;color:#0f1f1a;border-bottom:1px solid #e6ece8;word-break:break-word;";
    $link = 'color:#1b5e39;text-decoration:underline;';
    $rows = [
        ['Type de demande', h($requestType)],
        ['Nom', h($name)],
        ['E-mail', '<a href="' . h(mailtoUrl($fields['email'], "Re: $subject")) . '" style="' . $link . '">' . h($fields['email']) . '</a>'],
        ['Téléphone', $phone !== '' ? '<a href="' . h("tel:$phone") . '" style="' . $link . '">' . h($phone) . '</a>' : '<span style="color:#8a9891;">Non renseigné</span>'],
        ['Langue', h($languageName)],
    ];
    $rowsHtml = '';
    foreach ($rows as [$title, $value]) {
        $rowsHtml .= "<tr><td style=\"$label\">$title</td><td style=\"$cell\">$value</td></tr>\n";
    }
    $message = nl2br(h($fields['message']), false);
    $reply = h(mailtoUrl($fields['email'], "Re: $subject"));
    $replyLabel = h("Répondre à $name");
    $type = h($requestType);
    [$logo, $images] = logoParts();

    $content = <<<HTML
<tr><td style="padding:24px 24px 4px;">
<h1 style="margin:0 0 8px;{$font}font-size:22px;font-weight:bold;line-height:1.3;color:#1b5e39;">Nouvelle demande depuis le site</h1>
<span style="display:inline-block;padding:4px 10px;border-radius:12px;background-color:#fef3c7;{$font}font-size:13px;font-weight:bold;color:#92400e;">$type</span>
</td></tr>
<tr><td style="padding:12px 24px 0;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
$rowsHtml</table>
</td></tr>
<tr><td style="padding:20px 24px 0;">
<p style="margin:0 0 8px;{$font}font-size:14px;font-weight:bold;color:#5b6b63;">Message</p>
<div style="padding:16px;background-color:#f6f9f7;border-left:4px solid #1b5e39;{$font}font-size:15px;line-height:1.6;color:#0f1f1a;word-break:break-word;">$message</div>
</td></tr>
<tr><td style="padding:24px;">
<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
<td style="border-radius:6px;background-color:#1b5e39;"><a href="$reply" style="display:inline-block;padding:12px 22px;{$font}font-size:15px;font-weight:bold;color:#ffffff;text-decoration:none;border-radius:6px;">$replyLabel</a></td>
</tr></table>
</td></tr>
HTML;

    return [
        'fromName' => CONTACT_FROM_NAME,
        'to' => null,
        'replyTo' => [$name, $fields['email']],
        'subject' => $subject,
        'text' => $text,
        'html' => emailLayout('fr', 'Nouvelle demande depuis le site', $logo, $content, 'Envoyé depuis le formulaire de contact de swissecogestes.ch'),
        'images' => $images,
    ];
}

// Accusé de réception, dans la langue du site, adressé au visiteur ; on lui répond sur info@.
function acknowledgementMessage(array $fields, string $language): array
{
    $texts = ACK_TEXTS[$language];
    $greeting = sprintf($texts['greeting'], $fields['fullName']);
    $text = implode("\n", [$greeting, '', ...$texts['lines'], '', ACK_SIGNATURE, SITE_URL]);

    $font = FONT;
    $paragraph = "margin:0 0 12px;{$font}font-size:16px;line-height:1.6;color:#0f1f1a;";
    $lines = implode('', array_map(static fn (string $line): string => "<p style=\"$paragraph\">" . h($line) . '</p>', $texts['lines']));
    $greetingHtml = h($greeting);
    $signature = h(ACK_SIGNATURE);
    $site = h(SITE_URL);
    $siteLabel = h(preg_replace('#^https://#', '', SITE_URL) ?? SITE_URL);
    [$logo, $images] = logoParts();

    $content = <<<HTML
<tr><td style="padding:28px 24px 8px;">
<p style="margin:0 0 16px;{$font}font-size:18px;font-weight:bold;line-height:1.4;color:#1b5e39;word-break:break-word;">$greetingHtml</p>
$lines
</td></tr>
<tr><td style="padding:8px 24px 28px;">
<p style="margin:0;padding-top:16px;border-top:1px solid #e6ece8;{$font}font-size:15px;font-weight:bold;color:#1b5e39;">$signature</p>
</td></tr>
HTML;
    $footer = '<a href="' . $site . '" style="color:#1b5e39;text-decoration:underline;">' . $siteLabel . '</a>';

    return [
        'fromName' => ACK_FROM_NAME,
        'to' => $fields['email'],
        'replyTo' => [ACK_FROM_NAME, CONTACT_TO],
        'subject' => $texts['subject'],
        'text' => $text,
        'html' => emailLayout($language, $texts['subject'], $logo, $content, $footer),
        'images' => $images,
    ];
}

// En-têtes et corps multipart/alternative : le texte, puis le HTML (dans un multipart/related
// avec ses images intégrées, s'il en a). Texte en quoted-printable, images en base64. Les
// frontières commencent par « =_ », suite qui ne peut apparaître ni en quoted-printable ni en base64.
function mimeMessage(array $message): array
{
    $crlf = static fn (string $value): string => preg_replace('/\r\n?|\n/', "\r\n", $value) ?? '';
    $textPart = static fn (string $type, string $content): string => "Content-Type: $type; charset=UTF-8\r\n"
        . "Content-Transfer-Encoding: quoted-printable\r\n\r\n"
        . quoted_printable_encode($crlf($content)) . "\r\n";
    // Renvoie la frontière et le corps d'un multipart.
    $multipart = static function (array $parts): array {
        $boundary = '=_' . bin2hex(random_bytes(12));
        $body = '';
        foreach ($parts as $part) {
            $body .= "--$boundary\r\n$part";
        }
        return [$boundary, $body . "--$boundary--\r\n"];
    };

    $html = $textPart('text/html', $message['html']);
    if ($message['images'] !== []) {
        $parts = [$html];
        foreach ($message['images'] as $cid => [$type, $data]) {
            $parts[] = "Content-Type: $type\r\n"
                . "Content-Transfer-Encoding: base64\r\n"
                . "Content-ID: <$cid>\r\n"
                . "Content-Disposition: inline\r\n\r\n"
                . chunk_split(base64_encode($data), 76, "\r\n");
        }
        [$related, $relatedBody] = $multipart($parts);
        $html = "Content-Type: multipart/related; type=\"text/html\"; boundary=\"$related\"\r\n\r\n$relatedBody";
    }
    [$alternative, $body] = $multipart([$textPart('text/plain', $message['text']), $html]);

    [$replyName, $replyEmail] = $message['replyTo'];
    return [
        'headers' => [
            'Reply-To' => encodeHeader($replyName) . ' <' . $replyEmail . '>',
            'MIME-Version' => '1.0',
            'Content-Type' => "multipart/alternative; boundary=\"$alternative\"",
        ],
        'body' => $body,
    ];
}

// Envoie un message par SMTP (contact-config.php), sinon par mail() si l'hébergement le permet.
function deliver(array $message): void
{
    $mime = mimeMessage($message);
    $subject = encodeHeader($message['subject']);
    $config = loadConfig();
    if ($config !== null) {
        smtpSend($config, $message['fromName'], $message['to'] ?? $config['to'], $subject, $mime['headers'], $mime['body']);
        return;
    }
    if (!function_exists('mail')) {
        throw new SmtpException('configuration SMTP absente');
    }
    $headers = ['From' => encodeHeader($message['fromName']) . ' <' . CONTACT_FROM . '>'] + $mime['headers'];
    if (!mail($message['to'] ?? CONTACT_TO, $subject, $mime['body'], $headers)) {
        throw new SmtpException('mail() a refusé le message');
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

// Aucune donnée du formulaire ni aucun secret dans le journal : seulement l'étape en échec.
try {
    deliver(notificationMessage($fields, $requestType, $language));
} catch (SmtpException $error) {
    error_log("[contact] échec de l'envoi : " . $error->getMessage());
    respond(502, ['ok' => false, 'error' => 'server_error']);
} catch (Throwable $error) {
    error_log("[contact] échec de l'envoi : " . get_class($error));
    respond(502, ['ok' => false, 'error' => 'server_error']);
}

// La demande est arrivée : un accusé en échec ne doit pas faire croire au visiteur le contraire.
try {
    deliver(acknowledgementMessage($fields, $language));
} catch (Throwable $error) {
    error_log('[contact] accusé non envoyé : ' . ($error instanceof SmtpException ? $error->getMessage() : get_class($error)));
}
respond(200, ['ok' => true]);

