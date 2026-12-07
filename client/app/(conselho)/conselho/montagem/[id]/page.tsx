'use client';

import { use } from 'react';
import { EquipeIcon } from '@/components/equipes/equipe-icon';
import { Badge } from '@/components/ui/badge';
import { agruparVagasPorEquipe } from '@/lib/utils';
import { useConselhoMontagem, useConselhoObservacoes } from '@/lib/hooks/use-conselho';
import { ObservacoesMontagemPanel } from '@/components/conselho/observacoes-montagem-panel';
import type { Alocacao, VagaMontagem } from '@/lib/types';
import { MetaLista, PageHeader } from '@/components/page-header';
import { nomeAlocacao } from '@/lib/montagem';

// Visão read-only do Conselho (R8) — mostra TODOS os status de alocação (não só ACEITO, ao
// diferença do quadro da paróquia, aqui não há edição — só leitura e observações).

export default function ConselhoMontagemPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: montagem, isLoading, isError } = useConselhoMontagem(id);
  const observacoes = useConselhoObservacoes(id);

  if (isLoading) return <p className="p-6 text-sm text-muted-foreground">Carregando…</p>;
  if (isError || !montagem)
    return (
      <p className="p-6 text-sm text-red-600 dark:text-red-400">
        Não foi possível carregar a montagem. Confira a conexão e recarregue a página.
      </p>
    );

  const gruposPorEquipe = agruparVagasPorEquipe(montagem.vagas as VagaMontagem[]);

  return (
    <div className="mx-auto max-w-6xl space-y-8 p-6">
      <PageHeader
        title={`${montagem.numeroEncontro}º Encontro`}
        description={
          <MetaLista
            itens={[
              montagem.paroquia.nome,
              new Date(montagem.data).toLocaleDateString('pt-BR'),
              montagem.padroeiro,
            ]}
          />
        }
      />

      <div className="grid gap-4 sm:grid-cols-2">
        {gruposPorEquipe.map((vagas) => (
          <BlocoEquipe
            key={vagas[0].equipeId}
            vagas={vagas as (VagaMontagem & { alocacoes: Alocacao[] })[]}
          />
        ))}
      </div>

      <ObservacoesMontagemPanel
        montagemId={id}
        observacoes={observacoes.data ?? []}
        isLoading={observacoes.isLoading}
      />
    </div>
  );
}

function BlocoEquipe({ vagas }: { vagas: (VagaMontagem & { alocacoes: Alocacao[] })[] }) {
  const { equipe } = vagas[0];
  const cargos = [...vagas].sort((a, b) => a.cargo.ordem - b.cargo.ordem);

  return (
    <div className="rounded-lg border p-4">
      <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold">
        <EquipeIcon slug={equipe.slug} nome={equipe.nome} size={20} />
        {equipe.nome}
      </h2>
      <div className="space-y-2">
        {cargos.map((vaga) => (
          <div key={vaga.id} className="text-sm">
            <span className="font-medium">{vaga.cargo.nome}:</span>{' '}
            {vaga.alocacoes.length > 0 ? (
              <span className="space-x-1">
                {vaga.alocacoes.map((alocacao) => (
                  <Badge
                    key={alocacao.id}
                    variant={alocacao.status === 'ACEITO' ? 'sucesso' : 'neutro'}
                  >
                    {nomeAlocacao(alocacao)}
                  </Badge>
                ))}
              </span>
            ) : (
              <span className="italic text-muted-foreground">a confirmar</span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
