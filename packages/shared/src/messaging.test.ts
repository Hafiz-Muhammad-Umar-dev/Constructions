import { describe, expect, it } from 'vitest';
import {
  isConversationType,
  isModerationSeverity,
  isReportReason,
  isReportStatus,
  isReportTargetType,
  screenMessageBody,
} from './messaging';

describe('messaging helpers', () => {
  it('recognizes conversation, report and moderation strings', () => {
    expect(isConversationType('DIRECT')).toBe(true);
    expect(isConversationType('GROUP')).toBe(false);
    expect(isReportTargetType('MESSAGE')).toBe(true);
    expect(isReportTargetType('ORGANIZATION')).toBe(false);
    expect(isReportReason('SCAM')).toBe(true);
    expect(isReportReason('NOT_A_REASON')).toBe(false);
    expect(isReportStatus('OPEN')).toBe(true);
    expect(isReportStatus('CLOSED')).toBe(false);
    expect(isModerationSeverity('HIGH')).toBe(true);
    expect(isModerationSeverity('CRITICAL')).toBe(false);
  });

  it('lets clean messages pass screening', () => {
    expect(screenMessageBody('Assalam o alaikum, can we schedule a meeting next week?')).toEqual(
      [],
    );
  });

  it('flags phone numbers, links, scam keywords and abuse', () => {
    const pktPhone = screenMessageBody('Call me on 03001234567 to discuss the villa.');
    expect(pktPhone.map((match) => match.eventType)).toContain('CONTACT_DETAIL');
    expect(pktPhone.find((match) => match.eventType === 'CONTACT_DETAIL')?.severity).toBe('MEDIUM');

    expect(
      screenMessageBody('See our portfolio at https://example.com/projects').map(
        (match) => match.eventType,
      ),
    ).toContain('EXTERNAL_LINK');

    expect(
      screenMessageBody('Please send money first via Easypaisa to confirm the booking').map(
        (match) => match.eventType,
      ),
    ).toContain('SCAM_KEYWORD');

    expect(
      screenMessageBody('You are stupid if you believe that quote').map((match) => match.eventType),
    ).toContain('ABUSIVE_LANGUAGE');
  });

  it('ignores ordinary numbers that are not Pakistani mobile numbers', () => {
    expect(screenMessageBody('Budget is 1250000 rupees for the plot')).toEqual([]);
  });
});
