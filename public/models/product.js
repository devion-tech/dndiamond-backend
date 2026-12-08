import mongoose from "mongoose";
import { diamondTypes, productTypes } from "../helpers/constant.js";

const OptionValueSchema = new mongoose.Schema(
  {
    value: {
      type: String,
      required: true,
      trim: true,
    },
    image: {
      type: String,
      required: false,
    },
    is_disabled: {
      type: Boolean,
      default: false,
    },
  },
  { _id: false },
);

const DiamondSchema = new mongoose.Schema(
  {
    shape: {
      type: String,
      trim: true,
      default: "",
    },
    clarity: {
      type: String,
      trim: true,
      default: "",
    },
    color: {
      type: String,
      trim: true,
      default: "",
    },
    cut: {
      type: String,
      trim: true,
      default: "",
    },
    type: {
      type: String,
      trim: true,
      default: "",
    },
    quantity: {
      type: Number,
      required: true,
    },
    weight: {
      type: Number,
      required: true,
    },
    fancyColor: {
      type: String,
      trim: true,
      default: "",
    },
  },
  { _id: false },
);

const OptionSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    values: [OptionValueSchema],
  },
  { _id: false },
);

const ProductSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: false,
    },
    images: {
      type: [String],
      default: [],
      trim: true,
    },
    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    sku: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    weight: {
      type: Number,
      required: true,
    },
    product_type: {
      type: String,
      required: true,
      enum: productTypes,
      trim: true,
      lowercase: true,
    },
    in_stock: {
      type: Number,
      default: 1,
    },
    isBestSell: {
      type: Number,
      default: 0,
    },
    price: {
      type: Number,
      default: 0,
    },
    category_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: true,
    },
    subcategory_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Subcategory",
      required: true,
    },
    attribute_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Attribute",
      required: true,
    },
    diamond_attributes: {
      type: Map,
      of: mongoose.Schema.Types.Mixed,
      default: {},
    },
    options: [OptionSchema],
    diamonds: [DiamondSchema],

    // Mainly for jewellery products
    pricing: {
      diamond_cost: {
        type: Number,
        default: 0,
      },

      gemstone_cost: {
        type: Number,
        default: 0,
      },

      additional_cost: {
        type: Number,
        default: 0,
      },
    },

    meta_title: {
      type: String,
      required: false,
    },

    meta_description: {
      type: String,
      required: false,
    },

    is_deleted: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  },
);

const Product = mongoose.models.Product || mongoose.model("Product", ProductSchema);
export default Product;
