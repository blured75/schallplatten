import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import App from '../App';

// Mock the heavy page components so we don't need to stub API calls
vi.mock('../pages/RecordsPage', () => ({
  RecordsPage: () => <div>Records Page</div>,
}));
vi.mock('../pages/ArtistsPage', () => ({
  ArtistsPage: () => <div>Artists Page</div>,
}));

function renderApp(initialPath = '/') {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <App />
    </MemoryRouter>,
  );
}

describe('App routing', () => {
  it('redirects "/" to "/records" and shows the Records page', () => {
    renderApp('/');
    expect(screen.getByText('Records Page')).toBeInTheDocument();
  });

  it('renders the Records page at "/records" (tab value is /records)', () => {
    renderApp('/records');
    expect(screen.getByText('Records Page')).toBeInTheDocument();
    // The Records tab should be selected
    expect(screen.getByRole('tab', { name: /records/i })).toHaveAttribute('aria-selected', 'true');
  });

  it('renders the Artists page at "/artists" (tab value is /artists)', () => {
    renderApp('/artists');
    expect(screen.getByText('Artists Page')).toBeInTheDocument();
    // The Artists tab should be selected (exercises the startsWith('/artists') branch)
    expect(screen.getByRole('tab', { name: /artists/i })).toHaveAttribute('aria-selected', 'true');
  });

  it('navigates to Artists page when clicking the Artists tab', async () => {
    const user = userEvent.setup();
    renderApp('/records');
    expect(screen.getByText('Records Page')).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: /artists/i }));

    expect(screen.getByText('Artists Page')).toBeInTheDocument();
  });

  it('navigates back to Records page when clicking the Records tab', async () => {
    const user = userEvent.setup();
    renderApp('/artists');
    expect(screen.getByText('Artists Page')).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: /records/i }));

    expect(screen.getByText('Records Page')).toBeInTheDocument();
  });
});
