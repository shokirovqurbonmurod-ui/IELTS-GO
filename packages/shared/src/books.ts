import { z } from 'zod';
import { CEFR_LEVELS, type CefrLevel } from './constants';

/** The four library shelves shown in the student menu. */
export const BOOK_SHELVES = {
  'student-books': 'STUDENT_BOOK',
  workbooks: 'WORKBOOK',
  'student-book-answers': 'STUDENT_BOOK_ANSWERS',
  'workbook-answers': 'WORKBOOK_ANSWERS',
} as const;
export type BookShelf = keyof typeof BOOK_SHELVES;
export type ShelfCategory = (typeof BOOK_SHELVES)[BookShelf];
export const SHELF_CATEGORIES = Object.values(BOOK_SHELVES) as ShelfCategory[];
export const isBookShelf = (v: unknown): v is BookShelf => typeof v === 'string' && v in BOOK_SHELVES;

/**
 * Only material the platform has the right to show can carry pages:
 *  - ORIGINAL: written by IELTS GO;
 *  - LICENSED: a signed licence from the rights holder (its reference is required).
 * Publisher books without a licence are never uploaded.
 */
export const DISPLAYABLE_LICENSES = ['ORIGINAL', 'LICENSED'] as const;
export type DisplayableLicense = (typeof DISPLAYABLE_LICENSES)[number];

export const BOOK_PAGE_MIME = ['image/webp', 'image/jpeg', 'image/png'] as const;
export const BOOK_PAGE_MAX_BYTES = 4 * 1024 * 1024;
export const BOOK_MAX_PAGES = 1000;

export const createBookSchema = z
  .object({
    title: z.string().trim().min(2).max(200),
    category: z.enum(SHELF_CATEGORIES as [ShelfCategory, ...ShelfCategory[]]),
    level: z.enum(CEFR_LEVELS).nullable(),
    description: z.string().trim().max(2000).optional(),
    publisher: z.string().trim().max(120).optional(),
    licenseStatus: z.enum(DISPLAYABLE_LICENSES),
    licenseReference: z.string().trim().max(200).optional(),
    rightsConfirmed: z.literal(true, { message: 'book.rightsRequired' }),
  })
  .refine((v) => v.licenseStatus !== 'LICENSED' || (v.licenseReference?.length ?? 0) >= 3, {
    message: 'book.licenseReferenceRequired',
    path: ['licenseReference'],
  });
export type CreateBookDto = z.output<typeof createBookSchema>;

export interface BookSummary {
  id: string;
  title: string;
  category: ShelfCategory;
  level: CefrLevel | null;
  description: string | null;
  publisher: string | null;
  pageCount: number;
  licenseStatus: DisplayableLicense;
}

export interface AdminBook extends BookSummary {
  status: 'DRAFT' | 'REVIEW' | 'PUBLISHED' | 'ARCHIVED';
  licenseReference: string | null;
  createdAt: string;
}

export interface BookReaderView extends BookSummary {
  /** Shown as a watermark over every page. */
  viewer: string;
}

/** Recognises the real image type from the first bytes (never trust the declared type). */
export function sniffImageMime(b: Uint8Array): (typeof BOOK_PAGE_MIME)[number] | null {
  if (b.length >= 12 && b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return 'image/webp';
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b.length >= 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'image/png';
  return null;
}
