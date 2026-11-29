export const CACHE_PREFIX = 'agendapay';

export const cacheKeys = {
  catalogoServicos: (pagina: number, tamanho: number): string =>
    'catalogo:services:v1:list:' + pagina + ':' + tamanho,
  catalogoServico: (id: string): string => 'catalogo:services:v1:item:' + id,
  catalogoPrefixo: (): string => 'catalogo:services:v1:',
  profissionaisLista: (pagina: number, tamanho: number): string =>
    'profissionais:v1:list:' + pagina + ':' + tamanho,
  profissionalItem: (id: string): string => 'profissionais:v1:item:' + id,
  profissionaisPrefixo: (): string => 'profissionais:v1:',
  disponibilidade: (profissionalId: string, dia: string): string =>
    'agenda:v1:disponibilidade:' + profissionalId + ':' + dia,
  disponibilidadePrefixo: (profissionalId: string): string =>
    'agenda:v1:disponibilidade:' + profissionalId + ':'
};
