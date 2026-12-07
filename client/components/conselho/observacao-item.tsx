'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import type { ObservacaoConselho } from '@/lib/types';

// Uma observação do Conselho: texto, quem escreveu (R8 — vem da conta, nunca digitado) e data.
// "Apagar" só aparece quando `onApagar` vem — ou seja, na observação de quem está logado. A
// confirmação é inline (sem window.confirm, que trava a página).
export function ObservacaoItem({
  observacao,
  onApagar,
  apagando = false,
}: {
  observacao: ObservacaoConselho;
  onApagar?: () => void;
  apagando?: boolean;
}) {
  const [confirmando, setConfirmando] = useState(false);

  return (
    <div className="space-y-1.5 border-l-2 pl-3 text-sm">
      <p className="whitespace-pre-wrap leading-relaxed">{observacao.texto}</p>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
        <span className="font-bold">{observacao.usuario.nome ?? 'Conselho'}</span>
        <time dateTime={observacao.createdAt}>
          {new Date(observacao.createdAt).toLocaleString('pt-BR', {
            dateStyle: 'short',
            timeStyle: 'short',
          })}
        </time>
        {onApagar && !confirmando && (
          <button
            type="button"
            className="underline-offset-2 hover:text-foreground hover:underline"
            onClick={() => setConfirmando(true)}
          >
            Apagar
          </button>
        )}
      </div>
      {onApagar && confirmando && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span>Apagar esta observação?</span>
          <Button
            size="sm"
            variant="destructive"
            className="h-7"
            disabled={apagando}
            // A confirmação fica aberta até a observação sumir da lista: fechar aqui traria o
            // "Apagar" de volta antes do refetch, e um segundo clique mandaria outro DELETE.
            onClick={onApagar}
          >
            Sim
          </Button>
          <Button size="sm" variant="ghost" className="h-7" onClick={() => setConfirmando(false)}>
            Cancelar
          </Button>
        </div>
      )}
    </div>
  );
}
