import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp } from './test-utils';

const originalScrollIntoView = Element.prototype.scrollIntoView;

afterEach(() => {
  vi.unstubAllGlobals();
  Element.prototype.scrollIntoView = originalScrollIntoView;
});

describe('ChatWorkspacePage (US1)', () => {
  it('hiển thị giao diện chat toàn màn hình với sidebar, trạng thái trống và không có nút AI nổi', () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    renderApp({ route: '/' });

    expect(screen.getByRole('complementary', { name: 'Thanh bên ChatSpend' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Nội dung tin nhắn' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Gửi' })).toBeInTheDocument();
    expect(screen.getByText(/Xin chào/)).toBeInTheDocument();
    expect(screen.getByText(/AI chưa kết nối/i)).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /mở trợ lý AI|trợ lý AI nổi|floating/i }),
    ).not.toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('gửi prompt hợp lệ sẽ thêm tin nhắn người dùng và phản hồi cục bộ AI chưa kết nối, không gọi mạng', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const user = userEvent.setup();

    renderApp({ route: '/' });
    const textbox = screen.getByRole('textbox', { name: 'Nội dung tin nhắn' });
    await user.type(textbox, 'ăn trưa 50k');
    await user.click(screen.getByRole('button', { name: 'Gửi' }));

    expect(screen.getByText('ăn trưa 50k')).toBeInTheDocument();
    expect(screen.getByText(/Trợ lý AI chưa được kết nối/)).toBeInTheDocument();
    expect(screen.getByText(/không thể thực hiện thao tác tài chính nào/)).toBeInTheDocument();
    expect(textbox).toHaveValue('');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('từ chối prompt rỗng hoặc chỉ chứa khoảng trắng và không tạo tin nhắn', () => {
    renderApp({ route: '/' });
    const textbox = screen.getByRole('textbox', { name: 'Nội dung tin nhắn' });

    fireEvent.change(textbox, { target: { value: '   \n  ' } });
    fireEvent.submit(textbox.closest('form')!);

    expect(screen.queryByText(/Trợ lý AI chưa được kết nối/)).not.toBeInTheDocument();
    expect(screen.getByText(/Xin chào/)).toBeInTheDocument();
  });

  it('Enter gửi prompt, Shift+Enter không gửi và nội dung nhiều dòng được giữ nguyên', async () => {
    const user = userEvent.setup();
    renderApp({ route: '/' });
    const textbox = screen.getByRole('textbox', { name: 'Nội dung tin nhắn' });

    await user.type(textbox, 'dòng 1');
    fireEvent.keyDown(textbox, { key: 'Enter', shiftKey: true });
    expect(screen.getByText(/Xin chào/)).toBeInTheDocument();

    fireEvent.change(textbox, { target: { value: 'dòng 1\ndòng 2' } });
    fireEvent.keyDown(textbox, { key: 'Enter' });

    expect(
      screen.getByText(
        (_, element) =>
          element?.classList.contains('chat-message-content') === true &&
          element.textContent === 'dòng 1\ndòng 2',
      ),
    ).toBeInTheDocument();
    expect(textbox).toHaveValue('');
  });

  it('không gửi khi đang composition IME và gửi sau khi kết thúc composition', () => {
    renderApp({ route: '/' });
    const textbox = screen.getByRole('textbox', { name: 'Nội dung tin nhắn' });

    fireEvent.compositionStart(textbox);
    fireEvent.change(textbox, { target: { value: 'tiếng việt' } });
    fireEvent.keyDown(textbox, { key: 'Enter' });
    expect(document.querySelectorAll('.chat-message-content')).toHaveLength(0);

    fireEvent.compositionEnd(textbox);
    fireEvent.keyDown(textbox, { key: 'Enter' });
    const sent = document.querySelector('.chat-message-content');
    expect(sent?.textContent).toBe('tiếng việt');
  });

  it('giữ đúng thứ tự tin nhắn và tự cuộn tới tin nhắn mới nhất', async () => {
    const scrollSpy = vi.fn();
    Element.prototype.scrollIntoView = scrollSpy;
    const user = userEvent.setup();
    renderApp({ route: '/' });
    const textbox = screen.getByRole('textbox', { name: 'Nội dung tin nhắn' });

    await user.type(textbox, 'câu 1');
    await user.click(screen.getByRole('button', { name: 'Gửi' }));
    await user.type(textbox, 'câu 2');
    await user.click(screen.getByRole('button', { name: 'Gửi' }));

    const contents = Array.from(document.querySelectorAll('.chat-message-content')).map(
      (element) => element.textContent,
    );
    expect(contents).toHaveLength(4);
    expect(contents[0]).toBe('câu 1');
    expect(contents[1]).toMatch(/Trợ lý AI chưa được kết nối/);
    expect(contents[2]).toBe('câu 2');
    expect(contents[3]).toMatch(/Trợ lý AI chưa được kết nối/);
    expect(scrollSpy).toHaveBeenCalled();
  });
});
