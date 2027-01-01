import type {
  Book,
  BookMetadata,
  EngagementLevel,
  EngagementPreference,
  InquiryMemoryEntry,
  Note,
  NotebookData,
  NotebookPageData,
  Quote,
  QuizFrequency,
  QuizSettings,
} from '../types';

const QUIZ_SETTINGS_KEY = 'zizhi-quiz-settings';
const QUIZ_HISTORY_KEY = 'zizhi-quiz-history';
const INQUIRY_MEMORY_KEY = 'zizhi-inquiry-memory';
const ADAPTIVE_LEVEL_KEY = 'zizhi-inquiry-level';

export const DEFAULT_QUIZ_SETTINGS: QuizSettings = {
  enabled: true,
  questionCount: 3,
  frequency: 'daily',
  engagementPreference: 'auto',
};

const FREQUENCY_MS: Record<Exclude<QuizFrequency, 'always'>, number> = {
  daily: 24 * 60 * 60 * 1000,
  weekly: 7 * 24 * 60 * 60 * 1000,
  monthly: 30 * 24 * 60 * 60 * 1000,
};

export const loadQuizSettings = (): QuizSettings => {
  try {
    const raw = localStorage.getItem(QUIZ_SETTINGS_KEY);
    if (!raw) return DEFAULT_QUIZ_SETTINGS;
    const parsed = JSON.parse(raw);
    const questionCount = [1, 3, 5].includes(parsed?.questionCount)
      ? (parsed.questionCount as 1 | 3 | 5)
      : DEFAULT_QUIZ_SETTINGS.questionCount;
    const frequency = ['always', 'daily', 'weekly', 'monthly'].includes(parsed?.frequency)
      ? (parsed.frequency as QuizFrequency)
      : DEFAULT_QUIZ_SETTINGS.frequency;
    const engagementPreference = ['auto', 'exploration', 'deeper_thinking', 'intellectual_challenge'].includes(
      parsed?.engagementPreference
    )
      ? (parsed.engagementPreference as EngagementPreference)
      : DEFAULT_QUIZ_SETTINGS.engagementPreference;
    return {
      enabled: typeof parsed?.enabled === 'boolean' ? parsed.enabled : DEFAULT_QUIZ_SETTINGS.enabled,
      questionCount,
      frequency,
      engagementPreference,
    };
  } catch {
    return DEFAULT_QUIZ_SETTINGS;
  }
};

