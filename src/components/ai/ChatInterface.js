import React, { useState, useEffect, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Send, Bot, User, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import ReactMarkdown from 'react-markdown';

export default function ChatInterface({ user, sessionId }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (sessionId) {
      loadMessages();
    }
  }, [sessionId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const loadMessages = async () => {
    try {
      const chatMessages = await base44.entities.ChatMessage.filter(
        { session_id: sessionId, user_id: user.id },
        'created_date'
      );
      setMessages(chatMessages);
    } catch (err) {
      console.error('Failed to load messages');
    }
  };

  const sendMessage = async () => {
    if (!input.trim()) return;

    const userMessage = input;
    setInput('');
    setLoading(true);

    try {
      // Save user message
      const userMsg = await base44.entities.ChatMessage.create({
        user_id: user.id,
        role: 'user',
        content: userMessage,
        session_id: sessionId,
        timestamp: new Date().toISOString()
      });

      setMessages(prev => [...prev, userMsg]);

      // Get AI response with health context
      const response = await base44.integrations.Core.InvokeLLM({
        prompt: `You are a helpful AI health assistant. Provide supportive, informative responses about health and wellness. 
        
If the user is describing symptoms, ask clarifying questions and suggest when to see a doctor. Never provide definitive diagnoses.

User's health profile:
- Blood Group: ${user.blood_group || 'Not provided'}
- Gender: ${user.gender || 'Not provided'}
- Age: ${user.date_of_birth ? new Date().getFullYear() - new Date(user.date_of_birth).getFullYear() : 'Not provided'}

Conversation history:
${messages.slice(-5).map(m => `${m.role}: ${m.content}`).join('\n')}

User: ${userMessage}

Provide a helpful, caring response. If discussing symptoms, always remind them to consult a healthcare provider for proper diagnosis.`,
        add_context_from_internet: false
      });

      // Save assistant message
      const aiMsg = await base44.entities.ChatMessage.create({
        user_id: user.id,
        role: 'assistant',
        content: response,
        session_id: sessionId,
        timestamp: new Date().toISOString()
      });

      setMessages(prev => [...prev, aiMsg]);
    } catch (err) {
      toast.error('Failed to get response');
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <Card className="border-0 shadow-lg bg-white/80 backdrop-blur h-[calc(100vh-12rem)] flex flex-col">
      <CardContent className="flex-1 flex flex-col p-0">
        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {messages.length === 0 && (
            <div className="text-center py-12">
              <Bot className="w-16 h-16 text-teal-300 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">AI Health Assistant</h3>
              <p className="text-gray-600 mb-4">
                I can help you understand symptoms, answer health questions, and provide wellness guidance.
              </p>
              <div className="grid md:grid-cols-2 gap-3 max-w-2xl mx-auto text-sm">
                <button
                  onClick={() => setInput("I have a headache and feel tired. What could this mean?")}
                  className="p-3 border border-gray-200 rounded-lg hover:bg-gray-50 text-left"
                >
                  💊 Symptom Analysis
                </button>
                <button
                  onClick={() => setInput("What are some ways to improve my sleep quality?")}
                  className="p-3 border border-gray-200 rounded-lg hover:bg-gray-50 text-left"
                >
                  💤 Sleep Tips
                </button>
                <button
                  onClick={() => setInput("How can I maintain a healthy diet?")}
                  className="p-3 border border-gray-200 rounded-lg hover:bg-gray-50 text-left"
                >
                  🥗 Nutrition Advice
                </button>
                <button
                  onClick={() => setInput("What exercises are good for beginners?")}
                  className="p-3 border border-gray-200 rounded-lg hover:bg-gray-50 text-left"
                >
                  🏃 Fitness Guide
                </button>
              </div>
            </div>
          )}

          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {msg.role === 'assistant' && (
                <div className="w-8 h-8 rounded-lg bg-teal-100 flex items-center justify-center flex-shrink-0">
                  <Bot className="w-5 h-5 text-teal-600" />
                </div>
              )}
              <div
                className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                  msg.role === 'user'
                    ? 'bg-teal-600 text-white'
                    : 'bg-gray-100 text-gray-900'
                }`}
              >
                {msg.role === 'user' ? (
                  <p className="text-sm leading-relaxed">{msg.content}</p>
                ) : (
                  <ReactMarkdown
                    className="text-sm prose prose-sm max-w-none [&>*:first-child]:mt-0 [&>*:last-child]:mb-0"
                    components={{
                      p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
                      ul: ({ children }) => <ul className="ml-4 mb-2 list-disc">{children}</ul>,
                      ol: ({ children }) => <ol className="ml-4 mb-2 list-decimal">{children}</ol>,
                      li: ({ children }) => <li className="mb-1">{children}</li>,
                      strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
                    }}
                  >
                    {msg.content}
                  </ReactMarkdown>
                )}
              </div>
              {msg.role === 'user' && (
                <div className="w-8 h-8 rounded-lg bg-teal-600 flex items-center justify-center flex-shrink-0">
                  <User className="w-5 h-5 text-white" />
                </div>
              )}
            </div>
          ))}

          {loading && (
            <div className="flex gap-3">
              <div className="w-8 h-8 rounded-lg bg-teal-100 flex items-center justify-center">
                <Bot className="w-5 h-5 text-teal-600" />
              </div>
              <div className="bg-gray-100 rounded-2xl px-4 py-3">
                <Loader2 className="w-5 h-5 animate-spin text-gray-600" />
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="border-t border-gray-200 p-4 bg-white">
          <div className="flex gap-2">
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyPress}
              placeholder="Ask me about symptoms, health tips, or wellness advice..."
              className="resize-none"
              rows={2}
              disabled={loading}
            />
            <Button
              onClick={sendMessage}
              disabled={loading || !input.trim()}
              className="bg-teal-600 hover:bg-teal-700 px-6"
            >
              <Send className="w-5 h-5" />
            </Button>
          </div>
          <p className="text-xs text-gray-500 mt-2">
            Note: This AI assistant provides general information only. Always consult healthcare professionals for medical advice.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}