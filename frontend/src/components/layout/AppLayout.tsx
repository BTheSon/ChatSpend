import { NavLink, Outlet } from 'react-router-dom';
import { LayoutDashboard, ListTree, ReceiptText, Wallet } from 'lucide-react';

const NAV_ITEMS = [
  { to: '/wallets', label: 'Ví tiền', icon: Wallet },
  { to: '/categories', label: 'Danh mục', icon: ListTree },
  { to: '/transactions', label: 'Giao dịch', icon: ReceiptText },
  { to: '/statistics', label: 'Thống kê', icon: LayoutDashboard },
];

/** Khung ứng dụng gồm sidebar điều hướng và vùng nội dung theo route con. */
export function AppLayout() {
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">₫</span>
          <div>
            <div className="brand-name">ChatSpend</div>
            <div className="brand-tagline">Tài chính cá nhân</div>
          </div>
        </div>
        <nav className="main-nav" aria-label="Điều hướng chính">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
            >
              <Icon size={18} aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <p className="sidebar-footnote">Quản lý ví, danh mục và giao dịch thu chi.</p>
      </aside>
      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
}
