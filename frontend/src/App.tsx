import { Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout';
import { ChatSessionProvider } from './context/ChatSessionContext';
import { FinanceRefreshProvider } from './context/FinanceRefreshContext';
import { ChatWorkspacePage } from './pages/ChatWorkspacePage';
import { WalletsPage } from './pages/WalletsPage';
import { CategoriesPage } from './pages/CategoriesPage';
import { TransactionsPage } from './pages/TransactionsPage';
import { StatisticsPage } from './pages/StatisticsPage';

/** Bảng định tuyến chính của ứng dụng ChatSpend. */
export function App() {
  return (
    <ChatSessionProvider>
      <FinanceRefreshProvider>
        <Routes>
          <Route element={<AppLayout />}>
            <Route index element={<ChatWorkspacePage />} />
            <Route path="/manage" element={<Navigate to="/manage/dashboard" replace />} />
            <Route path="/manage/dashboard" element={<StatisticsPage />} />
            <Route path="/manage/transactions" element={<TransactionsPage />} />
            <Route path="/manage/accounts" element={<WalletsPage />} />
            <Route path="/manage/categories" element={<CategoriesPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </FinanceRefreshProvider>
    </ChatSessionProvider>
  );
}
