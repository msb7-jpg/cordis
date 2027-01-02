/**
 * @module slices/bible/ui/components/BibleSearchExplorer
 * @description Explorador bíblico unificado e responsivo (mobile) com desambiguação, intervalos e navegação 3-cliques.
 */

import { BookOpen, Plus } from '@ui/components/ui/icons';
import { Badge } from '@ui/components/ui/badge';
import { Button } from '@ui/components/ui/button';
import { Card } from '@ui/components/ui/card';
import { EmptyState } from '@ui/components/ui/empty-state';
import { SearchInput } from '@ui/components/ui/input';
import { Label } from '@ui/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@ui/components/ui/select';
import { Skeleton } from '@ui/components/ui/skeleton';
import { Surface } from '@ui/components/ui/surface';
import type { BibleLookupResponse, BibleSearchResult } from '../../../contracts/bible-contracts';
import { useBibleExplorer } from '../../hooks/useBibleExplorer';
import { BibleBookChapterBrowser } from '../navigator/BibleBookChapterBrowser';
import { BibleSearchRangeCard } from './BibleSearchRangeCard';

/**
 * Propriedades do explorador bíblico compartilhado (remoto móvel e compatibilidade desktop).
 */
interface BibleSearchExplorerProps {
  layout?: 'desktop' | 'mobile';
  liveReference?: string | null;
  onSelectLookup?: (lookup: BibleLookupResponse, focusVerseIndex?: number) => void;
  onProjectLookup?: (lookup: BibleLookupResponse, verseIndex: number) => void;
  onAddVerseToLiturgy?: (reference: string, version: string) => void;
}

function VerseSuggestionList({
  verses,
  version,
  isMobile,
  liveReference,
  onSelectVerse,
  onAddVerseToLiturgy,
}: {
  verses: BibleSearchResult[];
  version: string;
  isMobile: boolean;
  liveReference?: string | null;
  onSelectVerse: (verse: BibleSearchResult, projectImmediately: boolean) => void;
  onAddVerseToLiturgy?: (reference: string, version: string) => void;
}) {
  if (verses.length === 0) {
    return (
      <EmptyState
        icon={<BookOpen className="h-5 w-5 text-subtle-foreground" />}
        title="Nenhum versículo compatível"
        description="Tente livro e capítulo (ex: Jó 3), intervalo (Jó 3:1-10) ou palavra-chave."
      />
    );
  }
  return (
    <div className="flex flex-col gap-1.5">
      {verses.map(item => {
        const isLive = Boolean(liveReference && liveReference.includes(item.reference));
        return (
          <Card key={item.id} variant={isLive ? 'positive' : 'default'} padding="sm" gap="xs" className="flex flex-col">
            <div className="flex items-start justify-between gap-2">
              <Button
                variant="unstyled"
                size="fill"
                onClick={() => onSelectVerse(item, isMobile)}
                onDoubleClick={() => onSelectVerse(item, true)}
                className="min-w-0 flex-1"
              >
                <span className="flex min-w-0 flex-col gap-1 text-left">
                  <Badge variant="secondary" size="xs" className="w-fit">
                    {item.reference}
                  </Badge>
                  <span className="line-clamp-2 text-caption leading-relaxed text-foreground-soft">{item.text}</span>
                </span>
              </Button>
              {onAddVerseToLiturgy && (
                <Button
                  variant="ghost"
                  size="icon-xs"
                  aria-label={`Adicionar ${item.reference} ao roteiro`}
                  title="Adicionar ao Roteiro"
                  onClick={() => onAddVerseToLiturgy(item.reference, version)}
                  className="shrink-0"
                >
                  <Plus className="h-3.5 w-3.5" />
                </Button>
              )}
            </div>
          </Card>
        );
      })}
    </div>
  );
}

/**
 * Busca e navegação bíblica inteligente padronizada para o console remoto móvel.
 */
