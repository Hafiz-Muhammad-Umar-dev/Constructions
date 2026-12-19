export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

export interface PushMessage {
  userId: string;
  title: string;
  body: string;
  data?: Record<string, string>;
}

export interface EmailPushProvider {
  readonly provider: string;
  sendEmail(message: EmailMessage): Promise<void>;
  sendPush(message: PushMessage): Promise<void>;
}
