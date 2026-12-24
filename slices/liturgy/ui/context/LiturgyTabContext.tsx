/**
 * @module slices/liturgy/ui/context/LiturgyTabContext
 * @description Contexto compartilhado das abas da coluna de liturgia para eliminar prop drilling.
 */

import { createContext, useContext, type ReactNode } from 'react';
import type { LiturgyProjectionOptions, LiturgySongOptions, LiturgyBibleOptions } from '../types/liturgy-column-types';

/** Valor compartilhado pelo contexto das abas da coluna de liturgia. */
export interface LiturgyTabContextValue {
  projection: LiturgyProjectionOptions;
  songs: LiturgySongOptions;
  bible: LiturgyBibleOptions;
}

/** Propriedades do provedor de contexto de abas de liturgia. */
interface LiturgyTabProviderProps {
  value: LiturgyTabContextValue;
  children: ReactNode;
}

const LiturgyTabContext = createContext<LiturgyTabContextValue | null>(null);

/**
 * Provedor do contexto das abas do roteiro e navegador de conteúdo.
 *
 * @param props - Propriedades contendo o valor do contexto e elementos filhos.
 * @returns Elemento JSX do provedor de contexto.
 */
export function LiturgyTabProvider(props: LiturgyTabProviderProps) {
  const { value, children } = props;
  return <LiturgyTabContext.Provider value={value}>{children}</LiturgyTabContext.Provider>;
}

/**
 * Hook de consumo do contexto de abas de liturgia.
 *
 * @returns Valor compartilhado do contexto de abas de liturgia.
 */
export function useLiturgyTabContext(): LiturgyTabContextValue {
  const ctx = useContext(LiturgyTabContext);
  if (!ctx) {
    throw new Error('useLiturgyTabContext must be used within a LiturgyTabProvider');
  }
  return ctx;
}
