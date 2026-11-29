// Fonction serverless Vercel : reçoit le formulaire de contact et l'envoie
// par email via le SMTP Infomaniak de la boîte du client.
//
// Variables d'environnement (à définir dans Vercel → Settings → Environment Variables) :
//   SMTP_USER   adresse complète de la boîte d'envoi (ex. info@swissecogestes.ch)  [obligatoire]
//   SMTP_PASS   mot de passe de cette boîte (ou mot de passe d'application)        [obligatoire]
//   SMTP_HOST   défaut : mail.infomaniak.com
//   SMTP_PORT   défaut : 465 (SSL). 587 = STARTTLS
//   CONTACT_TO  destinataire des demandes, défaut : SMTP_USER

import nodemailer from 'nodemailer';
import type { IncomingMessage, ServerResponse } from 'node:http';

type Req = IncomingMessage & { body?: unknown };
type Res = ServerResponse;

const REQUEST_TYPES = ['Villa', 'Entreprise', 'Gérance/Régie', 'Propriétaire', 'Collectivité', 'Autre'] as const;
const LANGUAGES = ['fr', 'en', 'de'] as const;
const MIN_FILL_TIME_MS = 3000;
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_MAX = 5;
const MAX_BODY_BYTES = 16 * 1024;

const EMAIL_RE =
    /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;
const PHONE_RE = /^\+?[0-9]{7,15}$/;

// Schéma des champs attendus. « singleLine » : le champ peut finir dans un
// en-tête d'email (nom, sujet, reply-to), donc tout retour à la ligne et tout
// caractère de contrôle en est retiré avant validation.
type FieldRule = {
    min: number;
    max: number;
    singleLine: boolean;
    pattern?: RegExp;
};

const SCHEMA = {
    fullName: { min: 2, max: 100, singleLine: true },
    email: { min: 3, max: 254, singleLine: true, pattern: EMAIL_RE },
    phone: { min: 0, max: 30, singleLine: true },
    message: { min: 10, max: 2000, singleLine: false },
} satisfies Record<string, FieldRule>;

type ContactFields = { [K in keyof typeof SCHEMA]: string };

// Limite simple par IP. Elle vit dans l'instance de la fonction, donc elle
// freine les rafales sans être une garantie absolue.
const hits = new Map<string, number[]>();

function rateLimited(ip: string): boolean {
    const now = Date.now();
    for (const [key, times] of hits) {
        if (times.every((t) => now - t >= RATE_LIMIT_WINDOW_MS)) hits.delete(key);
    }
    const recent = (hits.get(ip) || []).filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
    recent.push(now);
    hits.set(ip, recent);
    return recent.length > RATE_LIMIT_MAX;
}

function send(res: Res, status: number, body: Record<string, unknown>) {
    res.statusCode = status;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.end(JSON.stringify(body));
}

function escapeHtml(value: string): string {
    return value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function toSingleLine(value: string): string {
    // Les caractères de contrôle sont précisément ce qu'on veut retirer.
    // eslint-disable-next-line no-control-regex
    return value.replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, ' ').replace(/\s{2,}/g, ' ');
}

function pick<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
    return allowed.find((item) => item === value) ?? fallback;
}

// Valide le corps contre SCHEMA. Renvoie null au premier champ invalide :
// la réponse reste générique, sans dire lequel.
function validate(body: Record<string, unknown>): ContactFields | null {
    const result: Partial<ContactFields> = {};
    for (const [name, rule] of Object.entries(SCHEMA) as [keyof ContactFields, FieldRule][]) {
        const raw = body[name] ?? '';
        if (typeof raw !== 'string') return null;
        const value = (rule.singleLine ? toSingleLine(raw) : raw).trim();
        if (value.length > rule.max) return null;
        if (value.length < rule.min) return null;
        if (value && rule.pattern && !rule.pattern.test(value)) return null;
        result[name] = value;
    }
    const fields = result as ContactFields;
    fields.phone = fields.phone.replace(/\s/g, '');
    if (fields.phone && !PHONE_RE.test(fields.phone)) return null;
    return fields;
}

