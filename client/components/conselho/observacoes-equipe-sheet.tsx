'use client';

import { EquipeIcon } from '@/components/equipes/equipe-icon';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import type { ObservacaoConselho } from '@/lib/types';
import { ListaObservacoes } from './lista-observacoes';
import { NovaObservacao } from './nova-observacao';

// Anotações do Conselho sobre uma equipe da montagem. A paróquia vê no card e no drawer da equipe.
export function ObservacoesEquipeSheet({
  montagemId,
  equipe,
  observacoes,
  open,
  onOpenChange,
}: {
  montagemId: string;
  equipe: { id: string; nome: string; slug: string };
  observacoes: ObservacaoConselho[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-md">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <EquipeIcon slug={equipe.slug} nome={equipe.nome} size={22} />
            {equipe.nome}
          </SheetTitle>
          <SheetDescription>Observações do Conselho sobre esta equipe.</SheetDescription>
        </SheetHeader>
        <div className="mt-6 space-y-6">
          <ListaObservacoes
            montagemId={montagemId}
            observacoes={observacoes}
            vazio="Nenhuma observação sobre esta equipe ainda."
          />
          <NovaObservacao
            montagemId={montagemId}
            equipeId={equipe.id}
            placeholder="Nova observação sobre esta equipe…"
          />
        </div>
      </SheetContent>
    </Sheet>
  );
}
