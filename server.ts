import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import express, { type Request, type Response } from 'express';
import nodemailer from 'nodemailer';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const DEFAULT_ADMIN_EMAIL = 'saiganeshmanyam18@gmail.com';
const ORDER_CODE_PATTERN = /^TW-[0-9]{6}$/;
const PINCODE_PATTERN = /^[1-9][0-9]{5}$/;

interface OrderItemInput {
  productId?: unknown;
  name?: unknown;
  price?: unknown;
  quantity?: unknown;
}

interface ShippingDetailsInput {
  recipientName?: unknown;
  phone?: unknown;
  alternatePhone?: unknown;
  houseNo?: unknown;
  streetArea?: unknown;
  landmark?: unknown;
  city?: unknown;
  state?: unknown;
  pincode?: unknown;
  addressType?: unknown;
  deliveryNotes?: unknown;
}

interface ValidatedOrderItem {
  productId: string;
  name: string;
  price: number;
  quantity: number;
}

interface ValidatedShippingDetails {
  recipientName: string;
  phone: string;
  alternatePhone: string;
  houseNo: string;
  streetArea: string;
  landmark: string;
  city: string;
  state: string;
  pincode: string;
  addressType: string;
  deliveryNotes: string;
}

interface ValidatedOrderPayload {
  orderCode: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  shippingDetails: ValidatedShippingDetails | null;
  items: ValidatedOrderItem[];
  totalAmount: number;
  status: string;
}

// Simple per-IP in-memory rate limiter to protect the order notification relay
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_REQUESTS = 10;
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const current = rateBuckets.get(ip);
  if (!current || now > current.resetAt) {
    rateBuckets.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return false;
  }
  if (current.count >= RATE_MAX_REQUESTS) {
    return true;
  }
  current.count += 1;
  return false;
}

