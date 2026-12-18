import crypto from 'crypto';
import type express from 'express';
import fs from 'fs';
import net from 'net';
import path from 'path';
import {
  EMPTY_THREE_OFFERS,
  type CompanyQuoteOffer,
  type QuoteChannelStatus,
  type QuotePreferredChannel,
  type QuoteRequestRecord,
  type QuoteRequestStatus,
  type QuoteSystemSpecsSnapshot,
} from './src/types/quotes.ts';
import {
  OWNER_CONTACT_DEFAULTS,
  formatQuoteRequestMessage,
  normalizeJordanPhoneToWhatsapp,
} from './src/utils/quoteMessages.ts';

interface StoredAdminCredential {
  saltHex: string;
  hashHex: string;
  createdAt: string;
}

const ADMIN_SESSION_SECRET =
  process.env.ADMIN_SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');

const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const loginAttempts = new Map<string, { count: number; resetAt: number }>();
const rejectedResendKeys = new Set<string>();

function sanitizeSecretEnv(raw?: string | null): string {
  return String(raw ?? '')
    .trim()
    .replace(/^['"]|['"]$/g, '');
}

function isPlaceholderSecret(val: string): boolean {
  return (
    !val ||
    val.startsWith('MY_') ||
    val.startsWith('REPLACE_') ||
    val.startsWith('YOUR_') ||
    val === 're_xxx' ||
    val === 'test'
  );
}

function getValidResendApiKey(): string | null {
  const cleaned = sanitizeSecretEnv(process.env.RESEND_API_KEY);
  if (isPlaceholderSecret(cleaned)) return null;
  if (!/^re_[A-Za-z0-9_]{8,}$/.test(cleaned)) return null;
  if (rejectedResendKeys.has(cleaned)) return null;
  return cleaned;
}

function getValidWhatsappCloudCreds(): { token: string; phoneNumberId: string } | null {
  const token = sanitizeSecretEnv(process.env.WHATSAPP_CLOUD_ACCESS_TOKEN);
  const phoneNumberId = sanitizeSecretEnv(process.env.WHATSAPP_CLOUD_PHONE_NUMBER_ID);
  if (isPlaceholderSecret(token) || isPlaceholderSecret(phoneNumberId)) return null;
  if (!/^\d{6,30}$/.test(phoneNumberId)) return null;
  return { token, phoneNumberId };
}

function getDataPaths(baseDir: string) {
  const dataDir = path.resolve(baseDir, 'data');
  return {
    dataDir,
    leadsFile: path.resolve(dataDir, 'quote-leads.json'),
    adminAuthFile: path.resolve(dataDir, 'admin-auth.json'),
  };
}

function escapeHtml(value: string): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isPrivateOrLocalHostname(hostname: string): boolean {
  const clean = hostname.trim().toLowerCase().replace(/^\[|\]$/g, '');
  if (!clean) return true;
  if (
    clean === 'localhost' ||
    clean.endsWith('.localhost') ||
    clean.endsWith('.local') ||
    clean.endsWith('.internal') ||
    clean === '0.0.0.0' ||
    clean === '::' ||
    clean === '::1'
  ) {
    return true;
  }

  const ipVersion = net.isIP(clean);
  if (ipVersion === 4) {
    const parts = clean.split('.').map(Number);
    if (parts[0] === 10) return true;
    if (parts[0] === 127) return true;
    if (parts[0] === 0) return true;
    if (parts[0] === 169 && parts[1] === 254) return true;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
    if (parts[0] === 192 && parts[1] === 168) return true;
    if (parts[0] === 100 && parts[1] >= 64 && parts[1] <= 127) return true;
  } else if (ipVersion === 6) {
    if (clean === '::1' || clean.startsWith('fe80:') || clean.startsWith('fc') || clean.startsWith('fd')) {
      return true;
    }
  }
  return false;
}

function parseSafeExternalWebhookUrl(raw?: string | null): string | null {
  if (!raw || typeof raw !== 'string') return null;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== 'https:') return null;
    if (isPrivateOrLocalHostname(parsed.hostname)) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function getOwnerChannelConfig(): QuoteChannelStatus {
  const ownerEmail = OWNER_CONTACT_DEFAULTS.email;
  const ownerWhatsappDigits = OWNER_CONTACT_DEFAULTS.whatsappDigits;
  const formattedWa = OWNER_CONTACT_DEFAULTS.whatsappDisplay;

  const rawResend = sanitizeSecretEnv(process.env.RESEND_API_KEY);
  const validResend = getValidResendApiKey();
  const autoEmailInvalid = Boolean(rawResend && !isPlaceholderSecret(rawResend) && !validResend);

  return {
    inboxReady: true,
    ownerNameAr: OWNER_CONTACT_DEFAULTS.engineerNameAr,
    ownerEmail,
    ownerWhatsappDisplay: formattedWa,
    ownerWhatsappDigits,
    autoEmailConfigured: Boolean(validResend),
    autoEmailInvalid,
    autoWhatsappCloudConfigured: Boolean(getValidWhatsappCloudCreds()),
    webhookConfigured: Boolean(
      parseSafeExternalWebhookUrl(process.env.QUOTE_NOTIFICATION_WEBHOOK_URL)
    ),
  };
}

function ensureDirExists(dirPath: string) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

function readLeadsFromDisk(leadsFile: string): QuoteRequestRecord[] {
  try {
    if (!fs.existsSync(leadsFile)) return [];
    const raw = fs.readFileSync(leadsFile, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as QuoteRequestRecord[]) : [];
  } catch {
    return [];
  }
}

function writeLeadsToDisk(dataDir: string, leadsFile: string, leads: QuoteRequestRecord[]) {
  ensureDirExists(dataDir);
  const tmpFile = path.resolve(dataDir, `quote-leads.${crypto.randomBytes(4).toString('hex')}.tmp`);
  fs.writeFileSync(tmpFile, JSON.stringify(leads.slice(0, 500), null, 2), 'utf-8');
  fs.renameSync(tmpFile, leadsFile);
}

function readAdminAuthFromDisk(adminAuthFile: string): StoredAdminCredential | null {
  try {
    if (!fs.existsSync(adminAuthFile)) return null;
    const raw = fs.readFileSync(adminAuthFile, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<StoredAdminCredential>;
    if (
      typeof parsed.saltHex === 'string' &&
      typeof parsed.hashHex === 'string' &&
      parsed.saltHex.length >= 16 &&
      parsed.hashHex.length >= 64
    ) {
      return {
        saltHex: parsed.saltHex,
        hashHex: parsed.hashHex,
        createdAt: String(parsed.createdAt ?? ''),
      };
    }
    return null;
  } catch {
    return null;
  }
}

function verifyEnvPasscode(candidate: string, expected: string): boolean {
  const a = crypto.createHash('sha256').update(candidate).digest();
  const b = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

function verifyScryptPassword(candidate: string, stored: StoredAdminCredential): boolean {
  const expectedBuf = Buffer.from(stored.hashHex, 'hex');
  const derived = crypto.scryptSync(candidate, Buffer.from(stored.saltHex, 'hex'), 64);
  if (derived.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(derived, expectedBuf);
}

function signAdminSessionToken(): { token: string; expiresAt: string } {
  const expMs = Date.now() + SESSION_TTL_MS;
  const payloadB64 = Buffer.from(
    JSON.stringify({ role: 'engineer_admin', exp: expMs }),
    'utf-8'
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', ADMIN_SESSION_SECRET)
    .update(payloadB64)
    .digest('base64url');
  return {
    token: `${payloadB64}.${sig}`,
    expiresAt: new Date(expMs).toISOString(),
  };
}

function verifyAdminSessionToken(authHeader?: string): boolean {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return false;
  const token = authHeader.slice(7).trim();
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) return false;
  const payloadB64 = token.slice(0, dotIdx);
  const sigB64 = token.slice(dotIdx + 1);
  if (!payloadB64 || !sigB64) return false;

  const expectedSig = crypto
    .createHmac('sha256', ADMIN_SESSION_SECRET)
    .update(payloadB64)
    .digest('base64url');

  const sigBuf = Buffer.from(sigB64, 'utf-8');
  const expectedBuf = Buffer.from(expectedSig, 'utf-8');
  if (sigBuf.length !== expectedBuf.length) return false;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return false;

  try {
    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf-8')) as {
      role?: string;
      exp?: number;
    };
    return (
      payload.role === 'engineer_admin' &&
      typeof payload.exp === 'number' &&
      payload.exp > Date.now()
    );
  } catch {
    return false;
  }
}

function checkLoginRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || entry.resetAt <= now) {
    loginAttempts.set(ip, { count: 1, resetAt: now + 10 * 60 * 1000 });
    return true;
  }
  if (entry.count >= 10) {
    return false;
  }
  entry.count += 1;
  return true;
}

function sanitizeSpecsSnapshot(raw: unknown): QuoteSystemSpecsSnapshot {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const arch =
    r.systemArchitecture === 'hybrid' || r.systemArchitecture === 'off_grid'
      ? r.systemArchitecture
      : 'on_grid';
  const phase = r.contractualPhase === '3_phase' ? '3_phase' : '1_phase';
  const rawLoc =
    r.siteLocation && typeof r.siteLocation === 'object'
      ? (r.siteLocation as Record<string, unknown>)
      : null;

  const lat = rawLoc ? Number(rawLoc.lat) : NaN;
  const lng = rawLoc ? Number(rawLoc.lng) : NaN;
  const validLoc =
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180;

  return {
    systemArchitecture: arch,
    sector: String(r.sector ?? 'residential_subsidized').slice(0, 40),
    sectorLabelAr: String(r.sectorLabelAr ?? 'منزلي مدعوم').slice(0, 50),
    contractualPhase: phase,
    billingScheme: String(r.billingScheme ?? 'net_billing').slice(0, 30),
    monthlyKwh: Math.max(0, Math.min(500000, Math.round(Number(r.monthlyKwh) || 0))),
    monthlyBillJod: Math.max(0, Math.min(500000, Math.round(Number(r.monthlyBillJod) || 0))),
    systemSizeKwp: Math.max(0, Math.min(5000, Number((Number(r.systemSizeKwp) || 0).toFixed(2)))),
    panelCount: Math.max(0, Math.min(20000, Math.round(Number(r.panelCount) || 0))),
    panelWattage: Math.max(100, Math.min(1200, Math.round(Number(r.panelWattage) || 610))),
    requiredAreaM2: Math.max(0, Math.min(100000, Math.round(Number(r.requiredAreaM2) || 0))),
    availableRoofAreaM2:
      r.availableRoofAreaM2 !== null &&
      r.availableRoofAreaM2 !== undefined &&
      Number.isFinite(Number(r.availableRoofAreaM2))
        ? Math.max(1, Math.min(100000, Math.round(Number(r.availableRoofAreaM2))))
        : null,
    batteryCapacityKwh: Math.max(0, Math.min(5000, Number((Number(r.batteryCapacityKwh) || 0).toFixed(1)))),
    tiltDeg: Math.max(0, Math.min(90, Math.round(Number(r.tiltDeg) || 30))),
    azimuthDeg: Math.max(0, Math.min(360, Math.round(Number(r.azimuthDeg) || 180))),
    shadingLossPct: Math.max(0, Math.min(100, Number((Number(r.shadingLossPct) || 0).toFixed(1)))),
    estimatedCostMinJod: Math.max(0, Math.min(10000000, Math.round(Number(r.estimatedCostMinJod) || 0))),
    estimatedCostMaxJod: Math.max(0, Math.min(10000000, Math.round(Number(r.estimatedCostMaxJod) || 0))),
    annualSavingsJod: Math.max(0, Math.min(10000000, Math.round(Number(r.annualSavingsJod) || 0))),
    paybackYears:
      r.paybackYears !== null &&
      r.paybackYears !== undefined &&
      Number.isFinite(Number(r.paybackYears))
        ? Math.max(0, Math.min(50, Number(Number(r.paybackYears).toFixed(1))))
        : null,
    siteLocation: validLoc
      ? {
          lat: Number(lat.toFixed(6)),
          lng: Number(lng.toFixed(6)),
          addressAr: String(rawLoc?.addressAr ?? '').trim().slice(0, 180),
          googleMapsUrl: `https://www.google.com/maps?q=${lat.toFixed(6)},${lng.toFixed(6)}`,
        }
      : null,
  };
}

function sanitizeOfferSlot(raw: unknown): CompanyQuoteOffer {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const rawPrice = Number(r.totalPriceJod);
  return {
    companyName: String(r.companyName ?? '').trim().slice(0, 100),
    equipmentSummary: String(r.equipmentSummary ?? '').trim().slice(0, 180),
    totalPriceJod:
      Number.isFinite(rawPrice) && rawPrice > 0 ? Math.round(Math.min(10000000, rawPrice)) : null,
    warrantySummary: String(r.warrantySummary ?? '').trim().slice(0, 120),
    executionDays: String(r.executionDays ?? '').trim().slice(0, 60),
    notes: String(r.notes ?? '').trim().slice(0, 250),
  };
}

async function sendResendEmail(params: {
  to: string;
  subject: string;
  text: string;
  html: string;
  replyTo?: string | null;
}): Promise<boolean> {
  const apiKey = getValidResendApiKey();
  if (!apiKey) return false;
  const from =
    sanitizeSecretEnv(process.env.RESEND_FROM_EMAIL) ||
    'Shamsuna Jordan <onboarding@resend.dev>';
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [params.to],
        subject: params.subject,
        text: params.text,
        html: params.html,
        ...(params.replyTo ? { reply_to: params.replyTo } : {}),
      }),
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) {
      if (response.status === 401 || response.status === 403) {
        rejectedResendKeys.add(apiKey);
        console.info(
          '[quotes] Resend email key rejected; continuing with server inbox + direct WhatsApp/mailto dispatch.'
        );
      } else {
        console.info('[quotes] Resend temporary delivery fallback:', response.status);
      }
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

async function sendWhatsappCloudMessage(
  toDigits: string,
  textBody: string
): Promise<boolean> {
  const creds = getValidWhatsappCloudCreds();
  if (!creds || !/^\d{9,15}$/.test(toDigits)) return false;

  try {
    const response = await fetch(
      `https://graph.facebook.com/v20.0/${encodeURIComponent(creds.phoneNumberId)}/messages`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${creds.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: toDigits,
          type: 'text',
          text: { body: textBody.slice(0, 3900) },
        }),
        signal: AbortSignal.timeout(5000),
      }
    );
    if (!response.ok) {
      console.info('[quotes] WhatsApp Cloud API fallback:', response.status);
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

async function sendWebhookAlert(lead: QuoteRequestRecord, messageAr: string): Promise<boolean> {
  const safeWebhook = parseSafeExternalWebhookUrl(
    process.env.QUOTE_NOTIFICATION_WEBHOOK_URL
  );
  if (!safeWebhook) return false;

  try {
    const response = await fetch(safeWebhook, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        event: 'solar_quote_requested',
        timestamp: lead.createdAt,
        referenceCode: lead.referenceCode,
        lead,
        messageAr,
      }),
      signal: AbortSignal.timeout(4500),
    });
    return response.ok;
  } catch (err) {
    console.warn('Quote webhook error:', err instanceof Error ? err.message : err);
    return false;
  }
}

