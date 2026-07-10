import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ledgerAPI } from '../../services/api';
import PageHeader from '../../components/ui/PageHeader';
import Card from '../../components/ui/StatCard';
import { formatCurrency } from '../../utils/helpers';
import { FiBook, FiTrendingUp, FiTrendingDown, FiLayers } from 'react-icons/fi';

export default function Accounting() {
  const [tab, setTab] = useState('trial');

  const { data: trialData } = useQuery({
    queryKey: ['trial-balance'],
    queryFn: async () => { const res = await ledgerAPI.getTrialBalance(); return res.data.data; },
  });

  const { data: plData } = useQuery({
    queryKey: ['profit-loss'],
    queryFn: async () => { const res = await ledgerAPI.getProfitLoss(); return res.data.data; },
  });

  const { data: bsData } = useQuery({
    queryKey: ['balance-sheet'],
    queryFn: async () => { const res = await ledgerAPI.getBalanceSheet(); return res.data.data; },
  });

  const tabs = [
    { id: 'trial', label: 'Trial Balance', icon: FiBook },
    { id: 'pl', label: 'Profit & Loss', icon: FiTrendingUp },
    { id: 'bs', label: 'Balance Sheet', icon: FiLayers },
  ];

  return (
    <div>
      <PageHeader title="Accounting" subtitle="Trial Balance, Profit & Loss, Balance Sheet" />

      <div className="flex gap-2 mb-6 overflow-x-auto scrollbar-hide">
        {tabs.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)} className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${tab === t.id ? 'bg-primary-600 text-white' : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 border border-gray-200 dark:border-gray-700'}`}>
            <t.icon className="w-4 h-4" /> {t.label}
          </button>
        ))}
      </div>

      {tab === 'trial' && (
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Trial Balance</h3>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-700">
                  <th className="table-header">Account</th>
                  <th className="table-header text-right">Type</th>
                  <th className="table-header text-right">Debit</th>
                  <th className="table-header text-right">Credit</th>
                </tr>
              </thead>
              <tbody>
                {trialData?.entries?.map((entry, i) => (
                  <tr key={i} className="border-b border-gray-100 dark:border-gray-700/50">
                    <td className="table-cell font-medium">{entry._id.accountName}</td>
                    <td className="table-cell text-right text-gray-500">{entry._id.accountType}</td>
                    <td className="table-cell text-right">{entry.totalDebit > 0 ? formatCurrency(entry.totalDebit) : '-'}</td>
                    <td className="table-cell text-right">{entry.totalCredit > 0 ? formatCurrency(entry.totalCredit) : '-'}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-gray-300 dark:border-gray-600 font-bold">
                  <td className="table-cell">Total</td>
                  <td></td>
                  <td className="table-cell text-right">{formatCurrency(trialData?.totalDebit)}</td>
                  <td className="table-cell text-right">{formatCurrency(trialData?.totalCredit)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}

      {tab === 'pl' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card">
            <h3 className="text-lg font-semibold text-green-600 mb-4">Income</h3>
            <div className="space-y-3">
              {plData?.income?.map((i, idx) => (
                <div key={idx} className="flex justify-between items-center">
                  <span className="text-sm text-gray-700 dark:text-gray-300">{i._id}</span>
                  <span className="text-sm font-medium text-green-600">{formatCurrency(i.total)}</span>
                </div>
              ))}
              <div className="border-t border-gray-200 dark:border-gray-700 pt-3 flex justify-between">
                <span className="font-semibold">Total Income</span>
                <span className="font-bold text-green-600">{formatCurrency(plData?.totalIncome)}</span>
              </div>
            </div>
          </div>
          <div className="card">
            <h3 className="text-lg font-semibold text-red-600 mb-4">Expenses</h3>
            <div className="space-y-3">
              {plData?.expenses?.map((e, idx) => (
                <div key={idx} className="flex justify-between items-center">
                  <span className="text-sm text-gray-700 dark:text-gray-300">{e._id}</span>
                  <span className="text-sm font-medium text-red-600">{formatCurrency(e.total)}</span>
                </div>
              ))}
              <div className="border-t border-gray-200 dark:border-gray-700 pt-3 flex justify-between">
                <span className="font-semibold">Total Expenses</span>
                <span className="font-bold text-red-600">{formatCurrency(plData?.totalExpenses)}</span>
              </div>
            </div>
          </div>
          <div className="lg:col-span-2 card bg-gradient-to-r from-primary-50 to-accent-50 dark:from-primary-900/20 dark:to-accent-900/20">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Net Profit / Loss</p>
                <p className={`text-3xl font-bold ${(plData?.netProfit || 0) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {formatCurrency(Math.abs(plData?.netProfit || 0))}
                </p>
              </div>
              {(plData?.netProfit || 0) >= 0 ? <FiTrendingUp className="w-12 h-12 text-green-600 opacity-50" /> : <FiTrendingDown className="w-12 h-12 text-red-600 opacity-50" />}
            </div>
          </div>
        </div>
      )}

      {tab === 'bs' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {[
            { title: 'Assets', data: bsData?.assets, color: 'text-blue-600', total: bsData?.totalAssets },
            { title: 'Liabilities', data: bsData?.liabilities, color: 'text-red-600', total: bsData?.totalLiabilities },
            { title: 'Equity', data: bsData?.equity, color: 'text-green-600', total: bsData?.totalEquity },
          ].map((section) => (
            <div key={section.title} className="card">
              <h3 className={`text-lg font-semibold ${section.color} mb-4`}>{section.title}</h3>
              <div className="space-y-2">
                {section.data?.map((item, idx) => (
                  <div key={idx} className="flex justify-between items-center">
                    <span className="text-sm text-gray-700 dark:text-gray-300">{item._id}</span>
                    <span className="text-sm font-medium">{formatCurrency(Math.abs(item.total))}</span>
                  </div>
                ))}
                <div className="border-t border-gray-200 dark:border-gray-700 pt-2 flex justify-between font-bold">
                  <span>Total {section.title}</span>
                  <span className={section.color}>{formatCurrency(section.total)}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
