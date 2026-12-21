import { z } from 'zod';
import { idSchema } from './common';

const emptyToUndefined = (value: unknown): unknown => (value === '' ? undefined : value);

const MESSAGE_BODY_MAX_LENGTH = 4000;
const MESSAGE_ATTACHMENT_MAX_COUNT = 3;
const MESSAGE_ATTACHMENT_MAX_BYTES = 5 * 1024 * 1024;
const MAX_ATTACHMENT_BASE64_LENGTH = Math.ceil((MESSAGE_ATTACHMENT_MAX_BYTES * 4) / 3) + 1024;

const messageBodySchema = z.string().trim().min(1).max(MESSAGE_BODY_MAX_LENGTH);

export const startConversationSchema = z
  .object({
    providerProfileId: idSchema,
  })
  .strict();

export const messageAttachmentSchema = z
  .object({
    fileName: z.string().trim().min(1).max(200),
    mimeType: z.string().trim().min(3).max(120),
    dataBase64: z.string().min(1).max(MAX_ATTACHMENT_BASE64_LENGTH),
  })
  .strict();

export const sendMessageSchema = z
  .object({
    body: messageBodySchema,
    attachments: z.array(messageAttachmentSchema).max(MESSAGE_ATTACHMENT_MAX_COUNT).default([]),
  })
  .strict();

export const editMessageSchema = z
  .object({
    body: messageBodySchema,
  })
  .strict();

export const messageListQuerySchema = z
  .object({
    limit: z.coerce.number().int().min(1).max(100).default(50),
    before: z.preprocess(emptyToUndefined, idSchema.optional()),
  })
  .strict();

export type StartConversationInput = z.infer<typeof startConversationSchema>;
export type MessageAttachmentInput = z.infer<typeof messageAttachmentSchema>;
export type SendMessageInput = z.infer<typeof sendMessageSchema>;
export type EditMessageInput = z.infer<typeof editMessageSchema>;
export type MessageListQueryInput = z.infer<typeof messageListQuerySchema>;
