'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { EquipeIcon } from '@/components/equipes/equipe-icon';
import { MetaLista } from '@/components/page-header';
import { romano } from '@/lib/utils';
import { useRemoverServicoExterno, useServicosExternos } from '@/lib/hooks/use-fichas';
import { ServicoExternoDialog } from './servico-externo-dialog';

// Serviço em outra paróquia (fora do sistema — ex.: jovem transferido): cadastrado à mão aqui,
// diferente do histórico das montagens. Conta pra R2/R3 igual a um serviço no sistema.
export function ServicosExternosSection({ fichaId }: { fichaId: string }) {
  const { data: servicos } = useServicosExternos(fichaId);
  const remover = useRemoverServicoExterno(fichaId);
  const [dialogAberto, setDialogAberto] = useState(false);
  const [confirmando, setConfirmando] = useState<string | null>(null);

  const removerServico = async (id: string) => {
    try {
      await remover.mutateAsync(id);
      toast.success('Serviço removido.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Não foi possível remover o serviço.');
    } finally {
      setConfirmando(null);
    }
  };

  return (
    <div className="space-y-3">
      {servicos && servicos.length > 0 && (
        <ul className="space-y-3">
          {servicos.map((s) => (
            <li key={s.id} className="rounded-md border p-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <EquipeIcon slug={s.equipe.slug} nome={s.equipe.nome} />
                  <div>
                    <p className="text-sm font-medium">{s.equipe.nome}</p>
                    <MetaLista
                      className="text-xs text-muted-foreground"
                      itens={[
                        s.coordenou && 'Coordenação',
                        `${romano(s.numeroEncontro)} ${s.paroquiaNome}`,
                      ]}
                    />
                  </div>
                </div>
                {confirmando === s.id ? (
                  <div className="flex items-center gap-1">
                    <Button
                      size="sm"
                      variant="destructive"
                      disabled={remover.isPending}
                      onClick={() => removerServico(s.id)}
                    >
                      Sim, remover
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setConfirmando(null)}>
                      Não
                    </Button>
                  </div>
                ) : (
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-label={`Remover ${s.equipe.nome}`}
                    onClick={() => setConfirmando(s.id)}
                  >
                    Remover
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      <Button variant="outline" size="sm" onClick={() => setDialogAberto(true)}>
        Adicionar serviço em outra paróquia
      </Button>
      <ServicoExternoDialog fichaId={fichaId} open={dialogAberto} onOpenChange={setDialogAberto} />
    </div>
  );
}