function buildOwnerEmailHtml(lead: QuoteRequestRecord): string {
  const s = lead.specs;
  const mapRow = s.siteLocation
    ? `<tr><td style="padding:6px 10px;color:#475569;font-weight:bold;">موقع السطح</td><td style="padding:6px 10px;"><a href="${escapeHtml(
        s.siteLocation.googleMapsUrl
      )}" target="_blank" rel="noopener noreferrer">${escapeHtml(
        s.siteLocation.addressAr || s.siteLocation.googleMapsUrl
      )}</a></td></tr>`
    : '';

  return `<div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;max-width:680px;margin:0 auto;color:#0f172a;background:#f8fafc;padding:20px;border-radius:12px;">
    <h2 style="margin:0 0 12px;color:#0f172a;">طلب 3 عروض أسعار جديد (${escapeHtml(lead.referenceCode)})</h2>
    <p style="margin:0 0 16px;color:#475569;font-size:14px;">ورد طلب تسعير جديد عبر منصة شمسنا الأردن بانتظار تسعير 3 شركات وإرساله للعميل:</p>
    <table style="width:100%;border-collapse:collapse;background:#ffffff;border:1px solid #e2e8f0;border-radius:8px;font-size:13px;">
      <tr><td style="padding:6px 10px;color:#475569;font-weight:bold;">الاسم الكامل</td><td style="padding:6px 10px;font-weight:bold;">${escapeHtml(lead.fullName)}</td></tr>
      <tr><td style="padding:6px 10px;color:#475569;font-weight:bold;">الهاتف / واتساب</td><td style="padding:6px 10px;" dir="ltr">${escapeHtml(lead.phone)}</td></tr>
      <tr><td style="padding:6px 10px;color:#475569;font-weight:bold;">وسيلة استلام العروض المفضلة</td><td style="padding:6px 10px;font-weight:bold;">${escapeHtml(lead.preferredChannel === 'email' ? 'البريد الإلكتروني' : lead.preferredChannel === 'phone' ? 'اتصال هاتفي' : 'واتساب')}</td></tr>
      ${
        lead.customerEmail
          ? `<tr><td style="padding:6px 10px;color:#475569;font-weight:bold;">بريد العميل</td><td style="padding:6px 10px;" dir="ltr">${escapeHtml(lead.customerEmail)}</td></tr>`
          : ''
      }
      <tr><td style="padding:6px 10px;color:#475569;font-weight:bold;">المحافظة / الشركة</td><td style="padding:6px 10px;">${escapeHtml(lead.governorateNameAr)} (${escapeHtml(lead.utilityId)})${lead.municipalityAr ? ` - ${escapeHtml(lead.municipalityAr)}` : ''}</td></tr>
      <tr><td style="padding:6px 10px;color:#475569;font-weight:bold;">طبيعة السطح</td><td style="padding:6px 10px;">${escapeHtml(lead.roofType)}</td></tr>
      <tr><td style="padding:6px 10px;color:#475569;font-weight:bold;">نوع النظام والقدرة</td><td style="padding:6px 10px;font-weight:bold;color:#b45309;">${escapeHtml(String(s.systemSizeKwp))} kWp · ${escapeHtml(String(s.panelCount))} لوح × ${escapeHtml(String(s.panelWattage))}W (${escapeHtml(s.systemArchitecture)})</td></tr>
      <tr><td style="padding:6px 10px;color:#475569;font-weight:bold;">الاستهلاك الشهري</td><td style="padding:6px 10px;">${escapeHtml(String(s.monthlyKwh))} kWh (~${escapeHtml(String(s.monthlyBillJod))} د.أ)</td></tr>
      <tr><td style="padding:6px 10px;color:#475569;font-weight:bold;">المساحة والميل</td><td style="padding:6px 10px;">مطلوبة ${escapeHtml(String(s.requiredAreaM2))} م²${s.availableRoofAreaM2 ? ` / متاحة ${escapeHtml(String(s.availableRoofAreaM2))} م²` : ''} · ميل ${escapeHtml(String(s.tiltDeg))}° · سمت ${escapeHtml(String(s.azimuthDeg))}°</td></tr>
      ${
        s.batteryCapacityKwh > 0
          ? `<tr><td style="padding:6px 10px;color:#475569;font-weight:bold;">البطاريات</td><td style="padding:6px 10px;">${escapeHtml(String(s.batteryCapacityKwh))} kWh</td></tr>`
          : ''
      }
      <tr><td style="padding:6px 10px;color:#475569;font-weight:bold;">التكلفة الاسترشادية</td><td style="padding:6px 10px;">${escapeHtml(String(s.estimatedCostMinJod))} – ${escapeHtml(String(s.estimatedCostMaxJod))} د.أ</td></tr>
      ${mapRow}
      ${
        lead.notes
          ? `<tr><td style="padding:6px 10px;color:#475569;font-weight:bold;">ملاحظات العميل</td><td style="padding:6px 10px;">${escapeHtml(lead.notes)}</td></tr>`
          : ''
      }
    </table>
  </div>`;
}

