import { describe, it, expect, beforeEach } from 'vitest';
import { useUiStore } from './uiStore';

describe('useUiStore', () => {
  beforeEach(() => {
    // Reset dello store allo stato iniziale
    useUiStore.setState({
      sidebarOpen: false,
      searchOpen: false,
      errorMessage: null,
    });
  });

  it('has initial default values', () => {
    const state = useUiStore.getState();
    expect(state.sidebarOpen).toBe(false);
    expect(state.searchOpen).toBe(false);
    expect(state.errorMessage).toBeNull();
  });

  it('toggles and closes sidebar correctly', () => {
    const { toggleSidebar, closeSidebar } = useUiStore.getState();

    toggleSidebar();
    expect(useUiStore.getState().sidebarOpen).toBe(true);

    toggleSidebar();
    expect(useUiStore.getState().sidebarOpen).toBe(false);

    toggleSidebar();
    expect(useUiStore.getState().sidebarOpen).toBe(true);

    closeSidebar();
    expect(useUiStore.getState().sidebarOpen).toBe(false);
  });

  it('opens and closes global search modal', () => {
    const { openSearch, closeSearch } = useUiStore.getState();

    openSearch();
    expect(useUiStore.getState().searchOpen).toBe(true);

    closeSearch();
    expect(useUiStore.getState().searchOpen).toBe(false);
  });

  it('sets and clears error message', () => {
    const { setError } = useUiStore.getState();

    setError('Si è verificato un errore');
    expect(useUiStore.getState().errorMessage).toBe('Si è verificato un errore');

    setError(null);
    expect(useUiStore.getState().errorMessage).toBeNull();
  });
});
