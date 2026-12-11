import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render } from '@testing-library/react';
import { passouLimiar, resolverClique, resolverSoltura, useClickOrDrag } from './useClickOrDrag';

const regras = {
  podeSelecionar: (o: string) => o.startsWith('peca'),
  destinosValidos: (o: string) => (o === 'peca1' ? ['casaA'] : []),
};

describe('passouLimiar', () => {
  it('só vira arraste depois de 6px', () => {
    expect(passouLimiar(3, 4)).toBe(false); // 5px
    expect(passouLimiar(6, 0)).toBe(false);
    expect(passouLimiar(5, 5)).toBe(true); // ~7px
  });
});

describe('resolverClique', () => {
  it('seleciona uma origem permitida', () => {
    expect(resolverClique(null, { origem: 'peca1' }, regras)).toEqual({ tipo: 'selecionar', id: 'peca1' });
  });
  it('não seleciona o que não pode', () => {
    expect(resolverClique(null, { origem: 'bloqueada' }, regras)).toEqual({ tipo: 'nada' });
  });
  it('clicar de novo na mesma origem desseleciona', () => {
    expect(resolverClique('peca1', { origem: 'peca1' }, regras)).toEqual({ tipo: 'desselecionar' });
  });
  it('move para um destino válido', () => {
    expect(resolverClique('peca1', { destino: 'casaA' }, regras)).toEqual({ tipo: 'mover', origem: 'peca1', destino: 'casaA' });
  });
  it('destino inválido gera jogada inválida', () => {
    expect(resolverClique('peca1', { destino: 'casaB' }, regras)).toEqual({ tipo: 'invalido', origem: 'peca1', destino: 'casaB' });
  });
  it('clicar em outra peça que pode ser escolhida troca a seleção', () => {
    expect(resolverClique('peca1', { origem: 'peca2', destino: 'casaB' }, regras)).toEqual({ tipo: 'selecionar', id: 'peca2' });
  });
});

describe('resolverSoltura', () => {
  it('soltar fora de qualquer destino só volta', () => {
    expect(resolverSoltura('peca1', null, regras)).toEqual({ tipo: 'voltar' });
  });
  it('soltar no próprio lugar só volta', () => {
    expect(resolverSoltura('peca1', 'casaZ', regras, 'casaZ')).toEqual({ tipo: 'voltar' });
  });
  it('soltar em destino válido move', () => {
    expect(resolverSoltura('peca1', 'casaA', regras)).toEqual({ tipo: 'mover', origem: 'peca1', destino: 'casaA' });
  });
  it('soltar em destino inválido é jogada inválida', () => {
    expect(resolverSoltura('peca1', 'casaB', regras)).toEqual({ tipo: 'invalido', origem: 'peca1', destino: 'casaB' });
  });
});

function Tabuleiro({ aoMover, aoInvalido }: { aoMover: (o: string, d: string) => void; aoInvalido: (o: string, d: string) => void }) {
  const cd = useClickOrDrag({ ...regras, aoMover, aoInvalido });
  return (
    <div>
      <div {...cd.propsOrigem('peca1')} data-testid="peca1" data-sel={String(cd.ehSelecionado('peca1'))} />
      <div {...cd.propsDestino('casaA')} data-testid="casaA" data-valido={String(cd.ehDestinoValido('casaA'))} />
      <div {...cd.propsDestino('casaB')} data-testid="casaB" />
    </div>
  );
}

function clicarNaPeca(el: HTMLElement) {
  act(() => {
    fireEvent.pointerDown(el, { button: 0, clientX: 10, clientY: 10 });
    fireEvent.pointerUp(window, { clientX: 10, clientY: 10 });
  });
}

describe('useClickOrDrag (clicar e clicar)', () => {
  it('clica na peça, destaca destinos e move ao clicar no destino', async () => {
    const aoMover = vi.fn();
    const aoInvalido = vi.fn();
    const { getByTestId } = render(<Tabuleiro aoMover={aoMover} aoInvalido={aoInvalido} />);
    clicarNaPeca(getByTestId('peca1'));
    expect(getByTestId('peca1').dataset.sel).toBe('true');
    expect(getByTestId('casaA').dataset.valido).toBe('true');
    await new Promise((r) => setTimeout(r, 5)); // passa a janela anti-clique-duplo
    act(() => {
      fireEvent.click(getByTestId('casaA'));
    });
    expect(aoMover).toHaveBeenCalledTimes(1);
    expect(aoMover).toHaveBeenCalledWith('peca1', 'casaA');
    expect(aoInvalido).not.toHaveBeenCalled();
  });

  it('destino inválido chama aoInvalido', async () => {
    const aoMover = vi.fn();
    const aoInvalido = vi.fn();
    const { getByTestId } = render(<Tabuleiro aoMover={aoMover} aoInvalido={aoInvalido} />);
    clicarNaPeca(getByTestId('peca1'));
    await new Promise((r) => setTimeout(r, 5));
    act(() => {
      fireEvent.click(getByTestId('casaB'));
    });
    expect(aoInvalido).toHaveBeenCalledWith('peca1', 'casaB');
    expect(aoMover).not.toHaveBeenCalled();
  });
});
