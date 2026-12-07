import { StickyNote } from 'lucide-react';
import { EquipeIcon } from '@/components/equipes/equipe-icon';
import { AlocacaoStatusBadge } from '@/components/montagem/alocacao-status-badge';
import { Button } from '@/components/ui/button';
import { jovensDaVaga, nomeAlocacao } from '@/lib/montagem';
import type { Alocacao, StatusConvite, VagaMontagem } from '@/lib/types';
import { cn } from '@/lib/utils';

const INATIVOS: StatusConvite[] = ['RECUSADO', 'DESISTIU', 'SUBSTITUIDO'];

type VagaComAlocacoes = VagaMontagem & { alocacoes: Alocacao[] };

// Uma equipe na visão do Conselho (R8, só leitura): cada cargo com as pessoas uma por linha e o
// status à direita. Quem recusou, desistiu ou foi substituído fica no fim, esmaecido, e não conta
// no preenchimento.
export function BlocoEquipeConselho({
  vagas,
  totalObservacoes,
  onAbrirObservacoes,
}: {
  vagas: VagaComAlocacoes[];
  totalObservacoes: number;
  onAbrirObservacoes: () => void;
}) {
  const { equipe } = vagas[0];
  const cargos = [...vagas].sort((a, b) => a.cargo.ordem - b.cargo.ordem);
  const total = vagas.reduce((soma, v) => soma + v.quantidadeCasais + jovensDaVaga(v), 0);
  const ocupadas = vagas.reduce(
    (soma, v) => soma + v.alocacoes.filter((a) => !INATIVOS.includes(a.status)).length,
    0,
  );
  const faltam = Math.max(total - ocupadas, 0);

  return (
    <div className="rounded-lg border p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="flex min-w-0 items-center gap-2 text-sm font-semibold">
          <EquipeIcon slug={equipe.slug} nome={equipe.nome} size={20} />
          <span className="truncate">{equipe.nome}</span>
        </h2>
        <div className="flex shrink-0 items-center gap-1">
          <span className="text-xs tabular-nums text-muted-foreground">
            {ocupadas}/{total}
          </span>
          <Button
            variant="ghost"
            size="sm"
            className="h-8 gap-1 px-2"
            aria-label={`Observações da equipe ${equipe.nome}`}
            onClick={onAbrirObservacoes}
          >
            <StickyNote className="h-4 w-4" aria-hidden />
            {totalObservacoes > 0 && (
              <span className="text-xs tabular-nums">{totalObservacoes}</span>
            )}
          </Button>
        </div>
      </div>

      <div className="space-y-3">
        {cargos.map((vaga) => {
          const ativas = vaga.alocacoes.filter((a) => !INATIVOS.includes(a.status));
          const inativas = vaga.alocacoes.filter((a) => INATIVOS.includes(a.status));
          return (
            <div key={vaga.id}>
              <h3 className="mb-1 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
                {vaga.cargo.nome}
              </h3>
              {vaga.alocacoes.length > 0 && (
                <ul className="space-y-1">
                  {[...ativas, ...inativas].map((alocacao) => (
                    <li
                      key={alocacao.id}
                      className={cn(
                        'flex items-center justify-between gap-2 text-sm',
                        INATIVOS.includes(alocacao.status) && 'opacity-60',
                      )}
                    >
                      <span className="min-w-0 truncate">{nomeAlocacao(alocacao)}</span>
                      <AlocacaoStatusBadge status={alocacao.status} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
        {faltam > 0 && (
          <p className="text-xs italic text-muted-foreground">
            {faltam === 1 ? '1 vaga a confirmar' : `${faltam} vagas a confirmar`}
          </p>
        )}
      </div>
    </div>
  );
}
