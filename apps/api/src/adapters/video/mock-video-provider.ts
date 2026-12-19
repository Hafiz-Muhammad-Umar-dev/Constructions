import { Injectable } from '@nestjs/common';
import type { CreateRoomInput, CreateRoomResult, VideoProvider } from './video-provider.interface';

/**
 * Mock video provider. No real WebRTC rooms are created.
 * Replace with a managed WebRTC provider adapter once selected (open decision).
 */
@Injectable()
export class MockVideoProvider implements VideoProvider {
  readonly provider = 'mock';

  async createRoom(input: CreateRoomInput): Promise<CreateRoomResult> {
    const roomId = `mock-room-${input.meetingId}`;
    return { roomId, joinUrl: `mock://video/${roomId}` };
  }

  async getJoinUrl(roomId: string, participantId: string): Promise<string> {
    return `mock://video/${roomId}?participant=${encodeURIComponent(participantId)}`;
  }

  async endRoom(_roomId: string): Promise<void> {
    return undefined;
  }
}
