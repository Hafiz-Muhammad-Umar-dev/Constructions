import { ChatThread } from '@/components/chat-thread';

export default async function BuilderConversationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ChatThread conversationId={id} basePath="/builder/messages" />;
}
