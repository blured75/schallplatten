import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GetArtistDto, GetRecordDto } from '../../api/types';
import { RecordsPage } from '../../pages/RecordsPage';

vi.mock('../../api/client', () => ({
  recordsApi: {
    list: vi.fn(),
    get: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
  artistsApi: {
    list: vi.fn(),
    search: vi.fn(),
    get: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
}));

import { artistsApi, recordsApi } from '../../api/client';

const mockArtist: GetArtistDto = { id: 1, name: 'Miles Davis', genre: 'Jazz' };

const record1: GetRecordDto = {
  id: 1,
  title: 'Kind of Blue',
  type: 'vinyl',
  label: 'Columbia',
  date: '1959-08-17',
  artists: [mockArtist],
};

const record2: GetRecordDto = {
  id: 2,
  title: 'Coltrane',
  type: 'cd',
  // no label, no date, no artists
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(window, 'alert').mockImplementation(() => undefined);
  vi.spyOn(window, 'confirm').mockReturnValue(true);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('RecordsPage', () => {
  it('shows a loading spinner on initial render', () => {
    vi.mocked(recordsApi.list).mockReturnValue(new Promise(() => {}));
    vi.mocked(artistsApi.list).mockReturnValue(new Promise(() => {}));
    render(<RecordsPage />);
    expect(screen.getByRole('progressbar')).toBeInTheDocument();
  });

  it('renders record cards with all optional fields after successful load', async () => {
    vi.mocked(recordsApi.list).mockResolvedValue([record1]);
    vi.mocked(artistsApi.list).mockResolvedValue([mockArtist]);
    render(<RecordsPage />);

    expect(await screen.findByText('Kind of Blue')).toBeInTheDocument();
    expect(screen.getByText('Miles Davis')).toBeInTheDocument();
    expect(screen.getByText('Columbia')).toBeInTheDocument();
    expect(screen.getByText('1959-08-17')).toBeInTheDocument();
    // type chip
    expect(screen.getByText('vinyl')).toBeInTheDocument();
  });

  it('renders record cards without optional fields (no label, date, artists)', async () => {
    vi.mocked(recordsApi.list).mockResolvedValue([record2]);
    vi.mocked(artistsApi.list).mockResolvedValue([]);
    render(<RecordsPage />);
    expect(await screen.findByText('Coltrane')).toBeInTheDocument();
    expect(screen.queryByText('Columbia')).not.toBeInTheDocument();
  });

  it('shows an error alert when the API fails', async () => {
    vi.mocked(recordsApi.list).mockRejectedValue(new Error('load failed'));
    vi.mocked(artistsApi.list).mockResolvedValue([]);
    render(<RecordsPage />);
    expect(await screen.findByText(/load failed/i)).toBeInTheDocument();
  });

  it('shows "No records found" when the list is empty', async () => {
    vi.mocked(recordsApi.list).mockResolvedValue([]);
    vi.mocked(artistsApi.list).mockResolvedValue([]);
    render(<RecordsPage />);
    expect(await screen.findByText(/no records found/i)).toBeInTheDocument();
  });

  it('shows "No records found" when search yields no match', async () => {
    vi.mocked(recordsApi.list).mockResolvedValue([record1]);
    vi.mocked(artistsApi.list).mockResolvedValue([mockArtist]);
    render(<RecordsPage />);
    await screen.findByText('Kind of Blue');

    await userEvent.type(screen.getByPlaceholderText(/search/i), 'xyzzy');
    expect(screen.getByText(/no records found/i)).toBeInTheDocument();
  });

  it('filters records by title (case-insensitive)', async () => {
    vi.mocked(recordsApi.list).mockResolvedValue([record1, record2]);
    vi.mocked(artistsApi.list).mockResolvedValue([]);
    render(<RecordsPage />);
    await screen.findByText('Kind of Blue');

    await userEvent.type(screen.getByPlaceholderText(/search/i), 'kind');
    expect(screen.getByText('Kind of Blue')).toBeInTheDocument();
    expect(screen.queryByText('Coltrane')).not.toBeInTheDocument();
  });

  it('filters records by artist name; records with no artists are ignored', async () => {
    vi.mocked(recordsApi.list).mockResolvedValue([record1, record2]);
    vi.mocked(artistsApi.list).mockResolvedValue([]);
    render(<RecordsPage />);
    await screen.findByText('Kind of Blue');

    // 'miles' matches record1 via artist; record2 has no artists (?.some returns undefined → falsy)
    await userEvent.type(screen.getByPlaceholderText(/search/i), 'miles');
    expect(screen.getByText('Kind of Blue')).toBeInTheDocument();
    expect(screen.queryByText('Coltrane')).not.toBeInTheDocument();
  });

  // ── Add record ────────────────────────────────────────────────────────────

  it('opens the add form, submits a new record, and adds it to the list', async () => {
    const user = userEvent.setup();
    vi.mocked(recordsApi.list).mockResolvedValue([]);
    vi.mocked(artistsApi.list).mockResolvedValue([]);
    vi.mocked(recordsApi.create).mockResolvedValue({ id: 99, title: 'New Record', type: 'vinyl' });
    render(<RecordsPage />);
    await screen.findByText(/no records found/i);

    await user.click(screen.getByRole('button', { name: /add record/i }));
    await user.type(screen.getByRole('textbox', { name: /title/i }), 'New Record');
    await user.click(screen.getByRole('button', { name: /save/i }));

    expect(await screen.findByText('New Record')).toBeInTheDocument();
    expect(recordsApi.create).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'New Record', type: 'vinyl' }),
    );
  });

  it('shows alert when create fails', async () => {
    const user = userEvent.setup();
    vi.mocked(recordsApi.list).mockResolvedValue([]);
    vi.mocked(artistsApi.list).mockResolvedValue([]);
    vi.mocked(recordsApi.create).mockRejectedValue(new Error('create error'));
    render(<RecordsPage />);
    await screen.findByText(/no records found/i);

    await user.click(screen.getByRole('button', { name: /add record/i }));
    await user.type(screen.getByRole('textbox', { name: /title/i }), 'Fail');
    await user.click(screen.getByRole('button', { name: /save/i }));

    await waitFor(() =>
      expect(window.alert).toHaveBeenCalledWith('Error: Error: create error'),
    );
  });

  // ── Edit record ────────────────────────────────────────────────────────────

  it('opens the edit form pre-filled, submits update, and reflects changes (covers ternary false-branch with 2 records)', async () => {
    const user = userEvent.setup();
    const record3: GetRecordDto = { id: 3, title: 'Unchanged Record', type: 'cd' };
    vi.mocked(recordsApi.list).mockResolvedValue([record1, record3]);
    vi.mocked(artistsApi.list).mockResolvedValue([mockArtist]);
    vi.mocked(recordsApi.update).mockResolvedValue({ ...record1, title: 'Updated Title' });
    render(<RecordsPage />);
    await screen.findByText('Kind of Blue');

    // Edit the FIRST record; record3 stays unchanged → covers the `r` branch of the map ternary
    const editButtons = screen.getAllByRole('button', { name: /edit/i });
    await user.click(editButtons[0]);

    const titleInput = screen.getByRole('textbox', { name: /title/i });
    await user.clear(titleInput);
    await user.type(titleInput, 'Updated Title');
    await user.click(screen.getByRole('button', { name: /save/i }));

    expect(await screen.findByText('Updated Title')).toBeInTheDocument();
    expect(screen.getByText('Unchanged Record')).toBeInTheDocument();
    expect(recordsApi.update).toHaveBeenCalledWith(1, expect.objectContaining({ title: 'Updated Title' }));
  });

  it('shows alert when update fails', async () => {
    const user = userEvent.setup();
    vi.mocked(recordsApi.list).mockResolvedValue([record1]);
    vi.mocked(artistsApi.list).mockResolvedValue([mockArtist]);
    vi.mocked(recordsApi.update).mockRejectedValue(new Error('update error'));
    render(<RecordsPage />);
    await screen.findByText('Kind of Blue');

    await user.click(screen.getByRole('button', { name: /edit/i }));
    await user.click(screen.getByRole('button', { name: /save/i }));

    await waitFor(() =>
      expect(window.alert).toHaveBeenCalledWith('Error: Error: update error'),
    );
  });

  // ── Delete record ─────────────────────────────────────────────────────────

  it('removes record from list when user confirms delete', async () => {
    vi.mocked(recordsApi.list).mockResolvedValue([record1]);
    vi.mocked(artistsApi.list).mockResolvedValue([]);
    vi.mocked(recordsApi.delete).mockResolvedValue(undefined);
    render(<RecordsPage />);
    await screen.findByText('Kind of Blue');

    await userEvent.click(screen.getByRole('button', { name: /delete/i }));

    await waitFor(() =>
      expect(screen.queryByText('Kind of Blue')).not.toBeInTheDocument(),
    );
    expect(recordsApi.delete).toHaveBeenCalledWith(1);
  });

  it('does NOT delete when user cancels confirm dialog', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(false);
    vi.mocked(recordsApi.list).mockResolvedValue([record1]);
    vi.mocked(artistsApi.list).mockResolvedValue([]);
    render(<RecordsPage />);
    await screen.findByText('Kind of Blue');

    await userEvent.click(screen.getByRole('button', { name: /delete/i }));

    expect(recordsApi.delete).not.toHaveBeenCalled();
    expect(screen.getByText('Kind of Blue')).toBeInTheDocument();
  });

  it('shows alert when delete API call fails', async () => {
    vi.mocked(recordsApi.list).mockResolvedValue([record1]);
    vi.mocked(artistsApi.list).mockResolvedValue([]);
    vi.mocked(recordsApi.delete).mockRejectedValue(new Error('delete error'));
    render(<RecordsPage />);
    await screen.findByText('Kind of Blue');

    await userEvent.click(screen.getByRole('button', { name: /delete/i }));

    await waitFor(() =>
      expect(window.alert).toHaveBeenCalledWith('Error: Error: delete error'),
    );
  });
});
