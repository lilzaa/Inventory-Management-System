import express from "express";
import { body, validationResult } from "express-validator";
import Supplier from "../models/Supplier.js";
import Product from "../models/Product.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();

router.get("/", protect, async (req, res) => {
  try {
    const suppliers = await Supplier.find({ user: req.user.id }).sort({
      name: 1,
    });

    const suppliersWithCount = await Promise.all(
      suppliers.map(async (sup) => {
        const count = await Product.countDocuments({
          supplier: sup._id,
          user: req.user.id,
        });
        return { ...sup.toObject(), productCount: count };
      }),
    );

    res.json(suppliersWithCount);
  } catch (error) {
    console.error("Get suppliers error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

router.post(
  "/",
  protect,
  [body("name").trim().notEmpty().withMessage("Supplier name is required")],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ message: errors.array()[0].msg });
      }

      const { name, contactPerson, email, phone, address } = req.body;

      const existing = await Supplier.findOne({ name, user: req.user.id });
      if (existing) {
        return res
          .status(400)
          .json({ message: "Supplier with this name already exists" });
      }

      const supplier = new Supplier({
        name,
        contactPerson: contactPerson || "",
        email: email || "",
        phone: phone || "",
        address: address || "",
        user: req.user.id,
      });

      await supplier.save();
      res.status(201).json({ ...supplier.toObject(), productCount: 0 });
    } catch (error) {
      console.error("Create supplier error:", error);
      res.status(500).json({ message: "Server error creating supplier" });
    }
  },
);

router.put("/:id", protect, async (req, res) => {
  try {
    const { name, contactPerson, email, phone, address } = req.body;

    const supplier = await Supplier.findOne({
      _id: req.params.id,
      user: req.user.id,
    });
    if (!supplier) {
      return res.status(404).json({ message: "Supplier not found" });
    }

    if (name && name !== supplier.name) {
      const existing = await Supplier.findOne({ name, user: req.user.id });
      if (existing) {
        return res
          .status(400)
          .json({ message: "Supplier with this name already exists" });
      }
    }

    supplier.name = name || supplier.name;
    supplier.contactPerson =
      contactPerson !== undefined ? contactPerson : supplier.contactPerson;
    supplier.email = email !== undefined ? email : supplier.email;
    supplier.phone = phone !== undefined ? phone : supplier.phone;
    supplier.address = address !== undefined ? address : supplier.address;

    await supplier.save();
    const count = await Product.countDocuments({
      supplier: supplier._id,
      user: req.user.id,
    });
    res.json({ ...supplier.toObject(), productCount: count });
  } catch (error) {
    console.error("Update supplier error:", error);
    res.status(500).json({ message: "Server error updating supplier" });
  }
});

router.delete("/:id", protect, async (req, res) => {
  try {
    const supplier = await Supplier.findOneAndDelete({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!supplier) {
      return res.status(404).json({ message: "Supplier not found" });
    }

    await Product.updateMany(
      { supplier: req.params.id, user: req.user.id },
      { $set: { supplier: null } },
    );

    res.json({ message: "Supplier deleted successfully" });
  } catch (error) {
    console.error("Delete supplier error:", error);
    res.status(500).json({ message: "Server error deleting supplier" });
  }
});

export default router;
