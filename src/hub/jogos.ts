import type { ComponentType } from 'react';
import {
  IlustraCacaPalavras,
  IlustraDamas,
  IlustraDomino,
  IlustraForca,
  IlustraQuebraCabeca,
  IlustraShowDoMilhao,
  IlustraSpider,
  IlustraTopaOuNaoTopa,
  IlustraTruco,
  IlustraUno,
} from './ilustracoes';

export type IdJogo =
  | 'paciencia-spider'
  | 'truco'
  | 'uno'
  | 'damas'
  | 'domino'
  | 'forca'
  | 'caca-palavras'
  | 'quebra-cabeca'
  | 'show-do-milhao'
  | 'topa-ou-nao-topa';

export interface InfoJogo {
  id: IdJogo;
  nome: string;
  rota: string;
  Ilustracao: ComponentType;
}

export interface GrupoJogos {
  rotulo: string;
  jogos: InfoJogo[];
}

const j = (id: IdJogo, nome: string, Ilustracao: ComponentType): InfoJogo => ({ id, nome, rota: `/${id}`, Ilustracao });

/** Os jogos do hub, na ordem e nos grupos do CLAUDE.md (seção 7). */
export const GRUPOS: GrupoJogos[] = [
  {
    rotulo: 'Cartas',
    jogos: [j('paciencia-spider', 'Paciência Spider', IlustraSpider), j('truco', 'Truco', IlustraTruco), j('uno', 'Uno', IlustraUno)],
  },
  {
    rotulo: 'Tabuleiro e Peças',
    jogos: [j('damas', 'Damas Italianas', IlustraDamas), j('domino', 'Dominó', IlustraDomino)],
  },
  {
    rotulo: 'Palavras e Imagens',
    jogos: [
      j('forca', 'Forca', IlustraForca),
      j('caca-palavras', 'Caça-Palavras', IlustraCacaPalavras),
      j('quebra-cabeca', 'Quebra-Cabeça', IlustraQuebraCabeca),
    ],
  },
  {
    rotulo: 'Programas de TV',
    jogos: [j('show-do-milhao', 'Show do Milhão', IlustraShowDoMilhao), j('topa-ou-nao-topa', 'Topa ou Não Topa', IlustraTopaOuNaoTopa)],
  },
];

export const JOGOS: InfoJogo[] = GRUPOS.flatMap((g) => g.jogos);

export function infoDoJogo(id: IdJogo): InfoJogo {
  return JOGOS.find((x) => x.id === id)!;
}
