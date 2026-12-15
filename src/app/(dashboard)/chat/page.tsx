'use client';

import React, { useEffect, useState } from 'react';
import { Send, MessageSquare, X } from 'lucide-react';
import { toast } from 'sonner';
import { collection, query, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { db } from '@/firebase/config';
import { useAuth } from '@/context/AuthContext';
import {
  sendDirectMessage,
  sendBroadcastMessage,
  sendCommunityMessage,
  uploadVoiceMessage,
  type MessageAttachment,
  type VoiceMessage,
} from '@/services/messageService';
import { uploadMultipleAttachments } from '@/services/attachmentService';
import { toDate } from '@/utils/dateUtils';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { AttachmentPicker } from '@/components/AttachmentPicker';
import { DragDropZone } from '@/components/DragDropZone';
import { MessageAttachmentDisplay } from '@/components/MessageAttachmentDisplay';
import { VoiceMessageDisplay } from '@/components/VoiceMessageDisplay';
import { VoiceRecorder } from '@/components/VoiceRecorder';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface ChatMessage {
  id: string;
  text?: string;
  content?: string;
  senderId?: string;
  senderName?: string;
  receiverId?: string;
  timestamp?: Date | { toDate?: () => Date };
  attachments?: MessageAttachment[];
  voiceMessage?: VoiceMessage;
  isBroadcast?: boolean;
}

export default function AdminChatPage() {
  const { currentUser } = useAuth();
  const [channel, setChannel] = useState<'messages' | 'communityChat'>('messages');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState('');
  const [pendingAttachments, setPendingAttachments] = useState<MessageAttachment[]>([]);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    const q = query(collection(db, channel), orderBy('timestamp', 'desc'), limit(50));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setMessages(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ChatMessage, 'id'>) })).reverse()
        );
      },
      (err) => {
        console.error('Chat listener error:', err);
      }
    );
    return () => unsub();
  }, [channel]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!text.trim() && pendingAttachments.length === 0) || !currentUser) return;
    try {
      setSending(true);
      const senderName = currentUser.displayName || currentUser.email || 'Admin';
      if (channel === 'communityChat') {
        await sendCommunityMessage(
          text.trim(),
          currentUser.uid,
          senderName,
          pendingAttachments.length > 0 ? pendingAttachments : undefined
        );
      } else {
        await sendBroadcastMessage(
          text.trim(),
          currentUser.uid,
          senderName,
          pendingAttachments.length > 0 ? pendingAttachments : undefined
        );
      }
      setText('');
      setPendingAttachments([]);
    } catch (err) {
      console.error(err);
      toast.error('Failed to send message');
    } finally {
      setSending(false);
    }
  };

  const handleVoiceMessage = async (audioBlob: Blob, duration: number) => {
    if (!currentUser) return;
    try {
      setSending(true);
      const voiceId = `voice_${Date.now()}`;
      const uploaded = await uploadVoiceMessage(audioBlob, currentUser.uid, voiceId);
      const voice: VoiceMessage = {
        id: voiceId,
        url: uploaded.url,
        duration,
        size: uploaded.size,
        mimeType: audioBlob.type || 'audio/webm',
      };
      const senderName = currentUser.displayName || currentUser.email || 'Admin';
      if (channel === 'communityChat') {
        await sendCommunityMessage('', currentUser.uid, senderName, undefined, undefined, voice);
      } else {
        await sendDirectMessage(
          '',
          currentUser.uid,
          senderName,
          'ALL',
          undefined,
          undefined,
          voice
        );
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to send voice message');
    } finally {
      setSending(false);
    }
  };

  const handleFilesDropped = async (files: File[]) => {
    if (!currentUser) return;
    try {
      const uploaded = await uploadMultipleAttachments(files, currentUser.uid);
      setPendingAttachments((prev) => [...prev, ...uploaded]);
      toast.success(`Attached ${uploaded.length} file(s)`);
    } catch (err) {
      console.error(err);
      toast.error('Failed to upload dropped files');
    }
  };

  return (
    <ProtectedRoute requiredRole="admin">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Admin Chat</h1>
            <p className="text-sm text-muted-foreground">
              Real-time broadcast, community chat, attachments, and voice messaging.
            </p>
          </div>

          <Tabs
            value={channel}
            onValueChange={(v) => setChannel(v as 'messages' | 'communityChat')}
          >
            <TabsList>
              <TabsTrigger value="messages">Broadcast / Direct</TabsTrigger>
              <TabsTrigger value="communityChat">Community Chat</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        <DragDropZone onFilesDropped={(files) => void handleFilesDropped(files)}>
          <Card className="flex h-[640px] flex-col">
            <CardHeader className="border-b py-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <MessageSquare className="h-4 w-4" />
                {channel === 'communityChat'
                  ? 'Community Channel'
                  : 'Broadcast & Direct Messages'}{' '}
                ({messages.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col gap-3 overflow-hidden p-4">
              <ScrollArea className="flex-1 pr-3">
                <div className="space-y-3">
                  {messages.length === 0 ? (
                    <p className="py-12 text-center text-sm text-muted-foreground">
                      No messages yet.
                    </p>
                  ) : (
                    messages.map((m) => {
                      const isMine = m.senderId === currentUser?.uid;
                      const ts = toDate(m.timestamp as Date | undefined) ?? new Date();
                      return (
                        <div
                          key={m.id}
                          className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                        >
                          <div
                            className={`max-w-[75%] rounded-lg px-3 py-2 text-sm ${
                              isMine ? 'bg-primary text-primary-foreground' : 'bg-muted'
                            }`}
                          >
                            <div className="mb-0.5 flex items-center gap-2 text-xs font-medium opacity-80">
                              <span>{m.senderName || m.senderId || 'User'}</span>
                              {m.isBroadcast && (
                                <Badge variant="secondary" className="px-1 py-0 text-[10px]">
                                  Broadcast
                                </Badge>
                              )}
                            </div>
                            {(m.text || m.content) && <p>{m.text || m.content}</p>}
                            {m.attachments && m.attachments.length > 0 && (
                              <MessageAttachmentDisplay attachments={m.attachments} compact />
                            )}
                            {m.voiceMessage && (
                              <VoiceMessageDisplay
                                audioUrl={m.voiceMessage.url}
                                duration={m.voiceMessage.duration}
                                isCurrentUser={isMine}
                                timestamp={ts}
                              />
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </ScrollArea>

              {pendingAttachments.length > 0 && (
                <div className="flex flex-wrap gap-2 border-t pt-2">
                  {pendingAttachments.map((att) => (
                    <Badge key={att.id} variant="secondary" className="gap-1">
                      {att.name}
                      <button
                        type="button"
                        onClick={() =>
                          setPendingAttachments((prev) => prev.filter((a) => a.id !== att.id))
                        }
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              )}

              <form onSubmit={handleSend} className="flex items-center gap-2 border-t pt-3">
                {currentUser && (
                  <AttachmentPicker
                    senderId={currentUser.uid}
                    onAttachmentsSelected={(atts) =>
                      setPendingAttachments((prev) => [...prev, ...atts])
                    }
                    disabled={sending}
                  />
                )}
                <VoiceRecorder
                  onVoiceMessage={(blob, dur) => void handleVoiceMessage(blob, dur)}
                  disabled={sending}
                />
                <Input
                  placeholder="Type a message or drop files here..."
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  disabled={sending}
                />
                <Button
                  type="submit"
                  disabled={sending || (!text.trim() && pendingAttachments.length === 0)}
                >
                  <Send className="mr-1.5 h-4 w-4" />
                  Send
                </Button>
              </form>
            </CardContent>
          </Card>
        </DragDropZone>
      </div>
    </ProtectedRoute>
  );
}
