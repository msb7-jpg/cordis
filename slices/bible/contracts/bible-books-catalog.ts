/**
 * @module slices/bible/contracts/bible-books-catalog
 * @description Catálogo canônico único dos 66 livros bíblicos em português com resolução léxica determinística e desambiguação.
 */

/**
 * Definição canônica de um livro bíblico para parsing, prefixos e desambiguação.
 */
export interface CanonicalBookEntry {
  number: number;
  name: string;
  abbreviation: string;
  testament: 'AT' | 'NT';
  aliases: readonly string[];
  exactAccentedAliases?: readonly string[];
}

/**
 * Resultado da resolução de candidatos para um token textual de livro bíblico.
 */
interface BookCandidateResolution {
  books: CanonicalBookEntry[];
  isAmbiguous: boolean;
}

export const CANONICAL_BOOK_LIST: readonly CanonicalBookEntry[] = [
  // Antigo Testamento (1–39)
  { number: 1, name: 'Gênesis', abbreviation: 'Gn', testament: 'AT', aliases: ['gn', 'gen', 'genesis'] },
  { number: 2, name: 'Êxodo', abbreviation: 'Êx', testament: 'AT', aliases: ['ex', 'exo', 'exodo'] },
  { number: 3, name: 'Levítico', abbreviation: 'Lv', testament: 'AT', aliases: ['lv', 'lev', 'levitico'] },
  { number: 4, name: 'Números', abbreviation: 'Nm', testament: 'AT', aliases: ['nm', 'num', 'numeros'] },
  {
    number: 5,
    name: 'Deuteronômio',
    abbreviation: 'Dt',
    testament: 'AT',
    aliases: ['dt', 'deu', 'deut', 'deuteronomio'],
  },
  { number: 6, name: 'Josué', abbreviation: 'Js', testament: 'AT', aliases: ['js', 'jos', 'josue'] },
  { number: 7, name: 'Juízes', abbreviation: 'Jz', testament: 'AT', aliases: ['jz', 'jui', 'juiz', 'juizes'] },
  { number: 8, name: 'Rute', abbreviation: 'Rt', testament: 'AT', aliases: ['rt', 'rut', 'rute'] },
  {
    number: 9,
    name: '1 Samuel',
    abbreviation: '1Sm',
    testament: 'AT',
    aliases: ['1sm', '1sam', '1samuel'],
  },
  {
    number: 10,
    name: '2 Samuel',
    abbreviation: '2Sm',
    testament: 'AT',
    aliases: ['2sm', '2sam', '2samuel'],
  },
  { number: 11, name: '1 Reis', abbreviation: '1Rs', testament: 'AT', aliases: ['1rs', '1rei', '1reis'] },
  { number: 12, name: '2 Reis', abbreviation: '2Rs', testament: 'AT', aliases: ['2rs', '2rei', '2reis'] },
  {
    number: 13,
    name: '1 Crônicas',
    abbreviation: '1Cr',
    testament: 'AT',
    aliases: ['1cr', '1cro', '1cron', '1cronicas'],
  },
  {
    number: 14,
    name: '2 Crônicas',
    abbreviation: '2Cr',
    testament: 'AT',
    aliases: ['2cr', '2cro', '2cron', '2cronicas'],
  },
  { number: 15, name: 'Esdras', abbreviation: 'Ed', testament: 'AT', aliases: ['ed', 'esd', 'esdras'] },
  { number: 16, name: 'Neemias', abbreviation: 'Ne', testament: 'AT', aliases: ['ne', 'nee', 'neemias'] },
  { number: 17, name: 'Ester', abbreviation: 'Et', testament: 'AT', aliases: ['et', 'est', 'ester'] },
  {
    number: 18,
    name: 'Jó',
    abbreviation: 'Jó',
    testament: 'AT',
    aliases: ['jo', 'job'],
    exactAccentedAliases: ['jó'],
  },
  {
    number: 19,
    name: 'Salmos',
    abbreviation: 'Sl',
    testament: 'AT',
    aliases: ['sl', 'sal', 'salmo', 'salmos'],
  },
  {
    number: 20,
    name: 'Provérbios',
    abbreviation: 'Pv',
    testament: 'AT',
    aliases: ['pv', 'pro', 'prov', 'proverbio', 'proverbios'],
  },
  {
    number: 21,
    name: 'Eclesiastes',
    abbreviation: 'Ec',
    testament: 'AT',
    aliases: ['ec', 'ecl', 'eclesiastes'],
  },
  {
    number: 22,
    name: 'Cânticos',
    abbreviation: 'Ct',
    testament: 'AT',
    aliases: ['ct', 'cant', 'cantares', 'canticos', 'canticodoscanticos', 'canticosdoscanticos', 'cantaresdesalomao'],
  },
  { number: 23, name: 'Isaías', abbreviation: 'Is', testament: 'AT', aliases: ['is', 'isa', 'isaias'] },
  { number: 24, name: 'Jeremias', abbreviation: 'Jr', testament: 'AT', aliases: ['jr', 'jer', 'jeremias'] },
  {
    number: 25,
    name: 'Lamentações',
    abbreviation: 'Lm',
    testament: 'AT',
    aliases: ['lm', 'lam', 'lamentacoes', 'lamentacoesdejeremias'],
  },
  { number: 26, name: 'Ezequiel', abbreviation: 'Ez', testament: 'AT', aliases: ['ez', 'eze', 'ezequiel'] },
  { number: 27, name: 'Daniel', abbreviation: 'Dn', testament: 'AT', aliases: ['dn', 'dan', 'daniel'] },
  { number: 28, name: 'Oséias', abbreviation: 'Os', testament: 'AT', aliases: ['os', 'ose', 'oseias', 'oseas'] },
  { number: 29, name: 'Joel', abbreviation: 'Jl', testament: 'AT', aliases: ['jl', 'joe', 'joel'] },
  { number: 30, name: 'Amós', abbreviation: 'Am', testament: 'AT', aliases: ['am', 'amo', 'amos'] },
  { number: 31, name: 'Obadias', abbreviation: 'Ob', testament: 'AT', aliases: ['ob', 'oba', 'obadias'] },
  { number: 32, name: 'Jonas', abbreviation: 'Jn', testament: 'AT', aliases: ['jn', 'jon', 'jonas'] },
  { number: 33, name: 'Miquéias', abbreviation: 'Mq', testament: 'AT', aliases: ['mq', 'miq', 'miqueias', 'miqueas'] },
  { number: 34, name: 'Naum', abbreviation: 'Na', testament: 'AT', aliases: ['na', 'nau', 'naum'] },
  { number: 35, name: 'Habacuque', abbreviation: 'Hc', testament: 'AT', aliases: ['hc', 'hab', 'habacuque'] },
  { number: 36, name: 'Sofonias', abbreviation: 'Sf', testament: 'AT', aliases: ['sf', 'sof', 'sofonias'] },
  { number: 37, name: 'Ageu', abbreviation: 'Ag', testament: 'AT', aliases: ['ag', 'age', 'ageu'] },
  { number: 38, name: 'Zacarias', abbreviation: 'Zc', testament: 'AT', aliases: ['zc', 'zac', 'zacarias'] },
  { number: 39, name: 'Malaquias', abbreviation: 'Ml', testament: 'AT', aliases: ['ml', 'mal', 'malaquias'] },

  // Novo Testamento (40–66)
  { number: 40, name: 'Mateus', abbreviation: 'Mt', testament: 'NT', aliases: ['mt', 'mat', 'mateus'] },
  { number: 41, name: 'Marcos', abbreviation: 'Mc', testament: 'NT', aliases: ['mc', 'mar', 'marcos'] },
  { number: 42, name: 'Lucas', abbreviation: 'Lc', testament: 'NT', aliases: ['lc', 'luc', 'lucas'] },
  { number: 43, name: 'João', abbreviation: 'Jo', testament: 'NT', aliases: ['jo', 'joa', 'joao'] },
  { number: 44, name: 'Atos', abbreviation: 'At', testament: 'NT', aliases: ['at', 'ato', 'atos', 'atosdosapostolos'] },
  { number: 45, name: 'Romanos', abbreviation: 'Rm', testament: 'NT', aliases: ['rm', 'rom', 'romanos'] },
  {
    number: 46,
    name: '1 Coríntios',
    abbreviation: '1Co',
    testament: 'NT',
    aliases: ['1co', '1cor', '1corintios'],
  },
  {
    number: 47,
    name: '2 Coríntios',
    abbreviation: '2Co',
    testament: 'NT',
    aliases: ['2co', '2cor', '2corintios'],
  },
  { number: 48, name: 'Gálatas', abbreviation: 'Gl', testament: 'NT', aliases: ['gl', 'gal', 'galatas'] },
  {
    number: 49,
    name: 'Efésios',
    abbreviation: 'Ef',
    testament: 'NT',
    aliases: ['ef', 'efe', 'efes', 'efesios'],
  },
  {
    number: 50,
    name: 'Filipenses',
    abbreviation: 'Fp',
    testament: 'NT',
    aliases: ['fp', 'fl', 'fil', 'filip', 'filipenses'],
  },
  {
    number: 51,
    name: 'Colossenses',
    abbreviation: 'Cl',
    testament: 'NT',
    aliases: ['cl', 'col', 'colossenses'],
  },
  {
    number: 52,
    name: '1 Tessalonicenses',
    abbreviation: '1Ts',
    testament: 'NT',
    aliases: ['1ts', '1tes', '1tess', '1tessalonicenses'],
  },
  {
    number: 53,
    name: '2 Tessalonicenses',
    abbreviation: '2Ts',
    testament: 'NT',
    aliases: ['2ts', '2tes', '2tess', '2tessalonicenses'],
  },
  {
    number: 54,
    name: '1 Timóteo',
    abbreviation: '1Tm',
    testament: 'NT',
    aliases: ['1tm', '1tim', '1timoteo'],
  },
  {
    number: 55,
    name: '2 Timóteo',
    abbreviation: '2Tm',
    testament: 'NT',
    aliases: ['2tm', '2tim', '2timoteo'],
  },
  { number: 56, name: 'Tito', abbreviation: 'Tt', testament: 'NT', aliases: ['tt', 'tit', 'tito'] },
  {
    number: 57,
    name: 'Filemom',
    abbreviation: 'Fm',
    testament: 'NT',
    aliases: ['fm', 'flm', 'filem', 'filemom'],
  },
  { number: 58, name: 'Hebreus', abbreviation: 'Hb', testament: 'NT', aliases: ['hb', 'heb', 'hebreus'] },
  { number: 59, name: 'Tiago', abbreviation: 'Tg', testament: 'NT', aliases: ['tg', 'tia', 'tiago'] },
  { number: 60, name: '1 Pedro', abbreviation: '1Pe', testament: 'NT', aliases: ['1pe', '1ped', '1pedro'] },
  { number: 61, name: '2 Pedro', abbreviation: '2Pe', testament: 'NT', aliases: ['2pe', '2ped', '2pedro'] },
  { number: 62, name: '1 João', abbreviation: '1Jo', testament: 'NT', aliases: ['1jo', '1joa', '1joao'] },
  { number: 63, name: '2 João', abbreviation: '2Jo', testament: 'NT', aliases: ['2jo', '2joa', '2joao'] },
  { number: 64, name: '3 João', abbreviation: '3Jo', testament: 'NT', aliases: ['3jo', '3joa', '3joao'] },
  { number: 65, name: 'Judas', abbreviation: 'Jd', testament: 'NT', aliases: ['jd', 'jud', 'judas'] },
  {
    number: 66,
    name: 'Apocalipse',
    abbreviation: 'Ap',
    testament: 'NT',
    aliases: ['ap', 'apo', 'apoc', 'apocalipse'],
  },
];

