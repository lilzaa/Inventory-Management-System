import React, { useEffect, useState } from 'react';
import { ArrowUpFromLine, Package, TrendingUp, CheckCircle, AlertTriangle } from 'lucide-react';
import { productsAPI, transactionsAPI } from '../lib/api';
import Card from '../components/Card';
import Button from '../components/Button';
import Modal from '../components/Modal';
import Input from '../components/Input';
import Select from '../components/Select';

interface Product {
  _id: string;
  name: string;
  sku: string;
  quantity: number;
  lowStockThreshold: number;
}

interface Transaction {
  _id: string;
  product: { name: string; sku: string };
  quantity: number;
  reason?: string;
  reference?: string;
  createdAt: string;
}

export default function StockOut() {
  const [products, setProducts] = useState<Product[]>([]);
  const [recentExits, setRecentExits] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    product: '',
    quantity: '',
    reason: '',
    reference: '',
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [productsData, transactionsData] = await Promise.all([
        productsAPI.getAll(),
        transactionsAPI.getAll('out'),
      ]);
      setProducts(productsData);
      setRecentExits(transactionsData);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const openModal = () => {
    setFormData({ product: '', quantity: '', reason: '', reference: '' });
    setFormErrors({});
    setIsModalOpen(true);
  };

  const validateForm = () => {
    const errors: Record<string, string> = {};
    if (!formData.product) errors.product = 'Product is required';

    const selectedProduct = products.find((p) => p._id === formData.product);
    const quantity = parseInt(formData.quantity);

    if (!formData.quantity || quantity <= 0) {
      errors.quantity = 'Valid quantity is required';
    } else if (selectedProduct && quantity > selectedProduct.quantity) {
      errors.quantity = `Only ${selectedProduct.quantity} units available`;
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setSubmitting(true);
    try {
      await transactionsAPI.create({
        product: formData.product,
        type: 'out',
        quantity: parseInt(formData.quantity),
        reason: formData.reason.trim() || 'Stock out',
        reference: formData.reference.trim() || '',
      });

      const productName = products.find((p) => p._id === formData.product)?.name;
      setSuccess(`Successfully removed ${formData.quantity} units of "${productName}"`);
      setTimeout(() => setSuccess(null), 5000);

      setIsModalOpen(false);
      fetchData();
    } catch (error: any) {
      console.error('Error processing stock out:', error);
      setFormErrors({ submit: error.message || 'Failed to process stock out' });
    } finally {
      setSubmitting(false);
    }
  };

  const quickStockOut = async (productId: string) => {
    const product = products.find((p) => p._id === productId);
    if (!product || product.quantity === 0) return;

    const quantity = window.prompt(`Enter quantity to remove for "${product.name}" (Available: ${product.quantity}):`);
    if (!quantity || parseInt(quantity) <= 0) return;

    if (parseInt(quantity) > product.quantity) {
      alert(`Only ${product.quantity} units available`);
      return;
    }

    try {
      await transactionsAPI.create({
        product: productId,
        type: 'out',
        quantity: parseInt(quantity),
        reason: 'Quick stock out',
      });

      setSuccess(`Removed ${quantity} units from "${product.name}"`);
      setTimeout(() => setSuccess(null), 3000);
      fetchData();
    } catch (error) {
      console.error('Error:', error);
    }
  };

  const inStockProducts = products.filter((p) => p.quantity > 0);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">Stock Out</h1>
          <p className="text-slate-500 mt-1">Record outgoing inventory</p>
        </div>
        <Button icon={<ArrowUpFromLine className="w-4 h-4" />} onClick={openModal}>
          Record Stock Out
        </Button>
      </div>

      {success && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-3 animate-slide-up">
          <CheckCircle className="w-5 h-5 text-emerald-600" />
          <p className="text-emerald-700">{success}</p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Card className="p-6">
            <h3 className="font-semibold text-slate-700 mb-4">Quick Stock Out</h3>
            <p className="text-sm text-slate-500 mb-4">Click on a product to quickly remove stock</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-96 overflow-y-auto">
              {loading ? (
                <div className="col-span-2 flex justify-center py-8">
                  <div className="w-8 h-8 border-2 border-sky-500 border-t-transparent rounded-full animate-spin" />
                </div>
              ) : inStockProducts.length > 0 ? (
                inStockProducts.map((product) => {
                  const isLow = product.quantity <= product.lowStockThreshold;
                  return (
                    <button
                      key={product._id}
                      onClick={() => quickStockOut(product._id)}
                      className={`flex items-center gap-3 p-4 rounded-xl border transition-all text-left ${
                        isLow
                          ? 'border-amber-200 bg-amber-50 hover:border-amber-300'
                          : 'border-slate-200 hover:border-red-300 hover:bg-red-50'
                      }`}
                    >
                      <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-rose-100 to-red-100 flex items-center justify-center flex-shrink-0">
                        <Package className="w-5 h-5 text-rose-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-slate-800 truncate">{product.name}</p>
                        <p className={`text-xs ${isLow ? 'text-amber-600' : 'text-slate-400'}`}>
                          Available: {product.quantity} units
                          {isLow && ' (Low Stock)'}
                        </p>
                      </div>
                      {isLow && <AlertTriangle className="w-5 h-5 text-amber-500" />}
                    </button>
                  );
                })
              ) : (
                <p className="col-span-2 text-center text-slate-400 py-8">No products in stock</p>
              )}
            </div>
          </Card>
        </div>

        <div>
          <Card className="p-6">
            <h3 className="font-semibold text-slate-700 mb-4">Recent Stock Out</h3>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {recentExits.length > 0 ? (
                recentExits.slice(0, 10).map((exit) => (
                  <div
                    key={exit._id}
                    className="p-3 rounded-xl bg-slate-50 animate-slide-up"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <p className="font-medium text-slate-800 truncate">{exit.product?.name}</p>
                      <span className="text-red-600 font-semibold">-{exit.quantity}</span>
                    </div>
                    <p className="text-xs text-slate-400">
                      {new Date(exit.createdAt).toLocaleString()}
                    </p>
                    {exit.reason && (
                      <p className="text-xs text-slate-500 mt-1">{exit.reason}</p>
                    )}
                  </div>
                ))
              ) : (
                <p className="text-center text-slate-400 py-8">No recent exits</p>
              )}
            </div>
          </Card>
        </div>
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Record Stock Out"
      >
        <form onSubmit={handleSubmit} className="space-y-5">
          <Select
            label="Product"
            value={formData.product}
            onChange={(e) => setFormData({ ...formData, product: e.target.value })}
            options={inStockProducts.map((p) => ({
              value: p._id,
              label: `${p.name} (Available: ${p.quantity})`,
            }))}
            placeholder="Select product"
            error={formErrors.product}
          />
          <Input
            label="Quantity"
            type="number"
            min="1"
            placeholder="Enter quantity"
            value={formData.quantity}
            onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
            error={formErrors.quantity}
            required
          />
          <Input
            label="Reason (Optional)"
            placeholder="e.g., Sale, Damaged, Lost"
            value={formData.reason}
            onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
          />
          <Input
            label="Reference (Optional)"
            placeholder="e.g., SO-1234, Order #"
            value={formData.reference}
            onChange={(e) => setFormData({ ...formData, reference: e.target.value })}
          />
          {formErrors.submit && (
            <p className="text-sm text-red-500">{formErrors.submit}</p>
          )}
          <div className="flex justify-end gap-3 pt-4">
            <Button variant="secondary" type="button" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="danger" loading={submitting} icon={<TrendingUp className="w-4 h-4" />}>
              Remove Stock
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
