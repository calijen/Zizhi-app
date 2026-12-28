
import React, { useState, useEffect, useRef, useCallback, memo, useMemo } from 'react';
import { Box, Group, Stack, Text, ActionIcon, ScrollArea, Transition, Loader, Center } from '@mantine/core';
import type { Book, Chapter, Theme, Quote, Note } from '../types';
import { getBookUniqueKey } from '../App';
import { IconChevronLeft, IconMenu, IconClose, IconPlus, IconMinus, IconSettings, IconNote } from './icons';
import TextSelectionPopup from './TextSelectionPopup';
import PdfPage from './PdfPage';
import { PdfThumbnail } from './PdfThumbnail';
import ShareDialog from './ShareDialog';
import { NotebookSidebar } from './NotebookSidebar';
import Toast from './Toast';

declare const pdfjsLib: any;

const Icon3DNotebook: React.FC = () => (
    <div className="relative w-8 h-9 select-none" style={{ perspective: '300px' }}>
        {/* 3D Notebook block container with subtle tilt */}
        <div 
            className="absolute inset-0 transition-transform duration-300 group-hover:scale-110" 
            style={{ 
                transform: 'rotateY(-15deg) rotateX(10deg) rotateZ(-4deg)', 
                transformStyle: 'preserve-3d' 
            }}
        >
            {/* Back Cover shadow layer */}
            <div 
                className="absolute inset-y-0 left-0 right-0 bg-amber-950 border-2 border-black rounded-l-[3px] shadow-md" 
                style={{ transform: 'translateZ(-3px)' }} 
            />

            {/* Pages Layer (underneath) - offset to show white paper edges */}
            <div 
                className="absolute top-[2px] left-[3px] right-[1px] bottom-[2px] bg-yellow-50 border border-stone-400" 
                style={{ transform: 'translateZ(-1px)' }}
            >
                {/* Page line detailing at the bottom and right edges */}
                <div className="absolute top-0 bottom-0 right-[1px] w-[1px] bg-stone-300" />
                <div className="absolute top-0 bottom-0 right-[2px] w-[1px] bg-stone-200" />
                <div className="absolute left-0 right-0 bottom-[1px] h-[1px] bg-stone-300" />
            </div>

            {/* Front Cover (main color) */}
            <div 
                className="absolute inset-y-0 left-0 right-[3px] bg-amber-500 border-2 border-black rounded-l-[3px] flex flex-col justify-between p-1" 
                style={{ transform: 'translateZ(2px)' }}
            >
                {/* Ribbon bookmark / stripe detail */}
                <div className="absolute top-0 bottom-0 left-[5px] w-[2px] bg-amber-800/40" />
                
                {/* Spiral ring bindings on the left edge */}
                <div className="absolute -left-[5px] top-1.5 bottom-1.5 w-[5px] flex flex-col justify-between">
                    <div className="w-[7px] h-[2px] bg-stone-300 border border-black rounded-full" style={{ transform: 'translateX(-1px)' }} />
                    <div className="w-[7px] h-[2px] bg-stone-300 border border-black rounded-full" style={{ transform: 'translateX(-1px)' }} />
                    <div className="w-[7px] h-[2px] bg-stone-300 border border-black rounded-full" style={{ transform: 'translateX(-1px)' }} />
                    <div className="w-[7px] h-[2px] bg-stone-300 border border-black rounded-full" style={{ transform: 'translateX(-1px)' }} />
                    <div className="w-[7px] h-[2px] bg-stone-300 border border-black rounded-full" style={{ transform: 'translateX(-1px)' }} />
                </div>

                {/* Small sticker or text block on the cover */}
                <div className="w-4 h-3 bg-white border border-black rounded-xs self-end mt-1.5 flex flex-col gap-[1px] p-[1px] justify-center shadow-xs">
                    <div className="h-[1px] w-2.5 bg-stone-400" />
                    <div className="h-[1px] w-1.5 bg-stone-400" />
                </div>

                {/* Bottom band line */}
                <div className="h-[1.5px] w-full bg-amber-700/50 rounded-sm mt-auto" />
            </div>
        </div>
    </div>
);

interface ReaderViewProps {
    book: Book;
    theme: Theme;
    quotes: Quote[];
    notes: Note[];
    initialChapterId?: string | null;
    initialSearchText?: string | null;
    onClose: () => void;
    onUpdateProgress: (bookId: string, chapterIndex: number, scrollTop: number, timeSpent: number, granularProgress: number) => void;
    onSaveQuote: (text: string, chapterId: string) => void;
    onSaveNote: (text: string, note: string, chapterId: string) => void;
    onSearch: (query: string) => void;
    onFontSizeChange?: (newSize: number) => void;
    onThemeChange?: (newTheme: Theme) => void;
}

const BULLET_CHAR_REGEX = /[\u2022\u2023\u2043\u25AA\u25AB\u25CF\u25E6\u25A0\u2219]/;
const BULLET_SPLIT_REGEX = /\s*[\u2022\u2023\u2043\u25AA\u25AB\u25CF\u25E6\u25A0\u2219]+\s*/;
const BULLET_ONLY_REGEX = /^[\s\u00A0\u2022\u2023\u2043\u25AA\u25AB\u25CF\u25E6\u25A0\u2219]+$/;

const stripConflictingTableStyles = (el: HTMLElement) => {
    ['width', 'height', 'border', 'cellpadding', 'cellspacing', 'bgcolor', 'align', 'valign', 'style'].forEach((attr) => {
        if (attr === 'style') {
            const style = el.style;
            [
                'width', 'min-width', 'max-width',
                'height', 'min-height',
                'border', 'border-top', 'border-right', 'border-bottom', 'border-left', 'border-color', 'border-width', 'border-style',
                'background', 'background-color',
                'color',
                'padding', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left',
                'margin', 'margin-left', 'margin-right',
                'text-align', 'text-indent', 'vertical-align',
                'table-layout', 'white-space'
            ].forEach((prop) => style.removeProperty(prop));
            if (!el.getAttribute('style')?.trim()) {
                el.removeAttribute('style');
            }
        } else {
            el.removeAttribute(attr);
        }
    });
};

const isHeaderCandidateRow = (row: HTMLTableRowElement, totalRows: number): boolean => {
    if (row.parentElement?.tagName === 'THEAD') return true;
    const cells = Array.from(row.cells);
    if (cells.length === 0) return false;
    if (cells.every((cell) => cell.tagName === 'TH')) return true;
    if (totalRows < 2) return false;

    const nonEmptyCells = cells.filter((c) => (c.textContent || '').trim().length > 0);
    if (nonEmptyCells.length === 0) return false;

    const allShort = nonEmptyCells.every((c) => (c.textContent || '').trim().length <= 65);
    if (!allShort) return false;

    const allEmphasized = nonEmptyCells.every((c) => {
        const text = (c.textContent || '').trim();
        const isAllCaps = /[A-Z]{2,}/.test(text) && text === text.toUpperCase();
        if (isAllCaps) return true;
        const strong = c.querySelector('strong, b');
        if (strong && (strong.textContent || '').trim().length >= text.length * 0.8) return true;
        const fw = c.style.fontWeight;
        if (fw === 'bold' || parseInt(fw, 10) >= 600) return true;
        return false;
    });

    return allEmphasized;
};

const hasPriorBrContent = (node: Node, stopAt: Element): HTMLBRElement | null => {
    let curr: Node | null = node;
    let foundBr: HTMLBRElement | null = null;
    while (curr && curr !== stopAt) {
        let prev = curr.previousSibling;
        while (prev) {
            if (prev.nodeType === Node.ELEMENT_NODE) {
                const el = prev as Element;
                if (el.tagName === 'BR') {
                    if (!foundBr) {
                        foundBr = el as HTMLBRElement;
                    }
                    prev = prev.previousSibling;
                    continue;
                }
                if (el.tagName === 'P' || el.tagName === 'DIV' || el.tagName === 'LI' || el.classList.contains('epub-table-item-sep')) {
                    return foundBr;
                }
                if ((el.textContent || '').trim().length > 0) {
                    return foundBr;
                }
            } else if (prev.nodeType === Node.TEXT_NODE) {
                if ((prev.textContent || '').trim().length > 0) {
                    return foundBr;
                }
            }
            prev = prev.previousSibling;
        }
        const parent = curr.parentElement;
        if (!parent || parent === stopAt) break;
        const pTag = parent.tagName;
        if (pTag === 'P' || pTag === 'DIV' || pTag === 'LI') break;
        curr = parent;
    }
    return null;
};

const hasLeadingContentBeforeNode = (node: Node, stopAt: Element): boolean => {
    let curr: Node | null = node;
    while (curr && curr !== stopAt) {
        let prev = curr.previousSibling;
        while (prev) {
            if (prev.nodeType === Node.ELEMENT_NODE) {
                const tag = (prev as Element).tagName;
                if (tag === 'BR' || tag === 'P' || tag === 'DIV' || tag === 'LI') {
                    return false;
                }
                if ((prev as Element).classList.contains('epub-table-item-sep')) {
                    return false;
                }
                if ((prev.textContent || '').trim().length > 0) return true;
            } else if (prev.nodeType === Node.TEXT_NODE) {
                if ((prev.textContent || '').trim().length > 0) return true;
            }
            prev = prev.previousSibling;
        }
        const parent = curr.parentElement;
        if (!parent || parent === stopAt) break;
        const pTag = parent.tagName;
        if (pTag === 'P' || pTag === 'DIV' || pTag === 'LI') return false;
        curr = parent;
    }
    return false;
};

