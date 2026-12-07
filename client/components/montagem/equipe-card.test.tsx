import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { VagaMontagem } from '@/lib/types';
import { EquipeCard } from './equipe-card';

const VAGAS = [
  {
    id: 'v1',
    equipeId: 'eq-1',
    equipe: { id: 'eq-1', nome: 'Eq. de Canto', slug: 'canto', ordem: 5, ehCirculos: false },
    cargo: { id: 'c1', nome: 'Componentes', ordem: 1 },
    quantidadeCasais: 0,
    quantidadeRapazes: 2,
    quantidadeMocas: 2,
  },
] as unknown as VagaMontagem[];

describe('EquipeCard', () => {
  it('mostra o ícone com a contagem e o title quando há observações do Conselho', () => {
    render(<EquipeCard vagas={VAGAS} alocacoes={[]} totalObservacoes={2} />);
    const indicador = screen.getByTitle('2 observações do Conselho');
    expect(indicador).toHaveTextContent('2');
  });

  it('no singular quando é uma só', () => {
    render(<EquipeCard vagas={VAGAS} alocacoes={[]} totalObservacoes={1} />);
    expect(screen.getByTitle('1 observação do Conselho')).toBeInTheDocument();
  });

  it('sem observações não mostra o ícone', () => {
    render(<EquipeCard vagas={VAGAS} alocacoes={[]} />);
    expect(screen.queryByTitle(/observaç/)).not.toBeInTheDocument();
  });
});
