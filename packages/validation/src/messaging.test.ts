import { describe, expect, it } from 'vitest';
import {
  createReportSchema,
  editMessageSchema,
  messageListQuerySchema,
  reportListQuerySchema,
  sendMessageSchema,
  startConversationSchema,
  updateReportSchema,
} from './index';

describe('messaging schemas', () => {
  it('validates starting a conversation', () => {
    expect(startConversationSchema.safeParse({ providerProfileId: 'provider-1' }).success).toBe(
      true,
    );
    expect(startConversationSchema.safeParse({}).success).toBe(false);
    expect(
      startConversationSchema.safeParse({ providerProfileId: 'provider-1', extra: true }).success,
    ).toBe(false);
  });

  it('trims and validates outgoing messages', () => {
    const parsed = sendMessageSchema.parse({ body: '  Hello there  ' });
    expect(parsed.body).toBe('Hello there');
    expect(parsed.attachments).toEqual([]);

    expect(sendMessageSchema.safeParse({ body: '   ' }).success).toBe(false);
    expect(sendMessageSchema.safeParse({ body: 'x'.repeat(4001) }).success).toBe(false);
    expect(
      sendMessageSchema.safeParse({
        body: 'File attached',
        attachments: [
          { fileName: 'quote.pdf', mimeType: 'application/pdf', dataBase64: 'aGVsbG8=' },
        ],
      }).success,
    ).toBe(true);

    expect(
      sendMessageSchema.safeParse({
        body: 'Too many files',
        attachments: Array.from({ length: 4 }, () => ({
          fileName: 'a.txt',
          mimeType: 'text/plain',
          dataBase64: 'aGVsbG8=',
        })),
      }).success,
    ).toBe(false);
  });

  it('validates message edits and list cursors', () => {
    expect(editMessageSchema.safeParse({ body: 'Updated text' }).success).toBe(true);
    expect(editMessageSchema.safeParse({ body: '' }).success).toBe(false);

    const defaults = messageListQuerySchema.parse({});
    expect(defaults).toEqual({ limit: 50 });
    const withCursor = messageListQuerySchema.parse({ limit: '20', before: 'msg-1' });
    expect(withCursor).toEqual({ limit: 20, before: 'msg-1' });
    expect(messageListQuerySchema.safeParse({ limit: '500' }).success).toBe(false);
    expect(messageListQuerySchema.parse({ before: '' }).before).toBeUndefined();
  });
});

describe('moderation schemas', () => {
  it('validates creating reports', () => {
    expect(
      createReportSchema.safeParse({
        targetType: 'MESSAGE',
        targetId: 'msg-1',
        reason: 'SCAM',
        details: 'Asked for advance payment over Easypaisa.',
      }).success,
    ).toBe(true);
    expect(
      createReportSchema.safeParse({
        targetType: 'MESSAGE',
        targetId: 'msg-1',
        reason: 'NOT_A_REASON',
      }).success,
    ).toBe(false);
    expect(
      createReportSchema.safeParse({
        targetType: 'UNKNOWN',
        targetId: 'x',
        reason: 'SPAM',
      }).success,
    ).toBe(false);
  });

  it('validates report resolution updates', () => {
    expect(
      updateReportSchema.safeParse({ status: 'RESOLVED', resolutionNote: 'Action taken' }).success,
    ).toBe(true);
    expect(updateReportSchema.safeParse({ status: 'DISMISSED' }).success).toBe(true);
    expect(updateReportSchema.safeParse({ status: 'OPEN' }).success).toBe(false);
    expect(updateReportSchema.safeParse({}).success).toBe(false);
  });

  it('applies pagination and status filters to report listings', () => {
    expect(reportListQuerySchema.parse({})).toEqual({ page: 1, pageSize: 20 });
    expect(reportListQuerySchema.parse({ status: 'OPEN', page: '2' })).toEqual({
      status: 'OPEN',
      page: 2,
      pageSize: 20,
    });
    expect(reportListQuerySchema.safeParse({ status: 'CLOSED' }).success).toBe(false);
  });
});
