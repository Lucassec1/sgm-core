import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { MetaLista } from '@/components/page-header';
import type { EncontroAndamento } from '@/lib/api/conselho';
import { diasAteEncontro, ultimaMovimentacao } from '@/lib/datas';
import { romano } from '@/lib/utils';

// Um encontro em andamento na Visão geral do Conselho: só o andamento, sem destaque de alerta.
export function CardEncontroAndamento({ encontro }: { encontro: EncontroAndamento }) {
  const percentual =
    encontro.totalVagas > 0 ? Math.round((encontro.aceitas / encontro.totalVagas) * 100) : 0;
  const pendentes = encontro.ocupadas - encontro.aceitas;

  return (
    <Card>
      <CardContent className="space-y-4 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 space-y-0.5">
            <h2 className="truncate text-base font-bold">{encontro.paroquia.nome}</h2>
            <p className="text-sm text-muted-foreground">
              {romano(encontro.numeroEncontro)} Encontro ·{' '}
              {new Date(encontro.data).toLocaleDateString('pt-BR')} ·{' '}
              {diasAteEncontro(encontro.data)}
            </p>
          </div>
          <Button size="sm" variant="outline" asChild>
            <Link href={`/conselho/montagem/${encontro.id}`}>Abrir montagem</Link>
          </Button>
        </div>

        <div className="space-y-1.5">
          <Progress value={percentual} aria-label="Vagas aceitas" />
          <p className="text-sm tabular-nums">
            <span className="font-bold">
              {encontro.aceitas} de {encontro.totalVagas} aceitos
            </span>
          </p>
          {pendentes > 0 && (
            <p className="text-xs tabular-nums text-muted-foreground">
              +{pendentes} convidados ou em rascunho
            </p>
          )}
        </div>

        <div className="text-xs text-muted-foreground">
          <MetaLista
            itens={[
              encontro.circulosFechados ? 'Círculos fechados' : 'Círculos em aberto',
              ultimaMovimentacao(encontro.ultimaMovimentacao),
              encontro.observacoes > 0 &&
                (encontro.observacoes === 1
                  ? '1 observação do Conselho'
                  : `${encontro.observacoes} observações do Conselho`),
            ]}
          />
        </div>
      </CardContent>
    </Card>
  );
}