export const saveQuizSettings = (settings: QuizSettings): void => {
  try {
    localStorage.setItem(QUIZ_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
};

export const loadAdaptiveEngagementLevel = (): EngagementLevel => {
  try {
    const raw = localStorage.getItem(ADAPTIVE_LEVEL_KEY);
    if (raw === 'exploration' || raw === 'deeper_thinking' || raw === 'intellectual_challenge') {
      return raw;
    }
    return 'deeper_thinking';
  } catch {
    return 'deeper_thinking';
  }
};

export const saveAdaptiveEngagementLevel = (level: EngagementLevel): void => {
  try {
    localStorage.setItem(ADAPTIVE_LEVEL_KEY, level);
  } catch {
    // Ignore storage quota errors
  }
};

export const resolveEffectiveEngagementLevel = (settings: QuizSettings): EngagementLevel => {
  if (settings.engagementPreference === 'auto') {
    return loadAdaptiveEngagementLevel();
  }
  return settings.engagementPreference;
};

const loadQuizHistory = (): Record<string, number> => {
  try {
    const raw = localStorage.getItem(QUIZ_HISTORY_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
};

export const markQuizShown = (bookKey: string): void => {
  try {
    const history = loadQuizHistory();
    history[bookKey] = Date.now();
    localStorage.setItem(QUIZ_HISTORY_KEY, JSON.stringify(history));
  } catch {
    // Ignore storage quota errors
  }
};

const loadAllInquiryMemory = (): Record<string, InquiryMemoryEntry[]> => {
  try {
    const raw = localStorage.getItem(INQUIRY_MEMORY_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
};

export const loadBookInquiryMemory = (bookKey: string): InquiryMemoryEntry[] => {
  const all = loadAllInquiryMemory();
  const entries = all[bookKey];
  return Array.isArray(entries) ? entries : [];
};

export const saveBookInquiryMemoryEntry = (bookKey: string, entry: InquiryMemoryEntry): void => {
  try {
    const all = loadAllInquiryMemory();
    const existing = Array.isArray(all[bookKey]) ? all[bookKey] : [];
    const deduped = existing.filter(
      (e) => e.questionPrompt.trim().toLowerCase() !== entry.questionPrompt.trim().toLowerCase()
    );
    all[bookKey] = [entry, ...deduped].slice(0, 14);
    localStorage.setItem(INQUIRY_MEMORY_KEY, JSON.stringify(all));
  } catch {
    // Ignore storage quota errors
  }
};

export const hasDecentBookProgress = (
  book: Pick<Book, 'progress' | 'lastChapterIndex'>,
  highlightsCount: number,
  notesCount: number
): boolean => {
  const progress = typeof book.progress === 'number' && !isNaN(book.progress) ? book.progress : 0;
  const chapterIndex = typeof book.lastChapterIndex === 'number' && book.lastChapterIndex >= 0 ? book.lastChapterIndex : 0;
  if (chapterIndex >= 1 || progress >= 0.08) return true;
  if (progress >= 0.03 && highlightsCount + notesCount >= 1) return true;
  return false;
};

export const shouldTriggerQuizForBook = (
  book: Pick<Book, 'id' | 'title' | 'author' | 'progress' | 'lastChapterIndex'>,
  bookKey: string,
  highlightsCount: number,
  notesCount: number,
  settings: QuizSettings
): boolean => {
  if (!settings.enabled) return false;
  if (!hasDecentBookProgress(book, highlightsCount, notesCount)) return false;
  if (settings.frequency === 'always') return true;

  const history = loadQuizHistory();
  const lastShown = history[bookKey] || history[book.id] || 0;
  if (!lastShown) return true;

  const cooldownMs = FREQUENCY_MS[settings.frequency];
  return Date.now() - lastShown >= cooldownMs;
};

const stripPlainText = (raw: string): string => {
  if (!raw) return '';
  return raw
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
};

export const extractNotebookPlainText = (notebook: NotebookData | null): string => {
  if (!notebook) return '';
  const chunks: string[] = [];

  if (notebook.pages) {
    try {
      const parsedPages = JSON.parse(notebook.pages) as NotebookPageData[];
      if (Array.isArray(parsedPages)) {
        parsedPages.forEach((p) => {
          const text = stripPlainText(p?.text || '');
          if (text) chunks.push(text);
          if (Array.isArray(p?.stickyNotes)) {
            p.stickyNotes.forEach((sn) => {
              const sText = (sn?.text || '').trim();
              if (sText) chunks.push(`Sticky note: ${sText}`);
            });
          }
        });
      }
    } catch {
      // ignore malformed notebook pages JSON
    }
  }

  if (chunks.length === 0 && notebook.stickyNotes) {
    try {
      const parsedStickies = JSON.parse(notebook.stickyNotes);
      if (Array.isArray(parsedStickies)) {
        parsedStickies.forEach((sn: any) => {
          const sText = (sn?.text || '').trim();
          if (sText) chunks.push(`Sticky note: ${sText}`);
        });
      }
    } catch {
      // ignore malformed sticky note JSON
    }
  }

  return chunks.join('\n').slice(0, 1400);
};

export interface BookQuizContextPayload {
  title: string;
  author: string;
  genre: string;
  progressPercent: number;
  chaptersReadCount: number;
  totalChapters: number;
  engagementLevel: EngagementLevel;
  highlights: { text: string }[];
  notes: { quoteText: string; note: string }[];
  notebookNotes: string;
  recentChapter: { chapterLabel: string; excerpt: string } | null;
  readExcerpts: { chapterLabel: string; excerpt: string }[];
  otherBooksContext: { title: string; author: string; snippet: string; kind: 'highlight' | 'note' }[];
  priorDiscussions: { prompt: string; strategy: string; focusArea: string; userTakeaway?: string }[];
}

export const buildQuizContextPayload = (options: {
  book: Book;
  bookKey: string;
  bookQuotes: Quote[];
  bookNotes: Note[];
  allQuotes: Quote[];
  allNotes: Note[];
  otherBooks: BookMetadata[];
  notebookNotes: string;
  engagementLevel: EngagementLevel;
  sessionAsked?: InquiryMemoryEntry[];
}): BookQuizContextPayload => {
  const {
    book,
    bookKey,
    bookQuotes,
    bookNotes,
    allQuotes,
    allNotes,
    otherBooks,
    notebookNotes,
    engagementLevel,
    sessionAsked = [],
  } = options;

  const totalChapters = Array.isArray(book.chapters) ? book.chapters.length : 0;
  const progress = typeof book.progress === 'number' && !isNaN(book.progress)
    ? Math.max(0, Math.min(1, book.progress))
    : 0;

  let lastReadIdx = typeof book.lastChapterIndex === 'number' && book.lastChapterIndex >= 0
    ? Math.min(totalChapters - 1, book.lastChapterIndex)
    : Math.min(totalChapters - 1, Math.floor(progress * Math.max(1, totalChapters)));

  if (totalChapters > 0 && lastReadIdx < 0) lastReadIdx = 0;

  const chaptersReadSlice = totalChapters > 0 ? book.chapters.slice(0, lastReadIdx + 1) : [];

  const getCleanChapterText = (chap: Book['chapters'][number]): string => {
    return chap.textContent && chap.textContent.trim().length > 0
      ? chap.textContent.replace(/\s+/g, ' ').trim()
      : stripPlainText(chap.html || '');
  };

  // Fuller excerpt for the most recently reached chapter so questions feel immediate
  let recentChapter: { chapterLabel: string; excerpt: string } | null = null;
  for (let i = chaptersReadSlice.length - 1; i >= 0; i--) {
    const chap = chaptersReadSlice[i];
    const clean = getCleanChapterText(chap);
    if (clean.length >= 80) {
      recentChapter = {
        chapterLabel: (chap.label || `Section ${i + 1}`).slice(0, 120),
        excerpt: clean.slice(0, 1800),
      };
      break;
    }
  }

  // Sample earlier read chapters for intra-book connections (strictly up to lastReadIdx)
  const earlierChapters = chaptersReadSlice.slice(0, Math.max(0, chaptersReadSlice.length - 1));
  const maxEarlierSamples = 5;
  let sampledEarlier = earlierChapters;
  if (earlierChapters.length > maxEarlierSamples) {
    const step = (earlierChapters.length - 1) / (maxEarlierSamples - 1);
    sampledEarlier = Array.from({ length: maxEarlierSamples }, (_, i) =>
      earlierChapters[Math.round(i * step)]
    );
  }

  const readExcerpts = sampledEarlier
    .map((chap, idx) => ({
      chapterLabel: (chap.label || `Section ${idx + 1}`).slice(0, 120),
      excerpt: getCleanChapterText(chap).slice(0, 700),
    }))
    .filter((entry) => entry.excerpt.length >= 60);

  const highlights = bookQuotes
    .slice(0, 12)
    .map((q) => ({ text: (q.text || '').trim().slice(0, 420) }))
    .filter((q) => q.text.length > 0);

  const notes = bookNotes
    .slice(0, 12)
    .map((n) => ({
      quoteText: (n.text || '').trim().slice(0, 280),
      note: (n.note || '').trim().slice(0, 380),
    }))
    .filter((n) => n.note.length > 0 || n.quoteText.length > 0);

  // Genuine cross-book context from OTHER books' highlights & notes
  const currentTitleLower = (book.title || '').trim().toLowerCase();
  const isSameBook = (itemBookId?: string, itemTitle?: string) => {
    if (itemBookId && itemBookId === book.id) return true;
    if (itemTitle && itemTitle.trim().toLowerCase() === currentTitleLower) return true;
    return false;
  };

  const otherCandidates: { title: string; author: string; snippet: string; kind: 'highlight' | 'note'; score: number }[] = [];

  allNotes.forEach((n) => {
    if (isSameBook(n.bookId, n.bookTitle)) return;
    const text = (n.note || n.text || '').trim();
    if (text.length < 25) return;
    otherCandidates.push({
      title: (n.bookTitle || 'Another Book').slice(0, 120),
      author: (n.author || '').slice(0, 90),
      snippet: (n.note ? `Passage: "${(n.text || '').slice(0, 140)}" — Note: ${n.note}` : text).slice(0, 320),
      kind: 'note',
      score: 2 + Math.min(text.length / 200, 1),
    });
  });

  allQuotes.forEach((q) => {
    if (isSameBook(q.bookId, q.bookTitle)) return;
    const text = (q.text || '').trim();
    if (text.length < 40) return;
    otherCandidates.push({
      title: (q.bookTitle || 'Another Book').slice(0, 120),
      author: (q.author || '').slice(0, 90),
      snippet: text.slice(0, 300),
      kind: 'highlight',
      score: 1 + Math.min(text.length / 200, 1),
    });
  });

  // Also include up to 4 titles of other books with decent progress if highlights are sparse
  otherBooks
    .filter((ob) => !isSameBook(ob.id, ob.title) && (ob.progress >= 0.08 || (ob.lastChapterIndex ?? 0) >= 1))
    .slice(0, 4)
    .forEach((ob) => {
      const alreadyHas = otherCandidates.some((c) => c.title.toLowerCase() === ob.title.trim().toLowerCase());
      if (!alreadyHas) {
        otherCandidates.push({
          title: ob.title.slice(0, 120),
          author: (ob.author || '').slice(0, 90),
          snippet: `Currently reading (${Math.round((ob.progress || 0) * 100)}% complete)${ob.genre ? ` · ${ob.genre}` : ''}.`,
          kind: 'highlight',
          score: 0.2,
        });
      }
    });

  const otherBooksContext = otherCandidates
    .sort((a, b) => b.score - a.score)
    .slice(0, 8)
    .map(({ title, author, snippet, kind }) => ({ title, author, snippet, kind }));

  // Merge current-session questions + persisted memory so AI never repeats itself
  const persisted = loadBookInquiryMemory(bookKey);
  const combinedMemory = [...sessionAsked, ...persisted];
  const seenPrompts = new Set<string>();
  const priorDiscussions = combinedMemory
    .filter((entry) => {
      const key = entry.questionPrompt.trim().toLowerCase();
      if (!key || seenPrompts.has(key)) return false;
      seenPrompts.add(key);
      return true;
    })
    .slice(0, 10)
    .map((entry) => ({
      prompt: entry.questionPrompt.slice(0, 300),
      strategy: entry.strategy,
      focusArea: entry.focusArea.slice(0, 80),
      userTakeaway: entry.userTakeaway?.slice(0, 220),
    }));

  return {
    title: (book.title || 'Untitled Book').slice(0, 200),
    author: (book.author || 'Unknown Author').slice(0, 140),
    genre: (book.genre || '').slice(0, 120),
    progressPercent: Math.round(progress * 100),
    chaptersReadCount: Math.max(1, chaptersReadSlice.length),
    totalChapters: Math.max(1, totalChapters),
    engagementLevel,
    highlights,
    notes,
    notebookNotes: notebookNotes.slice(0, 1200),
    recentChapter,
    readExcerpts,
    otherBooksContext,
    priorDiscussions,
  };
};
