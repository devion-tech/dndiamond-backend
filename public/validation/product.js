import Joi from "joi";
import mongoose from "mongoose";
import { diamondTypes, productTypes } from "../helpers/constant.js";

const objectId = Joi.string().custom((value, helpers) => {
  if (!mongoose.Types.ObjectId.isValid(value)) {
    return helpers.error("Invalid ObjectId");
  }
  return value;
});

const optionValueSchema = Joi.object({
  value: Joi.string().required().trim().messages({
    "any.required": "Option value is required",
    "string.empty": "Option value cannot be empty",
  }),
  image: Joi.string().uri().trim().messages({
    "string.uri": "Option image must be a valid URL",
  }),
  is_disabled: Joi.boolean().messages({
    "boolean.base": "Option is_disabled must be a boolean",
  }),
});

const diamondSchema = Joi.object({
  shape: Joi.string().optional().allow("", null).trim(),
  clarity: Joi.string().optional().allow("", null).trim(),
  color: Joi.string().optional().allow("", null).trim(),
  cut: Joi.string().optional().allow("", null).trim(),
  type: Joi.string()
    .required()
    .valid("Lab-Grown", "Natural")
    .allow("", null)
    .trim(),
  quantity: Joi.number().required().messages({
    "any.required": "Diamond quantity is required",
    "number.base": "Diamond quantity must be a number",
  }),
  weight: Joi.number().required().messages({
    "any.required": "Diamond weight is required",
    "number.base": "Diamond weight must be a number",
  }),
  fancyColor: Joi.string().optional().allow("", null).trim(),
});

const optionSchema = Joi.object({
  name: Joi.string().required().trim().messages({
    "any.required": "Option name is required",
    "string.empty": "Option name cannot be empty",
  }),
  values: Joi.array().items(optionValueSchema).min(1).required().messages({
    "any.required": "Option values are required",
    "array.min": "Option values must include at least one value",
    "array.base": "Option values must be an array",
  }),
});

const diamondAttributesSchema = Joi.object({
  origin: Joi.string().trim().required(),
  shape: Joi.string().trim().required(),
  color: Joi.string().trim().required(),
  clarity: Joi.string().trim().required(),
  cut: Joi.string().trim().required(),
  polish: Joi.string().trim().required(),
  symmetry: Joi.string().trim().required(),
  fluorescence: Joi.string().trim().required(),
  certification_lab: Joi.string().trim().required(),
  certificate_number: Joi.string().trim().required(),
  rap_price_usd: Joi.number().min(0).required(),
  discount_percent: Joi.number().required(),
  amount_usd: Joi.number().min(0).required(),
  depth_percent: Joi.number().min(0).required(),
  table_percent: Joi.number().min(0).required(),
  measurement: Joi.string().trim().required(),
  location: Joi.string().trim().required(),
  view_360_url: Joi.string().uri().required(),
}).pattern(
  Joi.string(),
  Joi.alternatives().try(
    Joi.string().trim().min(1),
    Joi.number(),
    Joi.boolean(),
    Joi.array().items(Joi.string().trim().min(1), Joi.number()),
  ),
);

const diamondAttributesUpdateSchema = Joi.object({
  origin: Joi.string().trim(),
  shape: Joi.string().trim(),
  color: Joi.string().trim(),
  clarity: Joi.string().trim(),
  cut: Joi.string().trim(),
  polish: Joi.string().trim(),
  symmetry: Joi.string().trim(),
  fluorescence: Joi.string().trim(),
  certification_lab: Joi.string().trim(),
  certificate_number: Joi.string().trim(),
  rap_price_usd: Joi.number().min(0),
  discount_percent: Joi.number(),
  amount_usd: Joi.number().min(0),
  depth_percent: Joi.number().min(0),
  table_percent: Joi.number().min(0),
  measurement: Joi.string().trim(),
  location: Joi.string().trim(),
  view_360_url: Joi.string().uri(),
})
  .pattern(
    Joi.string(),
    Joi.alternatives().try(
      Joi.string().trim().min(1),
      Joi.number(),
      Joi.boolean(),
      Joi.array().items(Joi.string().trim().min(1), Joi.number()),
    ),
  )
  .min(1);

