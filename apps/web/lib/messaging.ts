import { apiFetch } from './api';
import { buildQueryString } from './marketplace';

export interface ConversationProvider {
  id: string;
  displayName: string;
  verificationStatus: string;
  organization: { id: string; name: string; slug: string } | null;
}

export interface ConversationMember {
  userId: string;
  fullName: string;
  avatarUrl: string | null;
}

export interface ConversationLastMessage {
  id: string;
  senderId: string;
  body: string | null;
  createdAt: string;
  deleted: boolean;
}

export interface ConversationSummary {
  id: string;
  type: string;
  providerProfileId: string | null;
  createdAt: string;
  updatedAt: string;
  displayTitle: string;
  displaySubtitle: string | null;
  provider: ConversationProvider | null;
  members: ConversationMember[];
  lastReadAt: string | null;
  unreadCount: number;
  lastMessage: ConversationLastMessage | null;
}

export interface ConversationListResponse {
  items: ConversationSummary[];
  total: number;
  page: number;
  pageSize: number;
}

export interface MessageAttachment {
  id: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  body: string | null;
  createdAt: string;
  editedAt: string | null;
  deletedAt: string | null;
  deleted: boolean;
  sender: { id: string; fullName: string; avatarUrl: string | null };
  attachments: MessageAttachment[];
  moderationFlagged?: boolean;
}

export interface MessageListResponse {
  items: ChatMessage[];
  hasMore: boolean;
}

export function startConversation(
  token: string,
  providerProfileId: string,
): Promise<ConversationSummary> {
  return apiFetch<ConversationSummary>('/conversations', {
    method: 'POST',
    token,
    body: JSON.stringify({ providerProfileId }),
  });
}

export function getConversations(
  token: string,
  params: { page?: number; pageSize?: number } = {},
): Promise<ConversationListResponse> {
  const query = buildQueryString({ ...params });
  return apiFetch<ConversationListResponse>(`/conversations${query ? `?${query}` : ''}`, {
    token,
  });
}

export function getConversation(token: string, id: string): Promise<ConversationSummary> {
  return apiFetch<ConversationSummary>(`/conversations/${id}`, { token });
}

export function markConversationRead(
  token: string,
  id: string,
): Promise<{ conversationId: string; lastReadAt: string }> {
  return apiFetch<{ conversationId: string; lastReadAt: string }>(`/conversations/${id}/read`, {
    method: 'POST',
    token,
  });
}

export function getMessages(
  token: string,
  conversationId: string,
  params: { limit?: number; before?: string } = {},
): Promise<MessageListResponse> {
  const query = buildQueryString({ ...params });
  return apiFetch<MessageListResponse>(
    `/conversations/${conversationId}/messages${query ? `?${query}` : ''}`,
    { token },
  );
}

export function sendMessage(
  token: string,
  conversationId: string,
  body: string,
): Promise<ChatMessage> {
  return apiFetch<ChatMessage>(`/conversations/${conversationId}/messages`, {
    method: 'POST',
    token,
    body: JSON.stringify({ body }),
  });
}

export function deleteMessage(token: string, messageId: string): Promise<{ message: string }> {
  return apiFetch<{ message: string }>(`/messages/${messageId}`, {
    method: 'DELETE',
    token,
  });
}

export interface AdminReport {
  id: string;
  targetType: string;
  targetId: string;
  reason: string;
  details: string | null;
  status: string;
  resolutionNote: string | null;
  createdAt: string;
  resolvedAt: string | null;
  reporter: { id: string; email: string; fullName: string };
  reviewedBy: { id: string; email: string } | null;
}

export interface AdminReportListResponse {
  items: AdminReport[];
  total: number;
  page: number;
  pageSize: number;
}

export function getAdminReports(
  token: string,
  params: { status?: string; page?: number; pageSize?: number } = {},
): Promise<AdminReportListResponse> {
  const query = buildQueryString({ ...params });
  return apiFetch<AdminReportListResponse>(`/admin/reports${query ? `?${query}` : ''}`, {
    token,
  });
}

export function updateAdminReport(
  token: string,
  reportId: string,
  input: { status: 'RESOLVED' | 'DISMISSED'; resolutionNote?: string | null },
): Promise<AdminReport> {
  return apiFetch<AdminReport>(`/admin/reports/${reportId}`, {
    method: 'PATCH',
    token,
    body: JSON.stringify(input),
  });
}

export interface AdminModerationEvent {
  id: string;
  eventType: string;
  severity: string;
  matchedPattern: string | null;
  metadataJson: string | null;
  createdAt: string;
  actor: { id: string; email: string; fullName: string } | null;
  message: {
    id: string;
    conversationId: string;
    senderId: string;
    body: string;
    deletedAt: string | null;
    createdAt: string;
  } | null;
}

export interface AdminModerationEventListResponse {
  items: AdminModerationEvent[];
  total: number;
  page: number;
  pageSize: number;
}

export function getModerationEvents(
  token: string,
  params: { page?: number; pageSize?: number } = {},
): Promise<AdminModerationEventListResponse> {
  const query = buildQueryString({ ...params });
  return apiFetch<AdminModerationEventListResponse>(
    `/admin/moderation-events${query ? `?${query}` : ''}`,
    { token },
  );
}
