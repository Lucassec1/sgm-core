'use client';

import Link from 'next/link';
import { NovaParoquiaDialog } from '@/components/conselho/paroquia-conta';
import { PageHeader } from '@/components/page-header';
import { useParoquias } from '@/lib/hooks/use-conselho';
import type { ParoquiaComConta } from '@/lib/api/conselho';
import { romano } from '@/lib/utils';

function situacaoAcesso(paroquia: ParoquiaComConta) {
  const conta = paroquia.usuarios[0];
  if (!conta) return 'Sem conta';
  return conta.aguardandoPrimeiroAcesso ? 'Aguardando primeiro acesso' : 'Acesso ativo';
}

// Paróquias do Conselho (R8): só navegação — nome, encontro atual e a situação do acesso. As ações
// de conta (trocar e-mail, redefinir acesso) ficam na página da paróquia.
export default function ConselhoParoquiasPage() {
  const { data: paroquias, isLoading, isError } = useParoquias();

  return (
    <div className="space-y-4 p-6">
      <PageHeader title="Paróquias" actions={<NovaParoquiaDialog />} />

      {isLoading && <p className="text-sm text-muted-foreground">Carregando…</p>}
      {isError && (
        <p className="text-sm text-red-600 dark:text-red-400">
          Não foi possível carregar as paróquias. Confira a conexão e recarregue a página.
        </p>
      )}

      {paroquias && paroquias.length > 0 && (
        <ul className="divide-y rounded-lg border">
          {paroquias.map((paroquia) => (
            <li
              key={paroquia.id}
              role="group"
              aria-label={paroquia.nome}
              className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3"
            >
              <div className="min-w-0">
                <Link
                  href={`/conselho/paroquias/${paroquia.id}`}
                  className="text-sm font-medium hover:underline"
                >
                  {paroquia.nome}
                </Link>
                <p className="text-xs text-muted-foreground">
                  {paroquia.encontroEmAndamento
                    ? `${romano(paroquia.encontroEmAndamento.numeroEncontro)} Encontro em andamento`
                    : 'Sem encontro em andamento'}
                </p>
              </div>
              <span className="shrink-0 text-xs text-muted-foreground">
                {situacaoAcesso(paroquia)}
              </span>
            </li>
          ))}
        </ul>
      )}
      {paroquias?.length === 0 && (
        <p className="text-sm text-muted-foreground">
          Nenhuma paróquia cadastrada. Use “Nova paróquia” pra cadastrar a primeira.
        </p>
      )}
    </div>
  );
}
