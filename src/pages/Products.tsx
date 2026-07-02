import React, { useEffect, useState } from 'react';
import { Plus, Edit2, Trash2, Package } from 'lucide-react';
import { productsAPI, categoriesAPI, suppliersAPI } from '../lib/api';
import Table from '../components/Table';
import Button from '../components/Button';
import Modal from '../components/Modal';
import Input from '../components/Input';
import Select from '../components/Select';
import Card from '../components/Card';

interface Product {
  _id: string;
  name: string;
  sku: string;
  category: { _id: string; name: string } | null;
  supplier: { _id: string; name: string } | null;
  price: number;
  quantity: number;
  lowStockThreshold: number;
  description?: string;
  createdAt: string;
}

interface Category {
  _id: string;
  name: string;
}

interface Supplier {
  _id: string;
  name: string;
}

export default function Products() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    sku: '',
    category: '',
    supplier: '',
    price: '',
    quantity: '',
    lowStockThreshold: '10',
    description: '',
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [productsData, categoriesData, suppliersData] = await Promise.all([
        productsAPI.getAll(),
        categoriesAPI.getAll(),
        suppliersAPI.getAll(),
      ]);
      setProducts(productsData);
      setCategories(categoriesData);
      setSuppliers(suppliersData);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const openModal = (product?: Product) => {
    if (product) {
      setEditingProduct(product);
      setFormData({
        name: product.name,
        sku: product.sku,
        category: product.category?._id || '',
        supplier: product.supplier?._id || '',
        price: product.price.toString(),
        quantity: product.quantity.toString(),
        lowStockThreshold: product.lowStockThreshold.toString(),
        description: product.description || '',
      });
    } else {
      setEditingProduct(null);
      setFormData({
        name: '',
        sku: '',
        category: '',
        supplier: '',
        price: '',
        quantity: '0',
        lowStockThreshold: '10',
        description: '',
      });
    }
    setFormErrors({});
    setIsModalOpen(true);
  };

  const validateForm = () => {
    const errors: Record<string, string> = {};
    if (!formData.name.trim()) errors.name = 'Product name is required';
    if (!formData.sku.trim()) errors.sku = 'SKU is required';
    if (!formData.price || parseFloat(formData.price) < 0) errors.price = 'Valid price is required';
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setSubmitting(true);
    try {
      const productData = {
        name: formData.name.trim(),
        sku: formData.sku.trim(),
        category: formData.category || null,
        supplier: formData.supplier || null,
        price: parseFloat(formData.price),
        quantity: parseInt(formData.quantity) || 0,
        lowStockThreshold: parseInt(formData.lowStockThreshold) || 10,
        description: formData.description.trim() || '',
      };

      if (editingProduct) {
        await productsAPI.update(editingProduct._id, productData);
      } else {
        await productsAPI.create(productData);
      }

      setIsModalOpen(false);
      fetchData();
    } catch (error: any) {
      console.error('Error saving product:', error);
      setFormErrors({ submit: error.message || 'Failed to save product' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (product: Product) => {
    if (!window.confirm(`Are you sure you want to delete "${product.name}"?`)) return;

    try {
      await productsAPI.delete(product._id);
      fetchData();
    } catch (error) {
      console.error('Error deleting product:', error);
    }
  };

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
      key: 'supplier.name',
      header: 'Supplier',
      render: (item: Product) => (
        <span className="text-slate-600">{item.supplier?.name || '-'}</span>
      ),
    },
    {
      key: 'price',
      header: 'Price',
      render: (item: Product) => (
        <span className="font-semibold text-slate-800">
          ${item.price.toLocaleString(undefined, { minimumFractionDigits: 2 })}
        </span>
      ),
    },
    {
      key: 'quantity',
      header: 'Stock',
      render: (item: Product) => {
        const isLow = item.quantity <= item.lowStockThreshold;
        return (
          <span className={`status-badge ${isLow ? 'status-danger' : 'status-success'}`}>
            {item.quantity} units
            {isLow && ' (Low)'}
          </span>
        );
      },
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (item: Product) => (
        <div className="flex items-center gap-2">
          <button
            onClick={(e) => {
              e.stopPropagation();
              openModal(item);
            }}
            className="p-2 rounded-lg hover:bg-sky-50 text-sky-600 transition-colors"
          >
            <Edit2 className="w-4 h-4" />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleDelete(item);
            }}
            className="p-2 rounded-lg hover:bg-red-50 text-red-600 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">Products</h1>
          <p className="text-slate-500 mt-1">Manage your product inventory</p>
        </div>
        <Button icon={<Plus className="w-4 h-4" />} onClick={() => openModal()}>
          Add Product
        </Button>
      </div>

      {products.length > 0 || loading ? (
        <Table
          data={products}
          columns={columns}
          loading={loading}
          searchPlaceholder="Search products..."
        />
      ) : (
        <Card className="p-12">
          <div className="text-center">
            <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-sky-100 to-blue-100 flex items-center justify-center mx-auto mb-4">
              <Package className="w-10 h-10 text-sky-600" />
            </div>
            <h3 className="text-lg font-semibold text-slate-800 mb-2">No products yet</h3>
            <p className="text-slate-500 mb-6">Get started by adding your first product</p>
            <Button icon={<Plus className="w-4 h-4" />} onClick={() => openModal()}>
              Add Product
            </Button>
          </div>
        </Card>
      )}

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
         title={editingProduct ? 'Edit Product' : 'Add New Product'}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <Input
              label="Product Name"
              placeholder="Enter product name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              error={formErrors.name}
              required
            />
            <Input
              label="SKU"
              placeholder="e.g., PRD-001"
              value={formData.sku}
              onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
              error={formErrors.sku}
              required
            />
            <Select
              label="Category"
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              options={categories.map((c) => ({ value: c._id, label: c.name }))}
              placeholder="Select category"
            />
            <Select
              label="Supplier"
              value={formData.supplier}
              onChange={(e) => setFormData({ ...formData, supplier: e.target.value })}
              options={suppliers.map((s) => ({ value: s._id, label: s.name }))}
              placeholder="Select supplier"
            />
            <Input
              label="Price"
              type="number"
              step="0.01"
              min="0"
              placeholder="0.00"
              value={formData.price}
              onChange={(e) => setFormData({ ...formData, price: e.target.value })}
              error={formErrors.price}
              required
            />
            <Input
              label="Quantity"
              type="number"
              min="0"
              placeholder="0"
              value={formData.quantity}
              onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
            />
            <Input
              label="Low Stock Threshold"
              type="number"
              min="0"
              placeholder="10"
              value={formData.lowStockThreshold}
              onChange={(e) => setFormData({ ...formData, lowStockThreshold: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Description</label>
            <textarea
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-sky-500 focus:ring-sky-500/20 bg-white text-slate-900 transition-all duration-200 input-focus resize-none"
              rows={3}
              placeholder="Product description (optional)"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            />
          </div>
          {formErrors.submit && (
            <p className="text-sm text-red-500">{formErrors.submit}</p>
          )}
          <div className="flex justify-end gap-3 pt-4">
            <Button variant="secondary" type="button" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={submitting}>
              {editingProduct ? 'Save Changes' : 'Add Product'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
