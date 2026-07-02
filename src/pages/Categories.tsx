import React, { useEffect, useState } from "react";
import { Plus, Edit2, Trash2, FolderTree, Package } from "lucide-react";
import { categoriesAPI } from "../lib/api";
import Card from "../components/Card";
import Button from "../components/Button";
import Modal from "../components/Modal";
import Input from "../components/Input";

interface Category {
  _id: string;
  name: string;
  description?: string;
  productCount?: number;
  createdAt: string;
}

export default function Categories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [formData, setFormData] = useState({ name: "", description: "" });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    setLoading(true);
    try {
      const data = await categoriesAPI.getAll();
      setCategories(data);
    } catch (error) {
      console.error("Error fetching categories:", error);
    } finally {
      setLoading(false);
    }
  };

  const openModal = (category?: Category) => {
    if (category) {
      setEditingCategory(category);
      setFormData({
        name: category.name,
        description: category.description || "",
      });
    } else {
      setEditingCategory(null);
      setFormData({ name: "", description: "" });
    }
    setFormErrors({});
    setIsModalOpen(true);
  };

  const validateForm = () => {
    const errors: Record<string, string> = {};
    if (!formData.name.trim()) errors.name = "Category name is required";
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setSubmitting(true);
    try {
      const categoryData = {
        name: formData.name.trim(),
        description: formData.description.trim() || "",
      };

      if (editingCategory) {
        await categoriesAPI.update(editingCategory._id, categoryData);
      } else {
        await categoriesAPI.create(categoryData);
        console.log("CATEGORY CREATED");
      }

      setIsModalOpen(false);
      window.location.reload();
    } catch (error: any) {
      console.log("FULL ERROR", error);

      if (error instanceof Error) {
        console.log("MESSAGE:", error.message);
      }

      console.log("STACK:", error.stack);

      setFormErrors({
        submit: error.message || "Failed to save category",
      });
    }
  };

  const handleDelete = async (category: Category) => {
    if (!window.confirm(`Are you sure you want to delete "${category.name}"?`))
      return;

    try {
      await categoriesAPI.delete(category._id);
      fetchCategories();
    } catch (error) {
      console.error("Error deleting category:", error);
    }
  };

  const colors = [
    "from-sky-400 to-blue-500",
    "from-emerald-400 to-green-500",
    "from-amber-400 to-orange-500",
    "from-rose-400 to-red-500",
    "from-indigo-400 to-violet-500",
    "from-cyan-400 to-teal-500",
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-12 h-12 border-4 border-sky-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">Categories</h1>
          <p className="text-slate-500 mt-1">
            Organize your products by category
          </p>
        </div>
        <Button icon={<Plus className="w-4 h-4" />} onClick={() => openModal()}>
          Add Category
        </Button>
      </div>

      {categories.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {categories.map((category, index) => (
            <Card
              key={category._id}
              hover
              className="p-6 group animate-slide-up"
              style={{ animationDelay: `${index * 50}ms` }}
            >
              <div className="flex items-start justify-between mb-4">
                <div
                  className={`w-12 h-12 rounded-xl bg-gradient-to-br ${colors[index % colors.length]} flex items-center justify-center shadow-lg`}
                >
                  <FolderTree className="w-6 h-6 text-white" />
                </div>
                <div className="opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
                  <button
                    onClick={() => openModal(category)}
                    className="p-2 rounded-lg hover:bg-sky-50 text-sky-600 transition-colors"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(category)}
                    className="p-2 rounded-lg hover:bg-red-50 text-red-600 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <h3 className="font-semibold text-slate-800 text-lg mb-1">
                {category.name}
              </h3>
              <p className="text-sm text-slate-500 mb-4 line-clamp-2">
                {category.description || "No description"}
              </p>
              <div className="flex items-center gap-2 text-sm text-slate-600">
                <Package className="w-4 h-4" />
                <span>{category.productCount || 0} products</span>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="p-12">
          <div className="text-center">
            <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-amber-100 to-orange-100 flex items-center justify-center mx-auto mb-4">
              <FolderTree className="w-10 h-10 text-amber-600" />
            </div>
            <h3 className="text-lg font-semibold text-slate-800 mb-2">
              No categories yet
            </h3>
            <p className="text-slate-500 mb-6">
              Create categories to organize your products
            </p>
            <Button
              icon={<Plus className="w-4 h-4" />}
              onClick={() => openModal()}
            >
              Add Category
            </Button>
          </div>
        </Card>
      )}

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingCategory ? "Edit Category" : "Add New Category"}
      >
        <form onSubmit={handleSubmit} className="space-y-5">
          <Input
            label="Category Name"
            placeholder="Enter category name"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            error={formErrors.name}
            required
          />
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Description
            </label>
            <textarea
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-sky-500 focus:ring-sky-500/20 bg-white text-slate-900 transition-all duration-200 input-focus resize-none"
              rows={3}
              placeholder="Category description (optional)"
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
            />
          </div>
          {formErrors.submit && (
            <p className="text-sm text-red-500">{formErrors.submit}</p>
          )}
          <div className="flex justify-end gap-3 pt-4">
            <Button
              variant="secondary"
              type="button"
              onClick={() => setIsModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" loading={submitting}>
              {editingCategory ? "Save Changes" : "Add Category"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
