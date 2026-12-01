import { templateLinkSenha } from './template-link-senha';

const LINK = 'https://sgm-core.vercel.app/redefinir-senha#token=abc123';

describe('templateLinkSenha', () => {
  it('primeiro acesso: assunto, título e botão de criar senha', () => {
    const email = templateLinkSenha({
      login: 'paroquia@gmail.com',
      link: LINK,
      primeiroAcesso: true,
    });
    expect(email.assunto).toBe('SGM Core — crie sua senha');
    expect(email.html).toContain('Crie sua senha');
    expect(email.html).toContain('Criar minha senha');
    expect(email.texto).toContain('foi cadastrada no SGM Core e ainda não tem senha');
  });

  it('redefinição: assunto, título e botão de senha nova', () => {
    const email = templateLinkSenha({
      login: 'paroquia@gmail.com',
      link: LINK,
      primeiroAcesso: false,
    });
    expect(email.assunto).toBe('SGM Core — redefinir senha');
    expect(email.html).toContain('Redefinir sua senha');
    expect(email.html).toContain('Criar uma senha nova');
  });

  it('o link aparece no botão, no texto alternativo do HTML e na versão em texto puro', () => {
    const email = templateLinkSenha({
      login: 'paroquia@gmail.com',
      link: LINK,
      primeiroAcesso: true,
    });
    expect(email.html.split(`href="${LINK}"`).length - 1).toBe(2);
    expect(email.html).toContain('O botão não funciona?');
    expect(email.texto).toContain(LINK);
    expect(email.texto).toContain('30 minutos');
  });

  it('escapa o login no HTML', () => {
    const email = templateLinkSenha({
      login: '<script>x</script>@gmail.com',
      link: LINK,
      primeiroAcesso: true,
    });
    expect(email.html).not.toContain('<script>');
    expect(email.html).toContain('&lt;script&gt;');
  });
});
