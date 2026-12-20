import { Pencil, Trash2 } from 'lucide-react';
import { useMoney } from '../../hooks/useMoney.js';
import { formatDay } from '../../utils/dates.js';
import { CategoryTag, TransactionStatus } from '../ui/Badges.jsx';
import { IconButton } from '../ui/Button.jsx';

/** Shows the edit and delete column only when the handlers are given. */
export function TransactionTable({ transactions, onEdit, onDelete }) {
  const money = useMoney();
  return (
    <div className="table-scroll">
      <table className="table">
        <thead>
          <tr>
            <th scope="col">Description</th>
            <th scope="col">Category</th>
            <th scope="col">Amount</th>
            <th scope="col">Status</th>
            <th scope="col">Date</th>
            {onEdit && (
              <th scope="col">
                <span className="visually-hidden">Actions</span>
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {transactions.map((item) => (
            <tr key={item.id}>
              <td>
                {item.description}
                {item.note && <span className="cell-note">{item.note}</span>}
              </td>
              <td>
                <CategoryTag category={item.category} />
              </td>
              <td className={`amount amount-${item.type}`}>
                {item.type === 'income' ? '+' : '-'}
                {money(item.amount, { decimals: 2 })}
              </td>
              <td>
                <TransactionStatus status={item.status} />
              </td>
              <td className="nowrap">{formatDay(item.date)}</td>
              {onEdit && (
                <td className="cell-actions">
                  <IconButton icon={Pencil} label={`Edit ${item.description}`} onClick={() => onEdit(item)} />
                  <IconButton icon={Trash2} label={`Delete ${item.description}`} onClick={() => onDelete(item)} />
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
