export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

const MERGE_TAG_PATTERN = /\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g;

export function renderEmailTemplate(
  subject: string,
  htmlBody: string,
  textBody: string | null | undefined,
  variables: Record<string, string>,
): RenderedEmail {
  const replaceTags = (input: string) =>
    input.replace(MERGE_TAG_PATTERN, (_, key: string) => variables[key] ?? '');

  const html = replaceTags(htmlBody);
  const text = replaceTags(
    textBody?.trim() ||
      html
        .replace(/<style[\s\S]*?<\/style>/gi, ' ')
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim(),
  );

  return {
    subject: replaceTags(subject),
    html,
    text,
  };
}

export function formatEmailDate(value: Date | string): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return String(value);
  }
  return date.toLocaleDateString('en-NG', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export function formatEmailCurrency(
  amount: number,
  currency = 'NGN',
): string {
  if (!Number.isFinite(amount)) {
    return String(amount);
  }
  if (currency === 'NGN') {
    return `₦${amount.toLocaleString('en-NG', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
  }).format(amount);
}

export function termLabelFromMonths(months: number): string {
  if (months === 1) {
    return '1 month';
  }
  return `${months} months`;
}
