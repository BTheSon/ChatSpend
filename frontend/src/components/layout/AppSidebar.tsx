import { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeftRight,
  History,
  LayoutDashboard,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Tags,
  Wallet,
} from 'lucide-react';
import { useChatSession } from '../../context/ChatSessionContext';
import { ManualTransactionModal } from '../../features/transactions/ManualTransactionModal';

interface AppSidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
}

const MANAGE_NAV_ITEMS = [
  { to: '/manage/dashboard', label: 'Tổng quan', icon: LayoutDashboard },
  { to: '/manage/transactions', label: 'Giao dịch', icon: ArrowLeftRight },
  { to: '/manage/accounts', label: 'Ví tiền', icon: Wallet },
  { to: '/manage/categories', label: 'Danh mục', icon: Tags },
] as const;

/**
 * Vỏ sidebar dùng chung cho khu vực chat và quản lý.
 * - State thu gọn do shell quản lý; khi thu gọn vẫn giữ nút mở rộng và các
 *   điều khiển chính qua biểu tượng có aria-label/title.
 * - Nút "+ Phiên mới" xóa hội thoại trong bộ nhớ ngay lập tức, không xác nhận.
 * - Nút "+ Nhập thủ công" mở ManualTransactionModal và hiển thị thông báo thành công.
 */
export function AppSidebar({ collapsed, onToggleCollapse }: AppSidebarProps) {
  const { startNewSession } = useChatSession();
  const location = useLocation();
  const navigate = useNavigate();
  const [manualModalOpen, setManualModalOpen] = useState(false);
  const [manualSuccessMessage, setManualSuccessMessage] = useState<string | null>(null);

  function handleNewSession() {
    startNewSession();
    setManualSuccessMessage(null);
    if (location.pathname !== '/') {
      navigate('/');
    }
  }

  function openManualModal() {
    setManualSuccessMessage(null);
    setManualModalOpen(true);
  }

  return (
    <>
      <aside
        className={`sidebar${collapsed ? ' sidebar-collapsed' : ''}`}
        aria-label="Thanh bên ChatSpend"
        data-collapsed={collapsed}
      >
        <div className="sidebar-top-row">
          <div className="brand">
            <span className="brand-mark" aria-hidden="true">
              ₫
            </span>
            <div className="sidebar-label">
              <div className="brand-name">ChatSpend</div>
              <div className="brand-tagline">Tài chính cá nhân</div>
            </div>
          </div>
          <button
            type="button"
            className="sidebar-collapse-btn"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Mở rộng sidebar' : 'Thu gọn sidebar'}
            title={collapsed ? 'Mở rộng sidebar' : 'Thu gọn sidebar'}
          >
            {collapsed ? (
              <PanelLeftOpen size={18} aria-hidden="true" />
            ) : (
              <PanelLeftClose size={18} aria-hidden="true" />
            )}
          </button>
        </div>

        <div className="sidebar-actions">
          <button
            type="button"
            className="sidebar-new-session-btn"
            onClick={handleNewSession}
            aria-label="+ Phiên mới"
            title="+ Phiên mới"
          >
            <Plus size={18} aria-hidden="true" />
            <span className="sidebar-label">+ Phiên mới</span>
          </button>
        </div>

        <section className="sidebar-sessions" aria-label="Lịch sử phiên">
          <div className="sidebar-section-title">
            <History size={16} aria-hidden="true" />
            <span className="sidebar-label">Lịch sử phiên</span>
          </div>
          <div className="sidebar-sessions-empty">
            <p className="sidebar-label">Chưa có phiên trò chuyện nào</p>
            <p className="sidebar-label sidebar-sessions-note">
              Lịch sử phiên sẽ được bổ sung ở giai đoạn sau.
            </p>
          </div>
        </section>

        <nav className="sidebar-manage" aria-label="Quản lý thủ công">
          <div className="sidebar-section-title">
            <span className="sidebar-label">Quản lý thủ công</span>
          </div>
          <div className="sidebar-nav-list">
            {MANAGE_NAV_ITEMS.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `nav-link sidebar-nav-link${isActive ? ' active' : ''}`
                }
                aria-label={label}
                title={label}
              >
                <Icon size={18} aria-hidden="true" />
                <span className="sidebar-label">{label}</span>
              </NavLink>
            ))}
          </div>
        </nav>

        <div className="sidebar-footer">
          <button
            type="button"
            className="sidebar-manual-btn"
            onClick={openManualModal}
            aria-label="+ Nhập thủ công"
            aria-haspopup="dialog"
            title="+ Nhập thủ công"
          >
            <Plus size={18} aria-hidden="true" />
            <span className="sidebar-label">+ Nhập thủ công</span>
          </button>
        </div>
      </aside>

      <ManualTransactionModal
        isOpen={manualModalOpen}
        onClose={() => setManualModalOpen(false)}
        onSuccess={(message) => setManualSuccessMessage(message)}
      />

      {manualSuccessMessage && (
        <div className="manual-success-notice" role="status">
          {manualSuccessMessage}
        </div>
      )}
    </>
  );
}
