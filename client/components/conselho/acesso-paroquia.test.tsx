import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('./paroquia-conta', () => ({
  TrocarEmailParoquiaDialog: () => <button type="button">Trocar e-mail</button>,
  RedefinirAcessoButton: () => <button type="button">Redefinir acesso</button>,
}));

import type { ParoquiaComConta } from '@/lib/api/conselho';
import { AcessoParoquia } from './acesso-paroquia';

function paroquia(usuarios: ParoquiaComConta['usuarios']): ParoquiaComConta {
  return { id: 'p1', nome: 'São Carlo', usuarios };
}

describe('AcessoParoquia', () => {
  it('mostra e-mail, situação e os dois botões', () => {
    render(
      <AcessoParoquia
        paroquia={paroquia([
          { id: 'u1', login: 'sc@gmail.com', ativo: true, aguardandoPrimeiroAcesso: false },
        ])}
      />,
    );
    expect(screen.getByText('sc@gmail.com')).toBeInTheDocument();
    expect(screen.getByText('✓ Acesso ativo')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Trocar e-mail' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Redefinir acesso' })).toBeInTheDocument();
  });

  it('aguardando primeiro acesso não oferece Redefinir acesso', () => {
    render(
      <AcessoParoquia
        paroquia={paroquia([
          { id: 'u1', login: 'sc@gmail.com', ativo: true, aguardandoPrimeiroAcesso: true },
        ])}
      />,
    );
    expect(screen.getByText('Aguardando primeiro acesso')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Redefinir acesso' })).not.toBeInTheDocument();
  });

  it('avisa quando o login é antigo, sem e-mail', () => {
    render(
      <AcessoParoquia
        paroquia={paroquia([
          { id: 'u1', login: 'paroquia-x', ativo: true, aguardandoPrimeiroAcesso: false },
        ])}
      />,
    );
    expect(screen.getByText(/Login antigo, sem e-mail/)).toBeInTheDocument();
  });

  it('sem conta', () => {
    render(<AcessoParoquia paroquia={paroquia([])} />);
    expect(screen.getByText('Sem conta cadastrada.')).toBeInTheDocument();
  });
});
