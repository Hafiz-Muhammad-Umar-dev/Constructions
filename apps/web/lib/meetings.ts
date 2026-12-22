import { apiFetch } from './api';
import { buildQueryString } from './marketplace';

export interface MeetingParticipantSummary {
  userId: string;
  role: string;
  fullName: string;
  email: string;
  joinedAt: string | null;
  leftAt: string | null;
}

export interface MeetingSlotItem {
  id: string;
  startAt: string;
  endAt: string;
  status: string;
}

export interface MeetingEventItem {
  id: string;
  fromStatus: string | null;
  toStatus: string | null;
  actorId: string | null;
  actorName: string | null;
  reason: string | null;
  metadataJson: string | null;
  createdAt: string;
}

export interface MeetingItem {
  id: string;
  title: string | null;
  status: string;
  customerUserId: string;
  providerProfileId: string;
  conversationId: string | null;
  scheduledStartAt: string | null;
  scheduledEndAt: string | null;
  timezone: string;
  createdAt: string;
  updatedAt: string;
  myRole: string | null;
  customer: {
    id: string;
    email: string;
    fullName: string;
    avatarUrl: string | null;
  };
  provider: {
    id: string;
    displayName: string;
    verificationStatus: string;
    organization: { id: string; name: string; slug: string };
  };
  participants: MeetingParticipantSummary[];
  slots: MeetingSlotItem[];
  events: MeetingEventItem[];
  canJoin: boolean;
  hasRoom: boolean;
}

export interface MeetingListResponse {
  items: MeetingItem[];
  total: number;
  page: number;
  pageSize: number;
}

export interface RequestMeetingInput {
  providerProfileId: string;
  title?: string;
  scheduledStartAt?: string | null;
  scheduledEndAt?: string | null;
}

export function requestMeeting(token: string, input: RequestMeetingInput): Promise<MeetingItem> {
  return apiFetch<MeetingItem>('/meetings', {
    method: 'POST',
    token,
    body: JSON.stringify(input),
  });
}

export function getMeetings(
  token: string,
  params: { status?: string; page?: number; pageSize?: number } = {},
): Promise<MeetingListResponse> {
  const query = buildQueryString({ ...params });
  return apiFetch<MeetingListResponse>(`/meetings${query ? `?${query}` : ''}`, { token });
}

export function getMeeting(token: string, id: string): Promise<MeetingItem> {
  return apiFetch<MeetingItem>(`/meetings/${id}`, { token });
}

export function acceptMeeting(token: string, id: string): Promise<MeetingItem> {
  return apiFetch<MeetingItem>(`/meetings/${id}/accept`, { method: 'POST', token });
}

export function rejectMeeting(
  token: string,
  id: string,
  reason?: string | null,
): Promise<MeetingItem> {
  return apiFetch<MeetingItem>(`/meetings/${id}/reject`, {
    method: 'POST',
    token,
    body: JSON.stringify(reason ? { reason } : {}),
  });
}

export function confirmMeeting(
  token: string,
  id: string,
  input: { slotId?: string; scheduledStartAt?: string; scheduledEndAt?: string },
): Promise<MeetingItem> {
  return apiFetch<MeetingItem>(`/meetings/${id}/confirm`, {
    method: 'POST',
    token,
    body: JSON.stringify(input),
  });
}

export function addMeetingSlots(
  token: string,
  id: string,
  slots: Array<{ startAt: string; endAt: string }>,
): Promise<MeetingItem> {
  return apiFetch<MeetingItem>(`/meetings/${id}/slots`, {
    method: 'POST',
    token,
    body: JSON.stringify({ slots }),
  });
}

export function cancelMeeting(
  token: string,
  id: string,
  reason?: string | null,
): Promise<MeetingItem> {
  return apiFetch<MeetingItem>(`/meetings/${id}/cancel`, {
    method: 'POST',
    token,
    body: JSON.stringify(reason ? { reason } : {}),
  });
}

export function joinMeeting(
  token: string,
  id: string,
): Promise<{ meeting: MeetingItem; joinUrl: string; roomId: string }> {
  return apiFetch<{ meeting: MeetingItem; joinUrl: string; roomId: string }>(
    `/meetings/${id}/join`,
    { method: 'POST', token },
  );
}

export function completeMeeting(token: string, id: string): Promise<MeetingItem> {
  return apiFetch<MeetingItem>(`/meetings/${id}/complete`, { method: 'POST', token });
}

export function markMeetingNoShow(
  token: string,
  id: string,
  reason?: string | null,
): Promise<MeetingItem> {
  return apiFetch<MeetingItem>(`/meetings/${id}/no-show`, {
    method: 'POST',
    token,
    body: JSON.stringify(reason ? { reason } : {}),
  });
}
