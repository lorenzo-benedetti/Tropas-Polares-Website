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

export async function sendEmail({ to, subject, html, text }: EmailOptions) {
  try {
    // If SMTP not configured, log to console (development)
    if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
      console.log(`[EMAIL] To: ${to}`);
      console.log(`[EMAIL] Subject: ${subject}`);
      console.log(`[EMAIL] HTML: ${html}`);
      return { success: true, message: 'Email logged (SMTP not configured)' };
    }

    const nodemailer = require('nodemailer');

    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: process.env.SMTP_SECURE === 'true', // true for 465, false for other ports
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    const result = await transporter.sendMail({
      from: process.env.SMTP_FROM || 'noreply@tropaspolares.com.br',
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
 * Send welcome email to new member with login credentials
 */
export async function sendMemberWelcomeEmail(
  email: string,
  name: string,
  username: string,
  password: string
) {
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
          
          <p>Sua conta foi criada com sucesso no painel de membros da Tropas Polares!</p>
          
          <p>Aqui estão seus dados de acesso:</p>
          
          <div class="credentials">
            <p><span class="label">Usuário/Email:</span> ${username}</p>
            <p><span class="label">Senha:</span> ${password}</p>
          </div>
          
          <p>Para acessar a área de membros, <a href="${process.env.NEXTAUTH_URL || 'http://localhost:3030'}/membros/login">clique aqui</a>.</p>
          
          <p><strong>Recomendações:</strong></p>
          <ul>
            <li>Altere sua senha no primeiro acesso</li>
            <li>Guarde seus dados de acesso com segurança</li>
            <li>Entre em contato caso tenha dúvidas</li>
          </ul>
          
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
    subject: 'Bem-vindo à Tropas Polares - Dados de Acesso',
    html,
  });
}