export const createProductValidation = Joi.object({
  name: Joi.string().required().trim().messages({
    "any.required": "Product name is required",
    "string.empty": "Product name cannot be empty",
  }),
  description: Joi.string().allow("", null).optional(),
  images: Joi.array()
    .items(Joi.string().uri().trim())
    .min(1)
    .required()
    .messages({
      "any.required": "At least one product image is required",
      "array.min": "At least one product image is required",
      "array.base": "Images must be an array",
    }),
  product_type: Joi.string()
    .valid("jewellery", "diamond", "watch")
    .required()
    .messages({
      "any.required": "Product type is required",
      "any.only": "Invalid product type",
    }),
  slug: Joi.string().trim().lowercase().optional(),
  price: Joi.when("product_type", {
    is: "diamond",
    then: Joi.number().min(0).required(),
    otherwise: Joi.number().optional(),
  }),
  in_stock: Joi.number().required().valid(0, 1).messages({
    "number.base": "Quantity must be a number",
  }),
  // qty: Joi.number().required().messages({
  //   "number.base": "Quantity must be a number",
  // }),
  pricing: Joi.object({
    diamond_cost: Joi.number().min(0).default(0),
    gemstone_cost: Joi.number().min(0).default(0),
    additional_cost: Joi.number().min(0).default(0),
  }).optional(),
  category_id: objectId.required().messages({
    "any.required": "Category ID is required",
  }),
  subcategory_id: objectId.required().messages({
    "any.required": "Subcategory ID is required",
  }),
  attribute_id: objectId.required().messages({
    "any.required": "Attribute ID is required",
  }),
  weight: Joi.when("product_type", {
    is: "diamond",
    then: Joi.number().greater(0).required(),
    otherwise: Joi.number()
      .messages({ "number.base": "Option weight must be a number" })
      .required(),
  }),
  sku: Joi.string().required().trim().messages({
    "any.required": "SKU is required",
    "string.empty": "SKU cannot be empty",
  }),
  isBestSell: Joi.number()
    .optional()
    .messages({
      "number.base": "Best seller flag must be a number",
    })
    .valid(0, 1),
  options: Joi.when("product_type", {
    is: "diamond",
    then: Joi.array().items(optionSchema).optional(),
    otherwise: Joi.array().items(optionSchema).min(1).required().messages({
      "any.required": "Options are required",
      "array.min": "At least one option is required",
      "array.base": "Options must be an array",
    }),
  }),
  diamond_attributes: Joi.when("product_type", {
    is: "diamond",
    then: diamondAttributesSchema.required(),
    otherwise: diamondAttributesSchema.optional(),
  }),
  meta_title: Joi.string().trim().optional(),
  meta_description: Joi.string().trim().optional(),
  diamonds: Joi.array().items(diamondSchema).optional().messages({
    "array.base": "Diamonds must be an array",
  }),
}).custom((value, helpers) => {
  if (value.product_type !== "jewellery") {
    return value;
  }

  const hasGoldType = value.options.some(
    (option) => option.name.trim().toLowerCase() === "gold_type",
  );

  if (!hasGoldType) {
    return helpers.message(
      "gold_type option is required for jewellery products",
    );
  }

  return value;
});

export const createDiamondProductValidation = createProductValidation.keys({
  product_type: Joi.string().valid("diamond").required().messages({
    "any.only": "Bulk import only accepts diamond products",
  }),
});

export const bulkDiamondProductsValidation = Joi.object({
  products: Joi.array()
    .items(Joi.object().unknown(true))
    .min(1)
    .max(100)
    .required()
    .messages({
      "any.required": "Products are required",
      "array.base": "Products must be an array",
      "array.min": "At least one product is required",
      "array.max": "A maximum of 100 products can be imported at once",
    }),
});

