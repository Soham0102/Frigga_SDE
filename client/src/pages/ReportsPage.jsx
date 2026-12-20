import { Download, Printer } from 'lucide-react';
import { useState } from 'react';
import { useReport } from '../api/hooks.js';
import { toQueryString } from '../api/client.js';
import { MonthlyBars } from '../components/charts/MonthlyBars.jsx';
import { CategoryTag } from '../components/ui/Badges.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Card } from '../components/ui/Card.jsx';
import { EmptyState, QueryState } from '../components/ui/States.jsx';
import { useMoney } from '../hooks/useMoney.js';
import { addMonths, currentMonth, formatMonth } from '../utils/dates.js';

function CategoryTable({ title, rows, total }) {
  const money = useMoney();
  return (
    <Card flush title={title}>
      {rows.length === 0 ? (
        <EmptyState title="Nothing recorded" />
      ) : (
        <div className="table-scroll">
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Category</th>
                <th scope="col" className="numeric">Entries</th>
                <th scope="col" className="numeric">Share</th>
                <th scope="col" className="numeric">Amount</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.category.id}>
                  <td><CategoryTag category={row.category} /></td>
                  <td className="numeric">{row.count}</td>
                  <td className="numeric">{((row.total / total) * 100).toFixed(1)}%</td>
                  <td className="numeric">{money(row.total, { decimals: 2 })}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

function MonthTable({ months }) {
  const money = useMoney();
  return (
    <Card flush title="Month by month">
      <div className="table-scroll">
        <table className="table">
          <thead>
            <tr>
              <th scope="col">Month</th>
              <th scope="col" className="numeric">Income</th>
              <th scope="col" className="numeric">Expenses</th>
              <th scope="col" className="numeric">Saved</th>
            </tr>
          </thead>
          <tbody>
            {months.map((row) => (
              <tr key={row.month}>
                <td>{formatMonth(row.month)}</td>
                <td className="numeric">{money(row.income, { decimals: 2 })}</td>
                <td className="numeric">{money(row.expense, { decimals: 2 })}</td>
                <td className="numeric">{money(row.income - row.expense, { decimals: 2 })}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

export default function ReportsPage() {
  const [range, setRange] = useState({ from: addMonths(currentMonth(), -5), to: currentMonth() });
  const money = useMoney();
  const query = useReport(range.from, range.to);

  // Moving one end past the other drags the other along, so the range is always valid.
  const changeFrom = ({ target }) => target.value && setRange(({ to }) => ({ from: target.value, to: to < target.value ? target.value : to }));
  const changeTo = ({ target }) => target.value && setRange(({ from }) => ({ from: from > target.value ? target.value : from, to: target.value }));

  return (
    <div className="page">
      <div className="page-bar">
        <div className="range">
          <label>From <input type="month" value={range.from} onChange={changeFrom} /></label>
          <label>To <input type="month" value={range.to} onChange={changeTo} /></label>
        </div>
        <div className="button-group">
          <Button icon={Printer} onClick={() => window.print()}>Print or save as PDF</Button>
          <a className="button button-secondary" href={`/api/reports/export.csv${toQueryString(range)}`} download>
            <Download size={16} aria-hidden="true" />
            Export CSV
          </a>
        </div>
      </div>

      <QueryState query={query}>
        {(report) => (
          <>
            <h2 className="print-title">ExpenseFlow report, {formatMonth(report.from)} to {formatMonth(report.to)}</h2>
            <Card>
              <dl className="figures">
                <div><dt>Income</dt><dd>{money(report.income)}</dd></div>
                <div><dt>Expenses</dt><dd>{money(report.expense)}</dd></div>
                <div><dt>{report.net >= 0 ? 'Saved' : 'Overspent'}</dt><dd>{money(Math.abs(report.net))}</dd></div>
                <div><dt>Savings rate</dt><dd>{report.savingsRate === null ? 'No income' : `${report.savingsRate}%`}</dd></div>
              </dl>
            </Card>
            <Card title="Income and expenses" subtitle="Completed transactions only">
              <MonthlyBars months={report.months} />
            </Card>
            <div className="grid-halves">
              <CategoryTable title="Expenses by category" rows={report.expenses} total={report.expense} />
              <CategoryTable title="Income by category" rows={report.incomes} total={report.income} />
            </div>
            <MonthTable months={report.months} />
          </>
        )}
      </QueryState>
    </div>
  );
}