const cleanTableCellBullets = (cell: HTMLTableCellElement, doc: Document) => {
    // 1. Remove standalone bullet-only inline elements (e.g., <span>•</span>)
    Array.from(cell.querySelectorAll('span, b, strong, em, i, font, sup, sub')).forEach((el) => {
        if (el.children.length === 0 && BULLET_ONLY_REGEX.test(el.textContent || '') && BULLET_CHAR_REGEX.test(el.textContent || '')) {
            el.remove();
        }
    });

    // 2. Tag list items as un-bulleted table items and strip any literal bullet chars inside
    Array.from(cell.querySelectorAll('li')).forEach((li) => {
        li.classList.add('epub-table-item');
    });

    // 3. Process text nodes containing literal bullet characters
    const walker = doc.createTreeWalker(cell, NodeFilter.SHOW_TEXT, {
        acceptNode: (node) => {
            const parent = node.parentElement;
            if (!parent) return NodeFilter.FILTER_REJECT;
            if (parent.closest('code, pre')) return NodeFilter.FILTER_REJECT;
            if (!node.textContent || !BULLET_CHAR_REGEX.test(node.textContent)) return NodeFilter.FILTER_REJECT;
            return NodeFilter.FILTER_ACCEPT;
        }
    });

    const textNodes: Text[] = [];
    let current = walker.nextNode();
    while (current) {
        textNodes.push(current as Text);
        current = walker.nextNode();
    }

    textNodes.forEach((textNode) => {
        const raw = textNode.textContent || '';
        const parts = raw.split(BULLET_SPLIT_REGEX);
        const parentBlock = textNode.parentElement?.closest('p, div, li') as HTMLElement | null;
        const scope = parentBlock && cell.contains(parentBlock) ? parentBlock : cell;

        if (parts.length <= 1) return;

        const frag = doc.createDocumentFragment();
        const leadingContentExists = hasLeadingContentBeforeNode(textNode, scope);
        const priorBr = !leadingContentExists && parts[0].trim().length === 0
            ? hasPriorBrContent(textNode, scope)
            : null;
        if (priorBr) {
            priorBr.remove();
        }

        parts.forEach((part, index) => {
            const trimmed = part.replace(/^[\s\u00A0]+|[\s\u00A0]+$/g, '');
            if (index === 0) {
                if (trimmed.length > 0) {
                    frag.appendChild(doc.createTextNode(trimmed));
                }
                return;
            }

            const shouldInsertSep = (index === 1 && (parts[0].trim().length > 0 || leadingContentExists || Boolean(priorBr))) || index > 1;
            if (shouldInsertSep && trimmed.length > 0) {
                const sep = doc.createElement('span');
                sep.className = 'epub-table-item-sep';
                sep.setAttribute('aria-hidden', 'true');
                sep.textContent = ' ';
                frag.appendChild(sep);
            } else if (scope !== cell && index === 1 && !leadingContentExists && !priorBr && parts[0].trim().length === 0) {
                scope.classList.add('epub-table-item');
            }

            if (trimmed.length > 0) {
                frag.appendChild(doc.createTextNode(trimmed));
            }
        });

        textNode.parentNode?.replaceChild(frag, textNode);
    });

    // 4. Convert <br> directly followed by a separator (or right before) so we don't get double vertical gaps
    Array.from(cell.querySelectorAll('.epub-table-item-sep')).forEach((sep) => {
        let prev = sep.previousSibling;
        while (prev && prev.nodeType === Node.TEXT_NODE && !(prev.textContent || '').trim()) {
            prev = prev.previousSibling;
        }
        if (prev && prev.nodeType === Node.ELEMENT_NODE && (prev as Element).tagName === 'BR') {
            prev.parentNode?.removeChild(prev);
        }
    });

    // 5. If cell has direct <br>-delimited lines without block wrappers, upgrade them to clean separated items
    const pBlocks = Array.from(cell.querySelectorAll('p'));
    pBlocks.forEach((p) => {
        const txt = (p.textContent || '').replace(/\u00A0/g, ' ').trim();
        if (!txt && !p.querySelector('img, svg')) {
            p.remove();
        } else if (pBlocks.length > 1) {
            p.classList.add('epub-table-item');
        }
    });

    // Remove stray empty leading/trailing <br> tags
    while (cell.firstChild && (
        (cell.firstChild.nodeType === Node.ELEMENT_NODE && (cell.firstChild as Element).tagName === 'BR') ||
        (cell.firstChild.nodeType === Node.TEXT_NODE && !(cell.firstChild.textContent || '').trim())
    )) {
        cell.removeChild(cell.firstChild);
    }
    while (cell.lastChild && (
        (cell.lastChild.nodeType === Node.ELEMENT_NODE && (cell.lastChild as Element).tagName === 'BR') ||
        (cell.lastChild.nodeType === Node.TEXT_NODE && !(cell.lastChild.textContent || '').trim())
    )) {
        cell.removeChild(cell.lastChild);
    }
};

const enhanceChapterTables = (html: string): string => {
    if (!html || !/<table[\s>]/i.test(html)) return html;
    if (typeof DOMParser === 'undefined') return html;

    try {
        const parser = new DOMParser();
        const doc = parser.parseFromString(html, 'text/html');
        const tables = Array.from(doc.querySelectorAll('table'));

        tables.forEach((table) => {
            if (table.closest('.epub-table-wrapper')) return;
            const rows = Array.from(table.rows);
            if (rows.length === 0 || !(table.textContent || '').trim()) return;

            let maxCols = 0;
            rows.forEach((row) => {
                let colCount = 0;
                Array.from(row.cells).forEach((cell) => {
                    const span = parseInt(cell.getAttribute('colspan') || '1', 10);
                    colCount += Number.isFinite(span) && span > 0 ? span : 1;
                });
                if (colCount > maxCols) maxCols = colCount;
            });

            stripConflictingTableStyles(table);
            table.classList.add('epub-table');
            table.setAttribute('data-cols', String(maxCols));

            // Remove rigid <colgroup>/<col> widths from EPUB HTML
            Array.from(table.querySelectorAll('colgroup, col')).forEach((el) => {
                stripConflictingTableStyles(el as HTMLElement);
            });

            // Compute sensible minimum width so columns never squish on mobile
            if (maxCols >= 2) {
                const perColWidth = maxCols === 2 ? 220 : maxCols === 3 ? 230 : 200;
                const minWidthPx = Math.max(460, maxCols * perColWidth);
                table.style.minWidth = `max(100%, ${minWidthPx}px)`;
            } else {
                table.style.minWidth = '100%';
            }

            // Detect header row (explicit thead/th OR bold/uppercase first row)
            const hasThead = Boolean(table.querySelector('thead'));
            const firstRow = rows[0];
            if (!hasThead && firstRow && isHeaderCandidateRow(firstRow, rows.length)) {
                firstRow.classList.add('epub-table-head-row');
                Array.from(firstRow.cells).forEach((cell) => cell.classList.add('epub-table-head-cell'));
            }

            rows.forEach((row) => {
                stripConflictingTableStyles(row);
                Array.from(row.cells).forEach((cell) => {
                    stripConflictingTableStyles(cell);
                    cleanTableCellBullets(cell, doc);
                });
            });

            // Hoist <caption> out of the horizontal scroll container so it stays readable
            const caption = table.querySelector(':scope > caption');
            const block = doc.createElement('div');
            block.className = 'epub-table-block';
            if (maxCols >= 2) {
                block.setAttribute('data-has-columns', 'true');
            }

            if (caption && (caption.textContent || '').trim()) {
                const captionEl = doc.createElement('div');
                captionEl.className = 'epub-table-caption';
                captionEl.innerHTML = caption.innerHTML;
                block.appendChild(captionEl);
                caption.remove();
            }

            if (maxCols >= 2) {
                const hint = doc.createElement('div');
                hint.className = 'epub-table-scroll-hint';
                hint.setAttribute('aria-hidden', 'true');
                hint.textContent = 'Scroll horizontally to view all columns \u2192';
                block.appendChild(hint);
            }

            const wrapper = doc.createElement('div');
            wrapper.className = 'epub-table-wrapper';

            table.parentNode?.insertBefore(block, table);
            wrapper.appendChild(table);
            block.appendChild(wrapper);
        });

        return doc.body.innerHTML;
    } catch {
        return html;
    }
};

const ChapterContent = memo(({ html, id, className }: { html: string, id: string, className: string }) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const processedHtml = useMemo(() => enhanceChapterTables(html), [html]);

    useEffect(() => {
        const root = containerRef.current;
        if (!root) return;
        const blocks = Array.from(root.querySelectorAll('.epub-table-block')) as HTMLElement[];
        if (blocks.length === 0) return;

        const updateOverflowState = () => {
            blocks.forEach((block) => {
                const wrapper = block.querySelector('.epub-table-wrapper') as HTMLElement | null;
                if (!wrapper) return;
                const isOverflowing = wrapper.scrollWidth > wrapper.clientWidth + 4;
                if (isOverflowing) {
                    block.setAttribute('data-overflowing', 'true');
                } else {
                    block.removeAttribute('data-overflowing');
                }
            });
        };

        updateOverflowState();

        let observer: ResizeObserver | null = null;
        if (typeof ResizeObserver !== 'undefined') {
            observer = new ResizeObserver(updateOverflowState);
            observer.observe(root);
            blocks.forEach((block) => {
                const wrapper = block.querySelector('.epub-table-wrapper');
                if (wrapper) observer?.observe(wrapper);
            });
        }
        window.addEventListener('resize', updateOverflowState);

        return () => {
            observer?.disconnect();
            window.removeEventListener('resize', updateOverflowState);
        };
    }, [processedHtml]);

    return <div ref={containerRef} data-chapter-id={id} dangerouslySetInnerHTML={{ __html: processedHtml }} className={className} />;
});

const FONTS_INLINE = [
    { name: 'Print Serif', sans: 'Inter', serif: 'Gentium Book Plus' },
    { name: 'Modern Serif', sans: 'Inter', serif: 'Gentium Book Plus' },
    { name: 'Clean Sans', sans: 'Inter', serif: 'Inter' }
];

const ATMOSPHERES_INLINE = [
    {
        id: 'warm', name: 'Warm',
        colors: { 
          'primary': '#a0522d', 
          'secondary': '#5d3d2a', 
          'background': '#fdf6e3', 
          'surface': '#f5efdc', 
          'primary-text': '#1a110a', 
          'secondary-text': '#3a2a1a', 
          'muted-text': '#5a4334', 
          'border-color': '#c1b496' 
        },
        font: FONTS_INLINE[0], fontSize: 1.3, lineHeight: 1.6, texture: 'paper', readingMode: 'scroll' as const
    },
    {
        id: 'quiet', name: 'Quiet',
        colors: { 
          'primary': '#111111', 
          'secondary': '#222222', 
          'background': '#ffffff', 
          'surface': '#f3f3f3', 
          'primary-text': '#000000', 
          'secondary-text': '#333333', 
          'muted-text': '#666666', 
          'border-color': '#000000' 
        },
        font: FONTS_INLINE[0], fontSize: 1.2, lineHeight: 1.9, texture: 'none', readingMode: 'scroll' as const
    },
    {
        id: 'nocturne', name: 'Night',
        colors: { 
          'primary': '#00d1ff', 
          'secondary': '#ffffff', 
          'background': '#0a0a0b', 
          'surface': '#1a1a1c', 
          'primary-text': '#ffffff', 
          'secondary-text': '#d1d1d1', 
          'muted-text': '#999999', 
          'border-color': '#333333' 
        },
        font: FONTS_INLINE[2], fontSize: 1.15, lineHeight: 1.7, texture: 'none', readingMode: 'scroll' as const
    }
];

