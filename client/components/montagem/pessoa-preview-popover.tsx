'use client';

import Link from 'next/link';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { CirculoBadge } from '@/components/fichas/circulo-badge';
import { useHistoricoEquipes, useServicosExternos } from '@/lib/hooks/use-fichas';
import { useHistoricoEquipesCasal } from '@/lib/hooks/use-fichas-casais';
import { encontroLabel, fotoSrc, iniciais } from '@/lib/utils';
import type { Ficha, FichaCasal, HistoricoEquipeItem, ServicoExternoItem } from '@/lib/types';

export interface ResumoHistorico {
  vezesServidas: number;
  porEquipe: { nome: string; vezes: number }[];
  podeCoordenar: string[];
  podePalestrar: boolean;
}

// Só conta encontros já finalizados com convite aceito — mesmo critério da R2
// (AlocacoesService: status ACEITO, fora da montagem atual), sem contar a montagem em andamento.
// A avaliação (pode coordenar/palestrar) é dada por alocação depois do encontro; "pode coordenar"
// vale pra equipe daquela alocação, por isso vira a lista de equipes. Serviço em outra paróquia
// (jovem) também conta, como na R2 do server.
export function resumirHistorico(
  itens: HistoricoEquipeItem[],
  externos: ServicoExternoItem[] = [],
): ResumoHistorico {
  const servidos = itens.filter(
    (i) => i.status === 'ACEITO' && i.vagaMontagem.montagem.status === 'FINALIZADA',
  );
  const contagem = new Map<string, number>();
  for (const nome of [
    ...servidos.map((i) => i.vagaMontagem.equipe.nome),
    ...externos.map((e) => e.equipe.nome),
  ]) {
    contagem.set(nome, (contagem.get(nome) ?? 0) + 1);
  }
  return {
    vezesServidas: servidos.length + externos.length,
    porEquipe: [...contagem]
      .map(([nome, vezes]) => ({ nome, vezes }))
      .sort((a, b) => b.vezes - a.vezes || a.nome.localeCompare(b.nome)),
    podeCoordenar: [
      ...new Set(servidos.filter((i) => i.podeCoordenar).map((i) => i.vagaMontagem.equipe.nome)),
    ],
    podePalestrar: servidos.some((i) => i.podePalestrar),
  };
}

function HistoricoResumo({
  itens,
  externos,
}: {
  itens: HistoricoEquipeItem[] | undefined;
  externos?: ServicoExternoItem[];
}) {
  if (!itens) return <p className="text-xs text-muted-foreground">Carregando histórico…</p>;

  const resumo = resumirHistorico(itens, externos);
  if (resumo.vezesServidas === 0) {
    return <p className="text-xs text-muted-foreground">Ainda não serviu em nenhum encontro.</p>;
  }

  return (
    <div className="space-y-1.5 text-xs">
      <p>
        <span className="font-medium">
          Serviu {resumo.vezesServidas} {resumo.vezesServidas === 1 ? 'vez' : 'vezes'}
        </span>
        <span className="text-muted-foreground">
          {' · '}
          {resumo.porEquipe.map((e) => `${e.nome} ${e.vezes}x`).join(', ')}
        </span>
      </p>
      {(resumo.podeCoordenar.length > 0 || resumo.podePalestrar) && (
        <div className="flex flex-wrap gap-1">
          {resumo.podeCoordenar.length > 0 && (
            <Badge variant="sucesso" className="font-medium">
              Pode coordenar: {resumo.podeCoordenar.join(', ')}
            </Badge>
          )}
          {resumo.podePalestrar && (
            <Badge variant="sucesso" className="font-medium">
              Pode palestrar
            </Badge>
          )}
        </div>
      )}
    </div>
  );
}

// Montados só dentro do PopoverContent (que só existe aberto) — o histórico é buscado ao abrir,
// não pra cada nome da lista.
function HistoricoFicha({ fichaId }: { fichaId: string }) {
  const { data } = useHistoricoEquipes(fichaId);
  const { data: externos } = useServicosExternos(fichaId);
  return <HistoricoResumo itens={externos ? data : undefined} externos={externos} />;
}

function HistoricoCasal({ fichaCasalId }: { fichaCasalId: string }) {
  const { data } = useHistoricoEquipesCasal(fichaCasalId);
  return <HistoricoResumo itens={data} />;
}

// Popover de pré-visualização (docs/ux-e-fluxos.md, seção 3) — evita abrir a ficha completa
// toda hora durante a montagem: foto, telefone, círculo/encontro, quantas vezes serviu e o
// resumo da avaliação (reaproveita o endpoint de histórico de equipes da Ficha, já isolado por
// paróquia — R7).
export function PessoaPreviewPopover({
  ficha,
  fichaCasal,
  children,
}: {
  ficha?: Ficha | null;
  fichaCasal?: FichaCasal | null;
  children: React.ReactNode;
}) {
  if (!ficha && !fichaCasal) return <>{children}</>;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="block w-full truncate text-left hover:underline underline-offset-2"
        >
          {children}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-72" align="start">
        {ficha && (
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <Avatar>
                <AvatarImage src={fotoSrc(ficha.fotoUrl)} alt={ficha.nomeCompleto} />
                <AvatarFallback>{iniciais(ficha.nomeCompleto)}</AvatarFallback>
              </Avatar>
              <div>
                <p className="text-sm font-medium leading-tight">{ficha.nomeCompleto}</p>
                <p className="text-xs text-muted-foreground">{ficha.telefone}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <CirculoBadge cor={ficha.corCirculo} />
              <span>{encontroLabel(ficha.numeroEncontro)}</span>
            </div>
            <HistoricoFicha fichaId={ficha.id} />
            <Link href={`/fichas/${ficha.id}`} className="text-xs text-primary hover:underline">
              Ver ficha completa
            </Link>
          </div>
        )}
        {fichaCasal && (
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <Avatar>
                <AvatarImage src={fotoSrc(fichaCasal.fotoUrl)} alt={fichaCasal.nomeEle} />
                <AvatarFallback>{iniciais(fichaCasal.nomeEle, fichaCasal.nomeEla)}</AvatarFallback>
              </Avatar>
              <div>
                <p className="text-sm font-medium leading-tight">
                  {fichaCasal.nomeEle} e {fichaCasal.nomeEla}
                </p>
                <p className="text-xs text-muted-foreground">
                  {fichaCasal.telefoneEle} · {fichaCasal.telefoneEla}
                </p>
              </div>
            </div>
            <HistoricoCasal fichaCasalId={fichaCasal.id} />
            <Link
              href={`/fichas/casais/${fichaCasal.id}`}
              className="text-xs text-primary hover:underline"
            >
              Ver ficha completa
            </Link>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
