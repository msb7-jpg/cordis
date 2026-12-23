import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

const customTwMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      'font-size': [{ text: ['3xs', '2xs', 'caption', 'ui'] }],
    },
  },
});

/**
 * Mescla classes utilitárias do Tailwind CSS de forma determinística,
 * combinando condicionalidades do clsx com a resolução de conflitos do tailwind-merge
 * e registrando os tokens tipográficos customizados do `@theme`.
 *
 * @param inputs - Lista de classes, booleanos ou expressões condicionais.
 * @returns String unificada de classes CSS sem conflitos.
 */
export function cn(...inputs: ClassValue[]): string {
  return customTwMerge(clsx(inputs));
}
