import React, { useEffect, useState } from 'react';
import { Warehouse, Package, AlertTriangle, TrendingUp, TrendingDown, Eye } from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { productsAPI, transactionsAPI } from '../lib/api';
import Table from '../components/Table';
import Card from '../components/Card';
import Modal from '../components/Modal';

interface Product {
  _id: string;
  name: string;
  sku: string;
  category: { _id: string; name: string } | null;
  price: number;
  quantity: number;
  lowStockThreshold: number;
  description?: string;
}

export default function Inventory() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'low' | 'out'>('all');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [history, setHistory] = useState<any[]>([]);

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const data = await productsAPI.getAll();
      setProducts(data);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchProductHistory = async (productId: string) => {
    try {
      const data = await transactionsAPI.getByProduct(productId);
      setHistory(data);
    } catch (error) {
      console.error('Error fetching history:', error);
    }
  };

  const filteredProducts = products.filter((p) => {
    if (filter === 'low') return p.quantity <= p.lowStockThreshold && p.quantity > 0;
    if (filter === 'out') return p.quantity === 0;
    return true;
  });

  const stats = {
    total: products.length,
    lowStock: products.filter((p) => p.quantity <= p.lowStockThreshold && p.quantity > 0).length,
    outOfStock: products.filter((p) => p.quantity === 0).length,
    totalValue: products.reduce((sum, p) => sum + p.price * p.quantity, 0),
  };

  const stockDistribution = [
    { name: 'In Stock', value: products.filter((p) => p.quantity > p.lowStockThreshold).length, color: '#10b981' },
    { name: 'Low Stock', value: stats.lowStock, color: '#f59e0b' },
    { name: 'Out of Stock', value: stats.outOfStock, color: '#ef4444' },
  ];

  const categoryData = products.reduce((acc: any[], p) => {
    const catName = p.category?.name || 'Uncategorized';
    const existing = acc.find(c => c.name === catName);
    if (existing) {
      existing.stock += p.quantity;
    } else {
      acc.push({ name: catName, stock: p.quantity });
    }
    return acc;
  }, []);

  const columns = [
    {
      key: 'name',
      header: 'Product',
      render: (item: Product) => (
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-100 to-blue-100 flex items-center justify-center">
            <Package className="w-5 h-5 text-sky-600" />
          </div>
          <div>
            <p className="font-medium text-slate-800">{item.name}</p>
            <p className="text-xs text-slate-400">SKU: {item.sku}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'category.name',
      header: 'Category',
      render: (item: Product) => (
        <span className="px-3 py-1 rounded-lg bg-slate-100 text-slate-600 text-sm">
          {item.category?.name || 'Uncategorized'}
        </span>
      ),
    },
    {
      key: 'quantity',
      header: 'Stock Level',
      render: (item: Product) => {
        const level = item.quantity === 0 ? 'out' : item.quantity <= item.lowStockThreshold ? 'low' : 'good';
        return (
          <div className="flex items-center gap-3">
            <div className="flex-1">
              <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    level === 'out' ? 'bg-red-500' : level === 'low' ? 'bg-amber-500' : 'bg-emerald-500'
                  }`}
                  style={{ width: level === 'out' ? '0%' : `${Math.min(100, (item.quantity / (item.lowStockThreshold * 3)) * 100)}%` }}
                />
              </div>
            </div>
            <span className={`px-3 py-1 rounded-lg font-medium ${
              level === 'out' ? 'bg-red-100 text-red-600' : level === 'low' ? 'bg-amber-100 text-amber-600' : 'bg-emerald-100 text-emerald-600'
            }`}>
              {item.quantity}
            </span>
          </div>
        );
      },
    },
    {
      key: 'lowStockThreshold',
      header: 'Threshold',
      render: (item: Product) => (
        <span className="text-slate-600">{item.lowStockThreshold}</span>
      ),
    },
    {
      key: 'value',
      header: 'Value',
      render: (item: Product) => (
        <span className="font-semibold text-slate-800">
          ${(item.price * item.quantity).toLocaleString(undefined, { minimumFractionDigits: 2 })}
        </span>
      ),
    },
    {
      key: 'actions',
      header: '',
      render: (item: Product) => (
        <button
          onClick={(e) => {
            e.stopPropagation();
            setSelectedProduct(item);
            fetchProductHistory(item._id);
          }}
          className="p-2 rounded-lg hover:bg-sky-50 text-sky-600 transition-colors"
        >
          <Eye className="w-4 h-4" />
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold text-slate-800">Inventory Tracking</h1>
        <p className="text-slate-500 mt-1">Monitor your stock levels in real-time</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card
          className={`p-5 cursor-pointer transition-all ${filter === 'all' ? 'ring-2 ring-sky-500' : ''}`}
          onClick={() => setFilter('all')}
        >
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-sky-400 to-blue-600 flex items-center justify-center">
              <Warehouse className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-800">{stats.total}</p>
              <p className="text-sm text-slate-500">Total Products</p>
            </div>
          </div>
        </Card>

        <Card
          className={`p-5 cursor-pointer transition-all ${filter === 'low' ? 'ring-2 ring-amber-500' : ''}`}
          onClick={() => setFilter('low')}
        >
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-400 to-orange-600 flex items-center justify-center">
              <AlertTriangle className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-2xl font-bold text-amber-600">{stats.lowStock}</p>
              <p className="text-sm text-slate-500">Low Stock</p>
            </div>
          </div>
        </Card>

        <Card
          className={`p-5 cursor-pointer transition-all ${filter === 'out' ? 'ring-2 ring-red-500' : ''}`}
          onClick={() => setFilter('out')}
        >
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-red-400 to-rose-600 flex items-center justify-center">
              <Package className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-2xl font-bold text-red-600">{stats.outOfStock}</p>
              <p className="text-sm text-slate-500">Out of Stock</p>
            </div>
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-400 to-green-600 flex items-center justify-center">
              <TrendingUp className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-xl font-bold text-slate-800">
                ${stats.totalValue.toLocaleString(undefined, { maximumFractionDigits: 0 })}
              </p>
              <p className="text-sm text-slate-500">Total Value</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="p-6 lg:col-span-2">
          <h3 className="font-semibold text-slate-700 mb-6">Stock Distribution by Category</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" stroke="#94a3b8" fontSize={12} />
                <YAxis dataKey="name" type="category" stroke="#94a3b8" fontSize={12} width={100} />
                <Tooltip
                  contentStyle={{
                    background: 'white',
                    border: 'none',
                    borderRadius: '12px',
                    boxShadow: '0 10px 40px rgba(0,0,0,0.1)',
                  }}
                />
                <Bar dataKey="stock" radius={[0, 8, 8, 0]}>
                  {categoryData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={['#0ea5e9', '#10b981', '#f59e0b', '#ef4444', '#6366f1'][index % 5]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-6">
          <h3 className="font-semibold text-slate-700 mb-6">Stock Status</h3>
          <div className="space-y-4">
            {stockDistribution.map((item) => (
              <div key={item.name} className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ background: `${item.color}20` }}>
                  <span className="text-xl font-bold" style={{ color: item.color }}>
                    {item.value}
                  </span>
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-medium text-slate-700">{item.name}</span>
                    <span className="text-xs text-slate-400">
                      {stats.total > 0 ? Math.round((item.value / stats.total) * 100) : 0}%
                    </span>
                  </div>
                  <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${stats.total > 0 ? (item.value / stats.total) * 100 : 0}%`,
                        background: item.color,
                      }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Table */}
      <Table
        data={filteredProducts}
        columns={columns}
        loading={loading}
        searchPlaceholder="Search inventory..."
        emptyMessage={filter === 'low' ? 'No low stock products' : filter === 'out' ? 'No out of stock products' : 'No products in inventory'}
      />

      {/* Product Detail Modal */}
      <Modal
        isOpen={!!selectedProduct}
        onClose={() => setSelectedProduct(null)}
        title={selectedProduct?.name || 'Product Details'}
        size="lg"
      >
        {selectedProduct && (
          <div className="space-y-6">
            <div className="flex items-center gap-4 p-4 rounded-xl bg-slate-50">
              <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-sky-100 to-blue-100 flex items-center justify-center">
                <Package className="w-8 h-8 text-sky-600" />
              </div>
              <div>
                <h3 className="text-xl font-semibold text-slate-800">{selectedProduct.name}</h3>
                <p className="text-slate-500">SKU: {selectedProduct.sku}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="p-4 rounded-xl bg-sky-50">
                <p className="text-sm text-slate-500">Current Stock</p>
                <p className="text-2xl font-bold text-sky-600">{selectedProduct.quantity}</p>
              </div>
              <div className="p-4 rounded-xl bg-amber-50">
                <p className="text-sm text-slate-500">Threshold</p>
                <p className="text-2xl font-bold text-amber-600">{selectedProduct.lowStockThreshold}</p>
              </div>
              <div className="p-4 rounded-xl bg-emerald-50">
                <p className="text-sm text-slate-500">Unit Price</p>
                <p className="text-2xl font-bold text-emerald-600">${selectedProduct.price}</p>
              </div>
              <div className="p-4 rounded-xl bg-indigo-50">
                <p className="text-sm text-slate-500">Total Value</p>
                <p className="text-2xl font-bold text-indigo-600">
                  ${(selectedProduct.price * selectedProduct.quantity).toFixed(2)}
                </p>
              </div>
            </div>

            <div>
              <h4 className="font-semibold text-slate-700 mb-3">Transaction History</h4>
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {history.length > 0 ? (
                  history.map((t) => (
                    <div key={t._id} className="flex items-center justify-between p-3 rounded-lg bg-slate-50">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                            t.type === 'in' ? 'bg-emerald-100 text-emerald-600' : 'bg-red-100 text-red-600'
                          }`}
                        >
                          {t.type === 'in' ? <TrendingDown className="w-4 h-4" /> : <TrendingUp className="w-4 h-4" />}
                        </div>
                        <div>
                          <p className="font-medium text-slate-700">
                            {t.type === 'in' ? '+' : '-'}{t.quantity} units
                          </p>
                          <p className="text-xs text-slate-400">{t.reason || t.reference || 'No reason'}</p>
                        </div>
                      </div>
                      <p className="text-xs text-slate-400">
                        {new Date(t.createdAt).toLocaleString()}
                      </p>
                    </div>
                  ))
                ) : (
                  <p className="text-center text-slate-400 py-4">No transaction history</p>
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
