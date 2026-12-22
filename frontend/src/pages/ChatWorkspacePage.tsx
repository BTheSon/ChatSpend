import { FormEvent, KeyboardEvent, useEffect, useRef, useState } from 'react';
import { Send } from 'lucide-react';
import { useChatSession } from '../context/ChatSessionContext';

/**
 * Khung trò chuyện chính tại route `/`.
 * Chỉ là vỏ giao diện cục bộ: mọi prompt tạo phản hồi thông báo AI chưa kết nối,
 * không gọi API và không thay đổi dữ liệu tài chính.
 */
export function ChatWorkspacePage() {
  const { messages, sendPrompt } = useChatSession();
  const [input, setInput] = useState('');
  const endRef = useRef<HTMLDivElement | null>(null);
  // Theo dõi composition IME để không gửi nhầm khi người dùng đang gõ tiếng Việt.
  const isComposingRef = useRef(false);

  useEffect(() => {
    endRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'end' });
  }, [messages]);

  function submitPrompt() {
    const trimmed = input.trim();
    if (!trimmed) return;
    sendPrompt(trimmed);
    setInput('');
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submitPrompt();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (
      event.key === 'Enter' &&
      !event.shiftKey &&
      !isComposingRef.current &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      submitPrompt();
    }
  }

  const isEmpty = messages.length === 0;

  return (
    <section className="chat-workspace" aria-label="Khu vực trò chuyện">
      <header className="chat-header">
        <div>
          <h1>Trò chuyện</h1>
          <p className="chat-header-status">
            <span className="chat-status-dot" aria-hidden="true" />
            AI chưa kết nối — chỉ hỗ trợ trò chuyện cục bộ
          </p>
        </div>
      </header>

      <div className="chat-messages" role="log" aria-live="polite" aria-label="Hội thoại">
        {isEmpty ? (
          <div className="chat-empty">
            <div className="chat-empty-mark" aria-hidden="true">
              ₫
            </div>
            <h2>Xin chào! Tôi có thể giúp gì cho bạn?</h2>
            <p>
              Hiện tại AI chưa được kết nối nên cuộc trò chuyện chỉ hiển thị thông báo
              cục bộ. Bạn vẫn có thể dùng mục Quản lý thủ công hoặc nút Nhập thủ công
              để ghi nhận giao dịch.
            </p>
          </div>
        ) : (
          <div className="chat-message-list">
            {messages.map((message) => (
              <article
                key={message.id}
                className={`chat-message chat-message-${message.role}`}
                data-role={message.role}
                aria-label={message.role === 'user' ? 'Tin nhắn của bạn' : 'Phản hồi hệ thống'}
              >
                <div className="chat-message-bubble">
                  <div className="chat-message-content">{message.content}</div>
                  <time className="chat-message-time" dateTime={message.createdAt}>
                    {new Date(message.createdAt).toLocaleTimeString('vi-VN', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </time>
                </div>
              </article>
            ))}
            <div ref={endRef} />
          </div>
        )}
      </div>

      <form className="chat-composer" onSubmit={handleSubmit}>
        <label htmlFor="chat-prompt" className="sr-only">
          Nội dung tin nhắn
        </label>
        <textarea
          id="chat-prompt"
          className="chat-composer-input"
          aria-label="Nội dung tin nhắn"
          placeholder="Nhập nội dung trò chuyện..."
          rows={1}
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={handleKeyDown}
          onCompositionStart={() => {
            isComposingRef.current = true;
          }}
          onCompositionEnd={() => {
            isComposingRef.current = false;
          }}
        />
        <button type="submit" className="btn btn-primary chat-send-btn" aria-label="Gửi">
          <Send size={18} aria-hidden="true" />
          <span>Gửi</span>
        </button>
      </form>
    </section>
  );
}
