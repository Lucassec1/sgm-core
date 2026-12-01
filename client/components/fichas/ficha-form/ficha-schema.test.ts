import { describe, expect, it } from 'vitest';
import { fichaSchema } from './ficha-schema';

// Número do encontro e cor do círculo opcionais enquanto o pessoal valida os campos da ficha
// (design de 30/11/2026). Sexo e nascimento continuam obrigatórios.
const base = {
  nomeCompleto: 'João da Silva Teste',
  sexo: 'RAPAZ',
  dataNascimento: '2000-02-16',
  telefone: '(88) 9 0000-0000',
};

describe('fichaSchema', () => {
  it('aceita ficha sem número do encontro e sem cor, mandando null pro server', () => {
    const r = fichaSchema.safeParse({ ...base, numeroEncontro: '' });
    expect(r.success).toBe(true);
    expect(r.data).toMatchObject({ numeroEncontro: null, corCirculo: null });
  });

  it('converte o número do encontro digitado', () => {
    const r = fichaSchema.safeParse({ ...base, numeroEncontro: '6', corCirculo: 'AZUL' });
    expect(r.data).toMatchObject({ numeroEncontro: 6, corCirculo: 'AZUL' });
  });

  it('recusa número do encontro menor que 1', () => {
    const r = fichaSchema.safeParse({ ...base, numeroEncontro: '0' });
    expect(r.success).toBe(false);
  });

  it('continua exigindo o sexo', () => {
    expect(fichaSchema.safeParse({ ...base, sexo: undefined }).success).toBe(false);
  });

  it('paróquia onde vivenciou: vazio vai como null, preenchido vai sem espaços nas pontas', () => {
    expect(fichaSchema.safeParse({ ...base, paroquiaVivencia: '' }).data).toMatchObject({
      paroquiaVivencia: null,
    });
    expect(fichaSchema.safeParse({ ...base, paroquiaVivencia: ' PSCJ ' }).data).toMatchObject({
      paroquiaVivencia: 'PSCJ',
    });
  });
});