export const editProductValidation = Joi.object({
  name: Joi.string().trim().messages({
    "string.empty": "Product name cannot be empty",
  }),
  description: Joi.string().allow("", null).optional(),
  images: Joi.array().items(Joi.string().uri().trim()).min(1).messages({
    "array.min": "At least one product image is required",
    "array.base": "Images must be an array",
  }),
  product_type: Joi.string().valid("jewellery", "diamond", "watch").messages({
    "any.only": "Invalid product type",
  }),
  slug: Joi.string().trim().lowercase().optional(),
  price: Joi.number().messages({
    "number.base": "Price must be a number",
  }),
  in_stock: Joi.number().required().valid(0, 1).messages({
    "number.base": "Quantity must be a number",
  }),
  // qty: Joi.number().required().messages({
  //   "number.base": "Quantity must be a number",
  // }),
  sku: Joi.string().required().trim().messages({
    "any.required": "SKU is required",
    "string.empty": "SKU cannot be empty",
  }),
  pricing: Joi.object({
    diamond_cost: Joi.number().min(0).default(0),
    gemstone_cost: Joi.number().min(0).default(0),
    additional_cost: Joi.number().min(0).default(0),
  }).optional(),
  category_id: objectId.messages({
    "any.required": "Category ID is required",
  }),
  subcategory_id: objectId.messages({
    "any.required": "Subcategory ID is required",
  }),
  attribute_id: objectId.messages({
    "any.required": "Attribute ID is required",
  }),
  weight: Joi.number().messages({
    "number.base": "Option weight must be a number",
  }),
  isBestSell: Joi.number()
    .optional()
    .messages({
      "number.base": "Best seller flag must be a number",
    })
    .valid(0, 1),
  options: Joi.array().items(optionSchema).optional(),
  diamond_attributes: diamondAttributesUpdateSchema.optional(),
  diamonds: Joi.array().items(diamondSchema).optional().messages({
    "array.base": "Diamonds must be an array",
  }),
  meta_title: Joi.string().trim().optional(),
  meta_description: Joi.string().trim().optional(),
});

const diamondFilterValues = Joi.array()
  .items(Joi.string().trim().min(1))
  .min(1);

const diamondFiltersSchema = Joi.object({
  origin: diamondFilterValues,
  shape: diamondFilterValues,
  color: diamondFilterValues,
  clarity: diamondFilterValues,
  cut: diamondFilterValues,
  polish: diamondFilterValues,
  symmetry: diamondFilterValues,
  fluorescence: diamondFilterValues,
  certification_lab: diamondFilterValues,
  location: diamondFilterValues,
  carat_min: Joi.number().min(0),
  carat_max: Joi.number().min(0),
  price_min: Joi.number().min(0),
  price_max: Joi.number().min(0),
})
  .min(1)
  .custom((filters, helpers) => {
    if (
      filters.carat_min !== undefined &&
      filters.carat_max !== undefined &&
      filters.carat_min > filters.carat_max
    ) {
      return helpers.message("carat_min cannot be greater than carat_max");
    }

    if (
      filters.price_min !== undefined &&
      filters.price_max !== undefined &&
      filters.price_min > filters.price_max
    ) {
      return helpers.message("price_min cannot be greater than price_max");
    }

    return filters;
  });

export const getProductsValidation = Joi.object({
  page: Joi.number().required().min(1).default(1),
  limit: Joi.number().required().min(1).default(5),
  search: Joi.string().allow(""),
  product_type: Joi.string()
    .valid(...productTypes)
    .optional(),
  diamond_type: Joi.string()
    .valid(...diamondTypes)
    .optional(),
  diamond_filters: Joi.when("product_type", {
    is: "diamond",
    then: diamondFiltersSchema.optional(),
    otherwise: Joi.forbidden(),
  }),

  sort_by: Joi.string()
    .valid(
      "latest",
      "name_asc",
      "name_desc",
      "price_low_high",
      "price_high_low",
    )
    .default("latest"),

  filters: Joi.when("product_type", {
    is: "diamond",
    then: Joi.forbidden(),
    otherwise: Joi.object().optional(),
  }),
  category_slug: Joi.string().optional(),
  subcategory_slug: Joi.string().optional(),
});

/* Product get by id or slug identifier validation */
export const productIdentifierValidation = Joi.object({
  identifier: Joi.string().required().messages({
    "any.required": "Identifier is required",
    "string.empty": "Identifier cannot be empty",
  }),
});
