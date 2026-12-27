/**
 * Email service using nodemailer
 * Requires SMTP configuration in environment variables
 */

interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

/** O envio de e-mail está configurado (variáveis SMTP na Vercel)? */
export function emailConfigured(): boolean {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

export interface EmailResult {
  success: boolean;
  /** true quando o SMTP não está configurado (nada foi enviado) */
  notConfigured?: boolean;
  messageId?: string;
  error?: string;
}

/** Remove espaços e aspas que às vezes vêm junto ao colar o valor na Vercel. */
function cleanEnv(value: string | undefined): string {
  return (value ?? '').trim().replace(/^["']+|["']+$/g, '').trim();
}

const EMAIL_RE = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/;

/**
 * Remetente seguro a partir de SMTP_FROM ("Nome <email>" ou só "email").
 * Se o e-mail estiver mal escrito, usa o SMTP_USER (o Gmail exige isso de todo jeito).
 */
export function resolveFrom(raw: string | undefined, user: string): { name: string; address: string } {
  const value = cleanEnv(raw);
  const match = value.match(/^(.*?)<\s*([^<>\s]+)\s*>?\s*$/);
  const name = cleanEnv(match ? match[1] : '') || 'Tropas Polares';
  const candidate = cleanEnv(match ? match[2] : value);
  return { name, address: EMAIL_RE.test(candidate) ? candidate : user };
}

export async function sendEmail({ to, subject, html, text }: EmailOptions): Promise<EmailResult> {
  try {
    // Sem SMTP: NÃO envia. Fica só no log do servidor, e quem chamou é avisado.
    if (!emailConfigured()) {
      console.warn(`[EMAIL NÃO ENVIADO: SMTP não configurado] Para: ${to} | Assunto: ${subject}`);
      return { success: false, notConfigured: true, error: 'SMTP não configurado' };
    }

    const nodemailer = require('nodemailer');

    const user = cleanEnv(process.env.SMTP_USER);
    const transporter = nodemailer.createTransport({
      host: cleanEnv(process.env.SMTP_HOST),
      port: parseInt(cleanEnv(process.env.SMTP_PORT) || '587'),
      secure: cleanEnv(process.env.SMTP_SECURE) === 'true', // true for 465, false for other ports
      auth: {
        user,
        // Senha de app do Google aparece com espaços ("abcd efgh ..."): remove
        pass: cleanEnv(process.env.SMTP_PASS).replace(/\s+/g, ''),
      },
    });

    const result = await transporter.sendMail({
      from: resolveFrom(process.env.SMTP_FROM, user),
      // Envelope (MAIL FROM) sempre com o e-mail da conta autenticada
      envelope: { from: user, to },
      to,
      subject,
      html,
      text: text || html.replace(/<[^>]*>/g, ''),
    });

    return { success: true, messageId: result.messageId };
  } catch (error: any) {
    console.error('Email send error:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Send welcome email to new member (login é feito com a conta Google)
 */
export async function sendMemberWelcomeEmail(email: string, name: string) {
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; border-radius: 8px; }
        .content { background: #f9f9f9; padding: 20px; margin-top: 20px; border-radius: 8px; }
        .credentials { background: white; padding: 15px; border-left: 4px solid #667eea; margin: 20px 0; }
        .credentials p { margin: 10px 0; }
        .label { font-weight: bold; color: #667eea; }
        .footer { color: #999; font-size: 12px; margin-top: 30px; text-align: center; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Bem-vindo à Tropas Polares! ❄️</h1>
        </div>
        
        <div class="content">
          <p>Olá <strong>${name}</strong>,</p>
          
          <p>Seu cadastro de membro da Tropas Polares foi criado!</p>

          <p>Seu e-mail foi cadastrado como membro. O acesso é feito com a sua <strong>conta Google</strong>, sem senha:</p>

          <div class="credentials">
            <p><span class="label">Use este e-mail Google:</span> ${email}</p>
          </div>

          <p>Para acessar a área de membros, <a href="${process.env.NEXTAUTH_URL || 'http://localhost:3030'}/membros/login">clique aqui</a> e escolha "Entrar com Google".</p>

          <p>Você também usa essa mesma conta para se inscrever nos eventos do clube, inclusive os exclusivos de membros.</p>

          <p>Qualquer dúvida, entre em contato através do formulário de contato no site.</p>
          
          <p>Abraços,<br><strong>Tropas Polares</strong></p>
        </div>
        
        <div class="footer">
          <p>Este é um email automático, por favor não responda a este endereço.</p>
        </div>
      </div>
    </body>
    </html>
  `;

  return sendEmail({
    to: email,
    subject: 'Bem-vindo à Tropas Polares - Seu acesso de membro',
    html,
  });
}
