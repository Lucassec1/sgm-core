'use client';

import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useCriarServicoExterno } from '@/lib/hooks/use-fichas';
import { useEquipes } from '@/lib/hooks/use-montagens';

const servicoExternoSchema = z.object({
  paroquiaNome: z.string().trim().min(1, 'Informe a paróquia'),
  numeroEncontro: z.coerce
    .number({ invalid_type_error: 'Informe o número do encontro' })
    .int()
    .min(1, 'Informe o número do encontro'),
  equipeId: z.string({ required_error: 'Escolha a equipe' }).min(1, 'Escolha a equipe'),
  coordenou: z.boolean(),
});

type ServicoExternoFormValues = z.infer<typeof servicoExternoSchema>;

// Serviço numa equipe de encontro de outra paróquia (ex.: jovem transferido) — conta pra R2/R3.
// O estado de aberto/fechado fica com quem abre.
export function ServicoExternoDialog({
  fichaId,
  open,
  onOpenChange,
}: {
  fichaId: string;
  open: boolean;
  onOpenChange: (aberto: boolean) => void;
}) {
  const { data: equipes } = useEquipes();
  const criar = useCriarServicoExterno(fichaId);
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ServicoExternoFormValues>({
    resolver: zodResolver(servicoExternoSchema),
    defaultValues: { paroquiaNome: '', coordenou: false },
  });

  const onSubmit = async (values: ServicoExternoFormValues) => {
    try {
      await criar.mutateAsync(values);
      toast.success('Serviço adicionado.');
      onOpenChange(false);
      reset();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Não foi possível adicionar o serviço.');
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        onOpenChange(v);
        if (!v) reset();
      }}
    >
      <DialogContent>
        <form onSubmit={handleSubmit(onSubmit)}>
          <DialogHeader>
            <DialogTitle>Serviço em outra paróquia</DialogTitle>
            <DialogDescription>
              Equipe em que serviu num encontro de outra paróquia. Conta no histórico e nos avisos
              de repetição e coordenação.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div>
              <Label htmlFor="paroquiaNome">Paróquia</Label>
              <Input id="paroquiaNome" autoComplete="off" {...register('paroquiaNome')} />
              {errors.paroquiaNome && (
                <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                  {errors.paroquiaNome.message}
                </p>
              )}
            </div>
            <div>
              <Label htmlFor="numeroEncontroExterno">Nº do encontro</Label>
              <Input
                id="numeroEncontroExterno"
                type="number"
                min={1}
                {...register('numeroEncontro')}
              />
              {errors.numeroEncontro && (
                <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                  {errors.numeroEncontro.message}
                </p>
              )}
            </div>
            <div>
              <Label>Equipe</Label>
              <Controller
                control={control}
                name="equipeId"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger aria-label="Equipe">
                      <SelectValue placeholder="Selecione…" />
                    </SelectTrigger>
                    <SelectContent>
                      {equipes?.map((e) => (
                        <SelectItem key={e.id} value={e.id}>
                          {e.nome}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              {errors.equipeId && (
                <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                  {errors.equipeId.message}
                </p>
              )}
            </div>
            <Controller
              control={control}
              name="coordenou"
              render={({ field }) => (
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="coordenou"
                    checked={field.value}
                    onCheckedChange={(v) => field.onChange(v === true)}
                  />
                  <Label htmlFor="coordenou">Coordenou a equipe</Label>
                </div>
              )}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              Adicionar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
