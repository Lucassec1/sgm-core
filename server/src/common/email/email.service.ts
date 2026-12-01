import { Injectable, Logger } from '@nestjs/common';
import { createTransport } from 'nodemailer';

export interface EmailParaEnviar {
  para: string;
  assunto: string;
  texto: string;
  html: string;
}

// Envio de e-mail por SMTP — por padrão o do Gmail, com uma conta só do sistema e senha de app
// (sem domínio próprio o SES não sai do sandbox; ver docs/deploy.md). Precisa de EMAIL_REMETENTE,
// SMTP_USUARIO e SMTP_SENHA; SMTP_HOST/SMTP_PORTA só pra trocar de provedor. Sem configuração,
// não envia: em dev só registra no log (o link de redefinição aparece no terminal do server); em
// produção registra erro, sem derrubar o request — quem pediu recebe a mesma resposta de sempre,
// e o problema aparece no log do Render/Sentry.
@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);

  async enviar(email: EmailParaEnviar): Promise<void> {
    const remetente = process.env.EMAIL_REMETENTE;
    const usuario = process.env.SMTP_USUARIO;
    const senha = process.env.SMTP_SENHA;
    if (!remetente || !usuario || !senha) {
      if (process.env.NODE_ENV === 'production') {
        this.logger.error(
          `Envio de e-mail não configurado (falta EMAIL_REMETENTE, SMTP_USUARIO ou SMTP_SENHA) — e-mail "${email.assunto}" não enviado`,
        );
      } else {
        this.logger.warn(`[dev, sem SMTP] Para: ${email.para} | ${email.assunto}\n${email.texto}`);
      }
      return;
    }

    const porta = Number(process.env.SMTP_PORTA ?? 465);
    try {
      await createTransport({
        host: process.env.SMTP_HOST ?? 'smtp.gmail.com',
        port: porta,
        // 465 = TLS direto; 587 = STARTTLS (o nodemailer sobe pra TLS sozinho)
        secure: porta === 465,
        auth: { user: usuario, pass: senha },
      }).sendMail({
        from: remetente,
        to: email.para,
        subject: email.assunto,
        text: email.texto,
        html: email.html,
      });
    } catch (err) {
      this.logger.error(`Falha ao enviar e-mail "${email.assunto}": ${(err as Error).message}`);
    }
  }
}
