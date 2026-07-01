export interface InvoiceEmailTemplateParams {
  tenantName: string;
  invoiceNumber: string;
  title: string;
  totalAmount: string;
  balanceDue: string;
  dueDate: string | null;
  payUrl: string;
}

function formatNaira(amount: string) {
  const value = Number.parseFloat(amount);
  if (!Number.isFinite(value)) {
    return `₦${amount}`;
  }
  return `₦${value.toLocaleString('en-NG', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildInvoiceEmailHtml(params: InvoiceEmailTemplateParams) {
  const tenantName = escapeHtml(params.tenantName);
  const invoiceNumber = escapeHtml(params.invoiceNumber);
  const title = escapeHtml(params.title);
  const total = formatNaira(params.totalAmount);
  const balance = formatNaira(params.balanceDue);
  const dueDate = params.dueDate ? escapeHtml(params.dueDate) : null;
  const payUrl = escapeHtml(params.payUrl);
  const preheader = `Invoice ${invoiceNumber} from ${tenantName} — ${balance} due${dueDate ? ` by ${dueDate}` : ''}. Pay securely online.`;

  const dueDateCard = dueDate
    ? `
                <td class="stat-cell" width="33%" valign="top" style="padding:6px;">
                  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:linear-gradient(145deg,#fff1f2 0%,#ffe4e6 100%);border:1px solid #fecdd3;border-radius:16px;">
                    <tr>
                      <td style="padding:18px 16px;">
                        <p style="margin:0;font-size:11px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#e11d48;">Due date</p>
                        <p style="margin:8px 0 0;font-size:20px;line-height:1.2;font-weight:800;color:#9f1239;">${dueDate}</p>
                      </td>
                    </tr>
                  </table>
                </td>`
    : '';

  const statsColumns = dueDate ? '33%' : '50%';

  return `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta http-equiv="X-UA-Compatible" content="IE=edge" />
  <meta name="x-apple-disable-message-reformatting" />
  <meta name="format-detection" content="telephone=no,address=no,email=no,date=no,url=no" />
  <title>Invoice ${invoiceNumber}</title>
  <!--[if mso]>
  <noscript>
    <xml>
      <o:OfficeDocumentSettings>
        <o:PixelsPerInch>96</o:PixelsPerInch>
      </o:OfficeDocumentSettings>
    </xml>
  </noscript>
  <![endif]-->
  <style>
    body, table, td, p, a { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
    table, td { mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
    img { -ms-interpolation-mode: bicubic; border: 0; outline: none; text-decoration: none; }
    @media only screen and (max-width: 620px) {
      .wrapper { padding: 16px 10px !important; }
      .shell { border-radius: 20px !important; }
      .hero-pad { padding: 28px 22px 24px !important; }
      .body-pad { padding: 24px 20px !important; }
      .hero-title { font-size: 26px !important; line-height: 1.15 !important; }
      .stat-cell { display: block !important; width: 100% !important; padding: 0 0 10px !important; }
      .stat-row { display: block !important; width: 100% !important; }
      .balance-amount { font-size: 34px !important; }
      .cta-btn { display: block !important; width: 100% !important; box-sizing: border-box !important; text-align: center !important; }
      .footer-pad { padding: 20px !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;width:100%;background-color:#ede9fe;word-spacing:normal;">
  <div style="display:none;max-height:0;overflow:hidden;mso-hide:all;opacity:0;color:transparent;font-size:1px;line-height:1px;">
    ${preheader}
  </div>

  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" class="wrapper" style="background:linear-gradient(180deg,#ede9fe 0%,#fce7f3 45%,#fff7ed 100%);padding:40px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" class="shell" style="max-width:600px;background-color:#ffffff;border-radius:24px;overflow:hidden;box-shadow:0 24px 60px rgba(109,40,217,0.18),0 8px 24px rgba(15,23,42,0.08);">
          <!-- Rainbow accent bar -->
          <tr>
            <td height="6" style="line-height:6px;font-size:0;background:linear-gradient(90deg,#7c3aed 0%,#db2777 25%,#f59e0b 50%,#10b981 75%,#3b82f6 100%);">&nbsp;</td>
          </tr>

          <!-- Hero -->
          <tr>
            <td class="hero-pad" style="padding:36px 36px 30px;background:linear-gradient(135deg,#5b21b6 0%,#7c3aed 35%,#c026d3 70%,#f97316 100%);">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td valign="top">
                    <p style="margin:0 0 8px;font-size:11px;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:rgba(255,255,255,0.82);">New invoice</p>
                    <h1 class="hero-title" style="margin:0 0 6px;font-size:32px;line-height:1.15;font-weight:800;color:#ffffff;letter-spacing:-0.02em;">${tenantName}</h1>
                    <p style="margin:0;font-size:15px;line-height:1.5;color:rgba(255,255,255,0.9);">sent you an invoice ready for payment</p>
                  </td>
                  <td valign="top" align="right" width="72" style="padding-left:12px;">
                    <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                      <tr>
                        <td align="center" width="64" height="64" style="width:64px;height:64px;background:rgba(255,255,255,0.18);border:1px solid rgba(255,255,255,0.28);border-radius:18px;font-size:28px;line-height:64px;color:#ffffff;">
                          &#128196;
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
                <tr>
                  <td colspan="2" style="padding-top:20px;">
                    <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                      <tr>
                        <td style="padding:10px 16px;background:rgba(255,255,255,0.2);border:1px solid rgba(255,255,255,0.3);border-radius:999px;">
                          <span style="font-size:13px;font-weight:700;color:#ffffff;letter-spacing:0.06em;">${invoiceNumber}</span>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td class="body-pad" style="padding:32px 36px 12px;">
              <p style="margin:0 0 8px;font-size:17px;line-height:1.6;font-weight:600;color:#1e1b4b;">Hello there &#128075;</p>
              <p style="margin:0;font-size:16px;line-height:1.75;color:#475569;">
                Please find your invoice for
                <strong style="color:#6d28d9;">${title}</strong>.
                Review the details below and complete payment securely online in just a few taps.
              </p>
            </td>
          </tr>

          <!-- Balance highlight -->
          <tr>
            <td style="padding:12px 36px 20px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:linear-gradient(135deg,#fffbeb 0%,#fef3c7 50%,#ffedd5 100%);border:2px solid #fbbf24;border-radius:20px;">
                <tr>
                  <td style="padding:24px 24px 20px;" align="center">
                    <p style="margin:0;font-size:12px;font-weight:800;letter-spacing:0.14em;text-transform:uppercase;color:#b45309;">Amount due now</p>
                    <p class="balance-amount" style="margin:10px 0 0;font-size:42px;line-height:1;font-weight:900;color:#c2410c;letter-spacing:-0.03em;">${balance}</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Stat cards -->
          <tr>
            <td style="padding:0 30px 24px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" class="stat-row">
                <tr>
                  <td class="stat-cell" width="${statsColumns}" valign="top" style="padding:6px;">
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:linear-gradient(145deg,#eff6ff 0%,#dbeafe 100%);border:1px solid #bfdbfe;border-radius:16px;">
                      <tr>
                        <td style="padding:18px 16px;">
                          <p style="margin:0;font-size:11px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#2563eb;">Invoice total</p>
                          <p style="margin:8px 0 0;font-size:20px;line-height:1.2;font-weight:800;color:#1e3a8a;">${total}</p>
                        </td>
                      </tr>
                    </table>
                  </td>
                  <td class="stat-cell" width="${statsColumns}" valign="top" style="padding:6px;">
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:linear-gradient(145deg,#ecfdf5 0%,#d1fae5 100%);border:1px solid #a7f3d0;border-radius:16px;">
                      <tr>
                        <td style="padding:18px 16px;">
                          <p style="margin:0;font-size:11px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#059669;">Status</p>
                          <p style="margin:8px 0 0;font-size:20px;line-height:1.2;font-weight:800;color:#047857;">Awaiting payment</p>
                        </td>
                      </tr>
                    </table>
                  </td>
                  ${dueDateCard}
                </tr>
              </table>
            </td>
          </tr>

          <!-- CTA -->
          <tr>
            <td align="center" style="padding:8px 36px 28px;">
              <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td align="center" style="border-radius:14px;background:linear-gradient(135deg,#059669 0%,#10b981 50%,#34d399 100%);box-shadow:0 12px 28px rgba(16,185,129,0.35);">
                    <a href="${payUrl}" class="cta-btn" style="display:inline-block;padding:18px 36px;font-size:16px;font-weight:800;color:#ffffff;text-decoration:none;letter-spacing:0.02em;">
                      Pay invoice online &rarr;
                    </a>
                  </td>
                </tr>
              </table>
              <p style="margin:20px 0 0;font-size:14px;line-height:1.6;color:#64748b;">
                Secure checkout &bull; Card &amp; bank transfer supported
              </p>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-top:16px;background:#f8fafc;border:1px dashed #cbd5e1;border-radius:12px;">
                <tr>
                  <td style="padding:14px 16px;">
                    <p style="margin:0 0 6px;font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#94a3b8;">Payment link</p>
                    <a href="${payUrl}" style="font-size:13px;line-height:1.5;color:#7c3aed;word-break:break-all;text-decoration:underline;">${payUrl}</a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td class="footer-pad" style="padding:24px 36px 32px;background:linear-gradient(180deg,#1e1b4b 0%,#312e81 100%);">
              <p style="margin:0 0 10px;font-size:15px;line-height:1.6;font-weight:600;color:#e0e7ff;">
                Thank you for your business.
              </p>
              <p style="margin:0;font-size:13px;line-height:1.65;color:#a5b4fc;">
                This invoice was sent by <strong style="color:#c7d2fe;">${tenantName}</strong>.
                Questions? Reply to this email or contact the sender directly.
              </p>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-top:18px;">
                <tr>
                  <td style="padding-top:16px;border-top:1px solid rgba(165,180,252,0.25);">
                    <p style="margin:0;font-size:11px;line-height:1.5;color:#818cf8;">
                      Powered by secure online invoicing &bull; Please do not share this link publicly
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>

        <p style="margin:20px 0 0;font-size:12px;line-height:1.5;color:#7c3aed;text-align:center;">
          ${tenantName} &bull; Invoice ${invoiceNumber}
        </p>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function buildInvoiceEmailText(params: InvoiceEmailTemplateParams) {
  const total = formatNaira(params.totalAmount);
  const balance = formatNaira(params.balanceDue);
  const dueLine = params.dueDate ? `\nDue date: ${params.dueDate}` : '';

  return `Hello,

${params.tenantName} has sent you invoice ${params.invoiceNumber}.

${params.title}

Amount due: ${balance}
Invoice total: ${total}${dueLine}

Pay securely online:
${params.payUrl}

Thank you for your business.
— ${params.tenantName}`;
}
