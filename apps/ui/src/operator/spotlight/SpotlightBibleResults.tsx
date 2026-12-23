/**
 * @module ui/operator/spotlight/SpotlightBibleResults
 * @description Grupos de resultados bíblicos (lookup pontual e busca FTS5) para o Spotlight.
 */

import { BookOpen, CornerDownLeft } from '@ui/components/ui/icons';
import { Command } from 'cmdk';
import type { BibleLookupResponse, BibleSearchResult } from '@slices/bible/contracts/bible-contracts';

/**
 * Propriedades do grupo de resultados bíblicos no Spotlight.
 */
interface SpotlightBibleResultsProps {
  bibleLookup?: BibleLookupResponse | null;
  bibleResults?: BibleSearchResult[];
  onExecuteBibleLookup: () => void;
  onSelectBibleSearchItem: (reference: string) => void;
}

/**
 * Renderiza os grupos de Escrituras Sagradas no cmdk.
 */
export function SpotlightBibleResults({
  bibleLookup,
  bibleResults = [],
  onExecuteBibleLookup,
  onSelectBibleSearchItem,
}: SpotlightBibleResultsProps) {
  return (
    <>
      {bibleLookup && (
        <Command.Group heading={`Escrituras Sagradas (${bibleLookup.version})`}>
          <Command.Item
            value={`bible_lookup_${bibleLookup.reference}`}
            onSelect={onExecuteBibleLookup}
            className="flex cursor-pointer flex-col gap-1.5 rounded-lg border border-accent-strong/40 bg-accent-strong/10 p-3 text-foreground-secondary transition data-[selected=true]:bg-accent-strong/25"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-semibold text-foreground-strong">{bibleLookup.reference}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="font-mono text-2xs text-accent-soft">Abrir</span>
                <CornerDownLeft className="h-3 w-3 text-muted-foreground" />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              {bibleLookup.verses.map(verseItem => (
                <p key={verseItem.id} className="text-xs leading-relaxed text-foreground-soft">
                  <span className="mr-1.5 font-mono font-bold text-accent">{verseItem.verse}.</span>
                  {verseItem.text}
                </p>
              ))}
            </div>
          </Command.Item>
        </Command.Group>
      )}

      {bibleResults.length > 0 && (
        <Command.Group heading="Versículos Bíblicos Encontrados">
          {bibleResults.map(verseResult => (
            <Command.Item
              key={verseResult.id}
              value={`bible_search_${verseResult.id}`}
              onSelect={() => onSelectBibleSearchItem(verseResult.reference)}
              className="flex cursor-pointer flex-col gap-0.5 rounded-lg px-3 py-2 text-xs text-foreground-soft transition data-[selected=true]:bg-accent-strong/20 data-[selected=true]:text-foreground-strong"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono font-semibold text-accent-soft">{verseResult.reference}</span>
                <span className="font-mono text-2xs text-subtle-foreground">ACF</span>
              </div>
              {verseResult.snippet ? (
                <p
                  className="text-xs leading-relaxed text-foreground-soft"
                  dangerouslySetInnerHTML={{ __html: verseResult.snippet }}
                />
              ) : (
                <p className="text-xs leading-relaxed text-foreground-soft">{verseResult.text}</p>
              )}
            </Command.Item>
          ))}
        </Command.Group>
      )}
    </>
  );
}
