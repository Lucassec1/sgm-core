'use client';

import Link from 'next/link';
import { CardEncontroAndamento } from '@/components/conselho/card-encontro-andamento';
import { PageHeader } from '@/components/page-header';
import { useConselhoVisaoGeral } from '@/lib/hooks/use-conselho';
import { formatarDataEncontro } from '@/lib/datas';
import { romano } from '@/lib/utils';

// Início do Conselho (R8): como estão os encontros agora, de todas as paróquias. Só o andamento —
// sem destaque automático (decisão do Lucas, 08/12/2026: tudo fica pronto uns 3 meses antes).
export default function ConselhoVisaoGeralPage() {
  const { data, isLoading, isError } = useConselhoVisaoGeral();

  return (
    <div className="space-y-8 p-6">
      <PageHeader title="Visão geral" />

      {isLoading && <p className="text-sm text-muted-foreground">Carregando…</p>}
      {isError && (
        <p className="text-sm text-red-600 dark:text-red-400">
          Não foi possível carregar a visão geral. Confira a conexão e recarregue a página.
        </p>
      )}

      {data && (
        <>
          <section className="space-y-3">
            <h2 className="text-sm font-semibold">Em andamento</h2>
            {data.emAndamento.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Nenhuma paróquia está montando um encontro agora.
              </p>
            ) : (
              <div className="grid gap-4 lg:grid-cols-2">
                {data.emAndamento.map((encontro) => (
                  <CardEncontroAndamento key={encontro.id} encontro={encontro} />
                ))}
              </div>
            )}
          </section>

          {data.semEncontro.length > 0 && (
            <section className="space-y-2">
              <h2 className="text-sm font-semibold">Sem encontro em andamento</h2>
              <p className="flex flex-wrap gap-x-3 gap-y-1 text-sm">
                {data.semEncontro.map((paroquia) => (
                  <Link
                    key={paroquia.id}
                    href={`/conselho/paroquias/${paroquia.id}`}
                    className="text-muted-foreground hover:text-foreground hover:underline"
                  >
                    {paroquia.nome}
                  </Link>
                ))}
              </p>
            </section>
          )}

          {data.finalizadas.length > 0 && (
            <details className="group rounded-lg border p-4">
              <summary className="cursor-pointer text-sm font-semibold">
                Encontros finalizados ({data.finalizadas.length})
              </summary>
              <ul className="mt-3 divide-y text-sm">
                {data.finalizadas.map((montagem) => (
                  <li key={montagem.id}>
                    <Link
                      href={`/conselho/montagem/${montagem.id}`}
                      className="flex flex-wrap justify-between gap-2 py-2 hover:underline"
                    >
                      <span>
                        {montagem.paroquia.nome} · {romano(montagem.numeroEncontro)} Encontro
                      </span>
                      <span className="text-muted-foreground">
                        {formatarDataEncontro(montagem.data)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </>
      )}
    </div>
  );
}
