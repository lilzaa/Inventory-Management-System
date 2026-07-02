import express from "express";
import Product from "../models/Product.js";
import Category from "../models/Category.js";
import Supplier from "../models/Supplier.js";
import StockTransaction from "../models/StockTransaction.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();

router.get("/stats", protect, async (req, res) => {
  try {
    const userId = req.user.id;

    const totalProducts = await Product.countDocuments({ user: userId });
    const totalCategories = await Category.countDocuments({ user: userId });
    const totalSuppliers = await Supplier.countDocuments({ user: userId });

    const allProducts = await Product.find({ user: userId }).populate(
      "category",
      "name",
    );

    const lowStockProducts = allProducts
      .filter((product) => product.quantity <= product.lowStockThreshold)
      .sort((a, b) => a.quantity - b.quantity)
      .slice(0, 10);

    const products = await Product.find({ user: userId });
    const totalValue = products.reduce(
      (sum, p) => sum + p.price * p.quantity,
      0,
    );

    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const monthTransactions = await StockTransaction.find({
      user: userId,
      createdAt: { $gte: monthStart },
    });

    const stockInMonth = monthTransactions
      .filter((t) => t.type === "in")
      .reduce((sum, t) => sum + t.quantity, 0);

    const stockOutMonth = monthTransactions
      .filter((t) => t.type === "out")
      .reduce((sum, t) => sum + t.quantity, 0);

    const recentTransactions = await StockTransaction.find({ user: userId })
      .populate("product", "name sku")
      .sort({ createdAt: -1 })
      .limit(10);

    const categories = await Category.find({ user: userId });
    const categoryDistribution = await Promise.all(
      categories.map(async (cat) => {
        const count = await Product.countDocuments({
          category: cat._id,
          user: userId,
        });
        return { name: cat.name, value: count };
      }),
    );

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const recentWeekTransactions = await StockTransaction.find({
      user: userId,
      createdAt: { $gte: sevenDaysAgo },
    });

    const trendData = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dayStart = new Date(date.setHours(0, 0, 0, 0));
      const dayEnd = new Date(date.setHours(23, 59, 59, 999));

      const dayTransactions = recentWeekTransactions.filter((t) => {
        const tDate = new Date(t.createdAt);
        return tDate >= dayStart && tDate <= dayEnd;
      });

      trendData.push({
        date: dayStart.toLocaleDateString("en-US", { weekday: "short" }),
        stockIn: dayTransactions
          .filter((t) => t.type === "in")
          .reduce((sum, t) => sum + t.quantity, 0),
        stockOut: dayTransactions
          .filter((t) => t.type === "out")
          .reduce((sum, t) => sum + t.quantity, 0),
      });
    }

    res.json({
      totalProducts,
      totalCategories,
      totalSuppliers,
      lowStockCount: lowStockProducts.length,
      totalValue,
      stockInMonth,
      stockOutMonth,
      lowStockProducts,
      recentTransactions,
      categoryDistribution: categoryDistribution.filter((c) => c.value > 0),
      trendData,
    });
  } catch (error) {
    console.error("Dashboard stats error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

router.get("/reports", protect, async (req, res) => {
  try {
    const { days = 30 } = req.query;
    const userId = req.user.id;

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(days));

    const transactions = await StockTransaction.find({
      user: userId,
      createdAt: { $gte: startDate },
    })
      .populate("product", "name sku price category")
      .sort({ createdAt: 1 });

    const products = await Product.find({ user: userId }).populate(
      "category",
      "name",
    );

    const totalStockIn = transactions
      .filter((t) => t.type === "in")
      .reduce((sum, t) => sum + t.quantity, 0);
    const totalStockOut = transactions
      .filter((t) => t.type === "out")
      .reduce((sum, t) => sum + t.quantity, 0);
    const totalValue = products.reduce(
      (sum, p) => sum + p.price * p.quantity,
      0,
    );

    const trendMap = {};
    for (let i = 0; i <= parseInt(days); i++) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const key = date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      });
      trendMap[key] = { date: key, stockIn: 0, stockOut: 0 };
    }

    transactions.forEach((t) => {
      const key = new Date(t.createdAt).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      });
      if (trendMap[key]) {
        if (t.type === "in") trendMap[key].stockIn += t.quantity;
        else trendMap[key].stockOut += t.quantity;
      }
    });

    const trendData = Object.values(trendMap).reverse();

    const categoryValue = {};
    products.forEach((p) => {
      const catName = p.category?.name || "Uncategorized";
      if (!categoryValue[catName])
        categoryValue[catName] = { name: catName, value: 0, count: 0 };
      categoryValue[catName].value += p.price * p.quantity;
      categoryValue[catName].count += 1;
    });

    const productMovement = {};
    transactions.forEach((t) => {
      const id = t.product?._id?.toString();
      if (!id) return;
      if (!productMovement[id]) {
        productMovement[id] = {
          product: t.product,
          stockIn: 0,
          stockOut: 0,
        };
      }
      if (t.type === "in") productMovement[id].stockIn += t.quantity;
      else productMovement[id].stockOut += t.quantity;
    });

    const topProducts = Object.values(productMovement)
      .sort((a, b) => b.stockIn + b.stockOut - (a.stockIn + a.stockOut))
      .slice(0, 10);

    res.json({
      transactions,
      summary: {
        totalStockIn,
        totalStockOut,
        totalValue,
        transactionCount: transactions.length,
      },
      trendData,
      categoryBreakdown: Object.values(categoryValue),
      topProducts,
    });
  } catch (error) {
    console.error("Reports error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

export default router;
