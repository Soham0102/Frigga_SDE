import { createContext, useContext, useState } from 'react';
import { TransactionForm } from '../components/transactions/TransactionForm.jsx';
import { Modal } from '../components/ui/Modal.jsx';

const TransactionFormContext = createContext(null);

/** One transaction dialog for the whole app; any page can open it, optionally prefilled. */
export function TransactionFormProvider({ children }) {
  const [initial, setInitial] = useState(null);
  const close = () => setInitial(null);

  return (
    <TransactionFormContext value={(values = {}) => setInitial(values)}>
      {children}
      {initial && (
        <Modal title={initial.id ? 'Edit transaction' : 'Add transaction'} onClose={close}>
          <TransactionForm initial={initial} onDone={close} />
        </Modal>
      )}
    </TransactionFormContext>
  );
}

export const useTransactionForm = () => useContext(TransactionFormContext);
