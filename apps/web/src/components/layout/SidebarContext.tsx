'use client';

import {
  type ReactNode,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
} from 'react';

import { SIDEBAR_COOKIE_NAME, SIDEBAR_STORAGE_KEY } from '@/config/sidebar';

type SidebarContextType = {
  isCollapsed: boolean;
  toggleSidebar: () => void;
  setCollapsed: (collapsed: boolean) => void;
  isMobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
};

const SidebarContext = createContext<SidebarContextType | null>(null);

function setStoredCollapsed(collapsed: boolean) {
  try {
    localStorage.setItem(SIDEBAR_STORAGE_KEY, String(collapsed));
    document.cookie = `${SIDEBAR_COOKIE_NAME}=${String(collapsed)}; path=/; max-age=31536000; samesite=lax`;
  } catch {
    // Ignore storage errors
  }
}

export function SidebarProvider({
  children,
  initialCollapsed = false,
}: {
  children: ReactNode;
  initialCollapsed?: boolean;
}) {
  const [isCollapsed, setIsCollapsed] = useState(initialCollapsed);
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  useLayoutEffect(() => {
    if (initialCollapsed) return;

    try {
      if (localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true') {
        // Migrate the legacy localStorage preference before the first paint.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setIsCollapsed(true);
      }
    } catch {
      // Ignore localStorage errors
    }
  }, [initialCollapsed]);

  const setCollapsed = useCallback((collapsed: boolean) => {
    setIsCollapsed(collapsed);
    setStoredCollapsed(collapsed);
  }, []);

  const toggleSidebar = useCallback(() => {
    setIsCollapsed((collapsed) => {
      const nextCollapsed = !collapsed;
      setStoredCollapsed(nextCollapsed);
      return nextCollapsed;
    });
  }, []);

  // Keyboard shortcut: Cmd+B or Ctrl+B to toggle sidebar
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        (event.metaKey || event.ctrlKey) &&
        event.key.toLowerCase() === 'b' &&
        !event.shiftKey &&
        !event.altKey
      ) {
        const target = event.target as HTMLElement | null;
        const isEditing =
          target &&
          (target.tagName === 'INPUT' ||
            target.tagName === 'TEXTAREA' ||
            target.isContentEditable);

        if (!isEditing) {
          event.preventDefault();
          toggleSidebar();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [toggleSidebar]);

  const value = useMemo(
    () => ({
      isCollapsed,
      toggleSidebar,
      setCollapsed,
      isMobileOpen,
      setMobileOpen: setIsMobileOpen,
    }),
    [isCollapsed, toggleSidebar, setCollapsed, isMobileOpen],
  );

  return (
    <SidebarContext.Provider value={value}>{children}</SidebarContext.Provider>
  );
}

export function useSidebar() {
  const context = useContext(SidebarContext);
  if (!context) {
    throw new Error('useSidebar must be used within a SidebarProvider');
  }
  return context;
}
