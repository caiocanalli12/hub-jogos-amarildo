import { lazy, Suspense, useEffect, type ReactNode } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { HubPage } from './hub/HubPage';
import { NaoEncontrada } from './hub/NaoEncontrada';

// Cada jogo é carregado sob demanda: o hub abre rápido.
const importar = {
  pacienciaSpider: () => import('./games/paciencia-spider'),
  truco: () => import('./games/truco'),
  uno: () => import('./games/uno'),
  damas: () => import('./games/damas'),
  domino: () => import('./games/domino'),
  forca: () => import('./games/forca'),
  cacaPalavras: () => import('./games/caca-palavras'),
  quebraCabeca: () => import('./games/quebra-cabeca'),
  showDoMilhao: () => import('./games/show-do-milhao'),
  topaOuNaoTopa: () => import('./games/topa-ou-nao-topa'),
};

const PacienciaSpider = lazy(importar.pacienciaSpider);
const Truco = lazy(importar.truco);
const Uno = lazy(importar.uno);
const Damas = lazy(importar.damas);
const Domino = lazy(importar.domino);
const Forca = lazy(importar.forca);
const CacaPalavras = lazy(importar.cacaPalavras);
const QuebraCabeca = lazy(importar.quebraCabeca);
const ShowDoMilhao = lazy(importar.showDoMilhao);
const TopaOuNaoTopa = lazy(importar.topaOuNaoTopa);
// Vitrine de componentes: só existe em desenvolvimento (fica fora do build de produção).
const Componentes = import.meta.env.DEV ? lazy(() => import('./dev/Componentes')) : null;

/** Depois que o hub já apareceu, baixa os jogos em segundo plano: o clique abre na hora. */
function usePreCarregarJogos() {
  useEffect(() => {
    const t = window.setTimeout(() => {
      Object.values(importar).forEach((carregar) => void carregar().catch(() => undefined));
    }, 2500);
    return () => window.clearTimeout(t);
  }, []);
}

/** Transição de página suave: fade + zoom leve. */
function Pagina({ children }: { children: ReactNode }) {
  return (
    <motion.div
      // Zoom leve (para dentro) em vez de deslocar: nunca cria barra de rolagem na transição.
      initial={{ opacity: 0, scale: 0.985 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.985 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

function Carregando() {
  return <div style={{ height: '100vh' }} aria-busy="true" />;
}

export function App() {
  const location = useLocation();
  usePreCarregarJogos();
  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence mode="wait">
        <Suspense fallback={<Carregando />} key={location.pathname}>
          <Pagina>
            <Routes location={location}>
              <Route path="/" element={<HubPage />} />
              <Route path="/paciencia-spider" element={<PacienciaSpider />} />
              <Route path="/truco" element={<Truco />} />
              <Route path="/uno" element={<Uno />} />
              <Route path="/damas" element={<Damas />} />
              <Route path="/domino" element={<Domino />} />
              <Route path="/forca" element={<Forca />} />
              <Route path="/caca-palavras" element={<CacaPalavras />} />
              <Route path="/quebra-cabeca" element={<QuebraCabeca />} />
              <Route path="/show-do-milhao" element={<ShowDoMilhao />} />
              <Route path="/topa-ou-nao-topa" element={<TopaOuNaoTopa />} />
              {Componentes && <Route path="/dev/componentes" element={<Componentes />} />}
              <Route path="*" element={<NaoEncontrada />} />
            </Routes>
          </Pagina>
        </Suspense>
      </AnimatePresence>
    </MotionConfig>
  );
}
