import { Routes, Route, Navigate } from 'react-router-dom';
import AppLayout from './components/layout/AppLayout';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import Dashboard from './pages/dashboard/Dashboard';
import Customers from './pages/customers/Customers';
import CustomerDetail from './pages/customers/CustomerDetail';
import Suppliers from './pages/suppliers/Suppliers';
import Products from './pages/products/Products';
import Categories from './pages/categories/Categories';
import Inventory from './pages/inventory/Inventory';
import Sales from './pages/sales/Sales';
import Purchases from './pages/purchases/Purchases';
import Accounting from './pages/accounting/Accounting';
import Expenses from './pages/expenses/Expenses';
import Reports from './pages/reports/Reports';
import GST from './pages/gst/GST';
import Tasks from './pages/tasks/Tasks';
import Leads from './pages/leads/Leads';
import Forms from './pages/forms/Forms';
import Notifications from './pages/notifications/Notifications';
import Settings from './pages/settings/Settings';
import Companies from './pages/companies/Companies';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route element={<AppLayout />}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/customers" element={<Customers />} />
        <Route path="/customers/:id" element={<CustomerDetail />} />
        <Route path="/suppliers" element={<Suppliers />} />
        <Route path="/products" element={<Products />} />
        <Route path="/categories" element={<Categories />} />
        <Route path="/inventory" element={<Inventory />} />
        <Route path="/sales" element={<Sales />} />
        <Route path="/purchases" element={<Purchases />} />
        <Route path="/accounting" element={<Accounting />} />
        <Route path="/expenses" element={<Expenses />} />
        <Route path="/reports" element={<Reports />} />
        <Route path="/gst" element={<GST />} />
        <Route path="/tasks" element={<Tasks />} />
        <Route path="/leads" element={<Leads />} />
        <Route path="/forms" element={<Forms />} />
        <Route path="/notifications" element={<Notifications />} />
        <Route path="/companies" element={<Companies />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
      </Route>
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
