import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import { ThemeToggle } from './ThemeToggle';

vi.mock('next-themes', () => ({
  useTheme: () => ({ resolvedTheme: 'dark', setTheme: vi.fn() }),
}));

describe('ThemeToggle', () => {
  it('renders both icons so server and client markup match', () => {
    const html = renderToStaticMarkup(<ThemeToggle />);

    expect(html).toContain('lucide-sun');
    expect(html).toContain('lucide-moon');
    expect(html).toContain('Chuyển chế độ sáng/tối');
  });
});
