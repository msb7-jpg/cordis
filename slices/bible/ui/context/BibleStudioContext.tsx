/**
 * @module slices/bible/ui/context/BibleStudioContext
 * @description Contexto compartilhado do estúdio bíblico para evitar prop drilling entre modal e painéis.
 */

import { createContext, useContext, type ReactNode } from 'react';
import type { useBibleStudioController } from '../hooks/useBibleStudioController';

/** Valor compartilhado pelo contexto do estúdio bíblico. */
export interface BibleStudioContextValue {
  controller: ReturnType<typeof useBibleStudioController>;
  liveVerseNumber: number | null;
}

/** Propriedades do provedor de contexto do estúdio bíblico. */
interface BibleStudioProviderProps {
  value: BibleStudioContextValue;
  children: ReactNode;
}

const BibleStudioContext = createContext<BibleStudioContextValue | null>(null);

/**
 * Provedor do contexto do estúdio bíblico para evitar prop drilling entre modal e painéis.
 *
 * @param props - Propriedades contendo o valor do contexto e elementos filhos.
 * @returns Elemento JSX do provedor de contexto.
 */
export function BibleStudioProvider(props: BibleStudioProviderProps) {
  const { value, children } = props;
  return <BibleStudioContext.Provider value={value}>{children}</BibleStudioContext.Provider>;
}

/**
 * Hook de consumo do contexto do estúdio bíblico.
 *
 * @returns Valor compartilhado do contexto do estúdio bíblico.
 */
export function useBibleStudioContext(): BibleStudioContextValue {
  const ctx = useContext(BibleStudioContext);
  if (!ctx) {
    throw new Error('useBibleStudioContext must be used within a BibleStudioProvider');
  }
  return ctx;
}
