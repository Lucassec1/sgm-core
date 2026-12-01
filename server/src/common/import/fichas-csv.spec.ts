import { casarEquipe, montarFicha, parseCsv, parseEndereco, parseNascimento } from './fichas-csv';

// Parser da planilha de carga de fichas (design de 30/11/2026) — casos tirados da planilha real
// da Basílica (cadastro-sgm-core-simples.csv).
const CABECALHO = 'tipo,nome,email,endereco,nascimento,telefone,servico_xvii_pscj';
const LINHA =
  'Sementeira,João da Silva Teste,joao.teste@example.com,"Rua das Flores, 100 – Centro, Juazeiro do Norte - CE",16/02,(88) 9 0000-0000,Animação';

describe('parseCsv', () => {
  it('lê o cabeçalho e mantém inteiro o campo entre aspas com vírgula', () => {
    const [linha] = parseCsv(`${CABECALHO}\n${LINHA}\n`);
    expect(Object.keys(linha)).toHaveLength(7);
    expect(linha.endereco).toBe('Rua das Flores, 100 – Centro, Juazeiro do Norte - CE');
    expect(linha.servico_xvii_pscj).toBe('Animação');
  });

  it('aceita fim de linha CRLF e campo vazio no fim', () => {
    const linhas = parseCsv(`${CABECALHO}\r\n${LINHA.replace(/Animação$/, '')}\r\n`);
    expect(linhas).toHaveLength(1);
    expect(linhas[0].servico_xvii_pscj).toBe('');
  });
});

describe('parseEndereco', () => {
  it('separa rua, número, bairro, cidade e UF', () => {
    expect(parseEndereco('Rua das Flores, 100 – Centro, Juazeiro do Norte - CE')).toEqual({
      logradouro: 'Rua das Flores',
      numero: '100',
      bairro: 'Centro',
      cidade: 'Juazeiro do Norte',
      estado: 'CE',
      casou: true,
    });
  });

  it('aceita bairro com espaço', () => {
    expect(
      parseEndereco(
        'Rua Projetada, 63 – Monsenhor Murilo, Juazeiro do Norte - CE',
      ),
    ).toMatchObject({ bairro: 'Monsenhor Murilo', numero: '63' });
  });

  it('fora do padrão vai inteiro no logradouro', () => {
    expect(parseEndereco('Sítio Tal')).toEqual({ logradouro: 'Sítio Tal', casou: false });
  });
});

describe('parseNascimento', () => {
  it('monta a data com o ano provisório', () => {
    expect(parseNascimento('16/02', 2000).toISOString().slice(0, 10)).toBe('2000-02-16');
  });

  it('recusa dia/mês inválido', () => {
    expect(() => parseNascimento('31/02', 2000)).toThrow();
    expect(() => parseNascimento('16-02', 2000)).toThrow();
  });
});

describe('casarEquipe', () => {
  const equipes = [
    { id: 'e-animacao', nome: 'Equipe da Animação' },
    { id: 'e-faxina', nome: 'Equipe da Faxina' },
    { id: 'e-grafica', nome: 'Equipe da Gráfica' },
  ];

  it('casa o nome curto da planilha ignorando acento e caixa', () => {
    expect(casarEquipe('Animação', equipes)).toBe('e-animacao');
    expect(casarEquipe('faxina', equipes)).toBe('e-faxina');
    expect(casarEquipe('Grafica', equipes)).toBe('e-grafica');
  });

  it('equipe desconhecida não casa', () => {
    expect(casarEquipe('Xyz', equipes)).toBeUndefined();
  });
});

describe('montarFicha', () => {
  const opcoes = {
    sexo: 'RAPAZ' as const,
    anoProvisorio: 2000,
    dataImportacao: '30/11/2026',
    paroquiaServico: 'PSCJ',
  };

  it('monta a ficha com endereço separado, sem encontro nem cor, e anota a origem', () => {
    const [linha] = parseCsv(`${CABECALHO}\n${LINHA}`);
    const ficha = montarFicha(linha, opcoes);
    expect(ficha).toMatchObject({
      nomeCompleto: 'João da Silva Teste',
      sexo: 'RAPAZ',
      email: 'joao.teste@example.com',
      telefone: '(88) 9 0000-0000',
      logradouro: 'Rua das Flores',
      numero: '100',
      bairro: 'Centro',
      cidade: 'Juazeiro do Norte',
      estado: 'CE',
    });
    expect(ficha).not.toHaveProperty('numeroEncontro');
    expect(ficha).not.toHaveProperty('corCirculo');
    expect(ficha.observacoes).toBe(
      'Sementeira — vivenciou na PSCJ. Ano de nascimento provisório (importação 30/11/2026).',
    );
  });

  it('transferência anota só a origem', () => {
    const [linha] = parseCsv(`${CABECALHO}\n${LINHA.replace(/^Sementeira/, 'Transferência')}`);
    expect(montarFicha(linha, opcoes).observacoes).toMatch(/^Transferência\. Ano de nascimento/);
  });
});
