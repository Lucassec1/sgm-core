'use client';

import { toast } from 'sonner';
import { useApagarObservacao } from '@/lib/hooks/use-conselho';
import type { ObservacaoConselho } from '@/lib/types';
import { ObservacaoItem } from './observacao-item';

// Lista de observações com "Apagar" nas de quem está logado (`minha`).
export function ListaObservacoes({
  montagemId,
  observacoes,
  vazio,
}: {
  montagemId: string;
  observacoes: ObservacaoConselho[];
  vazio: string;
}) {
  const apagar = useApagarObservacao(montagemId);

  if (observacoes.length === 0) return <p className="text-sm text-muted-foreground">{vazio}</p>;

  return (
    <div className="space-y-4">
      {observacoes.map((observacao) => (
        <ObservacaoItem
          key={observacao.id}
          observacao={observacao}
          apagando={apagar.isPending}
          onApagar={
            observacao.minha
              ? () =>
                  apagar.mutate(observacao.id, {
                    onSuccess: () => toast.success('Observação apagada.'),
                    onError: (err) =>
                      toast.error(err instanceof Error ? err.message : 'Não foi possível apagar.'),
                  })
              : undefined
          }
        />
      ))}
    </div>
  );
}
