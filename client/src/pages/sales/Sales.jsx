import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { invoiceAPI, customerAPI, productAPI } from '../../services/api';
import PageHeader from '../../components/ui/PageHeader';
import DataTable from '../../components/ui/DataTable';
import Modal from '../../components/ui/Modal';
import { formatCurrency, formatDate, getStatusColor, getApiErrorMessage } from '../../utils/helpers';
import { FiPlus, FiDownload, FiTrash2 } from 'react-icons/fi';
import { useConfirm } from '../../context/ConfirmContext';
import toast from 'react-hot-toast';

export default function Sales() {
  const confirm = useConfirm();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [invoice, setInvoice] = useState({
    customerId: '', invoiceDate: new Date().toISOString().split('T')[0], dueDate: '', notes: '',
    items: [{ productId: '', quantity: 1, price: 0, discountPercent: 0, taxRate: 0 }],
  });

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['invoices', page, search],
    queryFn: async () => { const res = await invoiceAPI.getAll({ page, limit: 20, search }); return res.data; },
  });

  const { data: customers } = useQuery({ queryKey: ['customers-dropdown'], queryFn: async () => { const r = await customerAPI.getAll({ limit: 200 }); return r.data; } });
  const { data: products } = useQuery({ queryKey: ['products-dropdown'], queryFn: async () => { const r = await productAPI.getAll({ limit: 500 }); return r.data; } });

  const handleDelete = async (id) => {
    const ok = await confirm('Cancel this invoice? Stock will be restored.', 'Cancel Invoice');
    if (!ok) return;
    try { await invoiceAPI.delete(id); toast.success('Invoice cancelled'); refetch(); } catch (err) { toast.error(getApiErrorMessage(err)); }
  };

  const handleDownloadPDF = async (id) => {
    try {
      const res = await invoiceAPI.getPDF(id);
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a'); a.href = url; a.download = `invoice-${id}.pdf`; a.click();
    } catch { toast.error('Failed to download PDF'); }
  };

  const addLine = () => setInvoice({ ...invoice, items: [...invoice.items, { productId: '', quantity: 1, price: 0, discountPercent: 0, taxRate: 0 }] });
  const removeLine = (i) => setInvoice({ ...invoice, items: invoice.items.filter((_, idx) => idx !== i) });
  const updateLine = (i, field, value) => {
    const items = [...invoice.items];
    items[i][field] = field === 'quantity' || field === 'price' || field === 'discountPercent' || field === 'taxRate' ? Number(value) : value;
    if (field === 'productId') {
      const p = products?.data?.find(x => x._id === value);
      if (p) { items[i].price = p.price; items[i].taxRate = p.taxRate || 0; }
    }
    setInvoice({ ...invoice, items });
  };

  const calcLineTotal = (item) => {
    const gross = item.quantity * item.price;
    const disc = gross * (item.discountPercent || 0) / 100;
    const taxable = gross - disc;
    const tax = taxable * (item.taxRate || 0) / 100;
    return { gross, disc, taxable, tax, total: taxable + tax };
  };

  const grandTotal = invoice.items.reduce((s, it) => s + calcLineTotal(it).total, 0);
  const subtotal = invoice.items.reduce((s, it) => s + calcLineTotal(it).gross, 0);
  const totalTax = invoice.items.reduce((s, it) => s + calcLineTotal(it).tax, 0);
  const totalDisc = invoice.items.reduce((s, it) => s + calcLineTotal(it).disc, 0);

  const handleCreateInvoice = async (e) => {
    e.preventDefault();
    if (!invoice.customerId) return toast.error('Select a customer');
    try {
      await invoiceAPI.create(invoice);
      toast.success('Invoice created');
      setModalOpen(false);
      setInvoice({ customerId: '', invoiceDate: new Date().toISOString().split('T')[0], dueDate: '', notes: '', items: [{ productId: '', quantity: 1, price: 0, discountPercent: 0, taxRate: 0 }] });
      refetch();
    } catch (err) { toast.error(getApiErrorMessage(err)); }
  };

  const columns = [
    { header: 'Invoice #', accessor: 'invoiceNumber' },
    { header: 'Customer', accessor: 'customerName' },
    { header: 'Date', render: (row) => formatDate(row.invoiceDate) },
    { header: 'Amount', render: (row) => formatCurrency(row.grandTotal) },
    { header: 'Balance', render: (row) => formatCurrency(row.balanceDue) },
    { header: 'Status', render: (row) => <span className={`badge ${getStatusColor(row.paymentStatus)}`}>{row.paymentStatus}</span> },
    {
      header: 'Actions', render: (row) => (
        <div className="flex items-center gap-2">
          <button onClick={() => handleDownloadPDF(row._id)} className="p-1.5 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded"><FiDownload className="w-4 h-4" /></button>
          <button onClick={() => handleDelete(row._id)} className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded"><FiTrash2 className="w-4 h-4" /></button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader title="Sales Invoices" subtitle={`${data?.pagination?.total || 0} invoices`}
        actions={<button onClick={() => setModalOpen(true)} className="btn-primary flex items-center gap-2"><FiPlus className="w-4 h-4" /> New Invoice</button>}
      />
      <DataTable columns={columns} data={data?.data} loading={isLoading} search={search} onSearch={setSearch} pagination={data?.pagination} onPageChange={setPage} />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="New Sales Invoice" size="xl">
        <form onSubmit={handleCreateInvoice} className="space-y-4">
          <div className="grid grid-cols-3 gap-4">
            <div className="col-span-2">
              <label className="block text-sm font-medium mb-1 required">Customer</label>
              <select className="input-field" value={invoice.customerId} onChange={(e) => setInvoice({ ...invoice, customerId: e.target.value })} required>
                <option value="">Select Customer</option>
                {customers?.data?.map(c => <option key={c._id} value={c._id}>{c.name} {c.phone ? `- ${c.phone}` : ''}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Date</label>
              <input type="date" className="input-field" value={invoice.invoiceDate} onChange={(e) => setInvoice({ ...invoice, invoiceDate: e.target.value })} />
            </div>
          </div>

          <div className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 dark:bg-gray-700/50">
                <tr><th className="table-header w-5"></th><th className="table-header">Product</th><th className="table-header w-16 text-right">Qty</th><th className="table-header w-24 text-right">Price</th><th className="table-header w-16 text-right">Disc %</th><th className="table-header w-20 text-right">Tax %</th><th className="table-header w-24 text-right">Total</th></tr>
              </thead>
              <tbody>
                {invoice.items.map((item, i) => {
                  const lt = calcLineTotal(item);
                  return (
                    <tr key={i} className="border-t border-gray-100 dark:border-gray-700/50">
                      <td className="table-cell">
                        {invoice.items.length > 1 && <button type="button" onClick={() => removeLine(i)} className="text-red-500 hover:text-red-700"><FiTrash2 className="w-4 h-4" /></button>}
                      </td>
                      <td className="table-cell">
                        <select className="input-field text-xs py-1" value={item.productId} onChange={(e) => updateLine(i, 'productId', e.target.value)} required>
                          <option value="">Select</option>
                          {products?.data?.map(p => <option key={p._id} value={p._id}>{p.name} {p.sku ? `(${p.sku})` : ''}</option>)}
                        </select>
                      </td>
                      <td className="table-cell"><input type="number" min="1" className="input-field text-xs py-1 text-right w-full" value={item.quantity} onChange={(e) => updateLine(i, 'quantity', e.target.value)} /></td>
                      <td className="table-cell"><input type="number" step="0.01" min="0" className="input-field text-xs py-1 text-right w-full" value={item.price} onChange={(e) => updateLine(i, 'price', e.target.value)} /></td>
                      <td className="table-cell"><input type="number" min="0" max="100" className="input-field text-xs py-1 text-right w-full" value={item.discountPercent} onChange={(e) => updateLine(i, 'discountPercent', e.target.value)} /></td>
                      <td className="table-cell"><input type="number" min="0" max="100" className="input-field text-xs py-1 text-right w-full" value={item.taxRate} onChange={(e) => updateLine(i, 'taxRate', e.target.value)} /></td>
                      <td className="table-cell text-right font-medium">{formatCurrency(lt.total)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <button type="button" onClick={addLine} className="w-full py-2 text-xs text-primary-600 hover:bg-gray-50 dark:hover:bg-gray-700/50 font-medium">+ Add Line Item</button>
          </div>

          <div className="flex justify-end">
            <div className="w-64 space-y-1 text-sm">
              <div className="flex justify-between"><span className="text-gray-500">Subtotal</span><span>{formatCurrency(subtotal)}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Discount</span><span className="text-red-600">-{formatCurrency(totalDisc)}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Tax</span><span>{formatCurrency(totalTax)}</span></div>
              <div className="flex justify-between text-base font-bold border-t border-gray-200 dark:border-gray-700 pt-1"><span>Grand Total</span><span>{formatCurrency(grandTotal)}</span></div>
            </div>
          </div>

          <div><textarea className="input-field" rows={2} placeholder="Notes (optional)" value={invoice.notes} onChange={(e) => setInvoice({ ...invoice, notes: e.target.value })} /></div>

          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Create Invoice</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
