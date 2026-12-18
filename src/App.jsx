import React, { useState, useEffect, useMemo } from 'react';
import {
  collection,
  doc,
  onSnapshot,
  addDoc,
  updateDoc,
  deleteDoc,
  getDoc,
  setDoc,
  increment,
  serverTimestamp
} from 'firebase/firestore';
import { db } from './firebase';
import {
  LayoutDashboard,
  ShoppingBag,
  Package,
  Coffee,
  Receipt,
  Settings,
  LogOut,
  Plus,
  Trash2,
  Edit3,
  AlertTriangle,
  XCircle,
  CheckCircle2,
  Lock,
  TrendingUp,
  TrendingDown,
  DollarSign,
  MinusCircle
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid
} from 'recharts';

const DEFAULT_PASS = 'cuchary2026';

export default function App() {
  // Auth state
  const [isAuthenticated, setIsAuthenticated] = useState(
    () => sessionStorage.getItem('cuchary_auth') === 'true'
  );
  const [storedPassword, setStoredPassword] = useState(DEFAULT_PASS);
  const [loginInput, setLoginInput] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loadingAuth, setLoadingAuth] = useState(true);

  // Navigation
  const [activeTab, setActiveTab] = useState('dashboard');

  // Data from Firestore
  const [inventory, setInventory] = useState([]);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [expenses, setExpenses] = useState([]);

  // Password change state
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [passMessage, setPassMessage] = useState('');

  // Modal / Form states
  const [invForm, setInvForm] = useState({ id: null, name: '', stock: 0, damaged: 0, sold: 0, minStock: 5, unitCost: 0 });
  const [showInvModal, setShowInvModal] = useState(false);

  const [damageModal, setDamageModal] = useState({ open: false, item: null, qty: 1 });

  const [prodForm, setProdForm] = useState({ id: null, name: '', price: 0, recipe: [] });
  const [showProdModal, setShowProdModal] = useState(false);
  const [recipePick, setRecipePick] = useState({ itemId: '', qty: 1 });

  const [orderForm, setOrderForm] = useState({
    id: null,
    customer: '',
    productId: '',
    qty: 1,
    total: 0,
    status: 'Completada',
    note: ''
  });
  const [showOrderModal, setShowOrderModal] = useState(false);

  const [expForm, setExpForm] = useState({ id: null, description: '', category: 'Insumos', amount: 0, date: new Date().toISOString().slice(0, 10) });
  const [showExpModal, setShowExpModal] = useState(false);

  // Load Password from Firestore
  useEffect(() => {
    const loadPass = async () => {
      try {
        const ref = doc(db, 'config', 'auth');
        const snap = await getDoc(ref);
        if (snap.exists() && snap.data().password) {
          setStoredPassword(snap.data().password);
        } else {
          await setDoc(ref, { password: DEFAULT_PASS });
          setStoredPassword(DEFAULT_PASS);
        }
      } catch (e) {
        console.error('Error cargando contraseña:', e);
      } finally {
        setLoadingAuth(false);
      }
    };
    loadPass();
  }, []);

  // Realtime Firestore Listeners
  useEffect(() => {
    if (!isAuthenticated) return;
    const unsubInv = onSnapshot(collection(db, 'inventory'), (snap) => {
      setInventory(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
    const unsubProd = onSnapshot(collection(db, 'products'), (snap) => {
      setProducts(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
    const unsubOrders = onSnapshot(collection(db, 'orders'), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
      setOrders(list);
    });
    const unsubExp = onSnapshot(collection(db, 'expenses'), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
      setExpenses(list);
    });
    return () => {
      unsubInv();
      unsubProd();
      unsubOrders();
      unsubExp();
    };
  }, [isAuthenticated]);

  // Handlers: Auth
  const handleLogin = (e) => {
    e.preventDefault();
    if (loginInput === storedPassword) {
      sessionStorage.setItem('cuchary_auth', 'true');
      setIsAuthenticated(true);
      setLoginError('');
      setLoginInput('');
    } else {
      setLoginError('Contraseña incorrecta');
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem('cuchary_auth');
    setIsAuthenticated(false);
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!newPass.trim() || newPass.length < 4) {
      setPassMessage('La contraseña debe tener al menos 4 caracteres.');
      return;
    }
    if (newPass !== confirmPass) {
      setPassMessage('Las contraseñas no coinciden.');
      return;
    }
    await setDoc(doc(db, 'config', 'auth'), { password: newPass });
    setStoredPassword(newPass);
    setNewPass('');
    setConfirmPass('');
    setPassMessage('¡Contraseña actualizada con éxito!');
    setTimeout(() => setPassMessage(''), 3000);
  };

  // Handlers: Inventory
  const saveInventory = async (e) => {
    e.preventDefault();
    const data = {
      name: invForm.name.trim(),
      stock: Number(invForm.stock) || 0,
      damaged: Number(invForm.damaged) || 0,
      sold: Number(invForm.sold) || 0,
      minStock: Number(invForm.minStock) || 0,
      unitCost: Number(invForm.unitCost) || 0
    };
    if (invForm.id) {
      await updateDoc(doc(db, 'inventory', invForm.id), data);
    } else {
      await addDoc(collection(db, 'inventory'), data);
    }
    setShowInvModal(false);
    setInvForm({ id: null, name: '', stock: 0, damaged: 0, sold: 0, minStock: 5, unitCost: 0 });
  };

  const deleteInventory = async (id) => {
    if (confirm('¿Eliminar este artículo del inventario?')) {
      await deleteDoc(doc(db, 'inventory', id));
    }
  };

  const registerDamage = async (e) => {
    e.preventDefault();
    const qty = Number(damageModal.qty) || 0;
    if (!damageModal.item || qty <= 0) return;
    await updateDoc(doc(db, 'inventory', damageModal.item.id), {
      stock: increment(-qty),
      damaged: increment(qty)
    });
    setDamageModal({ open: false, item: null, qty: 1 });
  };

  // Handlers: Products & Recipes
  const addRecipeItem = () => {
    if (!recipePick.itemId || Number(recipePick.qty) <= 0) return;
    const item = inventory.find((i) => i.id === recipePick.itemId);
    if (!item) return;
    const exists = prodForm.recipe.find((r) => r.itemId === item.id);
    if (exists) {
      setProdForm({
        ...prodForm,
        recipe: prodForm.recipe.map((r) =>
          r.itemId === item.id ? { ...r, qty: r.qty + Number(recipePick.qty) } : r
        )
      });
    } else {
      setProdForm({
        ...prodForm,
        recipe: [...prodForm.recipe, { itemId: item.id, name: item.name, qty: Number(recipePick.qty) }]
      });
    }
    setRecipePick({ itemId: '', qty: 1 });
  };

  const removeRecipeItem = (itemId) => {
    setProdForm({
      ...prodForm,
      recipe: prodForm.recipe.filter((r) => r.itemId !== itemId)
    });
  };

  const saveProduct = async (e) => {
    e.preventDefault();
    const data = {
      name: prodForm.name.trim(),
      price: Number(prodForm.price) || 0,
      recipe: prodForm.recipe
    };
    if (prodForm.id) {
      await updateDoc(doc(db, 'products', prodForm.id), data);
    } else {
      await addDoc(collection(db, 'products'), data);
    }
    setShowProdModal(false);
    setProdForm({ id: null, name: '', price: 0, recipe: [] });
  };

  const deleteProduct = async (id) => {
    if (confirm('¿Eliminar este producto?')) {
      await deleteDoc(doc(db, 'products', id));
    }
  };

  // Handlers: Orders (with automatic inventory deduction)
  const handleSelectOrderProduct = (productId) => {
    const prod = products.find((p) => p.id === productId);
    setOrderForm((prev) => ({
      ...prev,
      productId,
      total: prod ? prod.price * (Number(prev.qty) || 1) : prev.total
    }));
  };

  const handleOrderQtyChange = (qty) => {
    const q = Number(qty) || 1;
    const prod = products.find((p) => p.id === orderForm.productId);
    setOrderForm((prev) => ({
      ...prev,
      qty: q,
      total: prod ? prod.price * q : prev.total
    }));
  };

  const saveOrder = async (e) => {
    e.preventDefault();
    const prod = products.find((p) => p.id === orderForm.productId);
    const qty = Number(orderForm.qty) || 1;
    const data = {
      customer: orderForm.customer.trim() || 'Cliente general',
      productId: orderForm.productId,
      productName: prod ? prod.name : (orderForm.note || 'Venta manual'),
      qty,
      total: Number(orderForm.total) || 0,
      status: orderForm.status,
      note: orderForm.note.trim(),
      recipeUsed: prod ? prod.recipe || [] : [],
      date: new Date().toISOString().slice(0, 10)
    };

    if (orderForm.id) {
      await updateDoc(doc(db, 'orders', orderForm.id), data);
    } else {
      await addDoc(collection(db, 'orders'), { ...data, createdAt: serverTimestamp() });
      // Descontar inventario automáticamente si la orden está Completada
      if (data.status === 'Completada' && prod && prod.recipe?.length) {
        for (const r of prod.recipe) {
          const totalUsed = (Number(r.qty) || 0) * qty;
          await updateDoc(doc(db, 'inventory', r.itemId), {
            stock: increment(-totalUsed),
            sold: increment(totalUsed)
          });
        }
      }
    }
    setShowOrderModal(false);
    setOrderForm({ id: null, customer: '', productId: '', qty: 1, total: 0, status: 'Completada', note: '' });
  };

  const toggleCancelOrder = async (order) => {
    if (order.status === 'Completada') {
      const restore = confirm('¿Marcar orden como CANCELADA? Aceptar = devolver artículos al inventario.');
      await updateDoc(doc(db, 'orders', order.id), { status: 'Cancelada' });
      if (restore && order.recipeUsed?.length) {
        for (const r of order.recipeUsed) {
          const totalUsed = (Number(r.qty) || 0) * (Number(order.qty) || 1);
          await updateDoc(doc(db, 'inventory', r.itemId), {
            stock: increment(totalUsed),
            sold: increment(-totalUsed)
          });
        }
      }
    } else {
      await updateDoc(doc(db, 'orders', order.id), { status: 'Completada' });
    }
  };

  const deleteOrder = async (id) => {
    if (confirm('¿Eliminar esta orden definitivamente?')) {
      await deleteDoc(doc(db, 'orders', id));
    }
  };

  // Handlers: Expenses
  const saveExpense = async (e) => {
    e.preventDefault();
    const data = {
      description: expForm.description.trim(),
      category: expForm.category,
      amount: Number(expForm.amount) || 0,
      date: expForm.date
    };
    if (expForm.id) {
      await updateDoc(doc(db, 'expenses', expForm.id), data);
    } else {
      await addDoc(collection(db, 'expenses'), data);
    }
    setShowExpModal(false);
    setExpForm({ id: null, description: '', category: 'Insumos', amount: 0, date: new Date().toISOString().slice(0, 10) });
  };

  const deleteExpense = async (id) => {
    if (confirm('¿Eliminar este gasto?')) {
      await deleteDoc(doc(db, 'expenses', id));
    }
  };

  // Metrics
  const metrics = useMemo(() => {
    const completedOrders = orders.filter((o) => o.status === 'Completada');
    const canceledOrders = orders.filter((o) => o.status === 'Cancelada');
    const totalSales = completedOrders.reduce((s, o) => s + (Number(o.total) || 0), 0);
    const totalExpenses = expenses.reduce((s, ex) => s + (Number(ex.amount) || 0), 0);
    const profit = totalSales - totalExpenses;
    const lowStock = inventory.filter((i) => Number(i.stock) <= Number(i.minStock));
    const totalDamaged = inventory.reduce((s, i) => s + (Number(i.damaged) || 0), 0);
    return {
      totalSales,
      totalExpenses,
      profit,
      completedCount: completedOrders.length,
      canceledCount: canceledOrders.length,
      lowStock,
      totalDamaged
    };
  }, [orders, expenses, inventory]);

  const chartData = [
    { name: 'Ventas', monto: metrics.totalSales },
    { name: 'Gastos', monto: metrics.totalExpenses },
    { name: 'Ganancia', monto: Math.max(0, metrics.profit) }
  ];

  // LOGIN SCREEN
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 w-full max-w-sm shadow-2xl">
          <div className="flex flex-col items-center mb-6">
            <div className="w-12 h-12 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center mb-3">
              <Lock className="w-6 h-6" />
            </div>
            <h1 className="text-2xl font-bold text-white">Cuchary</h1>
            <p className="text-slate-400 text-sm">Panel de Control del Negocio</p>
          </div>
          <form onSubmit={handleLogin} className="space-y-4">
            <input
              type="password"
              value={loginInput}
              onChange={(e) => setLoginInput(e.target.value)}
              placeholder="Ingresa tu contraseña"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-amber-500"
              disabled={loadingAuth}
            />
            {loginError && <p className="text-rose-400 text-sm text-center">{loginError}</p>}
            <button
              type="submit"
              disabled={loadingAuth}
              className="w-full bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold py-3 rounded-xl transition"
            >
              {loadingAuth ? 'Conectando...' : 'Entrar al Panel'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const navItems = [
    { id: 'dashboard', label: 'Resumen', icon: LayoutDashboard },
    { id: 'orders', label: 'Órdenes', icon: ShoppingBag },
    { id: 'inventory', label: 'Inventario', icon: Package },
    { id: 'products', label: 'Productos / Recetas', icon: Coffee },
    { id: 'expenses', label: 'Gastos', icon: Receipt },
    { id: 'settings', label: 'Contraseña', icon: Settings }
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col md:flex-row">
      {/* Sidebar */}
      <aside className="w-full md:w-64 bg-slate-900 border-b md:border-b-0 md:border-r border-slate-800 p-4 flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-3 px-2 mb-6">
            <div className="w-9 h-9 rounded-lg bg-amber-500 text-slate-950 flex items-center justify-center font-bold">
              C
            </div>
            <div>
              <h2 className="font-bold text-white leading-tight">Cuchary</h2>
              <p className="text-xs text-slate-400">Negocio Virtual</p>
            </div>
          </div>
          <nav className="grid grid-cols-3 md:grid-cols-1 gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                    active
                      ? 'bg-amber-500/15 text-amber-400'
                      : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
        <button
          onClick={handleLogout}
          className="mt-4 flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm text-rose-400 hover:bg-rose-500/10 transition"
        >
          <LogOut className="w-4 h-4" />
          Cerrar sesión
        </button>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 md:p-8 overflow-y-auto">
        {/* TAB: DASHBOARD */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            <h1 className="text-2xl font-bold">Resumen General</h1>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl">
                <div className="flex items-center justify-between text-slate-400 text-sm mb-2">
                  <span>Ventas Completadas</span>
                  <TrendingUp className="w-4 h-4 text-emerald-400" />
                </div>
                <p className="text-2xl font-bold text-white">${metrics.totalSales.toFixed(2)}</p>
                <p className="text-xs text-slate-400 mt-1">{metrics.completedCount} órdenes · {metrics.canceledCount} canceladas</p>
              </div>
              <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl">
                <div className="flex items-center justify-between text-slate-400 text-sm mb-2">
                  <span>Gastos Totales</span>
                  <TrendingDown className="w-4 h-4 text-rose-400" />
                </div>
                <p className="text-2xl font-bold text-white">${metrics.totalExpenses.toFixed(2)}</p>
                <p className="text-xs text-slate-400 mt-1">{expenses.length} registros</p>
              </div>
              <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl">
                <div className="flex items-center justify-between text-slate-400 text-sm mb-2">
                  <span>Ganancia Neta</span>
                  <DollarSign className="w-4 h-4 text-amber-400" />
                </div>
                <p className={`text-2xl font-bold ${metrics.profit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  ${metrics.profit.toFixed(2)}
                </p>
                <p className="text-xs text-slate-400 mt-1">Ventas menos gastos</p>
              </div>
              <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl">
                <div className="flex items-center justify-between text-slate-400 text-sm mb-2">
                  <span>Artículos Dañados</span>
                  <AlertTriangle className="w-4 h-4 text-orange-400" />
                </div>
                <p className="text-2xl font-bold text-white">{metrics.totalDamaged}</p>
                <p className="text-xs text-slate-400 mt-1">{metrics.lowStock.length} insumos en stock bajo</p>
              </div>
            </div>

            {metrics.lowStock.length > 0 && (
              <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-4">
                <h3 className="text-amber-400 font-semibold flex items-center gap-2 mb-2">
                  <AlertTriangle className="w-4 h-4" /> Alerta de Stock Bajo
                </h3>
                <div className="flex flex-wrap gap-2">
                  {metrics.lowStock.map((i) => (
                    <span key={i.id} className="bg-slate-900 text-amber-300 text-xs px-3 py-1.5 rounded-full border border-amber-500/20">
                      {i.name}: quedan <b>{i.stock}</b>
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl">
              <h3 className="font-semibold mb-4">Balance: Ventas vs Gastos</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="name" stroke="#94a3b8" />
                    <YAxis stroke="#94a3b8" />
                    <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#fff' }} />
                    <Bar dataKey="monto" fill="#f59e0b" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}

        {/* TAB: ORDERS */}
        {activeTab === 'orders' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h1 className="text-2xl font-bold">Órdenes / Ventas</h1>
              <button
                onClick={() => {
                  setOrderForm({ id: null, customer: '', productId: '', qty: 1, total: 0, status: 'Completada', note: '' });
                  setShowOrderModal(true);
                }}
                className="flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold px-4 py-2 rounded-xl text-sm"
              >
                <Plus className="w-4 h-4" /> Nueva Orden
              </button>
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-800/50 text-slate-400">
                  <tr>
                    <th className="p-3">Fecha</th>
                    <th className="p-3">Cliente</th>
                    <th className="p-3">Producto / Nota</th>
                    <th className="p-3">Cant.</th>
                    <th className="p-3">Total</th>
                    <th className="p-3">Estado</th>
                    <th className="p-3 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {orders.length === 0 && (
                    <tr><td colSpan="7" className="p-6 text-center text-slate-500">No hay órdenes registradas.</td></tr>
                  )}
                  {orders.map((o) => (
                    <tr key={o.id} className="hover:bg-slate-800/30">
                      <td className="p-3 text-slate-400">{o.date}</td>
                      <td className="p-3 font-medium">{o.customer}</td>
                      <td className="p-3">{o.productName}</td>
                      <td className="p-3">{o.qty}</td>
                      <td className="p-3 font-semibold text-emerald-400">${Number(o.total).toFixed(2)}</td>
                      <td className="p-3">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                          o.status === 'Completada' ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/15 text-rose-400'
                        }`}>
                          {o.status}
                        </span>
                      </td>
                      <td className="p-3 flex justify-end gap-1">
                        <button onClick={() => toggleCancelOrder(o)} title={o.status === 'Completada' ? 'Cancelar orden' : 'Reactivar'} className="p-1.5 rounded-lg hover:bg-slate-800 text-amber-400">
                          {o.status === 'Completada' ? <XCircle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
                        </button>
                        <button
                          onClick={() => { setOrderForm({ ...o }); setShowOrderModal(true); }}
                          className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-300"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button onClick={() => deleteOrder(o.id)} className="p-1.5 rounded-lg hover:bg-slate-800 text-rose-400">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB: INVENTORY */}
        {activeTab === 'inventory' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h1 className="text-2xl font-bold">Inventario (Insumos)</h1>
              <button
                onClick={() => {
                  setInvForm({ id: null, name: '', stock: 0, damaged: 0, sold: 0, minStock: 5, unitCost: 0 });
                  setShowInvModal(true);
                }}
                className="flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold px-4 py-2 rounded-xl text-sm"
              >
                <Plus className="w-4 h-4" /> Agregar Artículo
              </button>
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-800/50 text-slate-400">
                  <tr>
                    <th className="p-3">Artículo</th>
                    <th className="p-3">Stock actual</th>
                    <th className="p-3">Vendidos / Usados</th>
                    <th className="p-3">Dañados</th>
                    <th className="p-3">Costo c/u</th>
                    <th className="p-3 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {inventory.length === 0 && (
                    <tr><td colSpan="6" className="p-6 text-center text-slate-500">Agrega vasos, tapas, café u otros insumos.</td></tr>
                  )}
                  {inventory.map((i) => (
                    <tr key={i.id} className="hover:bg-slate-800/30">
                      <td className="p-3 font-medium">{i.name}</td>
                      <td className={`p-3 font-bold ${i.stock <= i.minStock ? 'text-amber-400' : 'text-emerald-400'}`}>{i.stock}</td>
                      <td className="p-3 text-slate-300">{i.sold || 0}</td>
                      <td className="p-3 text-rose-400">{i.damaged || 0}</td>
                      <td className="p-3">${Number(i.unitCost || 0).toFixed(2)}</td>
                      <td className="p-3 flex justify-end gap-1">
                        <button
                          onClick={() => setDamageModal({ open: true, item: i, qty: 1 })}
                          title="Reportar dañado / merma"
                          className="p-1.5 rounded-lg hover:bg-slate-800 text-orange-400"
                        >
                          <MinusCircle className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => { setInvForm({ ...i }); setShowInvModal(true); }}
                          className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-300"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button onClick={() => deleteInventory(i.id)} className="p-1.5 rounded-lg hover:bg-slate-800 text-rose-400">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB: PRODUCTS */}
        {activeTab === 'products' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h1 className="text-2xl font-bold">Productos y Recetas</h1>
              <button
                onClick={() => {
                  setProdForm({ id: null, name: '', price: 0, recipe: [] });
                  setShowProdModal(true);
                }}
                className="flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold px-4 py-2 rounded-xl text-sm"
              >
                <Plus className="w-4 h-4" /> Nuevo Producto
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {products.length === 0 && (
                <p className="text-slate-500 col-span-full text-center py-8">Crea tus productos (ej: Café 12 oz) y asígnale los insumos que descuenta.</p>
              )}
              {products.map((p) => (
                <div key={p.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between">
                  <div>
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="font-bold text-lg">{p.name}</h3>
                      <span className="text-emerald-400 font-bold">${Number(p.price).toFixed(2)}</span>
                    </div>
                    <p className="text-xs text-slate-400 mb-2">Descuenta del inventario:</p>
                    <ul className="space-y-1 text-sm text-slate-300 mb-4">
                      {p.recipe?.length ? p.recipe.map((r, idx) => (
                        <li key={idx}>• {r.qty} × {r.name}</li>
                      )) : <li className="text-slate-500">Sin insumos asignados</li>}
                    </ul>
                  </div>
                  <div className="flex justify-end gap-2 border-t border-slate-800 pt-3">
                    <button
                      onClick={() => { setProdForm({ ...p, recipe: p.recipe || [] }); setShowProdModal(true); }}
                      className="text-xs flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Editar
                    </button>
                    <button
                      onClick={() => deleteProduct(p.id)}
                      className="text-xs flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-500/15 text-rose-400 hover:bg-rose-500/25"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Eliminar
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB: EXPENSES */}
        {activeTab === 'expenses' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h1 className="text-2xl font-bold">Gastos</h1>
              <button
                onClick={() => {
                  setExpForm({ id: null, description: '', category: 'Insumos', amount: 0, date: new Date().toISOString().slice(0, 10) });
                  setShowExpModal(true);
                }}
                className="flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold px-4 py-2 rounded-xl text-sm"
              >
                <Plus className="w-4 h-4" /> Registrar Gasto
              </button>
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-800/50 text-slate-400">
                  <tr>
                    <th className="p-3">Fecha</th>
                    <th className="p-3">Descripción</th>
                    <th className="p-3">Categoría</th>
                    <th className="p-3">Monto</th>
                    <th className="p-3 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {expenses.length === 0 && (
                    <tr><td colSpan="5" className="p-6 text-center text-slate-500">No hay gastos registrados.</td></tr>
                  )}
                  {expenses.map((ex) => (
                    <tr key={ex.id} className="hover:bg-slate-800/30">
                      <td className="p-3 text-slate-400">{ex.date}</td>
                      <td className="p-3 font-medium">{ex.description}</td>
                      <td className="p-3">{ex.category}</td>
                      <td className="p-3 font-semibold text-rose-400">-${Number(ex.amount).toFixed(2)}</td>
                      <td className="p-3 flex justify-end gap-1">
                        <button
                          onClick={() => { setExpForm({ ...ex }); setShowExpModal(true); }}
                          className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-300"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button onClick={() => deleteExpense(ex.id)} className="p-1.5 rounded-lg hover:bg-slate-800 text-rose-400">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB: SETTINGS (PASSWORD) */}
        {activeTab === 'settings' && (
          <div className="max-w-md space-y-4">
            <h1 className="text-2xl font-bold">Cambiar Contraseña</h1>
            <form onSubmit={handleChangePassword} className="bg-slate-900 border border-slate-800 p-6 rounded-2xl space-y-4">
              <div>
                <label className="block text-sm text-slate-400 mb-1">Nueva contraseña</label>
                <input
                  type="password"
                  value={newPass}
                  onChange={(e) => setNewPass(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white"
                  placeholder="Mínimo 4 caracteres"
                />
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-1">Confirmar nueva contraseña</label>
                <input
                  type="password"
                  value={confirmPass}
                  onChange={(e) => setConfirmPass(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white"
                  placeholder="Repite la contraseña"
                />
              </div>
              {passMessage && <p className="text-sm text-amber-400">{passMessage}</p>}
              <button type="submit" className="w-full bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold py-2.5 rounded-xl">
                Guardar nueva contraseña
              </button>
            </form>
          </div>
        )}
      </main>

      {/* MODAL: INVENTORY */}
      {showInvModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
          <form onSubmit={saveInventory} className="bg-slate-900 border border-slate-800 p-6 rounded-2xl w-full max-w-md space-y-3">
            <h2 className="text-lg font-bold">{invForm.id ? 'Editar Artículo' : 'Nuevo Artículo'}</h2>
            <input required placeholder="Nombre (ej: Vaso 12 oz)" value={invForm.name} onChange={(e) => setInvForm({ ...invForm, name: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2" />
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-slate-400">Stock actual</label>
                <input type="number" value={invForm.stock} onChange={(e) => setInvForm({ ...invForm, stock: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2" />
              </div>
              <div>
                <label className="text-xs text-slate-400">Stock mínimo</label>
                <input type="number" value={invForm.minStock} onChange={(e) => setInvForm({ ...invForm, minStock: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2" />
              </div>
              <div>
                <label className="text-xs text-slate-400">Costo unitario ($)</label>
                <input type="number" step="0.01" value={invForm.unitCost} onChange={(e) => setInvForm({ ...invForm, unitCost: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2" />
              </div>
              <div>
                <label className="text-xs text-slate-400">Dañados</label>
                <input type="number" value={invForm.damaged} onChange={(e) => setInvForm({ ...invForm, damaged: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowInvModal(false)} className="px-4 py-2 rounded-xl bg-slate-800">Cancelar</button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 font-semibold">Guardar</button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: DAMAGE */}
      {damageModal.open && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
          <form onSubmit={registerDamage} className="bg-slate-900 border border-slate-800 p-6 rounded-2xl w-full max-w-sm space-y-3">
            <h2 className="text-lg font-bold">Reportar Dañados / Merma</h2>
            <p className="text-sm text-slate-400">Artículo: <b className="text-white">{damageModal.item?.name}</b></p>
            <input type="number" min="1" value={damageModal.qty} onChange={(e) => setDamageModal({ ...damageModal, qty: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2" />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setDamageModal({ open: false, item: null, qty: 1 })} className="px-4 py-2 rounded-xl bg-slate-800">Cancelar</button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-orange-500 text-slate-950 font-semibold">Descontar</button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: PRODUCT */}
      {showProdModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
          <form onSubmit={saveProduct} className="bg-slate-900 border border-slate-800 p-6 rounded-2xl w-full max-w-md space-y-3">
            <h2 className="text-lg font-bold">{prodForm.id ? 'Editar Producto' : 'Nuevo Producto'}</h2>
            <input required placeholder="Nombre (ej: Café en vaso 12 oz)" value={prodForm.name} onChange={(e) => setProdForm({ ...prodForm, name: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2" />
            <input required type="number" step="0.01" placeholder="Precio de venta ($)" value={prodForm.price} onChange={(e) => setProdForm({ ...prodForm, price: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2" />
            <div className="border-t border-slate-800 pt-3 space-y-2">
              <p className="text-xs text-slate-400">Insumos que descuenta al venderse:</p>
              <div className="flex gap-2">
                <select value={recipePick.itemId} onChange={(e) => setRecipePick({ ...recipePick, itemId: e.target.value })} className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-2 py-2 text-sm">
                  <option value="">Elegir insumo...</option>
                  {inventory.map((i) => (
                    <option key={i.id} value={i.id}>{i.name} (stock: {i.stock})</option>
                  ))}
                </select>
                <input type="number" min="1" value={recipePick.qty} onChange={(e) => setRecipePick({ ...recipePick, qty: e.target.value })} className="w-16 bg-slate-950 border border-slate-800 rounded-xl px-2 py-2 text-sm" />
                <button type="button" onClick={addRecipeItem} className="px-3 bg-slate-800 hover:bg-slate-700 rounded-xl text-sm">+</button>
              </div>
              <div className="space-y-1">
                {prodForm.recipe.map((r) => (
                  <div key={r.itemId} className="flex justify-between items-center bg-slate-950 px-3 py-1.5 rounded-lg text-sm">
                    <span>{r.qty} × {r.name}</span>
                    <button type="button" onClick={() => removeRecipeItem(r.itemId)} className="text-rose-400 text-xs">Quitar</button>
                  </div>
                ))}
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowProdModal(false)} className="px-4 py-2 rounded-xl bg-slate-800">Cancelar</button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 font-semibold">Guardar</button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: ORDER */}
      {showOrderModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
          <form onSubmit={saveOrder} className="bg-slate-900 border border-slate-800 p-6 rounded-2xl w-full max-w-md space-y-3">
            <h2 className="text-lg font-bold">{orderForm.id ? 'Editar Orden' : 'Registrar Nueva Orden'}</h2>
            <input placeholder="Cliente (opcional)" value={orderForm.customer} onChange={(e) => setOrderForm({ ...orderForm, customer: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2" />
            <div>
              <label className="text-xs text-slate-400">Producto (descuenta inventario automático)</label>
              <select value={orderForm.productId} onChange={(e) => handleSelectOrderProduct(e.target.value)} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2">
                <option value="">-- Venta manual sin receta --</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>{p.name} (${p.price})</option>
                ))}
              </select>
            </div>
            {!orderForm.productId && (
              <input placeholder="Descripción de la venta manual" value={orderForm.note} onChange={(e) => setOrderForm({ ...orderForm, note: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2" />
            )}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-slate-400">Cantidad</label>
                <input type="number" min="1" value={orderForm.qty} onChange={(e) => handleOrderQtyChange(e.target.value)} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2" />
              </div>
              <div>
                <label className="text-xs text-slate-400">Total ($)</label>
                <input type="number" step="0.01" value={orderForm.total} onChange={(e) => setOrderForm({ ...orderForm, total: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowOrderModal(false)} className="px-4 py-2 rounded-xl bg-slate-800">Cancelar</button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 font-semibold">Guardar Orden</button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: EXPENSE */}
      {showExpModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
          <form onSubmit={saveExpense} className="bg-slate-900 border border-slate-800 p-6 rounded-2xl w-full max-w-md space-y-3">
            <h2 className="text-lg font-bold">{expForm.id ? 'Editar Gasto' : 'Registrar Gasto'}</h2>
            <input required placeholder="Descripción (ej: Compra de vasos)" value={expForm.description} onChange={(e) => setExpForm({ ...expForm, description: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2" />
            <div className="grid grid-cols-2 gap-3">
              <select value={expForm.category} onChange={(e) => setExpForm({ ...expForm, category: e.target.value })} className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2">
                <option>Insumos</option>
                <option>Envíos</option>
                <option>Publicidad</option>
                <option>Servicios</option>
                <option>Otro</option>
              </select>
              <input required type="number" step="0.01" placeholder="Monto ($)" value={expForm.amount} onChange={(e) => setExpForm({ ...expForm, amount: e.target.value })} className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2" />
            </div>
            <input type="date" value={expForm.date} onChange={(e) => setExpForm({ ...expForm, date: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2" />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowExpModal(false)} className="px-4 py-2 rounded-xl bg-slate-800">Cancelar</button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 font-semibold">Guardar</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
