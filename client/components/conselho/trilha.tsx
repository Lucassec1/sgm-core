import { Fragment } from 'react';
import Link from 'next/link';

// Caminho de volta nas telas internas do Conselho (ex.: Paróquias › São Carlo › IV Encontro).
// O último item é a página atual: sem link, com aria-current.
export function Trilha({ itens }: { itens: { rotulo: string; href?: string }[] }) {
  return (
    <nav aria-label="Caminho" className="text-sm text-muted-foreground">
      <ol className="flex flex-wrap items-center gap-1.5">
        {itens.map((item, i) => (
          <Fragment key={`${item.rotulo}-${i}`}>
            {i > 0 && (
              <li aria-hidden className="select-none">
                ›
              </li>
            )}
            <li>
              {item.href ? (
                <Link href={item.href} className="hover:text-foreground hover:underline">
                  {item.rotulo}
                </Link>
              ) : (
                <span aria-current="page" className="font-medium text-foreground">
                  {item.rotulo}
                </span>
              )}
            </li>
          </Fragment>
        ))}
      </ol>
    </nav>
  );
}
