'use client';

import type { ObservacaoConselho } from '@/lib/types';
import { ListaObservacoes } from './lista-observacoes';
import { NovaObservacao } from './nova-observacao';

// Observações sobre a montagem inteira (R8 — o nome vem sempre da conta logada). As de equipe
// ficam no botão de anotação de cada equipe; aqui só um aviso de quantas existem.
export function ObservacoesMontagemPanel({
  montagemId,
  observacoes,
  isLoading,
}: {
  montagemId: string;
  observacoes: ObservacaoConselho[];
  isLoading: boolean;
}) {
  const gerais = observacoes.filter((o) => !o.equipeId);
  const deEquipes = observacoes.length - gerais.length;

  return (
    <div className="space-y-4 rounded-lg border p-4">
      <h2 className="text-sm font-semibold">Observações da montagem</h2>
      {isLoading ? (
        <p className="text-sm text-muted-foreground">Carregando…</p>
      ) : (
        <ListaObservacoes
          montagemId={montagemId}
          observacoes={gerais}
          vazio="Nenhuma observação registrada ainda."
        />
      )}
      {deEquipes > 0 && (
        <p className="text-xs text-muted-foreground">
          {deEquipes === 1
            ? 'Também há 1 observação em equipe'
            : `Também há ${deEquipes} observações em equipes`}
        </p>
      )}
      <NovaObservacao
        montagemId={montagemId}
        placeholder="Deixar uma observação ou sugestão pra essa montagem…"
      />
    </div>
  );
}
