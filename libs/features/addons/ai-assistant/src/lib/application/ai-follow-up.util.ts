export type ConversationRecordFocus = {
  type: string;
  id: string;
  name?: string | null;
  email?: string | null;
  employeeNumber?: string | null;
};

const EMPLOYEE_TOOLS = new Set([
  'get_employee',
  'get_employee_salary',
  'get_employee_activity',
]);

const ACTIVITY_REDIRECT_TOOLS = new Set([
  'search_records',
  'get_employee',
  'get_employee_activity',
]);

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isActivityFollowUp(text: string): boolean {
  return /\b(activit(y|ies)|what did (he|she|they)|clock[- ]?in|attendance|audit trail|recent (action|login|session|work))\b/i.test(
    text,
  );
}

export function looksLikePersonIdentifier(value: string): boolean {
  const query = value.trim();
  if (!query) {
    return false;
  }
  if (query.includes('@') || UUID_RE.test(query)) {
    return true;
  }
  if (
    /^(he|she|him|her|his|hers|they|them|their|this|that|the employee|this employee|this person|this record)$/i.test(
      query,
    )
  ) {
    return false;
  }
  if (/\b(his\/her|him\/her|he\/she)\b/i.test(query)) {
    return false;
  }
  if (
    isActivityFollowUp(query) ||
    /\b(what|where|when|how|recent)\b/i.test(query)
  ) {
    return false;
  }
  return query.length >= 2 && query.length <= 80;
}

export function formatConversationFocus(
  focus: ConversationRecordFocus | null,
): string | null {
  if (!focus) {
    return null;
  }

  if (focus.type === 'employee') {
    const details = [
      focus.name,
      focus.email,
      focus.employeeNumber,
      `id ${focus.id}`,
    ]
      .filter(Boolean)
      .join(', ');
    return `Currently discussing employee: ${details}. Pronouns such as he, she, they, his/her, and "this employee" refer to this person unless the user names someone else.`;
  }

  return `Currently discussing ${focus.type}: ${focus.name ?? focus.id}.`;
}

export function resolveFollowUpToolCall(
  call: { name: string; arguments: Record<string, unknown> },
  userMessage: string,
  focus: ConversationRecordFocus | null,
): { name: string; arguments: Record<string, unknown> } {
  if (!focus || focus.type !== 'employee' || !UUID_RE.test(focus.id)) {
    return call;
  }

  const query = String(
    call.arguments['query'] ?? call.arguments['email'] ?? '',
  ).trim();
  const activityIntent =
    isActivityFollowUp(userMessage) || isActivityFollowUp(query);

  if (activityIntent && ACTIVITY_REDIRECT_TOOLS.has(call.name)) {
    return {
      name: 'get_employee_activity',
      arguments: {
        employeeId: focus.id,
        periodDays: call.arguments['periodDays'] ?? 30,
      },
    };
  }

  if (!EMPLOYEE_TOOLS.has(call.name)) {
    return call;
  }

  const employeeId =
    typeof call.arguments['employeeId'] === 'string'
      ? call.arguments['employeeId'].trim()
      : '';
  if (UUID_RE.test(employeeId) || looksLikePersonIdentifier(query)) {
    return call;
  }

  return {
    name: call.name,
    arguments: {
      ...call.arguments,
      employeeId: focus.id,
    },
  };
}

export function employeeFocusFromToolOutput(
  toolName: string,
  output: Record<string, unknown>,
): ConversationRecordFocus | null {
  if (
    (toolName === 'get_employee' ||
      toolName === 'get_employee_salary' ||
      toolName === 'get_employee_activity') &&
    output['found'] === true &&
    typeof output['id'] === 'string'
  ) {
    return {
      type: 'employee',
      id: output['id'],
      name: typeof output['name'] === 'string' ? output['name'] : null,
      email: typeof output['email'] === 'string' ? output['email'] : null,
      employeeNumber:
        typeof output['employeeNumber'] === 'string'
          ? output['employeeNumber']
          : null,
    };
  }

  if (toolName === 'search_records' && Array.isArray(output['items'])) {
    const employees = (
      output['items'] as Array<Record<string, unknown>>
    ).filter(
      (item) => item['type'] === 'employee' && typeof item['id'] === 'string',
    );
    if (employees.length === 1) {
      const employee = employees[0];
      return {
        type: 'employee',
        id: String(employee['id']),
        name: typeof employee['label'] === 'string' ? employee['label'] : null,
        email: typeof employee['email'] === 'string' ? employee['email'] : null,
        employeeNumber:
          typeof employee['employeeNumber'] === 'string'
            ? employee['employeeNumber']
            : null,
      };
    }
  }

  return null;
}
