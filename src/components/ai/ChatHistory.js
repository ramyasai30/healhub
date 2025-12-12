import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { MessageCircle, Plus } from 'lucide-react';
import { format } from 'date-fns';

export default function ChatHistory({ user, currentSession, onSelectSession }) {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSessions();
  }, [user]);

  const loadSessions = async () => {
    try {
      const messages = await base44.entities.ChatMessage.filter(
        { user_id: user.id },
        '-created_date'
      );

      // Group by session_id
      const sessionMap = {};
      messages.forEach(msg => {
        if (!sessionMap[msg.session_id]) {
          sessionMap[msg.session_id] = {
            id: msg.session_id,
            messages: [],
            lastMessage: msg.created_date
          };
        }
        sessionMap[msg.session_id].messages.push(msg);
      });

      const sessionList = Object.values(sessionMap).sort(
        (a, b) => new Date(b.lastMessage) - new Date(a.lastMessage)
      );

      setSessions(sessionList);
    } catch (err) {
      console.error('Failed to load sessions');
    } finally {
      setLoading(false);
    }
  };

  const createNewSession = () => {
    const newSessionId = `session_${Date.now()}`;
    onSelectSession(newSessionId);
  };

  return (
    <Card className="border-0 shadow-lg bg-white/80 backdrop-blur h-[calc(100vh-12rem)] flex flex-col">
      <CardHeader className="border-b">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base">Chat History</CardTitle>
          <Button size="sm" onClick={createNewSession} variant="outline">
            <Plus className="w-4 h-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="flex-1 overflow-y-auto p-3 space-y-2">
        {loading ? (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-4 border-teal-500 border-t-transparent mx-auto"></div>
          </div>
        ) : sessions.length === 0 ? (
          <div className="text-center py-8">
            <MessageCircle className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-sm text-gray-600">No chat history yet</p>
          </div>
        ) : (
          sessions.map(session => {
            const firstUserMsg = session.messages.find(m => m.role === 'user');
            const preview = firstUserMsg?.content?.substring(0, 50) || 'New conversation';
            
            return (
              <button
                key={session.id}
                onClick={() => onSelectSession(session.id)}
                className={`w-full text-left p-3 rounded-lg transition-colors ${
                  session.id === currentSession
                    ? 'bg-teal-100 border-2 border-teal-500'
                    : 'bg-gray-50 hover:bg-gray-100 border-2 border-transparent'
                }`}
              >
                <p className="text-sm font-medium text-gray-900 truncate mb-1">
                  {preview}
                </p>
                <div className="flex items-center justify-between">
                  <p className="text-xs text-gray-500">
                    {session.messages.length} messages
                  </p>
                  <p className="text-xs text-gray-500">
                    {format(new Date(session.lastMessage), 'MMM d')}
                  </p>
                </div>
              </button>
            );
          })
        )}
      </CardContent>
    </Card>
  );
}