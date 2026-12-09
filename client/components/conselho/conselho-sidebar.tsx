'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Church, LayoutDashboard, Sprout } from 'lucide-react';

import { ContaMenu } from '@/components/conta-menu';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/ui/sidebar';

const itens = [
  { title: 'Visão geral', url: '/conselho', icon: LayoutDashboard },
  { title: 'Paróquias', url: '/conselho/paroquias', icon: Church },
  { title: 'Implantações', url: '/conselho/implantacoes', icon: Sprout },
];

// A montagem do Conselho fica "dentro" de Paróquias (a trilha volta pra paróquia dela).
export function itemAtivo(pathname: string, url: string): boolean {
  if (url === '/conselho') return pathname === '/conselho';
  if (url === '/conselho/paroquias') {
    return pathname.startsWith('/conselho/paroquias') || pathname.startsWith('/conselho/montagem');
  }
  return pathname.startsWith(url);
}

// Mesmo desenho do AppSidebar da equipe dirigente, com os itens do Conselho (R8: sem Fichas).
export function ConselhoSidebar() {
  const pathname = usePathname();

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <Link
          href="/conselho"
          className="flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-sidebar-accent group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0"
        >
          <Image
            src="/logo-segue-me.png"
            alt="Segue-me"
            width={32}
            height={32}
            className="h-8 w-8 shrink-0 object-contain"
          />
          <span className="text-sm font-semibold group-data-[collapsible=icon]:hidden">
            SGM Core
          </span>
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {itens.map((item) => (
                <SidebarMenuItem key={item.url}>
                  <SidebarMenuButton
                    asChild
                    isActive={itemAtivo(pathname, item.url)}
                    tooltip={item.title}
                  >
                    <Link href={item.url}>
                      <item.icon />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <ContaMenu variante="barra-lateral" />
      </SidebarFooter>
    </Sidebar>
  );
}
