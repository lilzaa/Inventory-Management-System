import express from "express";
import { body, validationResult } from "express-validator";
import Product from "../models/Product.js";
import Category from "../models/Category.js";
import Supplier from "../models/Supplier.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();

router.get("/", protect, async (req, res) => {
  try {
    const products = await Product.find({ user: req.user.id })
      .populate("category", "name")
      .populate("supplier", "name")
      .sort({ createdAt: -1 });

    res.json(products);
  } catch (error) {
    console.error("Get products error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

router.get("/:id", protect, async (req, res) => {
  try {
    const product = await Product.findOne({
      _id: req.params.id,
      user: req.user.id,
    })
      .populate("category", "name")
      .populate("supplier", "name");

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    res.json(product);
  } catch (error) {
    console.error("Get product error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

router.post(
  "/",
  protect,
  [
    body("name").trim().notEmpty().withMessage("Product name is required"),
    body("sku").trim().notEmpty().withMessage("SKU is required"),
    body("price").isFloat({ min: 0 }).withMessage("Valid price is required"),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ message: errors.array()[0].msg });
      }

      const {
        name,
        sku,
        category,
        supplier,
        price,
        quantity,
        lowStockThreshold,
        description,
      } = req.body;

      const existingProduct = await Product.findOne({
        sku: sku.toUpperCase(),
        user: req.user.id,
      });
      if (existingProduct) {
        return res
          .status(400)
          .json({ message: "Product with this SKU already exists" });
      }

      const product = new Product({
        name,
        sku,
        category: category || null,
        supplier: supplier || null,
        price: price || 0,
        quantity: quantity || 0,
        lowStockThreshold: lowStockThreshold || 10,
        description: description || "",
        user: req.user.id,
      });

      await product.save();
      await product.populate("category", "name");
      await product.populate("supplier", "name");

      res.status(201).json(product);
    } catch (error) {
      console.error("Create product error:", error);
      res.status(500).json({ message: "Server error creating product" });
    }
  },
);

router.put("/:id", protect, async (req, res) => {
  try {
    const {
      name,
      sku,
      category,
      supplier,
      price,
      quantity,
      lowStockThreshold,
      description,
    } = req.body;

    const product = await Product.findOne({
      _id: req.params.id,
      user: req.user.id,
    });
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    if (sku && sku.toUpperCase() !== product.sku) {
      const existingProduct = await Product.findOne({
        sku: sku.toUpperCase(),
        user: req.user.id,
      });
      if (existingProduct) {
        return res
          .status(400)
          .json({ message: "Product with this SKU already exists" });
      }
    }

    product.name = name || product.name;
    product.sku = sku ? sku.toUpperCase() : product.sku;
    product.category = category !== undefined ? category : product.category;
    product.supplier = supplier !== undefined ? supplier : product.supplier;
    product.price = price !== undefined ? price : product.price;
    product.quantity = quantity !== undefined ? quantity : product.quantity;
    product.lowStockThreshold =
      lowStockThreshold !== undefined
        ? lowStockThreshold
        : product.lowStockThreshold;
    product.description =
      description !== undefined ? description : product.description;

    await product.save();
    await product.populate("category", "name");
    await product.populate("supplier", "name");

    res.json(product);
  } catch (error) {
    console.error("Update product error:", error);
    res.status(500).json({ message: "Server error updating product" });
  }
});

router.delete("/:id", protect, async (req, res) => {
  try {
    const product = await Product.findOneAndDelete({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    res.json({ message: "Product deleted successfully" });
  } catch (error) {
    console.error("Delete product error:", error);
    res.status(500).json({ message: "Server error deleting product" });
  }
});

export default router;
