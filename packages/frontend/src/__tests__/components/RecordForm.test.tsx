import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { GetArtistDto, GetRecordDto } from '../../api/types';
import { RecordForm } from '../../components/RecordForm';

const noop = vi.fn();

const artists: GetArtistDto[] = [
  { id: 1, name: 'Miles Davis' },
  { id: 2, name: 'John Coltrane' },
];

const initialRecord: GetRecordDto = {
  id: 10,
  title: 'Kind of Blue',
  type: 'vinyl',
  label: 'Columbia',
  date: new Date('1959-08-17T00:00:00Z'),
  artists: [{ id: 1, name: 'Miles Davis' }],
};

describe('RecordForm', () => {
  it('shows "No artists yet" hint when artists list is empty', () => {
    render(<RecordForm artists={[]} onSubmit={noop} onCancel={noop} />);
    expect(screen.getByText(/no artists yet/i)).toBeInTheDocument();
  });

  it('renders a checkbox per artist when artists are provided', () => {
    render(<RecordForm artists={artists} onSubmit={noop} onCancel={noop} />);
    expect(screen.getByRole('checkbox', { name: /Miles Davis/i })).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: /John Coltrane/i })).toBeInTheDocument();
  });

  it('pre-fills fields and checks the correct artists from initial record', () => {
    render(<RecordForm initial={initialRecord} artists={artists} onSubmit={noop} onCancel={noop} />);
    expect(screen.getByRole('textbox', { name: /title/i })).toHaveValue('Kind of Blue');
    expect(screen.getByRole('checkbox', { name: /Miles Davis/i })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: /John Coltrane/i })).not.toBeChecked();
  });

  it('toggles an artist checkbox: uncheck then re-check', async () => {
    const user = userEvent.setup();
    render(<RecordForm initial={initialRecord} artists={artists} onSubmit={noop} onCancel={noop} />);

    const milesCheckbox = screen.getByRole('checkbox', { name: /Miles Davis/i });

    // Miles is initially checked – uncheck (exercises the filter branch of toggleArtist)
    await user.click(milesCheckbox);
    expect(milesCheckbox).not.toBeChecked();

    // Re-check (exercises the add branch of toggleArtist)
    await user.click(milesCheckbox);
    expect(milesCheckbox).toBeChecked();
  });

  it('submits dto with all optional fields when filled', async () => {
    const onSubmit = vi.fn();
    const user = userEvent.setup();
    render(<RecordForm artists={artists} onSubmit={onSubmit} onCancel={noop} />);

    await user.type(screen.getByRole('textbox', { name: /title/i }), 'Coltrane');
    await user.type(screen.getByRole('textbox', { name: /label/i }), 'Impulse');
    await user.type(screen.getByRole('textbox', { name: /ref/i }), 'AS-77');
    await user.click(screen.getByRole('checkbox', { name: /John Coltrane/i }));

    await user.click(screen.getByRole('button', { name: /save/i }));

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Coltrane',
        label: 'Impulse',
        refLabel: 'AS-77',
        artistIds: [2],
      }),
    );
  });

  it('submits undefined for all empty optional fields', async () => {
    const onSubmit = vi.fn();
    const user = userEvent.setup();
    render(<RecordForm artists={[]} onSubmit={onSubmit} onCancel={noop} />);

    await user.type(screen.getByRole('textbox', { name: /title/i }), 'Minimal');
    await user.click(screen.getByRole('button', { name: /save/i }));

    expect(onSubmit).toHaveBeenCalledWith({
      title: 'Minimal',
      type: 'vinyl',
      date: undefined,
      label: undefined,
      refLabel: undefined,
      artistIds: undefined,
    });
  });

  it('changes the type via the Select dropdown', async () => {
    const onSubmit = vi.fn();
    const user = userEvent.setup();
    render(<RecordForm artists={[]} onSubmit={onSubmit} onCancel={noop} />);

    await user.type(screen.getByRole('textbox', { name: /title/i }), 'Test');

    // Open the MUI Select (combobox) and pick 'cd'
    const select = screen.getByRole('combobox');
    fireEvent.mouseDown(select);
    await user.click(await screen.findByRole('option', { name: 'cd' }));

    await user.click(screen.getByRole('button', { name: /save/i }));

    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ type: 'cd' }));
  });

  it('updates date state when the release-date input changes', () => {
    render(<RecordForm artists={[]} onSubmit={noop} onCancel={noop} />);

    // Exercises the onChange for the date TextField (type="date")
    const dateInput = screen.getByLabelText(/release date/i);
    fireEvent.change(dateInput, { target: { value: '2020-01-15' } });
    expect(dateInput).toHaveValue('2020-01-15');
  });

  it('calls onCancel when Cancel button is clicked', async () => {
    const onCancel = vi.fn();
    render(<RecordForm artists={[]} onSubmit={noop} onCancel={onCancel} />);
    await userEvent.click(screen.getByRole('button', { name: /cancel/i }));
    expect(onCancel).toHaveBeenCalledOnce();
  });

  it('disables both buttons and shows Saving… when loading', () => {
    render(<RecordForm artists={[]} onSubmit={noop} onCancel={noop} loading />);
    expect(screen.getByRole('button', { name: /saving/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /cancel/i })).toBeDisabled();
  });
});
