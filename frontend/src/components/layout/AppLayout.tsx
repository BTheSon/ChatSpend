import { useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { AppSidebar } from './AppSidebar';

/**
 * Shell dùng chung cho toàn bộ ứng dụng.
 * State thu gọn sidebar nằm ở đây để giữ nhất quán khi điều hướng giữa các route con.
 */
export function AppLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();
  const isManage = location.pathname === '/manage' || location.pathname.startsWith('/manage/');

  return (
    <div
      className={`app-shell ${isManage ? 'app-shell-manage' : 'app-shell-chat'}${
        collapsed ? ' app-shell-collapsed' : ''
      }`}
    >
      <AppSidebar collapsed={collapsed} onToggleCollapse={() => setCollapsed((current) => !current)} />
      <div className="app-body">
        {isManage && (
          <nav className="manage-topbar" aria-label="Điều hướng quản lý">
            <Link to="/" className="manage-back-link">
              <span aria-hidden="true">←</span> Quay lại Chat
            </Link>
          </nav>
        )}
        <main className={isManage ? 'main-content manage-content' : 'main-content chat-content'}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
