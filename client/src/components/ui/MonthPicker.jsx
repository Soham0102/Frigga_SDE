import { ChevronLeft, ChevronRight } from 'lucide-react';
import { addMonths, formatMonth } from '../../utils/dates.js';
import { IconButton } from './Button.jsx';

export function MonthPicker({ month, onChange }) {
  return (
    <div className="month-picker">
      <IconButton icon={ChevronLeft} label="Previous month" onClick={() => onChange(addMonths(month, -1))} />
      <span aria-live="polite">{formatMonth(month)}</span>
      <IconButton icon={ChevronRight} label="Next month" onClick={() => onChange(addMonths(month, 1))} />
    </div>
  );
}
