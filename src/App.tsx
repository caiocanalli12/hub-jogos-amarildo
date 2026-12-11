import { lazy, Suspense, useEffect, type ReactNode } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { HubPage } from './hub/HubPage';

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
const Componentes = lazy(() => import('./dev/Componentes'));

/** Depois que o hub já apareceu, baixa os jogos em segundo plano: o clique abre na hora. */
function usePreCarregarJogos() {
  useEffect(() => {
    const t = window.setTimeout(() => {
      Object.values(importar).forEach((carregar) => void carregar().catch(() => undefined));
    }, 2500);
    return () => window.clearTimeout(t);
  }, []);
}

/** Transição de página suave: fade + leve subida. */
function Pagina({ children }: { children: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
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
              <Route path="/dev/componentes" element={<Componentes />} />
              <Route path="*" element={<HubPage />} />
            </Routes>
          </Pagina>
        </Suspense>
      </AnimatePresence>
    </MotionConfig>
  );
}
