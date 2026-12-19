export interface CreateRoomInput {
  meetingId: string;
}

export interface CreateRoomResult {
  roomId: string;
  joinUrl: string;
}

export interface VideoProvider {
  readonly provider: string;
  createRoom(input: CreateRoomInput): Promise<CreateRoomResult>;
  getJoinUrl(roomId: string, participantId: string): Promise<string>;
  endRoom(roomId: string): Promise<void>;
}
