import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { gstAPI } from '../../services/api';
import PageHeader from '../../components/ui/PageHeader';
import { formatCurrency } from '../../utils/helpers';
import { FiDownload } from 'react-icons/fi';
import toast from 'react-hot-toast';

export default function GST() {
  const [tab, setTab] = useState('gstr1');
  const [from, setFrom] = useState(new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0]);
  const [to, setTo] = useState(new Date().toISOString().split('T')[0]);

  const { data: gstr1Data } = useQuery({
    queryKey: ['gstr1', from, to],
    queryFn: async () => { const res = await gstAPI.getGSTR1({ from, to }); return res.data.data; },
    enabled: tab === 'gstr1',
  });

  const { data: hsnData } = useQuery({
    queryKey: ['hsn-summary', from, to],
    queryFn: async () => { const res = await gstAPI.getHSNSummary({ from, to }); return res.data.data; },
    enabled: tab === 'hsn',
  });

  const handleExport = async () => {
    try {
      const res = await gstAPI.exportGSTR1({ from, to });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a'); a.href = url; a.download = 'gstr1.xlsx'; a.click();
      toast.success('Exported');
    } catch { toast.error('Export failed'); }
  };

  return (
    <div>
      <PageHeader title="GST Reports" subtitle="GSTR-1, HSN Summary, Tax Reports" />

      <div className="flex gap-2 mb-6 overflow-x-auto scrollbar-hide">
        {[{ id: 'gstr1', label: 'GSTR-1' }, { id: 'hsn', label: 'HSN Summary' }].map(t => (
          <button key={t.id} onClick={() => setTab(t.id)} className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${tab === t.id ? 'bg-primary-600 text-white' : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 border border-gray-200 dark:border-gray-700'}`}>
            {t.label}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-3 mb-6">
        <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="input-field w-auto" />
        <span className="text-gray-400">to</span>
        <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="input-field w-auto" />
        {tab === 'gstr1' && (
          <button onClick={handleExport} className="btn-secondary flex items-center gap-2"><FiDownload className="w-4 h-4" /> Export</button>
        )}
      </div>

      {tab === 'gstr1' && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 mb-6">
            <div className="card text-center p-3"><p className="text-xs text-gray-500">Invoices</p><p className="text-xl font-bold">{gstr1Data?.summary?.totalInvoices || 0}</p></div>
            <div className="card text-center p-3"><p className="text-xs text-gray-500">Taxable Value</p><p className="text-xl font-bold">{formatCurrency(gstr1Data?.summary?.totalTaxable)}</p></div>
            <div className="card text-center p-3"><p className="text-xs text-gray-500">CGST</p><p className="text-xl font-bold text-blue-600">{formatCurrency(gstr1Data?.summary?.totalCGST)}</p></div>
            <div className="card text-center p-3"><p className="text-xs text-gray-500">SGST</p><p className="text-xl font-bold text-blue-600">{formatCurrency(gstr1Data?.summary?.totalSGST)}</p></div>
            <div className="card text-center p-3"><p className="text-xs text-gray-500">IGST</p><p className="text-xl font-bold text-purple-600">{formatCurrency(gstr1Data?.summary?.totalIGST)}</p></div>
          </div>

          <div className="card">
            <h3 className="text-lg font-semibold mb-4">B2B Invoices ({gstr1Data?.b2b?.length || 0})</h3>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead><tr className="border-b border-gray-200 dark:border-gray-700"><th className="table-header">Invoice</th><th className="table-header">Date</th><th className="table-header">Customer</th><th className="table-header">GSTIN</th><th className="table-header text-right">Taxable</th><th className="table-header text-right">CGST</th><th className="table-header text-right">SGST</th><th className="table-header text-right">Total</th></tr></thead>
                <tbody>
                  {gstr1Data?.b2b?.map((inv, i) => (
                    <tr key={i} className="border-b border-gray-100 dark:border-gray-700/50">
                      <td className="table-cell">{inv.invoiceNumber}</td>
                      <td className="table-cell">{new Date(inv.invoiceDate).toLocaleDateString()}</td>
                      <td className="table-cell">{inv.customerName}</td>
                      <td className="table-cell text-xs">{inv.customerGstin}</td>
                      <td className="table-cell text-right">{formatCurrency(inv.subtotal - inv.discountTotal)}</td>
                      <td className="table-cell text-right">{formatCurrency(inv.cgstTotal)}</td>
                      <td className="table-cell text-right">{formatCurrency(inv.sgstTotal)}</td>
                      <td className="table-cell text-right font-medium">{formatCurrency(inv.grandTotal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {tab === 'hsn' && (
        <div className="card">
          <h3 className="text-lg font-semibold mb-4">HSN Summary</h3>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead><tr className="border-b border-gray-200 dark:border-gray-700"><th className="table-header">HSN Code</th><th className="table-header text-right">Tax Rate</th><th className="table-header text-right">Qty</th><th className="table-header text-right">Taxable Value</th><th className="table-header text-right">Tax Amount</th><th className="table-header text-right">CGST</th><th className="table-header text-right">SGST</th></tr></thead>
              <tbody>
                {hsnData?.map((h, i) => (
                  <tr key={i} className="border-b border-gray-100 dark:border-gray-700/50">
                    <td className="table-cell">{h._id.hsn || 'N/A'}</td>
                    <td className="table-cell text-right">{h._id.taxRate}%</td>
                    <td className="table-cell text-right">{h.totalQty}</td>
                    <td className="table-cell text-right">{formatCurrency(h.taxableValue)}</td>
                    <td className="table-cell text-right">{formatCurrency(h.taxAmount)}</td>
                    <td className="table-cell text-right">{formatCurrency(h.cgst)}</td>
                    <td className="table-cell text-right">{formatCurrency(h.sgst)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