async function readBody(req: Req): Promise<Record<string, unknown>> {
    let parsed: unknown = req.body;
    if (parsed === undefined) {
        const chunks: Buffer[] = [];
        let size = 0;
        for await (const chunk of req) {
            size += (chunk as Buffer).length;
            if (size > MAX_BODY_BYTES) throw new Error('body_too_large');
            chunks.push(chunk as Buffer);
        }
        const raw = Buffer.concat(chunks).toString('utf8');
        parsed = raw ? JSON.parse(raw) : {};
    } else if (typeof parsed === 'string') {
        if (parsed.length > MAX_BODY_BYTES) throw new Error('body_too_large');
        parsed = JSON.parse(parsed);
    }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('invalid_body');
    return parsed as Record<string, unknown>;
}

export default async function handler(req: Req, res: Res) {
    if (req.method !== 'POST') {
        res.setHeader('Allow', 'POST');
        return send(res, 405, { ok: false, error: 'method_not_allowed' });
    }

    let body: Record<string, unknown>;
    try {
        body = await readBody(req);
    } catch {
        return send(res, 400, { ok: false, error: 'invalid_request' });
    }

    // Pièges à robots : champ caché rempli, ou formulaire envoyé trop vite.
    // On répond « ok » pour ne pas leur indiquer qu'ils sont détectés.
    const startedAt = Number(body.startedAt);
    const honeypot = typeof body.website === 'string' ? body.website.trim() : '';
    if (honeypot || !startedAt || Date.now() - startedAt < MIN_FILL_TIME_MS) {
        return send(res, 200, { ok: true });
    }

    const forwarded = String(req.headers['x-forwarded-for'] || '');
    const ip = forwarded.split(',')[0].trim() || req.socket.remoteAddress || 'unknown';
    if (rateLimited(ip)) {
        res.setHeader('Retry-After', String(RATE_LIMIT_WINDOW_MS / 1000));
        return send(res, 429, { ok: false, error: 'too_many_requests' });
    }

    const fields = validate(body);
    if (!fields) {
        return send(res, 400, { ok: false, error: 'invalid_request' });
    }
    const { fullName, email, phone, message } = fields;
    const requestType = pick(body.requestType, REQUEST_TYPES, 'Autre');
    const language = pick(body.language, LANGUAGES, 'fr');

    const { SMTP_USER, SMTP_PASS } = process.env;
    if (!SMTP_USER || !SMTP_PASS) {
        console.error('[contact] configuration SMTP incomplète');
        return send(res, 500, { ok: false, error: 'server_error' });
    }

    const port = Number(process.env.SMTP_PORT || 465);
    const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST || 'mail.infomaniak.com',
        port,
        secure: port === 465,
        auth: { user: SMTP_USER, pass: SMTP_PASS },
    });

    const rows: [string, string][] = [
        ['Type de demande', requestType],
        ['Nom', fullName],
        ['Email', email],
        ['Téléphone', phone || '—'],
        ['Langue du site', language.toUpperCase()],
    ];

    const text = [...rows.map(([k, v]) => `${k} : ${v}`), '', 'Message :', message].join('\n');

    const html = `
        <h2 style="font-family:sans-serif;color:#1b5e39">Nouvelle demande depuis le site</h2>
        <table style="font-family:sans-serif;border-collapse:collapse">
            ${rows.map(([k, v]) => `<tr><td style="padding:4px 12px 4px 0;font-weight:bold">${k}</td><td>${escapeHtml(v)}</td></tr>`).join('')}
        </table>
        <p style="font-family:sans-serif;font-weight:bold;margin-top:16px">Message :</p>
        <p style="font-family:sans-serif;white-space:pre-wrap">${escapeHtml(message)}</p>
    `;

    try {
        await transporter.sendMail({
            from: { name: 'Site Swiss Ecogestes', address: SMTP_USER },
            to: process.env.CONTACT_TO || SMTP_USER,
            replyTo: { name: fullName, address: email },
            subject: `[Site] ${requestType} – ${fullName}`,
            text,
            html,
        });
        return send(res, 200, { ok: true });
    } catch (error) {
        // Seul le code d'erreur est journalisé : l'objet complet peut contenir
        // les adresses, la réponse du serveur SMTP ou des identifiants.
        const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : 'unknown';
        console.error(`[contact] échec de l'envoi SMTP (code ${code})`);
        return send(res, 502, { ok: false, error: 'server_error' });
    }
}
