import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from 'react';

export type ChatRole = 'user' | 'assistant';

export interface ChatMessage {
  id: string;
  role: ChatRole;
  content: string;
  createdAt: string;
}

interface ChatSessionContextValue {
  messages: ChatMessage[];
  isActive: boolean;
  sendPrompt: (text: string) => void;
  startNewSession: () => void;
}

const ASSISTANT_NOT_CONNECTED_REPLY =
  'Trợ lý AI chưa được kết nối nên tôi không thể thực hiện thao tác tài chính nào. Vui lòng sử dụng mục Quản lý thủ công.';

/**
 * Context giữ hội thoại cục bộ trong bộ nhớ trình duyệt cho vỏ giao diện chat-first.
 * Không ghi localStorage/sessionStorage, không gọi API và không thay đổi dữ liệu tài chính.
 * Giá trị mặc định an toàn giúp các trang hiện có render độc lập trong test.
 */
const ChatSessionContext = createContext<ChatSessionContextValue>({
  messages: [],
  isActive: false,
  sendPrompt: () => undefined,
  startNewSession: () => undefined,
});

export function ChatSessionProvider({ children }: { children: ReactNode }) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  // Bộ đếm id cục bộ đủ duy nhất trong một phiên làm việc và không phụ thuộc API trình duyệt.
  const idCounterRef = useRef(0);

  const nextId = useCallback((role: ChatRole) => {
    idCounterRef.current += 1;
    return `${role}-${idCounterRef.current}`;
  }, []);

  // Ghi nhận prompt hợp lệ và thêm phản hồi cục bộ; không gọi mạng hay lưu bền vững.
  const sendPrompt = useCallback(
    (text: string) => {
      const content = text.trim();
      if (!content) return;

      const now = new Date().toISOString();
      setMessages((current) => [
        ...current,
        {
          id: nextId('user'),
          role: 'user',
          content,
          createdAt: now,
        },
        {
          id: nextId('assistant'),
          role: 'assistant',
          content: ASSISTANT_NOT_CONNECTED_REPLY,
          createdAt: now,
        },
      ]);
    },
    [nextId],
  );

  // Tạo phiên trống tức thời, không hỏi xác nhận và không ảnh hưởng dữ liệu tài chính.
  const startNewSession = useCallback(() => {
    setMessages([]);
  }, []);

  const value = useMemo<ChatSessionContextValue>(
    () => ({
      messages,
      isActive: messages.length > 0,
      sendPrompt,
      startNewSession,
    }),
    [messages, sendPrompt, startNewSession],
  );

  return <ChatSessionContext.Provider value={value}>{children}</ChatSessionContext.Provider>;
}

export function useChatSession() {
  return useContext(ChatSessionContext);
}
