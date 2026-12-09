import { test, expect } from '@playwright/test';
import { SERVER_PORT } from '../playwright.config';
import { CONSELHO_NOME, login } from './support/login';

const API = `http://localhost:${SERVER_PORT}`;

// Ciclo Conselho -> paróquia (R8) e os atalhos do Dashboard, ponta a ponta com as três contas do
// seed E2E. A montagem é criada pela API (o formulário já é coberto em montagem.spec.ts), numa
// paróquia própria pra não depender da ordem dos specs.
test.describe('Conselho e paróquia', () => {
  test('dashboard mostra o encontro, Conselho comenta (geral e por equipe), paróquia lê e outra paróquia não vê', async ({
    page,
    browser,
  }) => {
    await login(page, 'paroquia2');
    const resposta = await page.request.post(`${API}/montagens`, {
      data: { data: '2027-08-01', numeroJovensVivenciando: 45 },
    });
    expect(resposta.ok()).toBeTruthy();
    const { id } = await resposta.json();

    // Início: painel do encontro em andamento (#70)
    await page.goto('/');
    await expect(page.getByRole('heading', { name: '1º Encontro' })).toBeVisible();
    await expect(page.getByText('Em andamento').first()).toBeVisible();

    // Sem observação, o card não aparece na montagem (#69)
    await page.goto(`/montagem/${id}`);
    await expect(page.getByRole('heading', { name: '1º Encontro' })).toBeVisible();
    await expect(page.getByText('Observações do Conselho')).toHaveCount(0);

    // Conselho deixa uma observação, com o nome vindo da conta (R8)
    const contextoConselho = await browser.newContext();
    const conselho = await contextoConselho.newPage();
    await login(conselho, 'conselho');
    // Cai na Visão geral, com o encontro da paroquia2 em andamento; abre pelo card
    await expect(conselho.getByRole('heading', { name: 'Visão geral' })).toBeVisible();
    await expect(conselho.getByText('Paróquia E2E 2').first()).toBeVisible();
    await conselho.locator(`a[href="/conselho/montagem/${id}"]`).click();
    await expect(conselho.getByRole('heading', { name: 'I Encontro' })).toBeVisible();
    const texto = 'Rever a coordenação da Cozinha';
    await conselho.getByPlaceholder(/Deixar uma observação/).fill(texto);
    await conselho.getByRole('button', { name: 'Enviar observação' }).click();
    await expect(conselho.getByText('Observação registrada.')).toBeVisible();

    // A paróquia dona da montagem lê a observação
    await page.reload();
    await expect(page.getByText('Observações do Conselho')).toBeVisible();
    await expect(page.getByText(texto)).toBeVisible();
    await expect(page.getByText(CONSELHO_NOME, { exact: true })).toBeVisible();

    // Conselho anota numa equipe; a paróquia vê a contagem no card, o texto no drawer e a
    // etiqueta da equipe no card geral. Mesmo teste (sem login novo): o login tem limite de
    // tentativas por minuto e a suíte inteira roda dentro dele.
    const textoEquipe = 'Canto precisa de mais vozes';
    const botaoAnotacao = conselho.getByRole('button', {
      name: 'Observações da equipe Equipe do Canto',
    });
    await botaoAnotacao.click();
    await conselho.getByPlaceholder('Nova observação sobre esta equipe…').fill(textoEquipe);
    await conselho.getByRole('button', { name: 'Enviar observação' }).click();
    await expect(conselho.getByText('Observação registrada.').first()).toBeVisible();
    await conselho.keyboard.press('Escape');

    await page.reload();
    await expect(page.getByTitle('1 observação do Conselho')).toBeVisible();
    await expect(page.getByTestId('etiqueta-equipe')).toHaveText('Equipe do Canto');
    await page.getByRole('button', { name: /^Equipe do Canto:/ }).click();
    await expect(page.getByRole('dialog').getByText(textoEquipe)).toBeVisible();

    // Conselho apaga a própria observação da equipe
    await botaoAnotacao.click();
    await conselho.getByRole('dialog').getByRole('button', { name: 'Apagar' }).click();
    await conselho.getByRole('button', { name: 'Sim' }).click();
    await expect(conselho.getByText('Observação apagada.')).toBeVisible();
    await conselho.keyboard.press('Escape');

    // Aba Quadrantes do Conselho: só leitura, ainda vazia
    await conselho.getByRole('tab', { name: 'Quadrantes' }).click();
    await expect(
      conselho.getByText('A paróquia ainda não anexou quadrantes a este encontro.'),
    ).toBeVisible();
    // A trilha volta pra página da paróquia, com o encontro listado
    await conselho
      .getByRole('navigation', { name: 'Caminho' })
      .getByRole('link', { name: 'Paróquia E2E 2' })
      .click();
    await expect(conselho.getByRole('heading', { name: 'Paróquia E2E 2' })).toBeVisible();
    await expect(conselho.locator(`a[href="/conselho/montagem/${id}"]`)).toBeVisible();
    await contextoConselho.close();

    await page.reload();
    await expect(page.getByText(textoEquipe)).toHaveCount(0);
    await expect(page.getByTitle(/observaç/)).toHaveCount(0);

    // Outra paróquia não enxerga nem que a montagem existe (R7)
    const contextoOutra = await browser.newContext();
    const outra = await contextoOutra.newPage();
    await login(outra, 'paroquia');
    const negada = await outra.request.get(`${API}/montagens/${id}/observacoes`);
    expect(negada.status()).toBe(404);
    await contextoOutra.close();
  });

  test('Conselho cadastra paróquia só com o e-mail e o primeiro acesso manda o link de criar senha', async ({
    page,
    browser,
  }) => {
    // nome/e-mail únicos por execução — o banco E2E é reaproveitado entre rodadas locais
    const sufixo = Date.now();
    const nome = `Paróquia Primeiro Acesso ${sufixo}`;
    const email = `paroquia-${sufixo}@e2e.test`;
    await login(page, 'conselho');
    await page.goto('/conselho/paroquias');
    await page.getByRole('button', { name: 'Nova paróquia' }).click();
    await page.getByLabel('Nome').fill(nome);
    await page.getByLabel('E-mail da paróquia').fill(email);
    await page.getByRole('button', { name: 'Cadastrar' }).click();

    const linha = page.getByRole('group', { name: nome });
    await expect(linha.getByText('Aguardando primeiro acesso')).toBeVisible();
    // O e-mail e as ações de conta ficam no bloco Acesso da página da paróquia
    await linha.getByRole('link', { name: nome }).click();
    await expect(page.getByText(email)).toBeVisible();

    // A paróquia entra só com o e-mail: sem senha ainda, o sistema avisa que mandou o link
    const contexto = await browser.newContext();
    const paroquia = await contexto.newPage();
    await paroquia.goto('/login');
    await paroquia.getByLabel('E-mail').fill(email);
    await paroquia.getByRole('button', { name: 'Entrar' }).click();
    await expect(paroquia.getByRole('status')).toContainText('Primeiro acesso.');
    await expect(paroquia).toHaveURL(/\/login$/);
    await contexto.close();
  });
});