const ReaderView: React.FC<ReaderViewProps> = ({ book, theme, quotes, notes, initialChapterId, initialSearchText, onClose, onUpdateProgress, onSaveQuote, onSaveNote, onSearch, onFontSizeChange, onThemeChange }) => {
    const [currentChapterIndex, setCurrentChapterIndex] = useState(0);
    const [showReaderSettings, setShowReaderSettings] = useState(false);
    const [showToc, setShowToc] = useState(false);
    const [sidebarTab, setSidebarTab] = useState<'chapters' | 'highlights'>('chapters');
    const [isDesktop, setIsDesktop] = useState(window.innerWidth >= 1280);
    const [isDesktopSidebarOpen, setIsDesktopSidebarOpen] = useState(window.innerWidth >= 1280);
    const [selection, setSelection] = useState<{ text: string, rect: DOMRect } | null>(null);
    const [showShareDialog, setShowShareDialog] = useState<string | null>(null);
    const [scrollProgress, setScrollProgress] = useState(book.progress || 0);
    const [isInitialScrollDone, setIsInitialScrollDone] = useState(false);
    const [pdfDocument, setPdfDocument] = useState<any>(null);
    const [isPdfLoading, setIsPdfLoading] = useState(book.isPdf);
    const [pdfScale, setPdfScale] = useState(window.innerWidth < 768 ? 1.5 : 2.0);
    const [isNotebookOpen, setIsNotebookOpen] = useState(false);
    const [clickedImage, setClickedImage] = useState<{ url: string; rect: DOMRect } | null>(null);
    const [toast, setToast] = useState<{ message: string; action?: { label: string; onClick: () => void } } | null>(null);

    const bookQuotes = useMemo(() => {
        const cleanTitle = (book.title || '').trim().toLowerCase();
        const bookKey = getBookUniqueKey(book.title, book.author);
        return quotes.filter(q => {
            if (q.bookId && q.bookId === book.id) return true;
            if (q.bookTitle && getBookUniqueKey(q.bookTitle, q.author) === bookKey) return true;
            if (q.bookTitle && q.bookTitle.trim().toLowerCase() === cleanTitle) return true;
            return false;
        });
    }, [quotes, book.id, book.title, book.author]);

    const bookNotes = useMemo(() => {
        const cleanTitle = (book.title || '').trim().toLowerCase();
        const bookKey = getBookUniqueKey(book.title, book.author);
        return notes.filter(n => {
            if (n.bookId && n.bookId === book.id) return true;
            if (n.bookTitle && getBookUniqueKey(n.bookTitle, n.author) === bookKey) return true;
            if (n.bookTitle && n.bookTitle.trim().toLowerCase() === cleanTitle) return true;
            return false;
        });
    }, [notes, book.id, book.title, book.author]);

    const handleContainerClick = (e: React.MouseEvent<HTMLDivElement>) => {
        const target = e.target as HTMLElement;
        if (target.tagName === 'IMG') {
            e.preventDefault();
            e.stopPropagation();
            const img = target as HTMLImageElement;
            const rect = img.getBoundingClientRect();
            setClickedImage({
                url: img.src,
                rect: rect
            });
        }
    };

    const handleSaveImageToComputer = (imageUrl: string) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
            const canvas = document.createElement('canvas');
            canvas.width = img.naturalWidth;
            canvas.height = img.naturalHeight;
            const ctx = canvas.getContext('2d');
            if (!ctx) {
                triggerDirectDownload(imageUrl);
                return;
            }
            ctx.drawImage(img, 0, 0);
            canvas.toBlob((blob) => {
                if (blob) {
                    const url = window.URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = 'book-image.png';
                    document.body.appendChild(a);
                    a.click();
                    document.body.removeChild(a);
                    window.URL.revokeObjectURL(url);
                    setToast({ message: 'Image downloaded as PNG successfully!' });
                } else {
                    triggerDirectDownload(imageUrl);
                }
            }, 'image/png');
        };
        img.onerror = () => {
            triggerDirectDownload(imageUrl);
        };
        img.src = imageUrl;
    };

    const triggerDirectDownload = (url: string) => {
        const a = document.createElement('a');
        a.href = url;
        a.download = 'book-image.png';
        a.target = '_blank';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setToast({ message: 'Image download initiated.' });
    };

    const handleAddImageToNotebook = (imageUrl: string) => {
        window.dispatchEvent(new CustomEvent('add-notebook-sticker', {
            detail: { url: imageUrl }
        }));
        setIsNotebookOpen(true);
        setToast({
            message: 'Image successfully added to your notebook!'
        });
    };
    
    const [ephemeralFontSize, setEphemeralFontSize] = useState<number | null>(null);
    
    const scrollViewportRef = useRef<HTMLDivElement>(null);
    const lastUpdateRef = useRef<number>(Date.now());
    const touchStartDistRef = useRef<number | null>(null);
    const initialTouchFontSizeRef = useRef<number>(theme.fontSize);

    useEffect(() => {
        if (book.isPdf && book.pdfData && typeof pdfjsLib !== 'undefined') {
            setIsPdfLoading(true);
            try {
                const pdfData = book.pdfData as any;
                let rawData: Uint8Array | null = null;
                if (pdfData instanceof Uint8Array) {
                    rawData = pdfData;
                } else if (pdfData instanceof ArrayBuffer) {
                    rawData = new Uint8Array(pdfData);
                } else if (Array.isArray(pdfData)) {
                    rawData = new Uint8Array(pdfData);
                } else if (typeof pdfData === 'object' && pdfData !== null) {
                    const values = Object.values(pdfData);
                    if (values.length > 0 && typeof values[0] === 'number') {
                        rawData = new Uint8Array(values as number[]);
                    }
                }

                if (!rawData || rawData.length === 0) {
                    console.error("PDF data is empty or invalid format.");
                    setIsPdfLoading(false);
                    return;
                }
                
                // Always pass a sliced copy so pdf.js worker transfer does not detach the original buffer
                const dataCopy = rawData.slice(0);
                const loadingTask = pdfjsLib.getDocument({ 
                    data: dataCopy,
                    disableAutoFetch: true,
                    disableStream: true
                });
                loadingTask.promise.then((pdf: any) => {
                    setPdfDocument(pdf);
                    setIsPdfLoading(false);
                }).catch((err: any) => {
                    console.error("Error loading PDF document:", err);
                    setIsPdfLoading(false);
                });
            } catch (err) {
                console.error("Failed to prepare PDF data:", err);
                setIsPdfLoading(false);
            }
        }
    }, [book.isPdf, book.pdfData]);

    useEffect(() => {
        const viewport = scrollViewportRef.current;
        if (!viewport) return;

        const handleWheel = (e: WheelEvent) => {
            if (e.ctrlKey || e.metaKey) {
                e.preventDefault();
                if (book.isPdf) {
                    const delta = e.deltaY > 0 ? -0.1 : 0.1;
                    setPdfScale(prev => Math.min(4, Math.max(0.5, prev + delta)));
                } else {
                    const delta = e.deltaY > 0 ? -0.05 : 0.05;
                    onFontSizeChange?.(Math.min(3, Math.max(0.5, theme.fontSize + delta)));
                }
            }
        };

        const handleTouchStart = (e: TouchEvent) => {
            if (e.touches.length === 2) {
                const dist = Math.hypot(
                    e.touches[0].pageX - e.touches[1].pageX,
                    e.touches[0].pageY - e.touches[1].pageY
                );
                touchStartDistRef.current = dist;
                initialTouchFontSizeRef.current = ephemeralFontSize ?? theme.fontSize;
            }
        };

        const handleTouchMove = (e: TouchEvent) => {
            if (e.touches.length === 2 && touchStartDistRef.current !== null) {
                e.preventDefault();
                const dist = Math.hypot(
                    e.touches[0].pageX - e.touches[1].pageX,
                    e.touches[0].pageY - e.touches[1].pageY
                );
                
                const ratio = dist / touchStartDistRef.current;
                
                if (book.isPdf) {
                    const newScale = Math.min(4, Math.max(0.5, pdfScale * ratio));
                    setPdfScale(newScale);
                } else {
                    const newSize = Math.min(3, Math.max(0.5, initialTouchFontSizeRef.current * ratio));
                    setEphemeralFontSize(newSize);
                }
            }
        };

        const handleTouchEnd = () => {
            if (touchStartDistRef.current !== null && ephemeralFontSize !== null) {
                onFontSizeChange?.(ephemeralFontSize);
            }
            touchStartDistRef.current = null;
            setEphemeralFontSize(null);
        };

        viewport.addEventListener('wheel', handleWheel, { passive: false });
        viewport.addEventListener('touchstart', handleTouchStart, { passive: false });
        viewport.addEventListener('touchmove', handleTouchMove, { passive: false });
        viewport.addEventListener('touchend', handleTouchEnd);
        viewport.addEventListener('touchcancel', handleTouchEnd);

        return () => {
            viewport.removeEventListener('wheel', handleWheel);
            viewport.removeEventListener('touchstart', handleTouchStart);
            viewport.removeEventListener('touchmove', handleTouchMove);
            viewport.removeEventListener('touchend', handleTouchEnd);
            viewport.removeEventListener('touchcancel', handleTouchEnd);
        };
    }, [book.isPdf, theme.fontSize, onFontSizeChange, pdfScale, ephemeralFontSize]);

    const navigateToChapter = (idx: number) => {
        const chapter = book.chapters[idx];
        const elementId = book.isPdf ? `pdf-page-${idx + 1}` : `chapter-${chapter.id.replace(/[^a-zA-Z0-9]/g, '-')}`;
        const element = document.getElementById(elementId);
        if (element && scrollViewportRef.current) {
            const viewport = scrollViewportRef.current;
            const containerRect = viewport.getBoundingClientRect();
            const targetRect = element.getBoundingClientRect();
            const scrollOffset = targetRect.top - containerRect.top + viewport.scrollTop;
            
            // Set index immediately when navigating
            setCurrentChapterIndex(idx);
            viewport.scrollTo({ top: scrollOffset - 20, behavior: 'smooth' });
            setShowToc(false);
        }
    };

    const navigateToHighlight = useCallback((locationId?: string | null, searchText?: string | null) => {
        const cleanLoc = (locationId || '').trim();
        const cleanSearch = (searchText || '').trim();

        const chapterId = book.isPdf 
            ? (cleanLoc ? `pdf-page-${parseInt(cleanLoc.split('-').pop() || '1')}` : null) 
            : (cleanLoc ? `chapter-${cleanLoc.replace(/[^a-zA-Z0-9]/g, '-')}` : null);
        
        let chapterElement = chapterId ? document.getElementById(chapterId) : null;
        
        if (scrollViewportRef.current) {
            let targetElement: HTMLElement | null = chapterElement;
            let foundInTarget = false;

            if (cleanSearch) {
                const lowerSearch = cleanSearch.toLowerCase();

                // 1. First search inside target chapter if chapterElement exists
                if (chapterElement) {
                    const elements = chapterElement.querySelectorAll('p, div, span, h1, h2, h3, h4, h5, h6, mark, th, td, li');
                    for (const el of Array.from(elements)) {
                        if (el.textContent?.toLowerCase().includes(lowerSearch)) {
                            targetElement = el as HTMLElement;
                            foundInTarget = true;
                            break;
                        }
                    }
                }

                // 2. Global search across all sections/chapters
                if (!foundInTarget) {
                    const allSections = scrollViewportRef.current.querySelectorAll('section[data-index], .pdf-page-container');
                    for (const section of Array.from(allSections)) {
                        const els = section.querySelectorAll('p, div, span, h1, h2, h3, h4, h5, h6, mark, th, td, li');
                        for (const el of Array.from(els)) {
                            if (el.textContent?.toLowerCase().includes(lowerSearch)) {
                                targetElement = el as HTMLElement;
                                const indexAttr = section.getAttribute('data-index');
                                if (indexAttr) setCurrentChapterIndex(parseInt(indexAttr));
                                foundInTarget = true;
                                break;
                            }
                        }
                        if (foundInTarget) break;
                    }
                }

                // 3. Fallback snippet search if exact text is broken across lines or formatted
                if (!foundInTarget && lowerSearch.length > 12) {
                    const snippet = lowerSearch.substring(0, 20);
                    const allSections = scrollViewportRef.current.querySelectorAll('section[data-index], .pdf-page-container');
                    for (const section of Array.from(allSections)) {
                        const els = section.querySelectorAll('p, div, span, h1, h2, h3, h4, h5, h6, mark, th, td, li');
                        for (const el of Array.from(els)) {
                            if (el.textContent?.toLowerCase().includes(snippet)) {
                                targetElement = el as HTMLElement;
                                const indexAttr = section.getAttribute('data-index');
                                if (indexAttr) setCurrentChapterIndex(parseInt(indexAttr));
                                foundInTarget = true;
                                break;
                            }
                        }
                        if (foundInTarget) break;
                    }
                }
            }
            
            if (targetElement) {
                const viewport = scrollViewportRef.current;
                const containerRect = viewport.getBoundingClientRect();
                const targetRect = targetElement.getBoundingClientRect();
                const scrollOffset = targetRect.top - containerRect.top + viewport.scrollTop;
                
                if (cleanLoc) {
                    const idx = book.chapters.findIndex(c => c.id === cleanLoc);
                    if (!foundInTarget && idx !== -1) setCurrentChapterIndex(idx);
                }

                viewport.scrollTo({ top: Math.max(0, scrollOffset - 70), behavior: 'smooth' });
                setShowToc(false);

                // Highlight pulse effect on target element
                targetElement.classList.add('highlight-target-pulse');
                setTimeout(() => {
                    targetElement?.classList.remove('highlight-target-pulse');
                }, 3000);
            }
        }
    }, [book.chapters, book.isPdf, scrollViewportRef]);

    // Track active chapter during scroll
    useEffect(() => {
        if (!isInitialScrollDone || !scrollViewportRef.current) return;

        const observerOptions = {
            root: scrollViewportRef.current,
            threshold: [0, 0.1, 0.5, 0.9, 1.0],
            rootMargin: '-10% 0px -70% 0px' // Focus on the top part of the viewport
        };

        const callback: IntersectionObserverCallback = (entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting && entry.intersectionRatio > 0.1) {
                    const indexAttr = entry.target.getAttribute('data-index');
                    if (indexAttr !== null) {
                        const index = parseInt(indexAttr);
                        // We check against ref or state, but here we just update state
                        // to avoid dependency loops we check if it's different
                        setCurrentChapterIndex(prev => {
                            if (prev !== index) return index;
                            return prev;
                        });
                    }
                }
            });
        };

        const observer = new IntersectionObserver(callback, observerOptions);
        const sections = scrollViewportRef.current.querySelectorAll('section[data-index]');
        sections.forEach(s => observer.observe(s));

        return () => observer.disconnect();
    }, [isInitialScrollDone, book.chapters.length, book.isPdf]);

    const latestScrollRef = useRef<{ scrollTop: number; progress: number; currentChapterIndex: number } | null>(null);

    const flushProgress = useCallback(() => {
        if (!scrollViewportRef.current && !latestScrollRef.current) return;
        
        let scrollTop = 0;
        let progress = 0;
        let chapIdx = currentChapterIndex;

        if (scrollViewportRef.current) {
            const viewport = scrollViewportRef.current;
            const { scrollHeight, clientHeight } = viewport;
            scrollTop = viewport.scrollTop;
            progress = scrollHeight > clientHeight ? scrollTop / (scrollHeight - clientHeight) : 0;
        } else if (latestScrollRef.current) {
            scrollTop = latestScrollRef.current.scrollTop;
            progress = latestScrollRef.current.progress;
            chapIdx = latestScrollRef.current.currentChapterIndex;
        }

        const now = Date.now();
        const timeSpent = Math.max(0, Math.floor((now - lastUpdateRef.current) / 1000));
        if (timeSpent > 0 || progress > 0) {
            onUpdateProgress(book.id, chapIdx, scrollTop, timeSpent, progress);
            lastUpdateRef.current = now;
        }
    }, [book.id, currentChapterIndex, onUpdateProgress]);

    const handleCloseReader = () => {
        flushProgress();
        onClose();
    };

    // Optimized cloud save interval: Flush on app exit / tab switch / page unload or every 5 minutes
    useEffect(() => {
        const handleVisibilityOrUnload = () => {
            if (document.visibilityState === 'hidden') {
                flushProgress();
            }
        };

        const handleBeforeUnload = () => {
            flushProgress();
        };

        // Periodic 5-minute background save safety net
        const periodicTimer = setInterval(() => {
            flushProgress();
        }, 300000);

        document.addEventListener('visibilitychange', handleVisibilityOrUnload);
        window.addEventListener('beforeunload', handleBeforeUnload);

        return () => {
            clearInterval(periodicTimer);
            document.removeEventListener('visibilitychange', handleVisibilityOrUnload);
            window.removeEventListener('beforeunload', handleBeforeUnload);
            flushProgress(); // Flush on unmount
        };
    }, [flushProgress]);

    useEffect(() => {
        if (sidebarTab === 'chapters' && (isDesktopSidebarOpen || showToc)) {
            const timer = setTimeout(() => {
                const activeEl = document.querySelector('[data-active="true"]');
                if (activeEl) {
                    activeEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
                }
            }, 150);
            return () => clearTimeout(timer);
        }
    }, [currentChapterIndex, sidebarTab, isDesktopSidebarOpen, showToc]);

    useEffect(() => {
        const handleResize = () => {
            const desk = window.innerWidth >= 1280;
            setIsDesktop(desk);
        };
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    useEffect(() => {
        if (isInitialScrollDone) return;
        if (!scrollViewportRef.current) return;

        // For PDF, wait until pdfDocument is initialized
        if (book.isPdf && (isPdfLoading || !pdfDocument)) return;

        const performInitialScroll = () => {
            const viewport = scrollViewportRef.current;
            if (!viewport) return;

            if (initialChapterId || initialSearchText) {
                navigateToHighlight(initialChapterId || undefined, initialSearchText || undefined);
                setIsInitialScrollDone(true);
                return;
            }

            const savedIndex = typeof book.lastChapterIndex === 'number' && book.lastChapterIndex >= 0
                ? book.lastChapterIndex
                : (typeof book.progress === 'number' && book.progress > 0 && book.progress <= 1 ? Math.min(book.chapters.length - 1, Math.floor(book.progress * book.chapters.length)) : 0);

            const validScrollTop = typeof book.lastScrollTop === 'number' && !isNaN(book.lastScrollTop) && book.lastScrollTop > 0 ? book.lastScrollTop : 0;

            if (savedIndex > 0 || validScrollTop > 0) {
                setCurrentChapterIndex(savedIndex);

                const elementId = book.isPdf 
                    ? `pdf-page-${savedIndex + 1}` 
                    : `chapter-${book.chapters[savedIndex]?.id?.replace(/[^a-zA-Z0-9]/g, '-') || savedIndex}`;
                
                const targetElement = document.getElementById(elementId);

                if (targetElement) {
                    const containerRect = viewport.getBoundingClientRect();
                    const targetRect = targetElement.getBoundingClientRect();
                    const scrollOffset = targetRect.top - containerRect.top + viewport.scrollTop;
                    
                    const targetScrollTop = validScrollTop > 0 ? validScrollTop : scrollOffset;
                    viewport.scrollTo({ top: targetScrollTop, behavior: 'auto' });
                } else if (validScrollTop > 0) {
                    viewport.scrollTo({ top: validScrollTop, behavior: 'auto' });
                }
            }
            setIsInitialScrollDone(true);
        };

        const timer = setTimeout(performInitialScroll, book.isPdf ? 300 : 100);
        return () => clearTimeout(timer);
    }, [isInitialScrollDone, isPdfLoading, pdfDocument, initialChapterId, initialSearchText, book, navigateToHighlight]);

    useEffect(() => {
        const handleSelection = () => {
            const sel = window.getSelection();
            if (sel && !sel.isCollapsed && sel.toString().trim().length > 0) {
                const range = sel.getRangeAt(0);
                if (scrollViewportRef.current && scrollViewportRef.current.contains(range.commonAncestorContainer)) {
                    setSelection({ text: sel.toString().trim(), rect: range.getBoundingClientRect() });
                } else {
                    setSelection(null);
                }
            } else {
                setSelection(null);
            }
        };
        document.addEventListener('selectionchange', handleSelection);
        return () => document.removeEventListener('selectionchange', handleSelection);
    }, []);

    const scrollDebounceTimerRef = useRef<any>(null);

    const handleScroll = (position: { x: number; y: number }) => {
        if (!scrollViewportRef.current) return;
        const { scrollHeight, clientHeight } = scrollViewportRef.current;
        const progress = scrollHeight > clientHeight ? position.y / (scrollHeight - clientHeight) : 0;
        setScrollProgress(progress);

        if (isInitialScrollDone) {
            const viewport = scrollViewportRef.current;
            const containerRect = viewport.getBoundingClientRect();
            const sections = viewport.querySelectorAll('section[data-index]');
            
            let closestIndex = -1;
            let minDistance = Infinity;

            sections.forEach((section) => {
                const rect = section.getBoundingClientRect();
                if (rect.bottom > containerRect.top + 30 && rect.top < containerRect.bottom - 30) {
                    const dist = Math.abs(rect.top - containerRect.top);
                    if (dist < minDistance) {
                        minDistance = dist;
                        const idxAttr = section.getAttribute('data-index');
                        if (idxAttr !== null) {
                            closestIndex = parseInt(idxAttr, 10);
                        }
                    }
                }
            });

            const activeChapIdx = closestIndex !== -1 ? closestIndex : currentChapterIndex;
            if (closestIndex !== -1) {
                setCurrentChapterIndex(prev => prev !== closestIndex ? closestIndex : prev);
            }

            latestScrollRef.current = {
                scrollTop: position.y,
                progress,
                currentChapterIndex: activeChapIdx
            };
        }

        if (scrollDebounceTimerRef.current) clearTimeout(scrollDebounceTimerRef.current);
        scrollDebounceTimerRef.current = setTimeout(() => {
            flushProgress();
        }, 1000);
    };

    const styleVariables = {
        '--font-serif': theme.font.serif,
        '--font-sans': theme.font.sans,
        '--bg-color': theme.colors.background,
        '--text-color': theme.colors['primary-text'],
        '--sec-text': theme.colors['secondary-text'],
        '--accent-color': theme.colors.primary,
        '--font-size': `${theme.fontSize}rem`,
        '--line-height': theme.lineHeight,
        '--border-color': theme.colors['border-color'],
        '--fontSize': `${ephemeralFontSize ?? theme.fontSize}rem`,
        '--para-indent': theme.id === 'warm' ? '1.5em' : '0',
        '--para-spacing': theme.id === 'quiet' ? '2.5rem' : (theme.id === 'nocturne' ? '0.8rem' : '0'),
        '--text-align': theme.id === 'quiet' ? 'left' : 'justify'
    } as React.CSSProperties;

    return (
        <Box className={`fixed inset-0 z-[1000] flex flex-col md:flex-row overflow-hidden animate-fade-in reader-atmosphere-${theme.id}`} style={{ ...styleVariables, backgroundColor: 'var(--bg-color)' }}>
            
            <Transition mounted={isDesktop && isDesktopSidebarOpen} transition="slide-right" duration={300}>
                {(styles) => (
                    <Box style={styles} className="hidden xl:flex w-80 bg-[var(--bg-color)] border-r-4 border-black flex-col h-full z-[1100]">
                        <div className="h-16 md:h-20 border-b-4 border-black flex shrink-0 items-stretch">
                            <Box 
                                className={`flex-1 flex items-center justify-center cursor-pointer border-r-4 border-black text-center transition-all ${sidebarTab === 'chapters' ? 'bg-cyan-400' : 'bg-transparent'}`}
                                onClick={() => setSidebarTab('chapters')}
                            >
                                <Text className={`text-[11px] font-black uppercase tracking-widest ${sidebarTab === 'chapters' ? 'text-black' : 'text-[var(--text-color)]'}`}>Chapters</Text>
                            </Box>
                            <Box 
                                className={`flex-1 flex items-center justify-center cursor-pointer text-center transition-all ${sidebarTab === 'highlights' ? 'bg-yellow-300' : 'bg-transparent'}`}
                                onClick={() => setSidebarTab('highlights')}
                            >
                                <Text className={`text-[11px] font-black uppercase tracking-widest ${sidebarTab === 'highlights' ? 'text-black' : 'text-[var(--text-color)]'}`}>Highlights</Text>
                            </Box>
                            <Box 
                                className="w-14 flex items-center justify-center cursor-pointer border-l-4 border-black text-center hover:bg-red-400 active:translate-y-[1px] transition-all bg-[var(--bg-color)] shrink-0"
                                onClick={() => setIsDesktopSidebarOpen(false)}
                                title="Close Sidebar"
                            >
                                <IconClose className="text-[var(--text-color)] w-5 h-5 font-black" />
                            </Box>
                        </div>
                        <ScrollArea className="flex-1 p-6">
                            {sidebarTab === 'chapters' ? (
                                <Stack gap="md">
                                    <Box className="p-3 bg-cyan-400/20 border-2 border-black shadow-[2px_2px_0_black]">
                                        <div className="flex items-center justify-between mb-1">
                                            <Text className="text-[10px] font-black uppercase tracking-wider text-[var(--text-color)]">
                                                Reading Progress
                                            </Text>
                                            <Text className="text-[10px] font-black uppercase tracking-wider text-[var(--text-color)]">
                                                {Math.round(scrollProgress * 100)}%
                                            </Text>
                                        </div>
                                        <div className="w-full h-2 bg-white/50 border border-black overflow-hidden relative">
                                            <div className="h-full bg-cyan-400 transition-all duration-300" style={{ width: `${scrollProgress * 100}%` }} />
                                        </div>
                                        <Text className="text-[9px] font-bold uppercase tracking-tight text-[var(--sec-text)] opacity-80 mt-1.5">
                                            {book.isPdf ? `Page ${currentChapterIndex + 1} of ${book.chapters.length}` : `Chapter ${currentChapterIndex + 1} of ${book.chapters.length}`}
                                        </Text>
                                    </Box>

                                    {book.isPdf && pdfDocument ? (
                                        <div className="grid grid-cols-2 gap-3 w-full">
                                            {book.chapters.map((item, idx) => (
                                                <PdfThumbnail 
                                                    key={idx}
                                                    pdfDocument={pdfDocument}
                                                    pageNumber={idx + 1}
                                                    isActive={idx === currentChapterIndex}
                                                    onClick={() => navigateToChapter(idx)}
                                                />
                                            ))}
                                        </div>
                                    ) : (
                                        <Stack gap="xs">
                                            {book.chapters.map((item, idx) => {
                                                const isActive = idx === currentChapterIndex;
                                                const isRead = idx < currentChapterIndex;
                                                return (
                                                    <Box 
                                                        key={idx} 
                                                        data-active={isActive ? 'true' : undefined}
                                                        className={`p-4 cursor-pointer border-2 transition-all flex flex-col gap-1 ${
                                                            isActive 
                                                                ? 'bg-cyan-400 border-black shadow-[4px_4px_0_black] -translate-y-0.5' 
                                                                : isRead
                                                                ? 'bg-black/5 border-black/20 hover:border-black'
                                                                : 'bg-transparent border-black/10 hover:border-black'
                                                        }`}
                                                        onClick={() => navigateToChapter(idx)}
                                                    >
                                                        <div className="flex items-center justify-between gap-2">
                                                            <Text className="text-[10px] font-black uppercase tracking-widest text-[var(--sec-text)]">
                                                                Chapter {idx + 1}
                                                            </Text>
                                                            {isActive && (
                                                                <span className="bg-black text-white px-1.5 py-0.5 text-[8px] font-black uppercase tracking-wider">
                                                                    Current
                                                                </span>
                                                            )}
                                                            {!isActive && isRead && (
                                                                <span className="text-emerald-800 font-bold text-[9px]">
                                                                    ✓ Read
                                                                </span>
                                                            )}
                                                        </div>
                                                        <Text className={`text-[12px] font-black leading-snug line-clamp-2 ${isActive ? 'text-black' : 'text-[var(--text-color)]'}`}>
                                                            {item.label}
                                                        </Text>
                                                    </Box>
                                                );
                                            })}
                                        </Stack>
                                    )}
                                </Stack>
                            ) : (
                                <Stack gap="xl">
                                    {bookNotes.length === 0 && bookQuotes.length === 0 ? (
                                        <Center className="h-40 opacity-40">
                                            <Text className="text-[10px] font-black uppercase text-[var(--sec-text)]">No highlights for this book yet</Text>
                                        </Center>
                                    ) : (
                                        <>
                                            {bookNotes.map((note, idx) => (
                                                <Box 
                                                    key={`note-${note.id || idx}-${idx}`} 
                                                    className="border-l-4 border-yellow-300 pl-4 py-1 cursor-pointer hover:bg-black/5 transition-colors"
                                                    onClick={() => navigateToHighlight(note.location, note.text)}
                                                >
                                                    <Text className="text-[11px] font-serif italic mb-2 line-clamp-3 opacity-80">"{note.text}"</Text>
                                                    <Box className="bg-black/5 p-3 border-l-2 border-black">
                                                        <Text className="text-[10px] font-black text-[var(--text-color)]">{note.note}</Text>
                                                    </Box>
                                                </Box>
                                            ))}
                                            {bookQuotes.map((quote, idx) => (
                                                <Box 
                                                    key={`quote-${quote.id || idx}-${idx}`} 
                                                    className="border-l-4 border-cyan-400 pl-4 py-1 cursor-pointer hover:bg-black/5 transition-colors"
                                                    onClick={() => navigateToHighlight(quote.location, quote.text)}
                                                >
                                                    {quote.bookTitle && (
                                                        <Text className="text-[9px] font-black uppercase tracking-wider text-cyan-600 mb-0.5">
                                                            {quote.bookTitle} {quote.author ? `— ${quote.author}` : ''}
                                                        </Text>
                                                    )}
                                                    <Text className="text-[11px] font-serif italic mb-2 line-clamp-4">"{quote.text}"</Text>
                                                </Box>
                                            ))}
                                        </>
                                    )}
                                </Stack>
                            )}
                        </ScrollArea>
                    </Box>
                )}
            </Transition>

            <Box className="flex-1 min-w-0 flex flex-col h-full relative overflow-hidden">
                <header className="h-16 md:h-20 bg-[var(--bg-color)] border-b-4 border-black flex items-center justify-between px-6 md:px-8 z-[1200] shadow-[0_4px_0_rgba(0,0,0,0.05)]">
                    <ActionIcon variant="filled" color="cyan" size="lg" onClick={handleCloseReader} className="border-2 border-black rounded-none shadow-[3px_3px_0_black] bg-[var(--bg-color)]"><IconChevronLeft className="text-[var(--text-color)] w-5 h-5" /></ActionIcon>
                    
                    <Group gap="xs" className="flex items-center">
                        <Text className="text-[11px] md:text-[13px] font-black uppercase tracking-widest text-[var(--text-color)]">
                            {Math.round(scrollProgress * 100)}% Progress
                        </Text>
                        <Box className="w-16 h-2 border-2 border-black rounded-none hidden sm:block relative bg-black/5 overflow-hidden">
                            <Box className="h-full bg-cyan-400 transition-all duration-300" style={{ width: `${scrollProgress * 100}%` }} />
                        </Box>
                    </Group>

                    {book.isPdf && (
                        <Group gap={4} className="hidden sm:flex">
                            <ActionIcon 
                                variant="subtle" 
                                color="gray" 
                                onClick={() => setPdfScale(prev => Math.max(0.5, prev - 0.25))}
                                className="text-[var(--text-color)]"
                            >
                                <IconMinus size={16} />
                            </ActionIcon>
                            <Text className="text-[10px] font-black w-8 text-center">{Math.round(pdfScale * 100)}%</Text>
                            <ActionIcon 
                                variant="subtle" 
                                color="gray" 
                                onClick={() => setPdfScale(prev => Math.min(4, prev + 0.25))}
                                className="text-[var(--text-color)]"
                            >
                                <IconPlus size={16} />
                            </ActionIcon>
                        </Group>
                    )}

                    <Group gap="xs">
                        {(!isDesktop || !isDesktopSidebarOpen) ? (
                            <ActionIcon 
                                variant="filled" 
                                color="yellow" 
                                size="lg" 
                                onClick={() => {
                                    if (isDesktop) {
                                        setIsDesktopSidebarOpen(true);
                                    } else {
                                        setShowToc(true);
                                    }
                                }} 
                                className="border-2 border-black rounded-none shadow-[3px_3px_0_black] bg-yellow-300 text-black hover:bg-yellow-200"
                                title="Open Sidebar"
                            >
                                <IconMenu className="w-5 h-5" />
                            </ActionIcon>
                        ) : null}
                    </Group>
                </header>

                <ScrollArea className={`flex-1 ${!book.isPdf ? 'reader-epub-scroll' : ''} ${theme.texture === 'paper' ? 'printed-texture' : ''}`} viewportRef={scrollViewportRef} onScrollPositionChange={handleScroll}>
                    <Box onClick={handleContainerClick} className={`relative w-full ${book.isPdf ? 'overflow-x-auto' : 'max-w-3xl overflow-x-hidden'} mx-auto min-h-screen pt-8 md:pt-16 pb-64 px-4 md:px-8 font-serif text-[var(--text-color)]`}>
                        {isPdfLoading ? (
                            <Center className="h-64 flex-col gap-4">
                                <Loader color="cyan" size="xl" />
                                <Text className="font-black uppercase tracking-widest text-[var(--sec-text)]">Initializing PDF Engine...</Text>
                            </Center>
                        ) : book.isPdf && pdfDocument ? (
                            book.chapters.map((chapter, idx) => (
                                <section key={`pdf-page-${chapter.id || idx}-${idx}`} id={`pdf-page-${idx + 1}`} data-index={idx} className="mb-8 last:mb-0">
                                    <PdfPage pdfDocument={pdfDocument} pageNumber={idx + 1} scale={pdfScale} />
                                </section>
                            ))
                        ) : (
                            book.chapters.map((chapter, idx) => (
                                <section key={`epub-chap-${chapter.id || idx}-${idx}`} id={`chapter-${chapter.id.replace(/[^a-zA-Z0-9]/g, '-')}`} data-index={idx} className="mb-24 last:mb-0">
                                    <ChapterContent html={chapter.html} id={chapter.id} className={`epub-content`} />
                                </section>
                            ))
                        )}
                    </Box>
                </ScrollArea>
                
                <Box className="md:hidden fixed bottom-0 left-0 right-0 h-1.5 bg-black/10 z-[1100]">
                    <Box className="h-full bg-cyan-400" style={{ width: `${scrollProgress * 100}%` }} />
                </Box>

                {book.isPdf && (
                    <Box className="sm:hidden fixed bottom-8 right-6 z-[1200] flex flex-col gap-3">
                        <ActionIcon 
                            size={48}
                            variant="filled" 
                            color="cyan" 
                            onClick={() => setPdfScale(prev => Math.min(4, prev + 0.5))}
                            className="border-2 border-black rounded-none shadow-[4px_4px_0_black] active:translate-x-1 active:translate-y-1 active:shadow-none"
                        >
                            <IconPlus size={24} />
                        </ActionIcon>
                        <ActionIcon 
                            size={48}
                            variant="filled" 
                            color="cyan" 
                            onClick={() => setPdfScale(prev => Math.max(0.5, prev - 0.5))}
                            className="border-2 border-black rounded-none shadow-[4px_4px_0_black] active:translate-x-1 active:translate-y-1 active:shadow-none"
                        >
                            <IconMinus size={24} />
                        </ActionIcon>
                    </Box>
                )}

                {/* Floating Settings Trigger */}
                <Box className="fixed bottom-8 left-6 md:bottom-12 md:left-12 z-[1200]">
                    <ActionIcon 
                        size={48}
                        variant="filled" 
                        color="yellow" 
                        onClick={() => setShowReaderSettings(prev => !prev)}
                        className="border-2 border-black rounded-none shadow-[4px_4px_0_black] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none hover:bg-yellow-400 transition-all"
                        title="Reader Settings"
                    >
                        <IconSettings className="w-5 h-5 text-black" />
                    </ActionIcon>
                </Box>

                {/* Floating 3D Notebook Toggle */}
                {!isNotebookOpen && (
                    <Box className={`fixed ${book.isPdf ? 'bottom-36 md:bottom-12' : 'bottom-8 md:bottom-12'} right-6 md:right-12 z-[1200]`}>
                        <button 
                            onClick={() => setIsNotebookOpen(true)}
                            className="w-14 h-14 md:w-16 md:h-16 flex items-center justify-center bg-yellow-300 border-4 border-black shadow-[4px_4px_0_black] hover:translate-y-[-2px] hover:shadow-[6px_6px_0_black] active:translate-y-[2px] active:shadow-none transition-all duration-150 rounded-none group"
                            title="Open Student Notebook"
                        >
                            <Icon3DNotebook />
                        </button>
                    </Box>
                )}
            </Box>

            {selection && (
                <TextSelectionPopup 
                    rect={selection.rect}
                    onNote={() => { 
                        window.dispatchEvent(new CustomEvent('add-notebook-text', {
                            detail: { text: selection.text }
                        }));
                        setIsNotebookOpen(true);
                        setToast({ message: "Note added to notebook!" });
                        setSelection(null); 
                    }}
                    onQuote={() => { onSaveQuote(selection.text, book.chapters[currentChapterIndex].id); setSelection(null); }}
                    onSearch={() => { onSearch(selection.text); setSelection(null); }}
                    onShare={() => { setShowShareDialog(selection.text); setSelection(null); }}
                />
            )}

            {clickedImage && (
                <ImageClickPopup
                    rect={clickedImage.rect}
                    imageUrl={clickedImage.url}
                    onAddToNotebook={() => handleAddImageToNotebook(clickedImage.url)}
                    onSaveToComputer={() => handleSaveImageToComputer(clickedImage.url)}
                    onClose={() => setClickedImage(null)}
                />
            )}

            {toast && (
                <Toast
                    message={toast.message}
                    action={toast.action}
                    onClose={() => setToast(null)}
                />
            )}

            <Transition mounted={showToc && !isDesktop} transition="slide-right" duration={300}>
                {(styles) => (
                    <Box style={styles} className="fixed inset-0 z-[1500] flex">
                        <Box className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowToc(false)} />
                        <Box className="relative w-80 bg-[var(--bg-color)] h-full border-r-4 border-black flex flex-col shadow-[8px_0_0_black]">
                            <Box className="p-4 border-b-2 border-black flex justify-between items-center">
                                <Box className="flex border-2 border-black">
                                    <button 
                                        className={`px-4 py-2 text-[10px] font-black uppercase tracking-widest ${sidebarTab === 'chapters' ? 'bg-cyan-400' : ''}`}
                                        onClick={() => setSidebarTab('chapters')}
                                    >
                                        Chapters
                                    </button>
                                    <button 
                                        className={`border-l-2 border-black px-4 py-2 text-[10px] font-black uppercase tracking-widest ${sidebarTab === 'highlights' ? 'bg-yellow-300' : ''}`}
                                        onClick={() => setSidebarTab('highlights')}
                                    >
                                        Highlights
                                    </button>
                                </Box>
                                <ActionIcon variant="subtle" color="gray" size="sm" onClick={() => setShowToc(false)}><IconClose className="text-[var(--text-color)]" /></ActionIcon>
                            </Box>
                            
                            <ScrollArea className="flex-1 p-6">
                                {sidebarTab === 'chapters' ? (
                                    <Stack gap="md">
                                        <Box className="p-3 bg-cyan-400/20 border-2 border-black shadow-[2px_2px_0_black]">
                                            <div className="flex items-center justify-between mb-1">
                                                <Text className="text-[10px] font-black uppercase tracking-wider text-[var(--text-color)]">
                                                    Reading Progress
                                                </Text>
                                                <Text className="text-[10px] font-black uppercase tracking-wider text-[var(--text-color)]">
                                                    {Math.round(scrollProgress * 100)}%
                                                </Text>
                                            </div>
                                            <div className="w-full h-2 bg-white/50 border border-black overflow-hidden relative">
                                                <div className="h-full bg-cyan-400 transition-all duration-300" style={{ width: `${scrollProgress * 100}%` }} />
                                            </div>
                                            <Text className="text-[9px] font-bold uppercase tracking-tight text-[var(--sec-text)] opacity-80 mt-1.5">
                                                {book.isPdf ? `Page ${currentChapterIndex + 1} of ${book.chapters.length}` : `Chapter ${currentChapterIndex + 1} of ${book.chapters.length}`}
                                            </Text>
                                        </Box>

                                        {book.isPdf && pdfDocument ? (
                                            <div className="grid grid-cols-2 gap-3 w-full">
                                                {book.chapters.map((item, idx) => (
                                                    <PdfThumbnail 
                                                        key={idx}
                                                        pdfDocument={pdfDocument}
                                                        pageNumber={idx + 1}
                                                        isActive={idx === currentChapterIndex}
                                                        onClick={() => navigateToChapter(idx)}
                                                    />
                                                ))}
                                            </div>
                                        ) : (
                                            <Stack gap="xs">
                                                {book.chapters.map((item, idx) => {
                                                    const isActive = idx === currentChapterIndex;
                                                    const isRead = idx < currentChapterIndex;
                                                    return (
                                                        <Box 
                                                            key={idx} 
                                                            data-active={isActive ? 'true' : undefined}
                                                            className={`p-4 cursor-pointer border-2 transition-all flex flex-col gap-1 ${
                                                                isActive 
                                                                    ? 'bg-cyan-400 border-black shadow-[3px_3px_0_black] -translate-y-0.5' 
                                                                    : isRead
                                                                    ? 'bg-black/5 border-black/20 hover:border-black'
                                                                    : 'bg-transparent border-black/10 hover:border-black'
                                                            }`}
                                                            onClick={() => navigateToChapter(idx)}
                                                        >
                                                            <div className="flex items-center justify-between gap-2">
                                                                <Text className="text-[10px] font-black uppercase tracking-widest text-[var(--sec-text)]">
                                                                    Chapter {idx + 1}
                                                                </Text>
                                                                {isActive && (
                                                                    <span className="bg-black text-white px-1.5 py-0.5 text-[8px] font-black uppercase tracking-wider">
                                                                        Current
                                                                    </span>
                                                                )}
                                                                {!isActive && isRead && (
                                                                    <span className="text-emerald-800 font-bold text-[9px]">
                                                                        ✓ Read
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <Text className={`text-[12px] font-black leading-snug line-clamp-2 ${isActive ? 'text-black' : 'text-[var(--text-color)]'}`}>
                                                                {item.label}
                                                            </Text>
                                                        </Box>
                                                    );
                                                })}
                                            </Stack>
                                        )}
                                    </Stack>
                                ) : (
                                    <Stack gap="xl">
                                        {bookNotes.length === 0 && bookQuotes.length === 0 ? (
                                            <Center className="h-40 opacity-40">
                                                <Text className="text-[10px] font-black uppercase text-[var(--sec-text)]">No highlights for this book yet</Text>
                                            </Center>
                                        ) : (
                                            <>
                                                {bookNotes.map((note, idx) => (
                                                    <Box 
                                                        key={`mob-note-${note.id || idx}-${idx}`} 
                                                        className="border-l-4 border-yellow-300 pl-4 py-1 cursor-pointer hover:bg-black/5 transition-colors"
                                                        onClick={() => {
                                                            setShowToc(false);
                                                            navigateToHighlight(note.location, note.text);
                                                        }}
                                                    >
                                                        <Text className="text-[11px] font-serif italic mb-2 line-clamp-3 opacity-80">"{note.text}"</Text>
                                                        <Box className="bg-black/5 p-3 border-l-2 border-black">
                                                            <Text className="text-[10px] font-black">{note.note}</Text>
                                                        </Box>
                                                    </Box>
                                                ))}
                                                {bookQuotes.map((quote, idx) => (
                                                    <Box 
                                                        key={`mob-quote-${quote.id || idx}-${idx}`} 
                                                        className="border-l-4 border-cyan-400 pl-4 py-1 cursor-pointer hover:bg-black/5 transition-colors"
                                                        onClick={() => {
                                                            setShowToc(false);
                                                            navigateToHighlight(quote.location, quote.text);
                                                        }}
                                                    >
                                                        {quote.bookTitle && (
                                                            <Text className="text-[9px] font-black uppercase tracking-wider text-cyan-600 mb-0.5">
                                                                {quote.bookTitle} {quote.author ? `— ${quote.author}` : ''}
                                                            </Text>
                                                        )}
                                                        <Text className="text-[11px] font-serif italic mb-2 line-clamp-4">"{quote.text}"</Text>
                                                    </Box>
                                                ))}
                                            </>
                                        )}
                                    </Stack>
                                )}
                            </ScrollArea>
                        </Box>
                    </Box>
                )}
            </Transition>

            {showShareDialog && <ShareDialog text={showShareDialog} bookTitle={book.title} author={book.author} coverImageUrl={book.coverImageUrl} theme={theme} onClose={() => setShowShareDialog(null)} />}

            {/* Inline Reader Settings Popup */}
            {showReaderSettings && (
                <Box className="fixed bottom-20 left-6 md:bottom-28 md:left-12 z-[1400] w-[calc(100%-3rem)] sm:w-80 border-4 border-black p-5 shadow-[8px_8px_0_black] animate-pop-in" style={{ backgroundColor: 'var(--bg-color)' }}>
                    <div className="flex items-center justify-between pb-2 border-b-2 border-black mb-4">
                        <span className="font-sans uppercase tracking-wider text-[11px] font-black text-[var(--text-color)]">
                            Format Settings
                        </span>
                        <button 
                            onClick={() => setShowReaderSettings(false)} 
                            className="p-1 border border-black bg-[var(--bg-color)] shadow-[1px_1px_0_black] active:translate-y-0.5 active:shadow-none transition-all hover:bg-red-400"
                        >
                            <IconClose className="w-3.5 h-3.5 text-[var(--text-color)] font-bold pointer-events-none" />
                        </button>
                    </div>

                    {/* Presets */}
                    <div className="mb-4">
                        <label className="text-[10px] uppercase tracking-wider font-sans font-black text-[var(--sec-text)] block mb-1.5">
                            Atmosphere
                        </label>
                        <div className="grid grid-cols-3 gap-2">
                            {ATMOSPHERES_INLINE.map((atm) => {
                                const isSelected = theme.id === atm.id;
                                return (
                                    <button
                                        key={atm.id}
                                        onClick={() => {
                                            if (onThemeChange) {
                                                onThemeChange({
                                                    ...theme,
                                                    id: atm.id,
                                                    colors: atm.colors,
                                                    name: atm.name,
                                                    texture: atm.texture
                                                });
                                            }
                                        }}
                                        className={`py-1.5 px-1 border-2 text-center text-[9px] font-black uppercase tracking-wider transition-all ${
                                            isSelected 
                                                ? 'bg-yellow-300 border-black shadow-[2px_2px_0_black] text-black' 
                                                : 'bg-transparent border-black/20 text-[var(--text-color)] hover:border-black'
                                        }`}
                                    >
                                        {atm.name}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Text Size Controls */}
                    <div className="mb-4">
                        <div className="flex justify-between items-center mb-1">
                            <label className="text-[10px] uppercase tracking-wider font-sans font-black text-[var(--sec-text)]">
                                Text Size
                            </label>
                            <span className="text-[9px] font-bold bg-black text-white px-1.5 py-0.5">
                                {Math.round((theme.fontSize || 1.15) * 100)}%
                            </span>
                        </div>
                        <div className="flex items-center gap-2">
                            <button
                                onClick={() => {
                                    const nextSize = parseFloat(Math.max(0.8, (theme.fontSize || 1.2) - 0.05).toFixed(2));
                                    if (onThemeChange) {
                                        onThemeChange({ ...theme, fontSize: nextSize });
                                    } else if (onFontSizeChange) {
                                        onFontSizeChange(nextSize);
                                    }
                                }}
                                className="w-8 h-8 flex items-center justify-center border-2 border-black bg-transparent hover:bg-black/5 font-extrabold text-lg text-[var(--text-color)] active:translate-y-0.5"
                            >
                                -
                            </button>
                            <div className="flex-1 text-center font-bold text-[10px] text-[var(--text-color)] uppercase tracking-tighter leading-tight line-clamp-1">
                                {theme.font ? theme.font.name : 'Serif'}
                            </div>
                            <button
                                onClick={() => {
                                    const nextSize = parseFloat(Math.min(2.0, (theme.fontSize || 1.2) + 0.05).toFixed(2));
                                    if (onThemeChange) {
                                        onThemeChange({ ...theme, fontSize: nextSize });
                                    } else if (onFontSizeChange) {
                                        onFontSizeChange(nextSize);
                                    }
                                }}
                                className="w-8 h-8 flex items-center justify-center border-2 border-black bg-transparent hover:bg-black/5 font-extrabold text-lg text-[var(--text-color)] active:translate-y-0.5"
                            >
                                +
                            </button>
                        </div>
                    </div>

                    {/* Line height controls */}
                    <div className="mb-2">
                        <div className="flex justify-between items-center mb-1">
                            <label className="text-[10px] uppercase tracking-wider font-sans font-black text-[var(--sec-text)]">
                                Line Spacing
                            </label>
                            <span className="text-[9px] font-bold bg-black text-white px-1.5 py-0.5">
                                {theme.lineHeight || 1.6}
                            </span>
                        </div>
                        <div className="flex items-center gap-2">
                            <button
                                onClick={() => {
                                    const nextHeight = parseFloat(Math.max(1.4, (theme.lineHeight || 1.6) - 0.1).toFixed(1));
                                    if (onThemeChange) {
                                        onThemeChange({ ...theme, lineHeight: nextHeight });
                                    }
                                }}
                                className="w-8 h-8 flex items-center justify-center border-2 border-black bg-transparent hover:bg-black/5 font-extrabold text-lg text-[var(--text-color)] active:translate-y-0.5"
                            >
                                -
                            </button>
                            <div className="flex-1 h-2 bg-black/10 rounded-none overflow-hidden relative">
                                <div 
                                    className="h-full bg-cyan-400" 
                                    style={{ width: `${Math.max(0, Math.min(100, (((theme.lineHeight || 1.6) - 1.4) / (2.8 - 1.4)) * 100))}%` }} 
                                />
                            </div>
                            <button
                                onClick={() => {
                                    const nextHeight = parseFloat(Math.min(2.8, (theme.lineHeight || 1.6) + 0.1).toFixed(1));
                                    if (onThemeChange) {
                                        onThemeChange({ ...theme, lineHeight: nextHeight });
                                    }
                                }}
                                className="w-8 h-8 flex items-center justify-center border-2 border-black bg-transparent hover:bg-black/5 font-extrabold text-lg text-[var(--text-color)] active:translate-y-0.5"
                            >
                                +
                            </button>
                        </div>
                    </div>
                </Box>
            )}

            <NotebookSidebar 
                bookId={book.id} 
                bookTitle={book.title}
                author={book.author}
                isOpen={isNotebookOpen} 
                onClose={() => setIsNotebookOpen(false)} 
                theme={theme}
            />

            <style>{`
                .reader-epub-scroll .mantine-ScrollArea-viewport > div {
                    display: block !important;
                    width: 100% !important;
                    max-width: 100% !important;
                    min-width: 0 !important;
                }
                .epub-content { 
                    --table-bg: var(--bg-color);
                    --table-head-bg: rgba(0, 0, 0, 0.07);
                    --table-head-text: var(--text-color);
                    --table-stripe: rgba(0, 0, 0, 0.028);
                    --table-border: #1a1a1a;
                    --table-grid: rgba(0, 0, 0, 0.16);
                    --table-item-divider: rgba(0, 0, 0, 0.1);
                    --table-shadow: rgba(0, 0, 0, 0.85);
                    --table-scroll-thumb: rgba(0, 0, 0, 0.32);
                    --table-scroll-track: rgba(0, 0, 0, 0.06);
                    word-break: break-word; 
                    overflow-wrap: break-word;
                    max-width: 100% !important;
                    font-size: var(--fontSize, var(--font-size));
                    line-height: var(--line-height);
                    text-align: var(--text-align);
                    color: var(--text-color);
                    font-family: var(--font-serif);
                }
                .reader-atmosphere-warm .epub-content {
                    --table-bg: #fffbf0;
                    --table-head-bg: #efe3c4;
                    --table-head-text: #1a110a;
                    --table-stripe: rgba(160, 82, 45, 0.045);
                    --table-border: #3a2a1a;
                    --table-grid: rgba(90, 67, 52, 0.28);
                    --table-item-divider: rgba(90, 67, 52, 0.16);
                    --table-shadow: #3a2a1a;
                    --table-scroll-thumb: rgba(90, 67, 52, 0.45);
                    --table-scroll-track: rgba(193, 180, 150, 0.25);
                }
                .reader-atmosphere-quiet .epub-content {
                    --table-bg: #ffffff;
                    --table-head-bg: #efefef;
                    --table-head-text: #000000;
                    --table-stripe: rgba(0, 0, 0, 0.025);
                    --table-border: #000000;
                    --table-grid: rgba(0, 0, 0, 0.18);
                    --table-item-divider: rgba(0, 0, 0, 0.1);
                    --table-shadow: #000000;
                    --table-scroll-thumb: rgba(0, 0, 0, 0.35);
                    --table-scroll-track: rgba(0, 0, 0, 0.06);
                }
                .reader-atmosphere-nocturne .epub-content {
                    --table-bg: #111214;
                    --table-head-bg: #20242a;
                    --table-head-text: #f8fafc;
                    --table-stripe: rgba(255, 255, 255, 0.03);
                    --table-border: #525866;
                    --table-grid: rgba(255, 255, 255, 0.14);
                    --table-item-divider: rgba(255, 255, 255, 0.09);
                    --table-shadow: #000000;
                    --table-scroll-thumb: rgba(255, 255, 255, 0.32);
                    --table-scroll-track: rgba(255, 255, 255, 0.08);
                }
                .epub-content p { 
                    margin-bottom: var(--para-spacing); 
                    text-indent: var(--para-indent);
                    display: block !important;
                }
                .epub-content h1, .epub-content h2, .epub-content h3 {
                    font-family: var(--font-serif) !important;
                    font-weight: 700 !important;
                    line-height: 1.2 !important;
                    margin: 4rem 0 2rem 0 !important;
                    color: var(--text-color) !important;
                    text-transform: none !important;
                }
                .epub-content h1 { font-size: 2.6em !important; text-align: center !important; }
                .epub-content h2 { font-size: 2.0em !important; border-bottom: 2px solid var(--border-color); padding-bottom: 0.5rem; }
                .epub-content h3 { font-size: 1.6em !important; }

                .epub-content blockquote {
                    padding: 1.5rem 2rem !important;
                    margin: 3rem 1rem !important;
                    border-left: 5px solid var(--accent-color) !important;
                    background: rgba(0,0,0,0.03) !important;
                    font-style: italic !important;
                }
                .epub-content pre, .epub-content code {
                    font-family: 'JetBrains Mono', monospace !important;
                    font-size: 0.9em !important;
                    background: rgba(0,0,0,0.05) !important;
                }
                .epub-content pre {
                    padding: 1.5rem !important;
                    margin: 2rem 0 !important;
                    overflow-x: auto !important;
                    white-space: pre-wrap !important;
                    border: 1px solid var(--border-color) !important;
                }
                .epub-content img { 
                    max-width: 100% !important; 
                    height: auto !important; 
                    margin: 3rem auto !important; 
                    display: block !important;
                    border: 1px solid var(--border-color);
                }

                /* Enhanced EPUB Table Styling */
                .epub-content .epub-table-block {
                    width: 100%;
                    max-width: 100%;
                    min-width: 0;
                    margin: 2rem 0;
                    text-align: left;
                }
                .epub-content .epub-table-caption {
                    font-family: var(--font-sans), sans-serif;
                    font-weight: 700;
                    font-size: 0.8em;
                    line-height: 1.35;
                    color: var(--text-color);
                    margin-bottom: 0.45rem;
                    text-align: left;
                }
                .epub-content .epub-table-scroll-hint {
                    display: none;
                    font-family: var(--font-sans), sans-serif;
                    font-size: 0.7rem;
                    font-weight: 700;
                    letter-spacing: 0.03em;
                    color: var(--sec-text);
                    opacity: 0.85;
                    margin-bottom: 0.4rem;
                    user-select: none;
                    pointer-events: none;
                    text-align: right;
                }
                .epub-content .epub-table-block[data-overflowing="true"] .epub-table-scroll-hint {
                    display: block;
                }
                .epub-content .epub-table-wrapper {
                    width: 100%;
                    max-width: 100%;
                    min-width: 0;
                    overflow-x: auto;
                    overflow-y: hidden;
                    -webkit-overflow-scrolling: touch;
                    overscroll-behavior-x: contain;
                    touch-action: pan-x pan-y;
                    border: 2px solid var(--table-border);
                    background: var(--table-bg);
                    box-shadow: 4px 4px 0 var(--table-shadow);
                    scrollbar-width: thin;
                    scrollbar-color: var(--table-scroll-thumb) var(--table-scroll-track);
                }
                .epub-content .epub-table-wrapper::-webkit-scrollbar {
                    height: 6px;
                }
                .epub-content .epub-table-wrapper::-webkit-scrollbar-track {
                    background: var(--table-scroll-track);
                }
                .epub-content .epub-table-wrapper::-webkit-scrollbar-thumb {
                    background: var(--table-scroll-thumb);
                }
                .epub-content table.epub-table {
                    width: 100% !important;
                    border-collapse: collapse !important;
                    border-spacing: 0 !important;
                    margin: 0 !important;
                    background: var(--table-bg) !important;
                    table-layout: auto;
                    font-variant-numeric: tabular-nums;
                }
                .epub-content table.epub-table:not([data-cols="1"]) th,
                .epub-content table.epub-table:not([data-cols="1"]) td {
                    min-width: 180px;
                }
                .epub-content table.epub-table thead th,
                .epub-content table.epub-table thead td,
                .epub-content table.epub-table tr.epub-table-head-row > th,
                .epub-content table.epub-table tr.epub-table-head-row > td,
                .epub-content table.epub-table .epub-table-head-cell {
                    font-family: var(--font-sans), sans-serif !important;
                    font-weight: 800 !important;
                    font-size: 0.72em !important;
                    line-height: 1.35 !important;
                    letter-spacing: 0.04em !important;
                    text-align: left !important;
                    text-indent: 0 !important;
                    vertical-align: bottom !important;
                    padding: 0.85rem 1rem !important;
                    background: var(--table-head-bg) !important;
                    color: var(--table-head-text) !important;
                    border-bottom: 2px solid var(--table-border) !important;
                    border-right: 1px solid var(--table-grid) !important;
                    word-break: normal !important;
                    overflow-wrap: break-word !important;
                }
                .epub-content table.epub-table thead th:last-child,
                .epub-content table.epub-table thead td:last-child,
                .epub-content table.epub-table tr.epub-table-head-row > th:last-child,
                .epub-content table.epub-table tr.epub-table-head-row > td:last-child,
                .epub-content table.epub-table .epub-table-head-cell:last-child {
                    border-right: none !important;
                }
                .epub-content table.epub-table td,
                .epub-content table.epub-table tbody th {
                    font-family: var(--font-serif), serif !important;
                    font-size: 0.84em !important;
                    line-height: 1.55 !important;
                    text-align: left !important;
                    text-indent: 0 !important;
                    vertical-align: top !important;
                    padding: 0.9rem 1rem !important;
                    color: var(--text-color) !important;
                    border-bottom: 1px solid var(--table-grid) !important;
                    border-right: 1px solid var(--table-grid) !important;
                    word-break: normal !important;
                    overflow-wrap: break-word !important;
                }
                .epub-content table.epub-table tbody th {
                    font-family: var(--font-sans), sans-serif !important;
                    font-weight: 700 !important;
                }
                .epub-content table.epub-table td:last-child,
                .epub-content table.epub-table tbody th:last-child {
                    border-right: none !important;
                }
                .epub-content table.epub-table tbody tr:last-child > td,
                .epub-content table.epub-table tbody tr:last-child > th {
                    border-bottom: none !important;
                }
                .epub-content table.epub-table tbody tr:nth-child(even):not(.epub-table-head-row) > td,
                .epub-content table.epub-table tbody tr:nth-child(even):not(.epub-table-head-row) > th {
                    background: var(--table-stripe) !important;
                }
                .epub-content table.epub-table td p,
                .epub-content table.epub-table th p {
                    text-align: left !important;
                    text-indent: 0 !important;
                    margin: 0 0 0.6rem 0 !important;
                    line-height: 1.55 !important;
                }
                .epub-content table.epub-table td p:last-child,
                .epub-content table.epub-table th p:last-child {
                    margin-bottom: 0 !important;
                }
                .epub-content table.epub-table ul,
                .epub-content table.epub-table ol {
                    list-style: none !important;
                    list-style-type: none !important;
                    margin: 0 !important;
                    padding: 0 !important;
                }
                .epub-content table.epub-table li,
                .epub-content table.epub-table .epub-table-item {
                    list-style: none !important;
                    list-style-type: none !important;
                    margin: 0 0 0.65rem 0 !important;
                    padding: 0 0 0.65rem 0 !important;
                    border-bottom: 1px solid var(--table-item-divider) !important;
                    text-align: left !important;
                    text-indent: 0 !important;
                }
                .epub-content table.epub-table li::marker,
                .epub-content table.epub-table .epub-table-item::marker {
                    content: none !important;
                    display: none !important;
                }
                .epub-content table.epub-table li:last-child,
                .epub-content table.epub-table .epub-table-item:last-child {
                    margin-bottom: 0 !important;
                    padding-bottom: 0 !important;
                    border-bottom: none !important;
                }
                .epub-content table.epub-table .epub-table-item-sep {
                    display: block !important;
                    font-size: 0 !important;
                    line-height: 0 !important;
                    height: 0.65rem !important;
                    margin-bottom: 0.65rem !important;
                    border-bottom: 1px solid var(--table-item-divider) !important;
                }
                .epub-content table.epub-table thead .epub-table-item,
                .epub-content table.epub-table .epub-table-head-row .epub-table-item,
                .epub-content table.epub-table thead .epub-table-item-sep,
                .epub-content table.epub-table .epub-table-head-row .epub-table-item-sep {
                    border-bottom: none !important;
                    padding-bottom: 0 !important;
                    margin-bottom: 0.25rem !important;
                }
                .pdf-page-container {
                    margin-bottom: 2rem;
                    display: flex;
                    justify-content: center;
                }
                .pdf-page-container img {
                    margin: 0 !important;
                    box-shadow: 0 20px 50px rgba(0,0,0,0.15) !important;
                }
                .dark .notebook-editor font[color="#000000"],
                .dark .notebook-editor font[color="#1e293b"],
                .dark .notebook-editor font[color="#000"],
                .dark .notebook-editor font[color="black"],
                .dark .notebook-editor span[style*="color: rgb(0, 0, 0)"],
                .dark .notebook-editor span[style*="color: rgb(30, 41, 59)"] {
                    color: #f8fafc !important;
                }

                @keyframes highlightTargetPulse {
                    0% {
                        background-color: #fef08a !important;
                        box-shadow: 0 0 0 6px #eab308, 0 8px 24px rgba(234, 179, 8, 0.4) !important;
                        transform: scale(1.01);
                        border-radius: 4px;
                    }
                    50% {
                        background-color: #fde047 !important;
                        box-shadow: 0 0 0 8px #facc15, 0 8px 30px rgba(250, 204, 21, 0.6) !important;
                    }
                    100% {
                        background-color: transparent;
                        box-shadow: none;
                        transform: scale(1);
                    }
                }

                .highlight-target-pulse {
                    animation: highlightTargetPulse 2.8s ease-in-out forwards !important;
                    transition: all 0.3s ease;
                }
            `}</style>
        </Box>
    );
};

interface ImageClickPopupProps {
    rect: DOMRect;
    imageUrl: string;
    onAddToNotebook: () => void;
    onSaveToComputer: () => void;
    onClose: () => void;
}

const ImageClickPopup: React.FC<ImageClickPopupProps> = ({ rect, imageUrl, onAddToNotebook, onSaveToComputer, onClose }) => {
    const positionStyle = useMemo(() => {
        const barWidth = 240;
        const barHeight = 110;
        
        let top = rect.top + (rect.height / 2) - (barHeight / 2);
        let left = rect.left + (rect.width / 2) - (barWidth / 2);
        
        top = Math.max(80, Math.min(window.innerHeight - barHeight - 20, top));
        left = Math.max(15, Math.min(window.innerWidth - barWidth - 15, left));
        
        return {
            top: `${top}px`,
            left: `${left}px`,
            width: `${barWidth}px`
        };
    }, [rect]);

    return (
        <>
            <div className="fixed inset-0 z-[1999] bg-black/20" onClick={onClose} />
            <div 
                style={positionStyle} 
                className="fixed z-[2000] flex flex-col bg-stone-900 border-2 border-black text-stone-100 rounded-none shadow-[8px_8px_0_rgba(0,0,0,0.3)] p-2 animate-pop-in"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-center justify-between border-b border-stone-800 pb-1 mb-1 px-1">
                    <span className="text-[10px] font-black uppercase tracking-widest text-stone-400">Save Image</span>
                    <button onClick={onClose} className="text-stone-400 hover:text-white transition-colors">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M18 6L6 18M6 6l12 12"/></svg>
                    </button>
                </div>
                <div className="flex flex-col gap-1">
                    <button 
                        onClick={() => {
                            onAddToNotebook();
                            onClose();
                        }}
                        className="w-full text-left px-2 py-1.5 hover:bg-stone-800 text-xs font-bold flex items-center gap-2 rounded-xs transition-colors"
                    >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#22d3ee" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
                        <span>Add to Notebook</span>
                    </button>
                    <button 
                        onClick={() => {
                            onSaveToComputer();
                            onClose();
                        }}
                        className="w-full text-left px-2 py-1.5 hover:bg-stone-800 text-xs font-bold flex items-center gap-2 rounded-xs transition-colors"
                    >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#eab308" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                        <span>Save to Computer</span>
                    </button>
                </div>
            </div>
        </>
    );
};

export default ReaderView;
