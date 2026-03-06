import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GetArtistDto } from '../../api/types';
import { ArtistsPage } from '../../pages/ArtistsPage';

vi.mock('../../api/client', () => ({
  artistsApi: {
    list: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    search: vi.fn(),
    get: vi.fn(),
  },
}));

// Import AFTER vi.mock so we get the mocked version
import { artistsApi } from '../../api/client';

const artist1: GetArtistDto = { id: 1, name: 'Miles Davis', genre: 'Jazz', birthDate: new Date('1926-05-26T00:00:00Z') };
const artist2: GetArtistDto = { id: 2, name: 'John Coltrane' };          // no genre
const artist3: GetArtistDto = { id: 3, name: 'Rock Star', genre: 'Rock' };

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(window, 'alert').mockImplementation(() => undefined);
  vi.spyOn(window, 'confirm').mockReturnValue(true);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('ArtistsPage', () => {
  it('shows a loading spinner on initial render', () => {
    vi.mocked(artistsApi.list).mockReturnValue(new Promise(() => {})); // never resolves
    render(<ArtistsPage />);
    expect(screen.getByRole('progressbar')).toBeInTheDocument();
  });

  it('renders artist cards with all optional fields after successful load', async () => {
    vi.mocked(artistsApi.list).mockResolvedValue([artist1, artist2]);
    render(<ArtistsPage />);
    expect(await screen.findByText('Miles Davis')).toBeInTheDocument();
    expect(screen.getByText('John Coltrane')).toBeInTheDocument();
    expect(screen.getByText('Jazz')).toBeInTheDocument();
    // birthDate branch: artist1 has birthDate → rendered and sliced
    expect(screen.getByText('1926-05-26')).toBeInTheDocument();
  });

  it('shows an error alert when the API call fails', async () => {
    vi.mocked(artistsApi.list).mockRejectedValue(new Error('Network error'));
    render(<ArtistsPage />);
    expect(await screen.findByText(/network error/i)).toBeInTheDocument();
  });

  it('shows "No artists found" when the list is empty', async () => {
    vi.mocked(artistsApi.list).mockResolvedValue([]);
    render(<ArtistsPage />);
    expect(await screen.findByText(/no artists found/i)).toBeInTheDocument();
  });

  it('shows "No artists found" when search yields no match', async () => {
    vi.mocked(artistsApi.list).mockResolvedValue([artist1]);
    render(<ArtistsPage />);
    await screen.findByText('Miles Davis');

    await userEvent.type(screen.getByPlaceholderText(/search/i), 'xyzzy');
    expect(screen.getByText(/no artists found/i)).toBeInTheDocument();
  });

  it('filters artists by name (case-insensitive)', async () => {
    vi.mocked(artistsApi.list).mockResolvedValue([artist1, artist3]);
    render(<ArtistsPage />);
    await screen.findByText('Miles Davis');

    await userEvent.type(screen.getByPlaceholderText(/search/i), 'miles');
    expect(screen.getByText('Miles Davis')).toBeInTheDocument();
    expect(screen.queryByText('Rock Star')).not.toBeInTheDocument();
  });

  it('filters artists by genre and handles undefined genre branch', async () => {
    vi.mocked(artistsApi.list).mockResolvedValue([artist1, artist2, artist3]);
    render(<ArtistsPage />);
    await screen.findByText('Miles Davis');

    // Typing 'rock' should match artist3 by genre; artist2 (no genre) stays hidden
    await userEvent.type(screen.getByPlaceholderText(/search/i), 'rock');
    expect(screen.getByText('Rock Star')).toBeInTheDocument();
    expect(screen.queryByText('Miles Davis')).not.toBeInTheDocument();
    expect(screen.queryByText('John Coltrane')).not.toBeInTheDocument();
  });

  // ── Add artist ────────────────────────────────────────────────────────────

  it('opens the add form, submits a new artist, and closes the modal', async () => {
    const user = userEvent.setup();
    vi.mocked(artistsApi.list).mockResolvedValue([]);
    vi.mocked(artistsApi.create).mockResolvedValue({ id: 10, name: 'New Artist' });
    render(<ArtistsPage />);
    await screen.findByText(/no artists found/i);

    await user.click(screen.getByRole('button', { name: /add artist/i }));
    await user.type(screen.getByRole('textbox', { name: /name/i }), 'New Artist');
    await user.click(screen.getByRole('button', { name: /save/i }));

    expect(await screen.findByText('New Artist')).toBeInTheDocument();
    expect(artistsApi.create).toHaveBeenCalledWith({ name: 'New Artist', genre: undefined, birthDate: undefined });
  });

  it('shows alert when create fails', async () => {
    const user = userEvent.setup();
    vi.mocked(artistsApi.list).mockResolvedValue([]);
    vi.mocked(artistsApi.create).mockRejectedValue(new Error('create failed'));
    render(<ArtistsPage />);
    await screen.findByText(/no artists found/i);

    await user.click(screen.getByRole('button', { name: /add artist/i }));
    await user.type(screen.getByRole('textbox', { name: /name/i }), 'Fails');
    await user.click(screen.getByRole('button', { name: /save/i }));

    await waitFor(() =>
      expect(window.alert).toHaveBeenCalledWith('Error: Error: create failed'),
    );
  });

  // ── Edit artist ────────────────────────────────────────────────────────────

  it('opens the edit form pre-filled, submits update, and updates the list (covers map ternary false-branch with 2 artists)', async () => {
    const user = userEvent.setup();
    vi.mocked(artistsApi.list).mockResolvedValue([artist2, artist3]); // 2 artists
    vi.mocked(artistsApi.update).mockResolvedValue({ ...artist2, name: 'J. Coltrane' });
    render(<ArtistsPage />);
    await screen.findByText('John Coltrane');

    // Edit the first artist; artist3 stays unchanged → covers the `a` branch of the map ternary
    const editButtons = screen.getAllByRole('button', { name: /edit/i });
    await user.click(editButtons[0]);

    const nameInput = screen.getByRole('textbox', { name: /name/i });
    await user.clear(nameInput);
    await user.type(nameInput, 'J. Coltrane');
    await user.click(screen.getByRole('button', { name: /save/i }));

    expect(await screen.findByText('J. Coltrane')).toBeInTheDocument();
    expect(screen.getByText('Rock Star')).toBeInTheDocument(); // unchanged
    expect(artistsApi.update).toHaveBeenCalledWith(2, expect.objectContaining({ name: 'J. Coltrane' }));
  });

  it('shows alert when update fails', async () => {
    const user = userEvent.setup();
    vi.mocked(artistsApi.list).mockResolvedValue([artist1]);
    vi.mocked(artistsApi.update).mockRejectedValue(new Error('update failed'));
    render(<ArtistsPage />);
    await screen.findByText('Miles Davis');

    await user.click(screen.getByRole('button', { name: /edit/i }));
    await user.click(screen.getByRole('button', { name: /save/i }));

    await waitFor(() =>
      expect(window.alert).toHaveBeenCalledWith('Error: Error: update failed'),
    );
  });

  // ── Delete artist ─────────────────────────────────────────────────────────

  it('deletes artist from list when user confirms', async () => {
    vi.mocked(artistsApi.list).mockResolvedValue([artist1]);
    vi.mocked(artistsApi.delete).mockResolvedValue(undefined);
    render(<ArtistsPage />);
    await screen.findByText('Miles Davis');

    await userEvent.click(screen.getByRole('button', { name: /delete/i }));

    await waitFor(() => expect(screen.queryByText('Miles Davis')).not.toBeInTheDocument());
    expect(artistsApi.delete).toHaveBeenCalledWith(1);
  });

  it('does NOT delete when user cancels confirm dialog', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(false);
    vi.mocked(artistsApi.list).mockResolvedValue([artist1]);
    render(<ArtistsPage />);
    await screen.findByText('Miles Davis');

    await userEvent.click(screen.getByRole('button', { name: /delete/i }));

    expect(artistsApi.delete).not.toHaveBeenCalled();
    expect(screen.getByText('Miles Davis')).toBeInTheDocument();
  });

  it('shows alert when delete API call fails', async () => {
    vi.mocked(artistsApi.list).mockResolvedValue([artist1]);
    vi.mocked(artistsApi.delete).mockRejectedValue(new Error('delete failed'));
    render(<ArtistsPage />);
    await screen.findByText('Miles Davis');

    await userEvent.click(screen.getByRole('button', { name: /delete/i }));

    await waitFor(() =>
      expect(window.alert).toHaveBeenCalledWith('Error: Error: delete failed'),
    );
  });
});
