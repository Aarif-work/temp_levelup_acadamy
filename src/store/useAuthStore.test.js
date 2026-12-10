import { describe, it, expect, beforeEach, vi } from 'vitest';
import { useAuthStore } from './useAuthStore';
import api from '../utils/api';

// Mock the API and external services so tests run in isolation
vi.mock('../utils/api', () => ({
  default: {
    post: vi.fn(),
    get: vi.fn(),
  },
}));

vi.mock('../pages/super-admin/services/superAdminApi', () => ({
  superAdminService: {
    getAdminUsers: vi.fn(),
  },
}));

describe('useAuthStore', () => {
  beforeEach(() => {
    // Reset the Zustand store state before each test
    const { logout } = useAuthStore.getState();
    logout();
    vi.clearAllMocks();
  });

  it('should initialize with default values', () => {
    const state = useAuthStore.getState();
    expect(state.user).toBeNull();
    expect(state.isAuthenticated).toBe(false);
    expect(state.accessToken).toBeNull();
    expect(state.tokenType).toBeNull();
  });

  it('should update state on logout', () => {
    // Manually set some auth state first
    useAuthStore.setState({
      user: { name: 'Test User', email: 'test@school.com', role: 'admin' },
      isAuthenticated: true,
      accessToken: 'dummy-token',
      tokenType: 'bearer',
    });

    // Run logout
    const { logout } = useAuthStore.getState();
    logout();

    // Verify reset state
    const state = useAuthStore.getState();
    expect(state.user).toBeNull();
    expect(state.isAuthenticated).toBe(false);
    expect(state.accessToken).toBeNull();
    expect(state.tokenType).toBeNull();
  });

  it('should allow mock teacher login fallback', async () => {
    vi.mocked(api.post).mockRejectedValueOnce(new Error('Network failure'));
    const { login } = useAuthStore.getState();
    
    // Attempt login with mock teacher credentials
    const result = await login('teacher@school.com', 'teacher123');

    expect(result.success).toBe(true);
    const state = useAuthStore.getState();
    expect(state.isAuthenticated).toBe(true);
    expect(state.user.name).toBe('Sarah Mitchell');
    expect(state.user.role).toBe('teacher');
  });

  it('should block parent login fallback', async () => {
    vi.mocked(api.post).mockRejectedValueOnce(new Error('Network failure'));
    const { login } = useAuthStore.getState();

    // Attempt login with mock parent credentials
    const result = await login('parent@school.com', 'parent123');

    expect(result.success).toBe(false);
    expect(result.error).toContain('Parent accounts cannot access the Admin Portal');
    const state = useAuthStore.getState();
    expect(state.isAuthenticated).toBe(false);
  });
});
