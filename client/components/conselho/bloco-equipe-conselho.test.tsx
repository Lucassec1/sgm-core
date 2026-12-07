import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Alocacao, StatusConvite, VagaMontagem } from '@/lib/types';
import { BlocoEquipeConselho } from './bloco-equipe-conselho';

const EQUIPE = { id: 'eq-1', nome: 'Eq. de Canto', slug: 'canto', ordem: 5, ehCirculos: false };

function vaga(
  id: string,
  cargo: string,
  ordem: number,
  qtd: { casais?: number; rapazes?: number; mocas?: number },
  alocacoes: Alocacao[],
) {
  return {
    id,
    montagemId: 'm1',
    equipeId: EQUIPE.id,
    equipe: EQUIPE,
    cargoId: `c-${id}`,
    cargo: { id: `c-${id}`, nome: cargo, ordem },
    quantidadeCasais: qtd.casais ?? 0,
    quantidadeRapazes: qtd.rapazes ?? 0,
    quantidadeMocas: qtd.mocas ?? 0,
    alocacoes,
  } as unknown as VagaMontagem & { alocacoes: Alocacao[] };
}

function jovem(id: string, nome: string, status: StatusConvite) {
  return { id, tipoPessoa: 'JOVEM', ficha: { nomeCompleto: nome }, status } as unknown as Alocacao;
}

function casal(id: string, ele: string, ela: string, status: StatusConvite) {
  return {
    id,
    tipoPessoa: 'CASAL',
    fichaCasal: { nomeEle: ele, nomeEla: ela },
    status,
  } as unknown as Alocacao;
}

describe('BlocoEquipeConselho', () => {
  it('mostra uma pessoa por linha com o status de cada uma', () => {
    render(
      <BlocoEquipeConselho
        vagas={[
          vaga('v1', 'Componentes', 2, { rapazes: 2 }, [
            jovem('a1', 'Pedro Alves', 'RASCUNHO'),
            jovem('a2', 'Davi Rocha', 'ACEITO'),
          ]),
        ]}
        totalObservacoes={0}
        onAbrirObservacoes={() => {}}
      />,
    );
    const linhas = screen.getAllByRole('listitem');
    expect(within(linhas[0]).getByText('Pedro Alves')).toBeInTheDocument();
    expect(within(linhas[0]).getByText('Rascunho')).toBeInTheDocument();
    expect(within(linhas[1]).getByText('Davi Rocha')).toBeInTheDocument();
    expect(within(linhas[1]).getByText('✓ Aceito')).toBeInTheDocument();
  });

  it('inativos vão pro fim do cargo, esmaecidos, e não contam no preenchimento', () => {
    render(
      <BlocoEquipeConselho
        vagas={[
          vaga('v1', 'Componentes', 2, { casais: 1, rapazes: 2 }, [
            jovem('a1', 'Recusou Primeiro', 'RECUSADO'),
            jovem('a2', 'Aceitou', 'ACEITO'),
            casal('a3', 'João', 'Ana', 'RASCUNHO'),
          ]),
        ]}
        totalObservacoes={0}
        onAbrirObservacoes={() => {}}
      />,
    );
    expect(screen.getByText('2/3')).toBeInTheDocument();
    const linhas = screen.getAllByRole('listitem');
    const ultima = linhas[linhas.length - 1];
    expect(within(ultima).getByText('Recusou Primeiro')).toBeInTheDocument();
    expect(ultima).toHaveClass('opacity-60');
  });

  it('avisa quantas vagas faltam confirmar, no singular e no plural', () => {
    const { rerender } = render(
      <BlocoEquipeConselho
        vagas={[vaga('v1', 'Componentes', 2, { rapazes: 2 }, [jovem('a1', 'X', 'ACEITO')])]}
        totalObservacoes={0}
        onAbrirObservacoes={() => {}}
      />,
    );
    expect(screen.getByText('1 vaga a confirmar')).toBeInTheDocument();
    rerender(
      <BlocoEquipeConselho
        vagas={[vaga('v1', 'Componentes', 2, { rapazes: 2 }, [])]}
        totalObservacoes={0}
        onAbrirObservacoes={() => {}}
      />,
    );
    expect(screen.getByText('2 vagas a confirmar')).toBeInTheDocument();
  });

  it('cargos na ordem do catálogo, com subtítulo', () => {
    render(
      <BlocoEquipeConselho
        vagas={[
          vaga('v2', 'Componentes', 2, { rapazes: 1 }, []),
          vaga('v1', 'Coordenação', 1, { rapazes: 1 }, []),
        ]}
        totalObservacoes={0}
        onAbrirObservacoes={() => {}}
      />,
    );
    const titulos = screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent);
    expect(titulos).toEqual(['Coordenação', 'Componentes']);
  });

  it('botão de anotação tem aria-label da equipe, mostra a contagem e abre as observações', () => {
    const abrir = vi.fn();
    render(
      <BlocoEquipeConselho
        vagas={[vaga('v1', 'Componentes', 2, { rapazes: 1 }, [])]}
        totalObservacoes={3}
        onAbrirObservacoes={abrir}
      />,
    );
    const botao = screen.getByRole('button', { name: 'Observações da equipe Eq. de Canto' });
    expect(botao).toHaveTextContent('3');
    fireEvent.click(botao);
    expect(abrir).toHaveBeenCalled();
  });
});