/**
 * Livros com capítulo único (Obadias, Filemom, 2 João, 3 João, Judas): aceitam `Judas 24` como `Judas 1:24`.
 */
export const SINGLE_CHAPTER_BOOK_NUMBERS: ReadonlySet<number> = new Set([31, 57, 63, 64, 65]);

const BOOK_BY_NUMBER = new Map<number, CanonicalBookEntry>(CANONICAL_BOOK_LIST.map(entry => [entry.number, entry]));

/**
 * Normaliza um token de livro removendo espaços, pontos, marcadores ordinais e acentos.
 *
 * @param rawText - Texto bruto informado pelo usuário.
 * @returns Chave normalizada em minúsculas sem acentos ou pontuação.
 */
function normalizeBibleToken(rawText: string): string {
  return rawText
    .trim()
    .toLowerCase()
    .replace(/^([1-3])[ºªo]\s*/u, '$1')
    .replace(/[.\s]+/g, '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

/**
 * Localiza um livro canônico pelo número oficial (1–66).
 *
 * @param bookNumber - Número canônico do livro.
 * @returns Entrada do catálogo ou undefined.
 */
export function findCanonicalBookByNumber(bookNumber: number): CanonicalBookEntry | undefined {
  return BOOK_BY_NUMBER.get(bookNumber);
}

function appendUnique(target: CanonicalBookEntry[], seen: Set<number>, entry: CanonicalBookEntry): void {
  if (seen.has(entry.number)) return;
  seen.add(entry.number);
  target.push(entry);
}

function collectNormalizedKeys(entry: CanonicalBookEntry): string[] {
  return [normalizeBibleToken(entry.abbreviation), normalizeBibleToken(entry.name), ...entry.aliases];
}

/**
 * Resolve livros candidatos em 4 níveis determinísticos, preservando `Jó` acentuado e sinalizando ambiguidades como `jo`.
 *
 * @param rawToken - Nome ou abreviação digitada (ex: "Jó", "jo", "1 Cor", "sal").
 * @returns Candidatos ordenados por relevância e flag `isAmbiguous`.
 */
export function resolveBookCandidates(rawToken: string): BookCandidateResolution {
  const trimmedLower = rawToken.trim().toLowerCase().replace(/\.+$/g, '');
  if (!trimmedLower) return { books: [], isAmbiguous: false };

  // Nível 1: Match exato preservando acento (ex: "jó" sempre resolve imediatamente para Jó).
  const accentedMatch = CANONICAL_BOOK_LIST.find(entry =>
    entry.exactAccentedAliases?.some(alias => alias === trimmedLower),
  );
  if (accentedMatch) {
    return { books: [accentedMatch], isAmbiguous: false };
  }

  const clean = normalizeBibleToken(rawToken);
  if (!clean) return { books: [], isAmbiguous: false };

  const exactMatches: CanonicalBookEntry[] = [];
  const prefixMatches: CanonicalBookEntry[] = [];
  const containsMatches: CanonicalBookEntry[] = [];
  const seenExact = new Set<number>();
  const seenPrefix = new Set<number>();
  const seenContains = new Set<number>();

  for (const entry of CANONICAL_BOOK_LIST) {
    const keys = collectNormalizedKeys(entry);
    if (keys.some(key => key === clean)) {
      appendUnique(exactMatches, seenExact, entry);
    } else if (keys.some(key => key.startsWith(clean))) {
      appendUnique(prefixMatches, seenPrefix, entry);
    } else if (keys.some(key => key.includes(clean))) {
      appendUnique(containsMatches, seenContains, entry);
    }
  }

  // Nível 2: Match exato sem acento. "jo" casa João (abbrev) e Jó (nome) → mantém João primeiro com isAmbiguous: true.
  if (exactMatches.length === 1) {
    return { books: exactMatches, isAmbiguous: false };
  }
  if (exactMatches.length > 1) {
    const orderedExact = [...exactMatches].sort((left, right) => {
      const leftExactAccentedAbbrev = left.abbreviation.toLowerCase() === trimmedLower ? 0 : 1;
      const rightExactAccentedAbbrev = right.abbreviation.toLowerCase() === trimmedLower ? 0 : 1;
      if (leftExactAccentedAbbrev !== rightExactAccentedAbbrev) {
        return leftExactAccentedAbbrev - rightExactAccentedAbbrev;
      }
      const leftAbbrev = normalizeBibleToken(left.abbreviation) === clean ? 0 : 1;
      const rightAbbrev = normalizeBibleToken(right.abbreviation) === clean ? 0 : 1;
      return leftAbbrev !== rightAbbrev ? leftAbbrev - rightAbbrev : left.number - right.number;
    });
    const combined: CanonicalBookEntry[] = [];
    const seen = new Set<number>();
    for (const entry of orderedExact) appendUnique(combined, seen, entry);
    for (const entry of prefixMatches) appendUnique(combined, seen, entry);
    return { books: combined, isAmbiguous: true };
  }

  // Nível 3: Prefixo único ou ambíguo.
  if (prefixMatches.length > 0) {
    return { books: prefixMatches, isAmbiguous: prefixMatches.length > 1 };
  }

  // Nível 4: Substring.
  return { books: containsMatches, isAmbiguous: containsMatches.length > 1 };
}
