import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateFichaDto } from './create-ficha.dto';
import { UpdateFichaDto } from './update-ficha.dto';

// Número do encontro e cor do círculo ficam opcionais enquanto o pessoal valida quais campos a
// ficha mantém (design de 30/11/2026). Sexo e nascimento continuam obrigatórios.
const base = {
  nomeCompleto: 'Fulano de Tal',
  sexo: 'RAPAZ',
  dataNascimento: '2000-02-16',
  telefone: '(88) 9 0000-0000',
};

async function erros(cls: typeof CreateFichaDto | typeof UpdateFichaDto, dados: object) {
  const resultado = await validate(plainToInstance(cls, dados));
  return resultado.map((e) => e.property);
}

describe('CreateFichaDto', () => {
  it('aceita ficha sem número do encontro e sem cor do círculo', async () => {
    expect(await erros(CreateFichaDto, base)).toEqual([]);
  });

  it('aceita null nos dois campos (limpar no update)', async () => {
    expect(await erros(UpdateFichaDto, { numeroEncontro: null, corCirculo: null })).toEqual([]);
  });

  it('continua validando os valores quando informados', async () => {
    expect(await erros(CreateFichaDto, { ...base, numeroEncontro: 0, corCirculo: 'ROXO' })).toEqual(
      ['numeroEncontro', 'corCirculo'],
    );
  });

  it('continua exigindo sexo e data de nascimento', async () => {
    const semObrigatorios = { ...base, sexo: undefined, dataNascimento: undefined };
    expect(await erros(CreateFichaDto, semObrigatorios)).toEqual(['sexo', 'dataNascimento']);
  });

  it('aceita a paróquia onde vivenciou (opcional, null limpa)', async () => {
    expect(await erros(CreateFichaDto, { ...base, paroquiaVivencia: 'PSCJ' })).toEqual([]);
    expect(await erros(UpdateFichaDto, { paroquiaVivencia: null })).toEqual([]);
    expect(await erros(CreateFichaDto, { ...base, paroquiaVivencia: 123 })).toEqual([
      'paroquiaVivencia',
    ]);
  });
});
