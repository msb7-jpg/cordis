/**
 * @module slices/navigation/contracts/text-sanitizer
 * @description Higienizador de letras e textos projetáveis para telões e auditórios.
 */

const SECTION_TAG_REGEX =
  /^\s*\[(verso|verse|v\d*|\d+|coro|chorus|refrão|refrao|ponte|bridge|intro|final|outro|solo|tag|ministração|ministracao)[\s\w-]*\]\s*$/i;

/**
 * Remove cabeçalhos e tags de seções intrusivas de uma linha de texto.
 *
 * @param line - Linha individual de texto musical ou aviso.
 * @returns Linha higienizada ou string vazia caso seja uma tag de controle musical.
 */
export function sanitizeLine(line: string): string {
  if (!line) return '';
  const trimmed = line.trim();

  if (SECTION_TAG_REGEX.test(trimmed)) {
    return '';
  }

  const cleanedLeadingTag = trimmed.replace(
    /^\[(verso|verse|v\d*|\d+|coro|chorus|refrão|refrao|ponte|bridge|intro|final|outro|solo)[\s\w-]*\]\s*/i,
    '',
  );
  return cleanedLeadingTag.trim();
}

/**
 * Higieniza uma coleção de linhas ou estrofe completa para projeção limpa.
 *
 * @param lines - Array com as linhas originais do slide.
 * @returns Array de linhas prontas para exibição visual no projetor.
 */
export function sanitizeSlideLines(lines: string[]): string[] {
  if (!lines || lines.length === 0) return [];

  const sanitized: string[] = [];

  for (const rawLine of lines) {
    const cleaned = sanitizeLine(rawLine);
    if (cleaned.length > 0) {
      sanitized.push(cleaned);
    }
  }

  return sanitized;
}
