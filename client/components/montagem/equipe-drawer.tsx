'use client';

import { useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { EquipeIcon } from '@/components/equipes/equipe-icon';
import { ApiError } from '@/lib/api-client';
import { useUpdateAlocacao } from '@/lib/hooks/use-montagens';
import { AvisosRegrasDialog } from './avisos-regras-dialog';
import { VagaAlocacoes } from './vaga-alocacoes';
import { Observacao } from './observacoes-conselho-card';
import type { Alocacao, ObservacaoConselho, VagaMontagem } from '@/lib/types';
import { nomeAlocacao } from '@/lib/montagem';

// Drawer lateral de distribuição de uma equipe (docs/ux-e-fluxos.md, seção 3) — mantém o
// Quadro das 16 Equipes visível atrás dele. Cada vaga (cargo) usa VagaAlocacoes, o mesmo
// bloco reaproveitado na Lista completa.
export function EquipeDrawer({
  montagemId,
  vagas,
  alocacoesPorVaga,
  circulosFechado,
  todasVagas,
  todasAlocacoes,
  encontroAnterior,
  readOnly = false,
  observacoes = [],
  open,
  onOpenChange,
}: {
  montagemId: string;
  vagas: VagaMontagem[];
  alocacoesPorVaga: Map<string, Alocacao[]>;
  circulosFechado: boolean;
  todasVagas: VagaMontagem[];
  todasAlocacoes: Alocacao[];
  encontroAnterior: number;
  readOnly?: boolean;
  // Observações do Conselho sobre esta equipe (R8) — só leitura pra paróquia.
  observacoes?: ObservacaoConselho[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const equipe = vagas[0]?.equipe;
  const updateAlocacao = useUpdateAlocacao(montagemId);

  const emRascunho = vagas
    .flatMap((v) => alocacoesPorVaga.get(v.id) ?? [])
    .filter((a) => a.status === 'RASCUNHO');
  // R4 avisa, não bloqueia (desde 14/10/2026): convidar antes de a Eq. dos Círculos fechar pede
  // confirmação aqui — e a confirmação segue pro server, que não pergunta de novo pessoa a pessoa.
  const circulosEmAberto = !!equipe?.bloqueiaConvitePosCirculos && !circulosFechado;
  const [confirmandoR4, setConfirmandoR4] = useState(false);

  async function convidarEquipe(confirmarAvisos = false) {
    setConfirmandoR4(false);
    let sucessos = 0;
    for (const alocacao of emRascunho) {
      try {
        await updateAlocacao.mutateAsync({
          id: alocacao.id,
          status: 'CONVIDADO',
          ...(confirmarAvisos && { confirmarAvisos }),
        });
        sucessos++;
      } catch (err) {
        toast.error(
          `${nomeAlocacao(alocacao)}: ${err instanceof ApiError ? err.message : 'não foi possível convidar'}`,
        );
      }
    }
    if (sucessos > 0) toast.success(`Convite enviado pra ${sucessos} pessoa(s).`);
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
        <SheetHeader>
          <div className="flex items-center justify-between gap-2">
            <SheetTitle className="flex items-center gap-2">
              {equipe && <EquipeIcon slug={equipe.slug} nome={equipe.nome} size={22} />}
              {equipe?.nome}
            </SheetTitle>
            {!readOnly && emRascunho.length > 0 && (
              <TooltipProvider delayDuration={200}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span>
                      <Button
                        size="sm"
                        variant={circulosEmAberto ? 'outline' : 'default'}
                        onClick={() =>
                          circulosEmAberto ? setConfirmandoR4(true) : convidarEquipe()
                        }
                      >
                        Convidar ({emRascunho.length})
                      </Button>
                    </span>
                  </TooltipTrigger>
                  {circulosEmAberto && (
                    <TooltipContent>A Eq. dos Círculos ainda não fechou (R4)</TooltipContent>
                  )}
                </Tooltip>
              </TooltipProvider>
            )}
          </div>
          <SheetDescription>Distribuição das vagas dessa equipe.</SheetDescription>
        </SheetHeader>

        <div className="mt-6 space-y-6">
          {observacoes.length > 0 && (
            <section className="space-y-3 rounded-md border p-3">
              <h3 className="text-sm font-bold">Observações do Conselho</h3>
              {observacoes.map((observacao) => (
                <Observacao key={observacao.id} observacao={observacao} mostrarEquipe={false} />
              ))}
            </section>
          )}
          {vagas.map((vaga) => (
            <div key={vaga.id}>
              <VagaAlocacoes
                montagemId={montagemId}
                vaga={vaga}
                alocacoes={alocacoesPorVaga.get(vaga.id) ?? []}
                todasVagas={todasVagas}
                todasAlocacoes={todasAlocacoes}
                encontroAnterior={encontroAnterior}
                readOnly={readOnly}
              />
              <Separator className="mt-4" />
            </div>
          ))}
        </div>
      </SheetContent>
      <AvisosRegrasDialog
        avisos={
          confirmandoR4
            ? [
                {
                  regra: 'R4',
                  nivel: 'atencao',
                  rotulo: 'Círculos em aberto',
                  mensagem:
                    'A Eq. dos Círculos ainda não fechou (nem todos aceitaram) — o costume é convidar os Círculos primeiro.',
                },
              ]
            : null
        }
        acao={`Convidar ${emRascunho.length} mesmo assim`}
        onCancelar={() => setConfirmandoR4(false)}
        onConfirmar={() => convidarEquipe(true)}
      />
    </Sheet>
  );
}
