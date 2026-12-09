import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { MetaLista } from '@/components/page-header';
import { diasAteEncontro } from '@/lib/datas';
import { resumoEquipe } from '@/lib/montagem';
import type { Alocacao, VagaMontagem } from '@/lib/types';

type VagaComAlocacoes = VagaMontagem & { alocacoes: Alocacao[] };

// Resumo no topo da montagem do Conselho — mesmas contas do quadro da paróquia (`resumoEquipe`).
export function ResumoMontagemConselho({
  vagas,
  data,
}: {
  vagas: VagaComAlocacoes[];
  data: string;
}) {
  const alocacoes = vagas.flatMap((v) => v.alocacoes);
  const geral = resumoEquipe(vagas, alocacoes);
  const circulos = vagas.filter((v) => v.equipe.ehCirculos);
  const circulosFechados = resumoEquipe(
    circulos,
    circulos.flatMap((v) => v.alocacoes),
  ).fechada;
  const conta = (...status: string[]) => alocacoes.filter((a) => status.includes(a.status)).length;
  const percentual =
    geral.totalVagas > 0 ? Math.round((geral.aceitas / geral.totalVagas) * 100) : 0;

  return (
    <Card>
      <CardContent className="space-y-3 p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="text-sm font-bold tabular-nums">
            {geral.aceitas} de {geral.totalVagas} aceitos
          </p>
          <span className="text-sm text-muted-foreground">{diasAteEncontro(data)}</span>
        </div>
        <Progress value={percentual} aria-label="Vagas aceitas" />
        <div className="text-xs text-muted-foreground">
          <MetaLista
            itens={[
              `Rascunho ${conta('RASCUNHO')} · Convidado ${conta('CONVIDADO')} · Aceito ${conta('ACEITO')} · Recusou/desistiu ${conta('RECUSADO', 'DESISTIU')}`,
              circulosFechados ? 'Círculos fechados' : 'Círculos em aberto',
            ]}
          />
        </div>
      </CardContent>
    </Card>
  );
}
