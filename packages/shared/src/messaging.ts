export const CONVERSATION_TYPES = ['DIRECT'] as const;
export type ConversationType = (typeof CONVERSATION_TYPES)[number];

export const MESSAGE_BODY_MAX_LENGTH = 4000;
export const MESSAGE_ATTACHMENT_MAX_COUNT = 3;
export const MESSAGE_ATTACHMENT_MAX_BYTES = 5 * 1024 * 1024;

export const MODERATION_SEVERITIES = ['LOW', 'MEDIUM', 'HIGH'] as const;
export type ModerationSeverity = (typeof MODERATION_SEVERITIES)[number];

export const REPORT_TARGET_TYPES = [
  'MESSAGE',
  'CONVERSATION',
  'PROVIDER',
  'USER',
  'REVIEW',
] as const;
export type ReportTargetType = (typeof REPORT_TARGET_TYPES)[number];

export const REPORT_REASONS = ['SPAM', 'ABUSE', 'SCAM', 'OFF_PLATFORM', 'OTHER'] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

export const REPORT_STATUSES = ['OPEN', 'RESOLVED', 'DISMISSED'] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];

export function isConversationType(value: unknown): value is ConversationType {
  return typeof value === 'string' && (CONVERSATION_TYPES as readonly string[]).includes(value);
}

export function isModerationSeverity(value: unknown): value is ModerationSeverity {
  return typeof value === 'string' && (MODERATION_SEVERITIES as readonly string[]).includes(value);
}

export function isReportTargetType(value: unknown): value is ReportTargetType {
  return typeof value === 'string' && (REPORT_TARGET_TYPES as readonly string[]).includes(value);
}

export function isReportReason(value: unknown): value is ReportReason {
  return typeof value === 'string' && (REPORT_REASONS as readonly string[]).includes(value);
}

export function isReportStatus(value: unknown): value is ReportStatus {
  return typeof value === 'string' && (REPORT_STATUSES as readonly string[]).includes(value);
}

export interface ModerationRule {
  eventType: string;
  severity: ModerationSeverity;
  label: string;
  pattern: RegExp;
}

export interface ModerationMatch {
  eventType: string;
  severity: ModerationSeverity;
  label: string;
  matchedText: string;
}

const SCAM_KEYWORDS = [
  'scam',
  'fraud',
  'advance payment',
  'send money first',
  'easypaisa',
  'jazzcash',
  'bank transfer',
];

const ABUSIVE_KEYWORDS = ['idiot', 'stupid', 'moron', 'harami', 'bewakoof'];

function keywordPattern(words: readonly string[]): RegExp {
  const escaped = words.map((word) =>
    word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+'),
  );
  return new RegExp(`\\b(?:${escaped.join('|')})\\b`, 'i');
}

/**
 * Baseline content-screening rules. They flag messages for manual review
 * (never auto-block); rules are intentionally kept in one list so a policy
 * engine or admin-managed list can replace them later.
 */
export const MODERATION_RULES: readonly ModerationRule[] = [
  {
    eventType: 'CONTACT_DETAIL',
    severity: 'MEDIUM',
    label: 'phone_number',
    pattern: /(?<!\d)(?:\+92|0092|0)?3\d{2}[\s-]?\d{7}\b/,
  },
  {
    eventType: 'EXTERNAL_LINK',
    severity: 'LOW',
    label: 'external_url',
    pattern: /(?:https?:\/\/|www\.)\S+/i,
  },
  {
    eventType: 'SCAM_KEYWORD',
    severity: 'HIGH',
    label: 'scam_keyword',
    pattern: keywordPattern(SCAM_KEYWORDS),
  },
  {
    eventType: 'ABUSIVE_LANGUAGE',
    severity: 'MEDIUM',
    label: 'abusive_keyword',
    pattern: keywordPattern(ABUSIVE_KEYWORDS),
  },
];

export function screenMessageBody(body: string): ModerationMatch[] {
  const matches: ModerationMatch[] = [];
  for (const rule of MODERATION_RULES) {
    const found = rule.pattern.exec(body);
    if (found) {
      matches.push({
        eventType: rule.eventType,
        severity: rule.severity,
        label: rule.label,
        matchedText: found[0].slice(0, 120),
      });
    }
  }
  return matches;
}
