'use client';

import {
  type ReactNode,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from 'react';

const SIDEBAR_STORAGE_KEY = 'ecopark_sidebar_collapsed';

type SidebarContextType = {
  isCollapsed: boolean;
  toggleSidebar: () => void;
  setCollapsed: (collapsed: boolean) => void;
  isMobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
};

const SidebarContext = createContext<SidebarContextType | null>(null);

// External store pattern for synchronizing with localStorage without cascading renders
let listeners: Array<() => void> = [];
let cachedCollapsedState = false;
let isInitialized = false;

function subscribe(listener: () => void) {
  listeners.push(listener);
  return () => {
    listeners = listeners.filter((l) => l !== listener);
  };
}

function getSnapshot(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }

  if (!isInitialized) {
    try {
      const stored = localStorage.getItem(SIDEBAR_STORAGE_KEY);
      cachedCollapsedState = stored === 'true';
    } catch {
      cachedCollapsedState = false;
    }
    isInitialized = true;
  }

  return cachedCollapsedState;
}

function getServerSnapshot(): boolean {
  return false;
}

function setStoredCollapsed(collapsed: boolean) {
  cachedCollapsedState = collapsed;
  try {
    localStorage.setItem(SIDEBAR_STORAGE_KEY, String(collapsed));
  } catch {
    // Ignore localStorage errors
  }
  listeners.forEach((listener) => listener());
}

export function SidebarProvider({ children }: { children: ReactNode }) {
  const isCollapsed = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const setCollapsed = useCallback((collapsed: boolean) => {
    setStoredCollapsed(collapsed);
  }, []);

  const toggleSidebar = useCallback(() => {
    setStoredCollapsed(!cachedCollapsedState);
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