export function registerQuoteRoutes(app: express.Express, baseDir: string) {
  const { dataDir, leadsFile, adminAuthFile } = getDataPaths(baseDir);

  const requireAdminAuth: express.RequestHandler = (req, res, next) => {
    if (!verifyAdminSessionToken(req.headers.authorization)) {
      return res.status(401).json({ error: 'يرجى تسجيل الدخول بصلاحية الإشراف الهندسي أولاً.' });
    }
    next();
  };

  // Public contact channel descriptor (exposes NO secrets, only public engineer routing metadata)
  app.get('/api/quotes/contact-config', (_req, res) => {
    const cfg = getOwnerChannelConfig();
    return res.json({
      ownerNameAr: cfg.ownerNameAr,
      ownerEmail: cfg.ownerEmail,
      ownerWhatsappDisplay: cfg.ownerWhatsappDisplay,
      ownerWhatsappDigits: cfg.ownerWhatsappDigits,
      autoEmailConfigured: cfg.autoEmailConfigured,
      autoWhatsappCloudConfigured: cfg.autoWhatsappCloudConfigured,
    });
  });

  // Public Quote Request Submission Endpoint (persists + auto-dispatches notifications)
  app.post('/api/quotes', async (req, res) => {
    const fullName = String(req.body?.fullName ?? '').trim().slice(0, 120);
    const phone = String(req.body?.phone ?? '').trim().slice(0, 30);
    const customerEmailRaw = String(req.body?.customerEmail ?? '').trim().slice(0, 120);
    const preferredChannelRaw = String(req.body?.preferredChannel ?? 'whatsapp');
    const governorateId = String(req.body?.governorateId ?? 'amman').trim().slice(0, 40);
    const governorateNameAr = String(req.body?.governorateNameAr ?? 'عمّان').trim().slice(0, 60);
    const utilityId = String(req.body?.utilityId ?? 'JEPCO').trim().slice(0, 20);
    const municipalityAr = String(req.body?.municipalityAr ?? '').trim().slice(0, 120) || null;
    const roofType = String(req.body?.roofType ?? 'سطح خرساني مستوٍ').trim().slice(0, 80);
    const notes = String(req.body?.notes ?? '').trim().slice(0, 800);
    const sourcePage =
      req.body?.sourcePage === 'calculator_modal' ? 'calculator_modal' : 'quote_page';

    if (fullName.length < 3) {
      return res.status(400).json({ error: 'يرجى إدخال الاسم الكامل بشكل صحيح.' });
    }

    const cleanedPhone = phone.replace(/[\s-]/g, '');
    if (!/^(07[789]\d{7}|(\+?962)7[789]\d{7})$/.test(cleanedPhone)) {
      return res.status(400).json({
        error: 'يرجى إدخال رقم هاتف أردني صحيح (مثل 0791234567 أو 078/077).',
      });
    }

    const customerEmail =
      customerEmailRaw && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(customerEmailRaw)
        ? customerEmailRaw
        : null;

    if (customerEmailRaw && !customerEmail) {
      return res.status(400).json({ error: 'صيغة البريد الإلكتروني غير صحيحة.' });
    }

    const preferredChannel: QuotePreferredChannel =
      preferredChannelRaw === 'email' || preferredChannelRaw === 'phone'
        ? preferredChannelRaw
        : 'whatsapp';

    if (preferredChannel === 'email' && !customerEmail) {
      return res.status(400).json({
        error: 'يرجى إدخال بريدك الإلكتروني حتى نتمكن من إرسال العروض الثلاثة والرد عليك عبر الإيميل.',
      });
    }

    const specs = sanitizeSpecsSnapshot(req.body?.specs);
    const leads = readLeadsFromDisk(leadsFile);
    const nowIso = new Date().toISOString();
    const id = crypto.randomUUID();
    const seq = 1000 + leads.length + 1;
    const referenceCode = `SHM-${new Date().getFullYear()}-${seq}`;

    const leadRecord: QuoteRequestRecord = {
      id,
      referenceCode,
      createdAt: nowIso,
      updatedAt: nowIso,
      status: 'new',
      sourcePage,
      fullName,
      phone: cleanedPhone,
      normalizedWhatsappPhone: normalizeJordanPhoneToWhatsapp(cleanedPhone),
      customerEmail,
      preferredChannel,
      governorateId,
      governorateNameAr,
      utilityId,
      municipalityAr,
      roofType,
      notes,
      specs,
      offers: EMPTY_THREE_OFFERS(),
      engineerInternalNotes: '',
      offersSentAt: null,
    };

    leads.unshift(leadRecord);
    writeLeadsToDisk(dataDir, leadsFile, leads);

    const ownerCfg = getOwnerChannelConfig();
    const formattedWhatsappText = formatQuoteRequestMessage({
      referenceCode,
      fullName,
      phone: cleanedPhone,
      customerEmail,
      preferredChannel,
      governorateNameAr,
      utilityId,
      municipalityAr,
      roofType,
      notes,
      specs,
    });
    const formattedEmailSubject = `[شمسنا الأردن] طلب 3 عروض أسعار ${referenceCode} - ${fullName} (${specs.systemSizeKwp} kWp / ${governorateNameAr})`;

    const [autoEmailSent, autoWhatsappSent, autoWebhookSent] = await Promise.all([
      sendResendEmail({
        to: ownerCfg.ownerEmail,
        subject: formattedEmailSubject,
        text: formattedWhatsappText,
        html: buildOwnerEmailHtml(leadRecord),
        replyTo: customerEmail,
      }),
      sendWhatsappCloudMessage(ownerCfg.ownerWhatsappDigits, formattedWhatsappText),
      sendWebhookAlert(leadRecord, formattedWhatsappText),
    ]);

    const directActionRequired =
      preferredChannel === 'email'
        ? !autoEmailSent
        : preferredChannel === 'whatsapp'
        ? !autoWhatsappSent
        : !autoEmailSent && !autoWhatsappSent;

    return res.status(201).json({
      ok: true,
      id,
      referenceCode,
      createdAt: nowIso,
      delivery: {
        savedInInbox: true,
        autoEmailSent,
        autoWhatsappSent,
        autoWebhookSent,
        preferredChannel,
        directActionRequired,
      },
      ownerEmail: ownerCfg.ownerEmail,
      ownerWhatsappDigits: ownerCfg.ownerWhatsappDigits,
      formattedWhatsappText,
      formattedEmailSubject,
      formattedEmailBody: formattedWhatsappText,
    });
  });

  // Admin Quote Inbox Auth Status
  app.get('/api/admin/quotes/auth-status', (_req, res) => {
    const envPasscodeSet = Boolean(process.env.ADMIN_PASSCODE?.trim());
    const storedClaim = readAdminAuthFromDisk(adminAuthFile);
    return res.json({
      configured: envPasscodeSet || Boolean(storedClaim),
      needsClaim: !envPasscodeSet && !storedClaim,
      usingEnvPasscode: envPasscodeSet,
    });
  });

  // One-time atomic first-run password claim when ADMIN_PASSCODE env var is unset
  app.post('/api/admin/quotes/claim', (req, res) => {
    if (process.env.ADMIN_PASSCODE?.trim()) {
      return res.status(409).json({
        error: 'تم ضبط رمز الدخول عبر إعدادات الخادم ولا يمكن تغييره من هنا.',
      });
    }
    const existing = readAdminAuthFromDisk(adminAuthFile);
    if (existing) {
      return res.status(409).json({
        error: 'تم تعيين كلمة مرور الإدارة مسبقاً. يرجى تسجيل الدخول بها.',
      });
    }

    const password = String(req.body?.password ?? '');
    if (password.length < 8 || password.length > 128) {
      return res.status(400).json({
        error: 'يجب أن تتكون كلمة مرور صندوق الطلبات من 8 أحرف على الأقل.',
      });
    }

    ensureDirExists(dataDir);
    const salt = crypto.randomBytes(16);
    const hash = crypto.scryptSync(password, salt, 64);
    const record: StoredAdminCredential = {
      saltHex: salt.toString('hex'),
      hashHex: hash.toString('hex'),
      createdAt: new Date().toISOString(),
    };

    try {
      fs.writeFileSync(adminAuthFile, JSON.stringify(record, null, 2), {
        encoding: 'utf-8',
        flag: 'wx',
      });
    } catch {
      return res.status(409).json({
        error: 'تم تعيين كلمة المرور مسبقاً بالفعل.',
      });
    }

    const session = signAdminSessionToken();
    return res.status(201).json({
      ok: true,
      token: session.token,
      expiresAt: session.expiresAt,
    });
  });

  // Admin Login
  app.post('/api/admin/quotes/login', (req, res) => {
    const ip = req.ip || 'unknown';
    if (!checkLoginRateLimit(ip)) {
      return res.status(429).json({
        error: 'تم تجاوز عدد محاولات الدخول المسموح. يرجى المحاولة بعد 10 دقائق.',
      });
    }

    const password = String(req.body?.password ?? '');
    if (!password) {
      return res.status(400).json({ error: 'يرجى إدخال كلمة المرور.' });
    }

    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    if (envPasscode) {
      if (!verifyEnvPasscode(password, envPasscode)) {
        return res.status(401).json({ error: 'كلمة المرور غير صحيحة.' });
      }
      const session = signAdminSessionToken();
      return res.json({ ok: true, token: session.token, expiresAt: session.expiresAt });
    }

    const storedClaim = readAdminAuthFromDisk(adminAuthFile);
    if (!storedClaim) {
      return res.status(409).json({
        error: 'لم يتم تعيين كلمة مرور الإدارة بعد. قم بإعدادها أولاً.',
      });
    }

    if (!verifyScryptPassword(password, storedClaim)) {
      return res.status(401).json({ error: 'كلمة المرور غير صحيحة.' });
    }

    const session = signAdminSessionToken();
    return res.json({ ok: true, token: session.token, expiresAt: session.expiresAt });
  });

  // Protected: List all submitted quote requests + channel config
  app.get('/api/admin/quotes', requireAdminAuth, (_req, res) => {
    const leads = readLeadsFromDisk(leadsFile);
    return res.json({
      ok: true,
      channelStatus: getOwnerChannelConfig(),
      leads,
    });
  });

  // Protected: Update lead status, 3 company offers, or engineer notes
  app.patch('/api/admin/quotes/:id', requireAdminAuth, (req, res) => {
    const id = String(req.params.id ?? '').trim();
    const leads = readLeadsFromDisk(leadsFile);
    const idx = leads.findIndex((item) => item.id === id);
    if (idx === -1) {
      return res.status(404).json({ error: 'طلب العرض غير موجود.' });
    }

    const current = leads[idx];
    const allowedStatuses = new Set<QuoteRequestStatus>([
      'new',
      'pricing',
      'offers_sent',
      'closed',
    ]);

    const nextStatus =
      req.body?.status && allowedStatuses.has(req.body.status)
        ? (req.body.status as QuoteRequestStatus)
        : current.status;

    let nextOffers = current.offers;
    if (Array.isArray(req.body?.offers)) {
      nextOffers = [
        sanitizeOfferSlot(req.body.offers[0]),
        sanitizeOfferSlot(req.body.offers[1]),
        sanitizeOfferSlot(req.body.offers[2]),
      ];
    }

    const nextNotes =
      typeof req.body?.engineerInternalNotes === 'string'
        ? req.body.engineerInternalNotes.trim().slice(0, 1000)
        : current.engineerInternalNotes;

    const nowIso = new Date().toISOString();
    const updated: QuoteRequestRecord = {
      ...current,
      status: nextStatus,
      offers: nextOffers,
      engineerInternalNotes: nextNotes,
      updatedAt: nowIso,
      offersSentAt:
        nextStatus === 'offers_sent' && !current.offersSentAt
          ? nowIso
          : current.offersSentAt,
    };

    leads[idx] = updated;
    writeLeadsToDisk(dataDir, leadsFile, leads);
    return res.json({ ok: true, lead: updated });
  });

  // Protected: Send the 3 company offers directly via Email (if RESEND_API_KEY + customerEmail)
  app.post('/api/admin/quotes/:id/send-offers-email', requireAdminAuth, async (req, res) => {
    const id = String(req.params.id ?? '').trim();
    const leads = readLeadsFromDisk(leadsFile);
    const idx = leads.findIndex((item) => item.id === id);
    if (idx === -1) {
      return res.status(404).json({ error: 'طلب العرض غير موجود.' });
    }

    const lead = leads[idx];
    if (!lead.customerEmail) {
      return res.status(400).json({ error: 'لم يقم العميل بإدخال بريد إلكتروني، استخدم زر الإرسال عبر واتساب.' });
    }

    const messageText = String(req.body?.messageText ?? '').trim().slice(0, 4000);
    if (!messageText) {
      return res.status(400).json({ error: 'نص العروض الثلاثة فارغ.' });
    }

    const ownerCfg = getOwnerChannelConfig();
    const html = `<div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;max-width:660px;margin:0 auto;background:#f8fafc;padding:20px;border-radius:12px;color:#0f172a;white-space:pre-line;line-height:1.8;">${escapeHtml(
      messageText
    )}</div>`;

    const sent = await sendResendEmail({
      to: lead.customerEmail,
      subject: `عروض أسعار 3 شركات طاقة شمسية لطلبك (${lead.referenceCode}) - شمسنا الأردن`,
      text: messageText,
      html,
      replyTo: ownerCfg.ownerEmail,
    });

    if (!sent) {
      return res.status(503).json({
        error:
          'خدمة الإرسال التلقائي للبريد (RESEND_API_KEY) غير مفعلة على الخادم حالياً. يمكنك استخدام زر فتح تطبيق البريد أو إرسال العروض عبر واتساب مباشرة.',
      });
    }

    const nowIso = new Date().toISOString();
    leads[idx] = {
      ...lead,
      status: 'offers_sent',
      offersSentAt: nowIso,
      updatedAt: nowIso,
    };
    writeLeadsToDisk(dataDir, leadsFile, leads);

    return res.json({ ok: true, lead: leads[idx] });
  });

  // Protected: Test owner notifications (Email / WhatsApp Cloud / Webhook)
  app.post('/api/admin/quotes/test-notification', requireAdminAuth, async (_req, res) => {
    const ownerCfg = getOwnerChannelConfig();
    const testText = [
      `اختبار قناة التنبيهات — منصة شمسنا الأردن`,
      `الإشراف الهندسي: ${ownerCfg.ownerNameAr}`,
      `التوقيت: ${new Date().toISOString()}`,
      `الحالة: الربط التلقائي جاهز لاستلام طلبات عروض الأسعار.`,
    ].join('\n');

    const [emailSent, whatsappSent] = await Promise.all([
      sendResendEmail({
        to: ownerCfg.ownerEmail,
        subject: '[شمسنا الأردن] رسالة اختبار لاستلام طلبات عروض الأسعار',
        text: testText,
        html: `<div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;padding:16px;"><h3>${escapeHtml(
          testText
        )}</h3></div>`,
      }),
      sendWhatsappCloudMessage(ownerCfg.ownerWhatsappDigits, testText),
    ]);

    return res.json({
      ok: true,
      emailSent,
      whatsappSent,
      channelStatus: getOwnerChannelConfig(),
    });
  });

  // Protected: Delete a quote request
  app.delete('/api/admin/quotes/:id', requireAdminAuth, (req, res) => {
    const id = String(req.params.id ?? '').trim();
    const leads = readLeadsFromDisk(leadsFile);
    const filtered = leads.filter((item) => item.id !== id);
    if (filtered.length === leads.length) {
      return res.status(404).json({ error: 'الطلب غير موجود.' });
    }
    writeLeadsToDisk(dataDir, leadsFile, filtered);
    return res.json({ ok: true });
  });
}
