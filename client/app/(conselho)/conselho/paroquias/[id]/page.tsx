'use client';

import { use } from 'react';
import Link from 'next/link';
import { AcessoParoquia } from '@/components/conselho/acesso-paroquia';
import { Trilha } from '@/components/conselho/trilha';
import { MontagemStatusBadge } from '@/components/montagem/montagem-status-badge';
import { PageHeader } from '@/components/page-header';
import { useConselhoMontagens, useParoquias } from '@/lib/hooks/use-conselho';
import { formatarDataEncontro } from '@/lib/datas';
import { romano } from '@/lib/utils';

// Página de uma paróquia no Conselho: encontros (do mais recente pro mais antigo) e o acesso.
export default function ConselhoParoquiaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: paroquiaId } = use(params);
  const { data: paroquias } = useParoquias();
  const { data, isLoading, isError } = useConselhoMontagens({ paroquiaId });
  const paroquia = paroquias?.find((p) => p.id === paroquiaId);
  const nome = paroquia?.nome ?? 'Paróquia';

  return (
    <div className="space-y-6 p-6">
      <div className="space-y-2">
        <Trilha itens={[{ rotulo: 'Paróquias', href: '/conselho/paroquias' }, { rotulo: nome }]} />
        <PageHeader title={nome} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <section className="space-y-3">
          <h2 className="text-sm font-semibold">Encontros</h2>
          {isLoading && <p className="text-sm text-muted-foreground">Carregando…</p>}
          {isError && (
            <p className="text-sm text-red-600 dark:text-red-400">
              Não foi possível carregar os encontros. Confira a conexão e recarregue a página.
            </p>
          )}
          {data && data.items.length === 0 && (
            <p className="text-sm text-muted-foreground">
              Esta paróquia ainda não tem encontros no sistema.
            </p>
          )}
          {data && data.items.length > 0 && (
            <ul className="divide-y rounded-lg border">
              {data.items.map((montagem) => (
                <li key={montagem.id}>
                  <Link
                    href={`/conselho/montagem/${montagem.id}`}
                    className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 hover:bg-accent/50"
                  >
                    <span className="text-sm font-medium">
                      {romano(montagem.numeroEncontro)} Encontro
                    </span>
                    <span className="flex items-center gap-3 text-xs text-muted-foreground">
                      {formatarDataEncontro(montagem.data)}
                      <MontagemStatusBadge status={montagem.status} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        {paroquia && <AcessoParoquia paroquia={paroquia} />}
      </div>
    </div>
  );
}
