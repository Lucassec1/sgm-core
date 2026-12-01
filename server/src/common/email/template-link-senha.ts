import type { EmailParaEnviar } from './email.service';

// E-mail com o link de criar senha (primeiro acesso) ou redefinir (esqueceu). HTML de e-mail:
// tabelas e estilo inline, que é o que Gmail, iCloud e Outlook renderizam igual (CSS em <style>
// e flex/grid não são confiáveis). Cores do docs/design-system.md: base zinc + ouro das equipes.
const COR = {
  fundo: '#f4f4f5', // zinc-100
  cartao: '#ffffff',
  borda: '#e4e4e7', // zinc-200
  texto: '#09090b', // zinc-950
  secundario: '#52525b', // zinc-600 "Grafite"
  ouro: '#E8A317',
  botao: '#18181b', // zinc-900
  aviso: '#fafafa', // zinc-50
};
const FONTE = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

function escapar(texto: string): string {
  return texto
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function templateLinkSenha({
  login,
  link,
  primeiroAcesso,
}: {
  login: string;
  link: string;
  primeiroAcesso: boolean;
}): Omit<EmailParaEnviar, 'para'> {
  const assunto = primeiroAcesso ? 'SGM Core — crie sua senha' : 'SGM Core — redefinir senha';
  const titulo = primeiroAcesso ? 'Crie sua senha' : 'Redefinir sua senha';
  const acao = primeiroAcesso ? 'Criar minha senha' : 'Criar uma senha nova';
  const preview = primeiroAcesso
    ? 'Seu link para criar a senha do SGM Core'
    : 'Seu link para redefinir a senha do SGM Core';
  const pedido = (conta: string) =>
    primeiroAcesso
      ? `A conta ${conta} foi cadastrada no SGM Core e ainda não tem senha.`
      : `Alguém pediu para redefinir a senha da conta ${conta} no SGM Core.`;
  const validade = 'O link vale por 30 minutos e só pode ser usado uma vez.';
  const ignorar = 'Se não foi você ou alguém da sua equipe, ignore este e-mail.';

  const texto = [
    titulo,
    '',
    pedido(login),
    '',
    `${acao}: abra o link abaixo.`,
    link,
    '',
    validade,
    '',
    ignorar,
    'E-mail automático — não responda.',
  ].join('\n');

  const conta = `<strong style="color:${COR.texto};">${escapar(login)}</strong>`;
  const html = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>${escapar(assunto)}</title>
</head>
<body style="margin:0;padding:0;background:${COR.fundo};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapar(preview)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${COR.fundo};">
  <tr>
    <td align="center" style="padding:32px 16px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;background:${COR.cartao};border:1px solid ${COR.borda};border-radius:12px;overflow:hidden;">
        <tr><td style="height:6px;background:${COR.ouro};font-size:0;line-height:0;">&nbsp;</td></tr>
        <tr>
          <td style="padding:28px 32px 0 32px;font-family:${FONTE};">
            <div style="font-size:18px;font-weight:700;color:${COR.texto};letter-spacing:-0.2px;">SGM Core</div>
            <div style="font-size:13px;color:${COR.secundario};margin-top:2px;">Segue-me · Diocese de Crato</div>
          </td>
        </tr>
        <tr>
          <td style="padding:28px 32px 0 32px;font-family:${FONTE};">
            <h1 style="margin:0;font-size:22px;line-height:1.3;font-weight:700;color:${COR.texto};">${titulo}</h1>
            <p style="margin:12px 0 0 0;font-size:15px;line-height:1.6;color:${COR.secundario};">${pedido(conta)}</p>
          </td>
        </tr>
        <tr>
          <td align="center" style="padding:28px 32px 0 32px;">
            <table role="presentation" cellpadding="0" cellspacing="0" border="0">
              <tr>
                <td align="center" style="border-radius:8px;background:${COR.botao};">
                  <a href="${link}" target="_blank" style="display:inline-block;padding:14px 28px;font-family:${FONTE};font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:8px;">${acao}</a>
                </td>
              </tr>
            </table>
          </td>
        </tr>
        <tr>
          <td style="padding:24px 32px 0 32px;font-family:${FONTE};">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${COR.aviso};border:1px solid ${COR.borda};border-radius:8px;">
              <tr>
                <td style="padding:12px 16px;font-size:13px;line-height:1.5;color:${COR.secundario};">⏱&nbsp; ${validade}</td>
              </tr>
            </table>
          </td>
        </tr>
        <tr>
          <td style="padding:20px 32px 0 32px;font-family:${FONTE};font-size:13px;line-height:1.5;color:${COR.secundario};">
            O botão não funciona? Copie e cole este endereço no navegador:<br>
            <a href="${link}" target="_blank" style="color:${COR.texto};word-break:break-all;">${link}</a>
          </td>
        </tr>
        <tr>
          <td style="padding:28px 32px 28px 32px;font-family:${FONTE};">
            <div style="border-top:1px solid ${COR.borda};padding-top:16px;font-size:12px;line-height:1.5;color:${COR.secundario};">
              ${ignorar}<br>E-mail automático — não responda.
            </div>
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>
</body>
</html>`;

  return { assunto, texto, html };
}
