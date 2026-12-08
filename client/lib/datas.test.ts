import { describe, expect, it } from 'vitest';
import { diasAteEncontro, formatarDataEncontro, ultimaMovimentacao } from './datas';

const HOJE = new Date('2026-12-08T15:00:00');

describe('diasAteEncontro', () => {
  it('faltam N dias', () => {
    expect(diasAteEncontro('2027-02-20T12:00:00.000Z', HOJE)).toBe('faltam 74 dias');
  });
  it('falta 1 dia', () => {
    expect(diasAteEncontro('2026-12-09T12:00:00.000Z', HOJE)).toBe('falta 1 dia');
  });
  it('é hoje', () => {
    expect(diasAteEncontro('2026-12-08T12:00:00.000Z', HOJE)).toBe('é hoje');
  });
  it('passou há 1 dia', () => {
    expect(diasAteEncontro('2026-12-07T12:00:00.000Z', HOJE)).toBe('passou há 1 dia');
  });
  it('passou há N dias', () => {
    expect(diasAteEncontro('2026-12-01T12:00:00.000Z', HOJE)).toBe('passou há 7 dias');
  });
});

describe('ultimaMovimentacao', () => {
  it('sem log', () => {
    expect(ultimaMovimentacao(null, HOJE)).toBe('Sem movimentação');
  });
  it('hoje', () => {
    expect(ultimaMovimentacao('2026-12-08T09:00:00', HOJE)).toBe('última movimentação hoje');
  });
  it('há 1 dia', () => {
    expect(ultimaMovimentacao('2026-12-07T20:00:00', HOJE)).toBe('última movimentação há 1 dia');
  });
  it('há N dias', () => {
    expect(ultimaMovimentacao('2026-12-01T20:00:00', HOJE)).toBe('última movimentação há 7 dias');
  });
});

// Montagem.data é gravada como data de calendário à meia-noite UTC (new Date('2027-02-20')).
// No Ceará (UTC-3) isso é 21h do dia anterior — a data e a contagem não podem escorregar.
describe('data do encontro gravada à meia-noite UTC', () => {
  it('formatarDataEncontro mostra o dia gravado, em qualquer fuso', () => {
    expect(formatarDataEncontro('2027-02-20T00:00:00.000Z')).toBe('20/02/2027');
  });

  it('diasAteEncontro diz "é hoje" no dia do encontro', () => {
    expect(diasAteEncontro('2027-02-20T00:00:00.000Z', new Date('2027-02-20T10:00:00'))).toBe(
      'é hoje',
    );
  });
});
