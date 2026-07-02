import express from "express";
import { body, validationResult } from "express-validator";
import Category from "../models/Category.js";
import Product from "../models/Product.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();

router.get("/", protect, async (req, res) => {
  try {
    const categories = await Category.find({ user: req.user.id }).sort({
      name: 1,
    });

    const categoriesWithCount = await Promise.all(
      categories.map(async (cat) => {
        const count = await Product.countDocuments({
          category: cat._id,
          user: req.user.id,
        });
        return { ...cat.toObject(), productCount: count };
      }),
    );

    res.json(categoriesWithCount);
  } catch (error) {
    console.error("Get categories error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

router.post(
  "/",
  protect,
  [body("name").trim().notEmpty().withMessage("Category name is required")],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ message: errors.array()[0].msg });
      }

      const { name, description } = req.body;

      const existing = await Category.findOne({ name, user: req.user.id });
      if (existing) {
        return res
          .status(400)
          .json({ message: "Category with this name already exists" });
      }

      const category = new Category({
        name,
        description: description || "",
        user: req.user.id,
      });

      await category.save();
      res.status(201).json({ ...category.toObject(), productCount: 0 });
    } catch (error) {
      console.error("Create category error:", error);
      res.status(500).json({ message: "Server error creating category" });
    }
  },
);

router.put("/:id", protect, async (req, res) => {
  try {
    const { name, description } = req.body;

    const category = await Category.findOne({
      _id: req.params.id,
      user: req.user.id,
    });
    if (!category) {
      return res.status(404).json({ message: "Category not found" });
    }

    if (name && name !== category.name) {
      const existing = await Category.findOne({ name, user: req.user.id });
      if (existing) {
        return res
          .status(400)
          .json({ message: "Category with this name already exists" });
      }
    }

    category.name = name || category.name;
    category.description =
      description !== undefined ? description : category.description;

    await category.save();
    const count = await Product.countDocuments({
      category: category._id,
      user: req.user.id,
    });
    res.json({ ...category.toObject(), productCount: count });
  } catch (error) {
    console.error("Update category error:", error);
    res.status(500).json({ message: "Server error updating category" });
  }
});

router.delete("/:id", protect, async (req, res) => {
  try {
    const category = await Category.findOneAndDelete({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!category) {
      return res.status(404).json({ message: "Category not found" });
    }

    await Product.updateMany(
      { category: req.params.id, user: req.user.id },
      { $set: { category: null } },
    );

    res.json({ message: "Category deleted successfully" });
  } catch (error) {
    console.error("Delete category error:", error);
    res.status(500).json({ message: "Server error deleting category" });
  }
});

export default router;
