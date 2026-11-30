import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient, type ListFichasParams } from '../api-client';
import type { Ficha, NovoServicoExterno } from '../types';

export function useFichas(params: ListFichasParams, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ['fichas', params],
    queryFn: () => apiClient.listFichas(params),
    enabled: options?.enabled ?? true,
  });
}

export function useEncontros() {
  return useQuery({
    queryKey: ['fichas', 'encontros'],
    queryFn: () => apiClient.listEncontros(),
  });
}

export function useFicha(id: string | undefined) {
  return useQuery({
    queryKey: ['fichas', id],
    queryFn: () => apiClient.getFicha(id as string),
    enabled: !!id,
  });
}

export function useCreateFicha() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<Ficha>) => apiClient.createFicha(data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['fichas'] }),
  });
}

export function useUpdateFicha(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<Ficha>) => apiClient.updateFicha(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['fichas'] });
      queryClient.invalidateQueries({ queryKey: ['fichas', id] });
    },
  });
}

export function useHistoricoEquipes(fichaId: string | undefined) {
  return useQuery({
    queryKey: ['fichas', fichaId, 'historico-equipes'],
    queryFn: () => apiClient.historicoEquipesFicha(fichaId as string),
    enabled: !!fichaId,
  });
}

// Upload de foto (docs/historico/propostas.md, proposta #4).
export function useUploadFotoFicha(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => apiClient.uploadFotoFicha(id, file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['fichas'] });
      queryClient.invalidateQueries({ queryKey: ['fichas', id] });
    },
  });
}

export function useRemoverFotoFicha(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => apiClient.removerFotoFicha(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['fichas'] });
      queryClient.invalidateQueries({ queryKey: ['fichas', id] });
    },
  });
}

// Serviço em outra paróquia (fora do sistema) — entra no histórico da ficha e conta pra R2/R3.
export function useServicosExternos(fichaId: string) {
  return useQuery({
    queryKey: ['fichas', fichaId, 'servicos-externos'],
    queryFn: () => apiClient.listarServicosExternos(fichaId),
  });
}

export function useCriarServicoExterno(fichaId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: NovoServicoExterno) => apiClient.criarServicoExterno(fichaId, data),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['fichas', fichaId, 'servicos-externos'] }),
  });
}

export function useRemoverServicoExterno(fichaId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (servicoId: string) => apiClient.removerServicoExterno(fichaId, servicoId),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['fichas', fichaId, 'servicos-externos'] }),
  });
}
