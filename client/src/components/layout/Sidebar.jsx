import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { FiHome, FiUsers, FiShoppingBag, FiPackage, FiClipboard, FiDollarSign, FiTrendingUp, FiFileText, FiSettings, FiGrid, FiMessageSquare, FiCalendar, FiLayers, FiBell, FiBookmark, FiHelpCircle, FiChevronDown, FiChevronUp, FiX, FiServer } from 'react-icons/fi';

const menuItems = [
  { path: '/dashboard', label: 'Dashboard', icon: FiHome },
  { path: '/customers', label: 'Customers', icon: FiUsers },
  { path: '/suppliers', label: 'Suppliers', icon: FiShoppingBag },
  { path: '/products', label: 'Products', icon: FiPackage },
  { path: '/categories', label: 'Categories', icon: FiGrid },
  { path: '/inventory', label: 'Inventory', icon: FiLayers },
  { path: '/sales', label: 'Sales', icon: FiClipboard },
  { path: '/purchases', label: 'Purchases', icon: FiDollarSign },
  { path: '/accounting', label: 'Accounting', icon: FiFileText },
  { path: '/expenses', label: 'Expenses', icon: FiTrendingUp },
  { path: '/reports', label: 'Reports', icon: FiGrid },
  { path: '/gst', label: 'GST', icon: FiFileText },
  { path: '/tasks', label: 'Tasks', icon: FiCalendar },
  { path: '/leads', label: 'CRM', icon: FiMessageSquare },
  { path: '/forms', label: 'Forms', icon: FiLayers },
  { path: '/notifications', label: 'Alerts', icon: FiBell },
];

export default function Sidebar({ open, onClose }) {
  const { user, company } = useAuth();
  const location = useLocation();

  return (
    <>
      {open && <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={onClose} />}
      <aside className={`fixed top-0 left-0 z-50 h-full w-64 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 transform transition-transform duration-200 lg:translate-x-0 lg:static lg:z-auto ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex items-center justify-between px-4 h-16 border-b border-gray-200 dark:border-gray-700">
          <div>
            <h1 className="text-lg font-bold text-primary-600">MuFar ERP</h1>
            <p className="text-xs text-gray-500 dark:text-gray-400">{company?.name || 'Business'}</p>
          </div>
          <button onClick={onClose} className="lg:hidden p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700">
            <FiX className="w-5 h-5" />
          </button>
        </div>

        <nav className="p-3 space-y-1 overflow-y-auto h-[calc(100%-4rem)] scrollbar-hide">
          {menuItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={onClose}
              className={`sidebar-link ${location.pathname.startsWith(item.path) ? 'sidebar-link-active' : 'sidebar-link-inactive'}`}
            >
              <item.icon className="w-5 h-5 flex-shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          ))}

          {user?.role === 'super_admin' && (
            <NavLink to="/companies" onClick={onClose} className={`sidebar-link ${location.pathname.startsWith('/companies') ? 'sidebar-link-active' : 'sidebar-link-inactive'}`}>
              <FiServer className="w-5 h-5 flex-shrink-0" />
              <span>Companies</span>
            </NavLink>
          )}

          <div className="pt-4 mt-4 border-t border-gray-200 dark:border-gray-700">
            <NavLink to="/settings" onClick={onClose} className={`sidebar-link ${location.pathname === '/settings' ? 'sidebar-link-active' : 'sidebar-link-inactive'}`}>
              <FiSettings className="w-5 h-5" />
              <span>Settings</span>
            </NavLink>
            <button className="sidebar-link sidebar-link-inactive w-full cursor-not-allowed opacity-50" title="Coming soon">
              <FiHelpCircle className="w-5 h-5" />
              <span>Help & Support</span>
            </button>
          </div>
        </nav>
      </aside>
    </>
  );
}
