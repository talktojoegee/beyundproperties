export const MEDIA_FILE_TYPE_OPTIONS = [
  { value: 'all', label: 'All types' },
  { value: 'image', label: 'Images' },
  { value: 'pdf', label: 'PDF' },
  { value: 'document', label: 'Word documents' },
  { value: 'spreadsheet', label: 'Spreadsheets' },
  { value: 'presentation', label: 'Presentations' },
] as const;

export const MEDIA_SORT_OPTIONS = [
  { value: 'createdAt:desc', label: 'Date (newest)' },
  { value: 'createdAt:asc', label: 'Date (oldest)' },
  { value: 'fileSize:desc', label: 'Size (largest)' },
  { value: 'fileSize:asc', label: 'Size (smallest)' },
  { value: 'fileName:asc', label: 'Name (A–Z)' },
  { value: 'fileName:desc', label: 'Name (Z–A)' },
] as const;

export function parseMediaSortValue(value: string) {
  const [sortBy, sortOrder] = value.split(':') as [
    'createdAt' | 'fileSize' | 'fileName',
    'asc' | 'desc',
  ];
  return { sortBy, sortOrder };
}

export const DEFAULT_MEDIA_SORT = 'createdAt:desc';
