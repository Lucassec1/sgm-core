import * as nodemailer from 'nodemailer';
import { EmailService } from './email.service';

jest.mock('nodemailer', () => ({ createTransport: jest.fn() }));

const EMAIL = { para: 'a@b.org', assunto: 'Assunto', texto: 'texto', html: '<p>html</p>' };

describe('EmailService', () => {
  const envOriginal = { ...process.env };
  let sendMail: jest.Mock;

  beforeEach(() => {
    sendMail = jest.fn().mockResolvedValue({});
    (nodemailer.createTransport as jest.Mock).mockReset().mockReturnValue({ sendMail });
    process.env.EMAIL_REMETENTE = 'SGM Core <sgmcore@gmail.com>';
    process.env.SMTP_USUARIO = 'sgmcore@gmail.com';
    process.env.SMTP_SENHA = 'senha-de-app';
    delete process.env.SMTP_HOST;
    delete process.env.SMTP_PORTA;
  });

  afterEach(() => {
    process.env = { ...envOriginal };
  });

  it('sem configuração de envio, não tenta enviar (dev: só loga)', async () => {
    delete process.env.SMTP_SENHA;
    await new EmailService().enviar(EMAIL);
    expect(sendMail).not.toHaveBeenCalled();
  });

  it('sem EMAIL_REMETENTE, não tenta enviar', async () => {
    delete process.env.EMAIL_REMETENTE;
    await new EmailService().enviar(EMAIL);
    expect(sendMail).not.toHaveBeenCalled();
  });

  it('envia pelo SMTP do Gmail por padrão, com remetente, destinatário e as duas versões', async () => {
    await new EmailService().enviar(EMAIL);

    expect(nodemailer.createTransport).toHaveBeenCalledWith({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      auth: { user: 'sgmcore@gmail.com', pass: 'senha-de-app' },
    });
    expect(sendMail).toHaveBeenCalledWith({
      from: 'SGM Core <sgmcore@gmail.com>',
      to: 'a@b.org',
      subject: 'Assunto',
      text: 'texto',
      html: '<p>html</p>',
    });
  });

  it('SMTP_HOST/SMTP_PORTA trocam o provedor (porta 587 usa STARTTLS)', async () => {
    process.env.SMTP_HOST = 'smtp.outro.org';
    process.env.SMTP_PORTA = '587';
    await new EmailService().enviar(EMAIL);
    expect(nodemailer.createTransport).toHaveBeenCalledWith(
      expect.objectContaining({ host: 'smtp.outro.org', port: 587, secure: false }),
    );
  });

  it('falha do SMTP não derruba quem chamou', async () => {
    sendMail.mockRejectedValue(new Error('Invalid login'));
    await expect(new EmailService().enviar(EMAIL)).resolves.toBeUndefined();
  });
});
