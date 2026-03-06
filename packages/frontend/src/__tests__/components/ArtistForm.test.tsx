import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ArtistForm } from '../../components/ArtistForm';

const noop = vi.fn();

describe('ArtistForm', () => {
  it('renders an empty form when no initial value is provided', () => {
    render(<ArtistForm onSubmit={noop} onCancel={noop} />);
    expect(screen.getByRole('textbox', { name: /name/i })).toHaveValue('');
    expect(screen.getByRole('textbox', { name: /genre/i })).toHaveValue('');
  });

  it('populates fields from initial values', () => {
    const initial = { id: 1, name: 'Miles Davis', genre: 'Jazz', birthDate: new Date('1926-05-26T00:00:00Z') };
    render(<ArtistForm initial={initial} onSubmit={noop} onCancel={noop} />);
    expect(screen.getByRole('textbox', { name: /name/i })).toHaveValue('Miles Davis');
    expect(screen.getByRole('textbox', { name: /genre/i })).toHaveValue('Jazz');
  });

  it('submits dto with all optional fields when filled', async () => {
    const onSubmit = vi.fn();
    const user = userEvent.setup();
    render(<ArtistForm onSubmit={onSubmit} onCancel={noop} />);

    await user.type(screen.getByRole('textbox', { name: /name/i }), 'Miles Davis');
    await user.type(screen.getByRole('textbox', { name: /genre/i }), 'Jazz');
    await user.click(screen.getByRole('button', { name: /save/i }));

    expect(onSubmit).toHaveBeenCalledWith({
      name: 'Miles Davis',
      genre: 'Jazz',
      birthDate: undefined,
    });
  });

  it('submits undefined for empty optional fields', async () => {
    const onSubmit = vi.fn();
    const user = userEvent.setup();
    render(<ArtistForm onSubmit={onSubmit} onCancel={noop} />);

    await user.type(screen.getByRole('textbox', { name: /name/i }), 'Solo Artist');
    await user.click(screen.getByRole('button', { name: /save/i }));

    expect(onSubmit).toHaveBeenCalledWith({
      name: 'Solo Artist',
      genre: undefined,
      birthDate: undefined,
    });
  });

  it('calls onCancel when Cancel button is clicked', async () => {
    const onCancel = vi.fn();
    render(<ArtistForm onSubmit={noop} onCancel={onCancel} />);
    await userEvent.click(screen.getByRole('button', { name: /cancel/i }));
    expect(onCancel).toHaveBeenCalledOnce();
  });

  it('updates birthDate state when date input changes', () => {
    const onSubmit = vi.fn();
    render(<ArtistForm onSubmit={onSubmit} onCancel={noop} />);

    // Exercises the onChange handler for the birthDate TextField
    const dateInput = screen.getByLabelText(/birth.*formation/i);
    fireEvent.change(dateInput, { target: { value: '1926-05-26' } });
    expect(dateInput).toHaveValue('1926-05-26');
  });

  it('disables both buttons and shows Saving… when loading', () => {
    render(<ArtistForm onSubmit={noop} onCancel={noop} loading />);
    expect(screen.getByRole('button', { name: /saving/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /cancel/i })).toBeDisabled();
  });
});
