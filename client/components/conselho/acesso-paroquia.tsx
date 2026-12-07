import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { ParoquiaComConta } from '@/lib/api/conselho';
import { RedefinirAcessoButton, TrocarEmailParoquiaDialog } from './paroquia-conta';

// Conta de acesso da paróquia (login = e-mail, criado pelo Conselho — R8). Fica na página da
// paróquia, fora da lista, pra navegação e gestão de conta não se misturarem.
export function AcessoParoquia({ paroquia }: { paroquia: ParoquiaComConta }) {
  const conta = paroquia.usuarios[0];

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold">Acesso</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        {conta ? (
          <>
            <p className="break-all">{conta.login}</p>
            {conta.aguardandoPrimeiroAcesso ? (
              <Badge variant="atencao">Aguardando primeiro acesso</Badge>
            ) : (
              <Badge variant="sucesso">✓ Acesso ativo</Badge>
            )}
            {!conta.login.includes('@') && (
              <p className="text-xs text-amber-600 dark:text-amber-400">
                Login antigo, sem e-mail — troque pelo e-mail da paróquia para ela poder recuperar a
                senha sozinha.
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              <TrocarEmailParoquiaDialog
                paroquiaId={paroquia.id}
                paroquiaNome={paroquia.nome}
                emailAtual={conta.login}
              />
              {!conta.aguardandoPrimeiroAcesso && (
                <RedefinirAcessoButton paroquiaId={paroquia.id} paroquiaNome={paroquia.nome} />
              )}
            </div>
          </>
        ) : (
          <p className="text-muted-foreground">Sem conta cadastrada.</p>
        )}
      </CardContent>
    </Card>
  );
}
