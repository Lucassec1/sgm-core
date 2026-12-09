'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useCriarObservacao } from '@/lib/hooks/use-conselho';

// Campo de nova observação, da montagem inteira (sem equipeId) ou de uma equipe.
export function NovaObservacao({
  montagemId,
  equipeId,
  placeholder,
}: {
  montagemId: string;
  equipeId?: string;
  placeholder: string;
}) {
  const criarObservacao = useCriarObservacao(montagemId);
  const [texto, setTexto] = useState('');

  return (
    <div className="space-y-2">
      <Textarea
        placeholder={placeholder}
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
      />
      <Button
        size="sm"
        disabled={!texto.trim() || criarObservacao.isPending}
        onClick={() => {
          criarObservacao.mutate(equipeId ? { texto, equipeId } : { texto }, {
            onSuccess: () => {
              setTexto('');
              toast.success('Observação registrada.');
            },
            onError: (err) => {
              toast.error(
                err instanceof Error ? err.message : 'Não foi possível enviar a observação.',
              );
            },
          });
        }}
      >
        Enviar observação
      </Button>
    </div>
  );
}