export function BibleSearchExplorer({
  layout = 'desktop',
  liveReference = null,
  onSelectLookup,
  onProjectLookup,
  onAddVerseToLiturgy,
}: BibleSearchExplorerProps) {
  const isMobile = layout === 'mobile';
  const explorer = useBibleExplorer({ onSelectLookup, onProjectLookup });
  const hasSearch = explorer.searchQuery.trim().length > 0;
  const versions = explorer.versions.length > 0 ? explorer.versions : [{ id: 'ACF', abbrev: 'ACF' }];

  const content = (
    <>
      <div className="flex items-center gap-2">
        <SearchInput
          size={isMobile ? 'xl' : 'sm'}
          containerClassName="flex-1 min-w-0"
          placeholder="Livro, intervalo ou palavra (ex: Jó 3:1-10)..."
          value={explorer.searchQuery}
          onChange={event => explorer.setSearchQuery(event.target.value)}
        />
        <Select value={explorer.selectedVersion} onValueChange={explorer.setSelectedVersion}>
          <SelectTrigger size={isMobile ? 'touch' : 'sm'} aria-label="Versão bíblica" className="w-24 shrink-0">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {versions.map(ver => (
              <SelectItem key={ver.id} value={ver.id}>
                {ver.abbrev}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {hasSearch ? (
        <div className={isMobile ? 'flex flex-col gap-2' : 'flex max-h-72 flex-col gap-2 overflow-y-auto pr-0.5'}>
          {explorer.suggestedBooks.length > 0 && (
            <div className="flex flex-wrap items-center gap-1">
              {explorer.isAmbiguousBook && (
                <Label size="caption" tone="muted">
                  Qual livro?
                </Label>
              )}
              {explorer.suggestedBooks.map(book => (
                <Button
                  key={book.number}
                  variant={
                    explorer.preferredBookNumber === book.number && !explorer.isAmbiguousBook ? 'subtle' : 'outline'
                  }
                  size={isMobile ? 'touch' : 'xs'}
                  onClick={() => explorer.handlePickBookChip(book)}
                >
                  {book.name}
                </Button>
              ))}
            </div>
          )}
          {explorer.resolvedRangeLookup && (
            <BibleSearchRangeCard
              lookup={explorer.resolvedRangeLookup}
              version={explorer.selectedVersion}
              isMobile={isMobile}
              onAddToLiturgy={onAddVerseToLiturgy}
              onProject={onProjectLookup}
            />
          )}
          {explorer.isLoadingSuggest && explorer.suggestedVerses.length === 0 ? (
            <Skeleton className="h-14 w-full" />
          ) : (
            <VerseSuggestionList
              verses={explorer.suggestedVerses}
              version={explorer.selectedVersion}
              isMobile={isMobile}
              liveReference={liveReference}
              onSelectVerse={(verse, project) => void explorer.handleSelectVerse(verse, project)}
              onAddVerseToLiturgy={onAddVerseToLiturgy}
            />
          )}
        </div>
      ) : (
        <BibleBookChapterBrowser
          books={explorer.filteredBooks}
          selectedBook={explorer.selectedBook}
          testamentFilter={explorer.testamentFilter}
          isLoadingBooks={explorer.isLoadingBooks}
          isMobile={isMobile}
          onChangeTestament={explorer.setTestamentFilter}
          onSelectBook={explorer.selectBook}
          onBackToBooks={explorer.clearBrowseSelection}
          onOpenChapter={(book, chapter, projectFirst) => void explorer.openChapter(book, chapter, projectFirst)}
        />
      )}
    </>
  );

  return isMobile ? (
    <div data-testid="bible-explorer-mobile" className="flex w-full flex-col gap-3">
      {content}
    </div>
  ) : (
    <Surface
      tone="base-subtle"
      border="all"
      radius="lg"
      padding="sm"
      gap="sm"
      data-testid="bible-explorer-desktop"
      className="flex flex-col"
    >
      {content}
    </Surface>
  );
}
