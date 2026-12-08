'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { LoadingScreen } from '@/components/loading-screen';
import { useSessao } from '@/lib/auth-context';
import { ConselhoSidebar } from '@/components/conselho/conselho-sidebar';
import { Separator } from '@/components/ui/separator';
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';

// Grupo (conselho) = área exclusiva de conta CONSELHO (R8) — só leitura de Montagem de
// qualquer paróquia + observações; mesma moldura do grupo (app), mas com a ConselhoSidebar —
// a AppSidebar lista Fichas, que o Conselho não pode acessar.
//
// Checagem de sessão client-side — ver comentário equivalente em (app)/layout.tsx sobre por
// que não dá pra fazer isso no servidor quando client e server ficam em domínios diferentes.
export default function ConselhoLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { data: sessao, isLoading, isError } = useSessao();

  useEffect(() => {
    if (isLoading) return;
    if (isError || !sessao) {
      router.replace('/login');
      return;
    }
    if (sessao.role !== 'CONSELHO') {
      router.replace('/');
    }
  }, [isLoading, isError, sessao, router]);

  if (isLoading || isError || !sessao || sessao.role !== 'CONSELHO') {
    return <LoadingScreen />;
  }

  return (
    <SidebarProvider>
      <ConselhoSidebar />
      <SidebarInset>
        <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
          <SidebarTrigger />
          <Separator orientation="vertical" className="h-4" />
          <span className="min-w-0 truncate text-sm font-medium text-muted-foreground">
            <span className="hidden sm:inline">SGM Core · </span>Conselho
          </span>
        </header>
        <main id="conteudo" className="flex min-w-0 flex-1 flex-col">
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
