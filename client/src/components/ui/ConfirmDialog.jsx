import { useState } from 'react';
import { Button } from './Button.jsx';
import { FormError } from './Field.jsx';
import { Modal } from './Modal.jsx';

export function ConfirmDialog({ title, children, confirmLabel, onConfirm, onClose }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const confirm = async () => {
    setBusy(true);
    try {
      await onConfirm();
      onClose();
    } catch (problem) {
      setError(problem.message);
      setBusy(false);
    }
  };

  return (
    <Modal title={title} onClose={onClose}>
      <p className="modal-text">{children}</p>
      <FormError>{error}</FormError>
      <div className="form-actions">
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="primary" busy={busy} onClick={confirm}>
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
