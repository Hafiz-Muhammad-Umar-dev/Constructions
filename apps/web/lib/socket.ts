/**
 * Socket.IO client configuration. The actual client connection is added in
 * Phase 3 (messaging).
 */
export function getSocketUrl(): string {
  return process.env.NEXT_PUBLIC_SOCKET_URL ?? 'http://localhost:4000';
}
