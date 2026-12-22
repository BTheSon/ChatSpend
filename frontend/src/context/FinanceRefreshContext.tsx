import { createContext, ReactNode, useCallback, useContext, useMemo, useState } from 'react';

interface FinanceRefreshContextValue {
  revision: number;
  notifyFinanceChanged: () => void;
}

/**
 * Tín hiệu làm mới dữ liệu tài chính giữa các trang quản lý và modal nhập thủ công.
 * Giá trị mặc định an toàn giúp các trang render độc lập trong test hiện có.
 */
const FinanceRefreshContext = createContext<FinanceRefreshContextValue>({
  revision: 0,
  notifyFinanceChanged: () => undefined,
});

export function FinanceRefreshProvider({ children }: { children: ReactNode }) {
  const [revision, setRevision] = useState(0);

  const notifyFinanceChanged = useCallback(() => {
    setRevision((current) => current + 1);
  }, []);

  const value = useMemo(
    () => ({ revision, notifyFinanceChanged }),
    [revision, notifyFinanceChanged],
  );

  return (
    <FinanceRefreshContext.Provider value={value}>{children}</FinanceRefreshContext.Provider>
  );
}

export function useFinanceRefresh() {
  return useContext(FinanceRefreshContext);
}