function stripHeaderLineBreaks(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function cleanString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function getEmailConfig() {
  const host = (process.env.SMTP_HOST || '').trim();
  const portRaw = Number(process.env.SMTP_PORT || 587);
  const port = Number.isFinite(portRaw) && portRaw > 0 && portRaw <= 65535 ? portRaw : 587;
  const user = (process.env.SMTP_USER || '').trim();
  const pass = (process.env.SMTP_PASS || '').trim();
  const from = (process.env.SMTP_FROM || user).trim();
  const adminEmail = (process.env.ADMIN_NOTIFICATION_EMAIL || DEFAULT_ADMIN_EMAIL).trim();
  const secure = process.env.SMTP_SECURE === 'true' || port === 465;

  const configured = Boolean(host && user && pass && from && adminEmail);
  return { host, port, user, pass, from, adminEmail, secure, configured };
}

function maskEmail(email: string): string {
  const parts = email.split('@');
  if (parts.length !== 2) return 'configured-admin';
  const local = parts[0];
  const domain = parts[1];
  const prefix = local.slice(0, Math.min(3, local.length));
  return `${prefix}***@${domain}`;
}

function validateOrderPayload(body: unknown): ValidatedOrderPayload | null {
  if (!body || typeof body !== 'object') return null;
  const raw = body as Record<string, unknown>;

  const orderCode = cleanString(raw.orderCode, 20).toUpperCase();
  if (!ORDER_CODE_PATTERN.test(orderCode)) return null;

  const customerName = cleanString(raw.customerName, 120);
  const customerPhone = cleanString(raw.customerPhone, 25);
  const customerAddress = cleanString(raw.customerAddress, 600);
  if (customerName.length < 2 || customerPhone.length < 7 || customerAddress.length < 5) {
    return null;
  }

  if (!Array.isArray(raw.items) || raw.items.length < 1 || raw.items.length > 30) {
    return null;
  }

  const items: ValidatedOrderItem[] = [];
  let computedTotal = 0;
  for (const entry of raw.items) {
    if (!entry || typeof entry !== 'object') return null;
    const item = entry as OrderItemInput;
    const name = cleanString(item.name, 140);
    const productId = cleanString(item.productId, 128);
    const price = Number(item.price);
    const quantity = Math.floor(Number(item.quantity));
    if (
      !name ||
      !Number.isFinite(price) ||
      price <= 0 ||
      price > 1_000_000 ||
      !Number.isFinite(quantity) ||
      quantity < 1 ||
      quantity > 100
    ) {
      return null;
    }
    computedTotal += price * quantity;
    items.push({ productId, name, price, quantity });
  }

  const rawTotal = Number(raw.totalAmount);
  if (!Number.isFinite(rawTotal) || rawTotal <= 0 || rawTotal > 10_000_000) {
    return null;
  }
  const totalAmount = Math.abs(rawTotal - computedTotal) <= 1 ? rawTotal : computedTotal;

  let shippingDetails: ValidatedShippingDetails | null = null;
  if (raw.shippingDetails && typeof raw.shippingDetails === 'object') {
    const s = raw.shippingDetails as ShippingDetailsInput;
    const pincode = cleanString(s.pincode, 10);
    shippingDetails = {
      recipientName: cleanString(s.recipientName, 120) || customerName,
      phone: cleanString(s.phone, 25) || customerPhone,
      alternatePhone: cleanString(s.alternatePhone, 25),
      houseNo: cleanString(s.houseNo, 140),
      streetArea: cleanString(s.streetArea, 180),
      landmark: cleanString(s.landmark, 140),
      city: cleanString(s.city, 80),
      state: cleanString(s.state, 80),
      pincode: PINCODE_PATTERN.test(pincode) ? pincode : pincode,
      addressType: cleanString(s.addressType, 30) || 'Home',
      deliveryNotes: cleanString(s.deliveryNotes, 240),
    };
  }

  return {
    orderCode,
    customerName,
    customerPhone,
    customerAddress,
    shippingDetails,
    items,
    totalAmount,
    status: cleanString(raw.status, 30) || 'Pending',
  };
}

function buildOrderEmailContent(order: ValidatedOrderPayload): {
  subject: string;
  text: string;
  html: string;
} {
  const safeCode = stripHeaderLineBreaks(order.orderCode);
  const safeName = stripHeaderLineBreaks(order.customerName);
  const formattedTotal = `₹${order.totalAmount.toLocaleString('en-IN')}`;
  const subject = `New TassarWeavers Order #${safeCode} — ${formattedTotal} (${safeName})`;

  const textItems = order.items
    .map(
      (item, idx) =>
        `${idx + 1}. ${item.name} — Qty ${item.quantity} x ₹${item.price.toLocaleString(
          'en-IN',
        )} = ₹${(item.price * item.quantity).toLocaleString('en-IN')}`,
    )
    .join('\n');

  const sd = order.shippingDetails;
  const textAddressLines = sd
    ? [
        `Address Type: ${sd.addressType}`,
        `Recipient: ${sd.recipientName}`,
        `Phone: ${sd.phone}${sd.alternatePhone ? ` (Alt: ${sd.alternatePhone})` : ''}`,
        sd.houseNo ? `Flat / House / Door: ${sd.houseNo}` : '',
        sd.streetArea ? `Street / Colony / Village: ${sd.streetArea}` : '',
        sd.landmark ? `Landmark: ${sd.landmark}` : '',
        sd.city || sd.state || sd.pincode
          ? `Location: ${[sd.city, sd.state].filter(Boolean).join(', ')}${
              sd.pincode ? ` - ${sd.pincode}` : ''
            }`
          : '',
        sd.deliveryNotes ? `Delivery Notes: ${sd.deliveryNotes}` : '',
      ].filter(Boolean)
    : [
        `Recipient: ${order.customerName}`,
        `Phone: ${order.customerPhone}`,
        `Address: ${order.customerAddress}`,
      ];

  const text = [
    `NEW ORDER RECEIVED — TASSARWEAVERS`,
    `==================================`,
    `Order ID: #${order.orderCode}`,
    `Status: ${order.status}`,
    `Total Amount: ${formattedTotal} (Free Cluster Delivery)`,
    ``,
    `DELIVERY DETAILS`,
    ...textAddressLines,
    ``,
    `ITEMS ORDERED`,
    textItems,
    ``,
    `Open your Admin Suite to confirm and update loom/shipping status.`,
  ].join('\n');

  const htmlRows = order.items
    .map(
      (item) => `
      <tr>
        <td style="padding:10px 12px;border-bottom:1px solid #e6d5b8;color:#2b2322;font-size:14px;">
          ${escapeHtml(item.name)}
        </td>
        <td style="padding:10px 12px;border-bottom:1px solid #e6d5b8;color:#4a3e3d;font-size:14px;text-align:center;">
          ${item.quantity}
        </td>
        <td style="padding:10px 12px;border-bottom:1px solid #e6d5b8;color:#2b2322;font-size:14px;text-align:right;font-family:monospace;">
          ₹${(item.price * item.quantity).toLocaleString('en-IN')}
        </td>
      </tr>`,
    )
    .join('');

  const htmlAddressBlock = sd
    ? `
      <p style="margin:0 0 6px;font-size:13px;color:#8b2635;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;">
        ${escapeHtml(sd.addressType)} Delivery
      </p>
      <p style="margin:0 0 4px;font-size:15px;font-weight:700;color:#2b2322;">
        ${escapeHtml(sd.recipientName)}
      </p>
      <p style="margin:0 0 6px;font-size:13px;color:#4a3e3d;font-family:monospace;">
        ${escapeHtml(sd.phone)}${sd.alternatePhone ? ` · Alt: ${escapeHtml(sd.alternatePhone)}` : ''}
      </p>
      <p style="margin:0;font-size:14px;color:#2b2322;line-height:1.55;">
        ${[sd.houseNo, sd.streetArea].filter(Boolean).map(escapeHtml).join(', ')}<br/>
        ${sd.landmark ? `Landmark: ${escapeHtml(sd.landmark)}<br/>` : ''}
        ${escapeHtml([sd.city, sd.state].filter(Boolean).join(', '))}${
          sd.pincode ? ` - <strong>${escapeHtml(sd.pincode)}</strong>` : ''
        }
      </p>
      ${
        sd.deliveryNotes
          ? `<p style="margin:8px 0 0;padding:8px 10px;background:#fbf9f5;border:1px solid #e6d5b8;font-size:13px;color:#4a3e3d;"><strong>Note:</strong> ${escapeHtml(
              sd.deliveryNotes,
            )}</p>`
          : ''
      }
    `
    : `
      <p style="margin:0 0 4px;font-size:15px;font-weight:700;color:#2b2322;">
        ${escapeHtml(order.customerName)}
      </p>
      <p style="margin:0 0 6px;font-size:13px;color:#4a3e3d;font-family:monospace;">
        ${escapeHtml(order.customerPhone)}
      </p>
      <p style="margin:0;font-size:14px;color:#2b2322;line-height:1.55;">
        ${escapeHtml(order.customerAddress)}
      </p>
    `;

  const html = `
  <!doctype html>
  <html>
    <body style="margin:0;padding:24px;background:#fbf9f5;font-family:Arial,sans-serif;color:#4a3e3d;">
      <div style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e6d5b8;">
        <div style="background:#4a3e3d;color:#fbf9f5;padding:20px 24px;">
          <p style="margin:0;font-size:11px;letter-spacing:0.2em;text-transform:uppercase;color:#e6d5b8;">
            TassarWeavers Store Alert
          </p>
          <h1 style="margin:6px 0 0;font-size:22px;font-weight:700;color:#ffffff;">
            New Order #${escapeHtml(order.orderCode)}
          </h1>
        </div>
        <div style="padding:24px;">
          <div style="margin-bottom:20px;padding:16px;background:#fbf9f5;border:1px solid #e6d5b8;">
            ${htmlAddressBlock}
          </div>
          <table style="width:100%;border-collapse:collapse;margin-bottom:20px;">
            <thead>
              <tr style="background:#fbf9f5;border-bottom:2px solid #e6d5b8;">
                <th style="padding:8px 12px;text-align:left;font-size:11px;text-transform:uppercase;color:#4a3e3d;">Item</th>
                <th style="padding:8px 12px;text-align:center;font-size:11px;text-transform:uppercase;color:#4a3e3d;">Qty</th>
                <th style="padding:8px 12px;text-align:right;font-size:11px;text-transform:uppercase;color:#4a3e3d;">Subtotal</th>
              </tr>
            </thead>
            <tbody>
              ${htmlRows}
            </tbody>
          </table>
          <div style="text-align:right;padding-top:8px;border-top:2px solid #4a3e3d;">
            <span style="font-size:12px;text-transform:uppercase;color:#4a3e3d;letter-spacing:0.1em;margin-right:12px;">
              Grand Total (Free Shipping)
            </span>
            <strong style="font-size:20px;font-family:monospace;color:#8b2635;">
              ${escapeHtml(formattedTotal)}
            </strong>
          </div>
        </div>
      </div>
    </body>
  </html>`;

  return { subject, text, html };
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/orders/notify/status', (_req: Request, res: Response) => {
    const config = getEmailConfig();
    res.json({
      configured: config.configured,
      recipientHint: maskEmail(config.adminEmail),
      senderHint: config.from ? maskEmail(config.from) : null,
    });
  });

  app.post('/api/orders/notify', async (req: Request, res: Response) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    if (isRateLimited(clientIp)) {
      res.status(429).json({
        sent: false,
        configured: getEmailConfig().configured,
        message: 'Too many notification requests. Please wait a few minutes.',
      });
      return;
    }

    const validated = validateOrderPayload(req.body);
    if (!validated) {
      res.status(400).json({
        sent: false,
        message: 'Invalid order notification payload.',
      });
      return;
    }

    const config = getEmailConfig();
    if (!config.configured) {
      console.info(
        `[Order Email Relay] Order #${validated.orderCode} recorded (SMTP secrets not configured yet).`,
      );
      res.status(200).json({
        sent: false,
        configured: false,
        message:
          'Order saved. Automated email notification will activate once SMTP secrets are added.',
      });
      return;
    }

    try {
      const transporter = nodemailer.createTransport({
        host: config.host,
        port: config.port,
        secure: config.secure,
        auth: {
          user: config.user,
          pass: config.pass,
        },
      });

      const content = buildOrderEmailContent(validated);
      const info = await transporter.sendMail({
        from: `"TassarWeavers Store" <${stripHeaderLineBreaks(config.from)}>`,
        to: stripHeaderLineBreaks(config.adminEmail),
        subject: content.subject,
        text: content.text,
        html: content.html,
      });

      res.status(200).json({
        sent: true,
        configured: true,
        messageId: info.messageId,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown SMTP error';
      console.error(`[Order Email Relay] Failed sending order #${validated.orderCode}:`, message);
      res.status(200).json({
        sent: false,
        configured: true,
        message: 'Order saved, but email relay could not reach the mail server.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(
        express.static(distDir, {
          acceptRanges: true,
          maxAge: '7d',
          setHeaders(res, filePath) {
            if (filePath.endsWith('.html')) {
              res.setHeader('Cache-Control', 'no-cache');
            } else if (filePath.endsWith('.mp4')) {
              res.setHeader('Accept-Ranges', 'bytes');
              res.setHeader('Cache-Control', 'public, max-age=2592000');
            }
          },
        }),
      );
      app.get('/{*splat}', (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TassarWeavers server running at http://0.0.0.0:${PORT}`);
  });
}

void startServer();
