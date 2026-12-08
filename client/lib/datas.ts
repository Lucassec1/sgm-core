const DIA_MS = 86_400_000;

// Dias de calendário entre duas datas (ignora a hora). O dia do encontro vem da data gravada
// (UTC, é uma data de calendário); "hoje" e a movimentação são locais.
function diaUtc(d: Date) {
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}
function diaLocal(d: Date) {
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
}

// Texto neutro, sem alerta (decisão do Lucas, 08/12/2026): o Conselho lê e julga.
export function diasAteEncontro(data: string, hoje: Date = new Date()): string {
  const dias = Math.round((diaUtc(new Date(data)) - diaLocal(hoje)) / DIA_MS);
  if (dias === 0) return 'é hoje';
  if (dias === 1) return 'falta 1 dia';
  if (dias > 1) return `faltam ${dias} dias`;
  return dias === -1 ? 'passou há 1 dia' : `passou há ${-dias} dias`;
}

export function ultimaMovimentacao(iso: string | null, agora: Date = new Date()): string {
  if (!iso) return 'Sem movimentação';
  const dias = Math.round((diaLocal(agora) - diaLocal(new Date(iso))) / DIA_MS);
  if (dias <= 0) return 'última movimentação hoje';
  return dias === 1 ? 'última movimentação há 1 dia' : `última movimentação há ${dias} dias`;
}

// A data do encontro é de calendário (gravada à meia-noite UTC): formatar em UTC evita que no
// Ceará (UTC-3) "20/02" apareça como "19/02".
export function formatarDataEncontro(iso: string): string {
  return new Date(iso).toLocaleDateString('pt-BR', { timeZone: 'UTC' });
}
