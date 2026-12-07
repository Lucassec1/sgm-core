'use client';

import { use, useState } from 'react';
import { agruparVagasPorEquipe } from '@/lib/utils';
import { useConselhoMontagem, useConselhoObservacoes } from '@/lib/hooks/use-conselho';
import { BlocoEquipeConselho } from '@/components/conselho/bloco-equipe-conselho';
import { ObservacoesEquipeSheet } from '@/components/conselho/observacoes-equipe-sheet';
import { ObservacoesMontagemPanel } from '@/components/conselho/observacoes-montagem-panel';
import { QuadrantesSection } from '@/components/montagem/quadrantes-section';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { Alocacao, VagaMontagem } from '@/lib/types';
import { MetaLista, PageHeader } from '@/components/page-header';

// Visão read-only do Conselho (R8) — mostra TODOS os status de alocação (não só ACEITO, ao
// diferença do quadro da paróquia, aqui não há edição — só leitura, observações e quadrantes).

type VagaComAlocacoes = VagaMontagem & { alocacoes: Alocacao[] };

export default function ConselhoMontagemPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: montagem, isLoading, isError } = useConselhoMontagem(id);
  const observacoes = useConselhoObservacoes(id);
  const [equipeAbertaId, setEquipeAbertaId] = useState<string | null>(null);

  if (isLoading) return <p className="p-6 text-sm text-muted-foreground">Carregando…</p>;
  if (isError || !montagem)
    return (
      <p className="p-6 text-sm text-red-600 dark:text-red-400">
        Não foi possível carregar a montagem. Confira a conexão e recarregue a página.
      </p>
    );

  const gruposPorEquipe = agruparVagasPorEquipe(
    montagem.vagas as VagaMontagem[],
  ) as VagaComAlocacoes[][];
  const todasObservacoes = observacoes.data ?? [];
  const observacoesDa = (equipeId: string) =>
    todasObservacoes.filter((o) => o.equipeId === equipeId);
  const equipeAberta = gruposPorEquipe.find((vagas) => vagas[0].equipeId === equipeAbertaId)?.[0]
    .equipe;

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

      <Tabs defaultValue="encontro">
        <TabsList>
          <TabsTrigger value="encontro">Encontro</TabsTrigger>
          <TabsTrigger value="quadrantes">Quadrantes</TabsTrigger>
        </TabsList>

        <TabsContent value="encontro" className="space-y-8">
          <div className="grid gap-4 sm:grid-cols-2">
            {gruposPorEquipe.map((vagas) => (
              <BlocoEquipeConselho
                key={vagas[0].equipeId}
                vagas={vagas}
                totalObservacoes={observacoesDa(vagas[0].equipeId).length}
                onAbrirObservacoes={() => setEquipeAbertaId(vagas[0].equipeId)}
              />
            ))}
          </div>

          <ObservacoesMontagemPanel
            montagemId={id}
            observacoes={todasObservacoes}
            isLoading={observacoes.isLoading}
          />
        </TabsContent>

        <TabsContent value="quadrantes">
          <QuadrantesSection montagemId={id} fonte="conselho" />
        </TabsContent>
      </Tabs>

      {equipeAberta && (
        <ObservacoesEquipeSheet
          montagemId={id}
          equipe={equipeAberta}
          observacoes={observacoesDa(equipeAberta.id)}
          open
          onOpenChange={(open) => !open && setEquipeAbertaId(null)}
        />
      )}
    </div>
  );
}
