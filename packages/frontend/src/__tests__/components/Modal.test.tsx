import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Modal } from '../../components/Modal';

describe('Modal', () => {
  it('renders title and children', () => {
    render(
      <Modal title="Test Title" onClose={vi.fn()}>
        <span>Modal content</span>
      </Modal>,
    );
    expect(screen.getByText('Test Title')).toBeInTheDocument();
    expect(screen.getByText('Modal content')).toBeInTheDocument();
  });

  it('calls onClose when the close icon button is clicked', async () => {
    const onClose = vi.fn();
    render(
      <Modal title="Close me" onClose={onClose}>
        body
      </Modal>,
    );
    await userEvent.click(screen.getByLabelText('close'));
    expect(onClose).toHaveBeenCalledOnce();
  });
});
