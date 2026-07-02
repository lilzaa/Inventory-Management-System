import express from "express";
import { body, validationResult } from "express-validator";
import StockTransaction from "../models/StockTransaction.js";
import Product from "../models/Product.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();

router.get("/", protect, async (req, res) => {
  try {
    const { type, limit = 50 } = req.query;

    const query = { user: req.user.id };
    if (type && ["in", "out"].includes(type)) {
      query.type = type;
    }

    const transactions = await StockTransaction.find(query)
      .populate("product", "name sku price")
      .sort({ createdAt: -1 })
      .limit(parseInt(limit));

    res.json(transactions);
  } catch (error) {
    console.error("Get transactions error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

router.post(
  "/",
  protect,
  [
    body("product").notEmpty().withMessage("Product is required"),
    body("type").isIn(["in", "out"]).withMessage('Type must be "in" or "out"'),
    body("quantity")
      .isInt({ min: 1 })
      .withMessage("Quantity must be a positive number"),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ message: errors.array()[0].msg });
      }

      const {
        product: productId,
        type,
        quantity,
        reason,
        reference,
      } = req.body;

      const product = await Product.findOne({
        _id: productId,
        user: req.user.id,
      });
      if (!product) {
        return res.status(404).json({ message: "Product not found" });
      }

      if (type === "out" && product.quantity < quantity) {
        return res.status(400).json({
          message: `Insufficient stock. Only ${product.quantity} units available.`,
        });
      }

      const transaction = new StockTransaction({
        product: productId,
        type,
        quantity,
        reason: reason || "",
        reference: reference || "",
        user: req.user.id,
      });

      await transaction.save();

      if (type === "in") {
        product.quantity += quantity;
      } else {
        product.quantity -= quantity;
      }

      await product.save();

      await transaction.populate("product", "name sku price");

      res.status(201).json(transaction);
    } catch (error) {
      console.error("Create transaction error:", error);
      res.status(500).json({ message: "Server error creating transaction" });
    }
  },
);

router.get("/product/:productId", protect, async (req, res) => {
  try {
    const transactions = await StockTransaction.find({
      product: req.params.productId,
      user: req.user.id,
    })
      .populate("product", "name sku")
      .sort({ createdAt: -1 })
      .limit(20);

    res.json(transactions);
  } catch (error) {
    console.error("Get product transactions error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

export default router;
