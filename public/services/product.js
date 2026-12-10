import Product from "../models/product.js";
import Category from "../models/category.js";
import Subcategory from "../models/subcategory.js";
import Attribute from "../models/attributes.js";
import Globals from "../models/globals.js";
import {
  calculateJewelleryPrice,
  calculateJewelleryVariantPrices,
} from "../utills/productPrice.helper.js";
import { JEWELLERY } from "../helpers/constant.js";
import mongoose from "mongoose";
import Review from "../models/review.js";
import Wishlist from "../models/wishlist.js";
import { generateSlug } from "../helpers/slug.js";
import Cart from "../models/cart.js";

const requiredDiamondDropdownFields = [
  "shape",
  "color",
  "clarity",
  "cut",
  "fluorescence",
];

const optionalDiamondDropdownFields = [
  "origin",
  "polish",
  "symmetry",
  "certification_lab",
  "location",
];

const requiredDiamondAttributeFields = [
  ...requiredDiamondDropdownFields,
  "length_width_ratio",
];

const toPlainMap = (value) =>
  value instanceof Map ? Object.fromEntries(value) : value || {};

const validateDiamondAttributeValues = (
  attribute,
  diamondAttributes,
  { allowMissingLengthWidthRatio = false } = {},
) => {
  const requiredFields = allowMissingLengthWidthRatio
    ? requiredDiamondAttributeFields.filter(
        (field) => field !== "length_width_ratio",
      )
    : requiredDiamondAttributeFields;
  const missingFields = requiredFields.filter(
    (field) =>
      diamondAttributes[field] === undefined ||
      diamondAttributes[field] === null ||
      diamondAttributes[field] === "",
  );

  if (missingFields.length) {
    return `Missing required diamond attributes: ${missingFields.join(", ")}`;
  }

  const diamondOptions = attribute.diamond;
  const configuredOptions =
    diamondOptions instanceof Map
      ? [...diamondOptions.entries()]
      : Object.entries(diamondOptions || {});
  const optionsByField = new Map(configuredOptions);

  const allDiamondDropdownFields = [
    ...requiredDiamondDropdownFields,
    ...optionalDiamondDropdownFields,
  ];
  const missingOptionFields = requiredDiamondDropdownFields.filter(
    (field) => !optionsByField.get(field)?.length,
  );

  if (missingOptionFields.length) {
    return `Diamond attribute set is missing options for: ${missingOptionFields.join(", ")}`;
  }

  for (const field of allDiamondDropdownFields) {
    const selectedValue = diamondAttributes[field];
    if (
      selectedValue === undefined ||
      selectedValue === null ||
      selectedValue === ""
    ) {
      continue;
    }

    const options = optionsByField.get(field);
    const isValidSelection =
      typeof selectedValue === "string" &&
      options?.some((option) => option.value === selectedValue);

    if (!isValidSelection) {
      if (!options?.length) {
        return `Diamond attribute set is missing options for: ${field}`;
      }
      return `Invalid or missing value for diamond attribute "${field}".`;
    }
  }

  return null;
};

export const createProduct = async (payload) => {
  const { name, category_id, sku, subcategory_id, product_type, attribute_id } = payload;

  payload.slug = await generateSlug(name);

  const existingProduct = await Product.findOne({
    is_deleted: 0,
    $or: [{ name: name }, { sku: sku }],
  });

  if (existingProduct) {
    return {
      success: false,
      message:
        existingProduct.name === name
          ? "Product name already exists!"
          : "SKU already exists!",
    };
  }

  const category = await Category.findOne({ _id: category_id, is_deleted: 0 });
  if (!category) {
    return {
      success: false,
      message: `Category with id ${category_id} not found`,
    };
  }

  const subcategory = await Subcategory.findOne({
    _id: subcategory_id,
    is_deleted: 0,
  });
  if (!subcategory) {
    return {
      success: false,
      message: `Subcategory with id ${subcategory_id} not found`,
    };
  }

  const attribute = await Attribute.findById(attribute_id);
  if (!attribute) {
    return {
      success: false,
      message: `Attribute with id ${attribute_id} not found`,
    };
  }

  const isDiamondAttribute = attribute.type.trim().toLowerCase() === "diamond";

  if (product_type === "diamond" && !isDiamondAttribute) {
    return {
      success: false,
      message: "Diamond products must use a diamond attribute set.",
    };
  }

  if (product_type !== "diamond" && isDiamondAttribute) {
    return {
      success: false,
      message: "Diamond attribute sets can only be used for diamond products.",
    };
  }

  if (product_type === "diamond") {
    const validationMessage = validateDiamondAttributeValues(
      attribute,
      payload.diamond_attributes,
    );
    if (validationMessage) {
      return { success: false, message: validationMessage };
    }
  }

  const product = await Product.create(payload);

  return {
    success: true,
    data: product,
  };
};

export const editProduct = async (id, payload) => {
  const product = await Product.findOne({ _id: id, is_deleted: 0 });
  if (!product) {
    return { success: false, message: "Product not found" };
  }

  const {
    slug,
    name,
    sku,
    category_id,
    subcategory_id,
    attribute_id,
    product_type,
    diamond_attributes,
  } = payload;

  if (category_id) {
    const category = await Category.findOne({
      _id: category_id,
      is_deleted: 0,
    });
    if (!category) {
      return {
        success: false,
        message: `Category with id ${category_id} not found`,
      };
    }
  }

  if (subcategory_id) {
    const subcategory = await Subcategory.findOne({
      _id: subcategory_id,
      is_deleted: 0,
    });
    if (!subcategory) {
      return {
        success: false,
        message: `Subcategory with id ${subcategory_id} not found`,
      };
    }
  }

  const effectiveProductType = product_type || product.product_type;
  if (
    effectiveProductType !== "diamond" &&
    diamond_attributes !== undefined
  ) {
    return {
      success: false,
      message: "Diamond attributes can only be updated for diamond products.",
    };
  }

  if (effectiveProductType === "diamond" || attribute_id || product_type) {
    const effectiveAttributeId = attribute_id || product.attribute_id;
    const attribute = await Attribute.findById(effectiveAttributeId);
    if (!attribute) {
      return {
        success: false,
        message: `Attribute with id ${effectiveAttributeId} not found`,
      };
    }

    const isDiamondAttribute = attribute.type.trim().toLowerCase() === "diamond";
    if (effectiveProductType === "diamond" && !isDiamondAttribute) {
      return {
        success: false,
        message: "Diamond products must use a diamond attribute set.",
      };
    }

    if (effectiveProductType !== "diamond" && isDiamondAttribute) {
      return {
        success: false,
        message: "Diamond attribute sets can only be used for diamond products.",
      };
    }

    if (effectiveProductType === "diamond") {
      const mergedDiamondAttributes = {
        ...toPlainMap(product.diamond_attributes),
        ...toPlainMap(diamond_attributes),
      };
      const existingDiamondAttributes = toPlainMap(product.diamond_attributes);
      const validationMessage = validateDiamondAttributeValues(
        attribute,
        mergedDiamondAttributes,
        {
          allowMissingLengthWidthRatio:
            existingDiamondAttributes.length_width_ratio === undefined &&
            mergedDiamondAttributes.length_width_ratio === undefined,
        },
      );

      if (validationMessage) {
        return { success: false, message: validationMessage };
      }

      payload.diamond_attributes = mergedDiamondAttributes;

      if (payload.price !== undefined && payload.price < 0) {
        return {
          success: false,
          message: "Diamond price must be greater than or equal to zero.",
        };
      }

      if (payload.weight !== undefined && payload.weight <= 0) {
        return {
          success: false,
          message: "Diamond carat weight must be greater than zero.",
        };
      }
    }
  }

  if (slug) {
    const existingSlug = await Product.findOne({
      slug,
      is_deleted: 0,
      _id: { $ne: id },
    });
    if (existingSlug) {
      return { success: false, message: `Slug ${slug} already exists` };
    }
  }

  if (name) {
    const existingName = await Product.findOne({
      name,
      is_deleted: 0,
      _id: { $ne: id },
    });

    if (existingName) {
      return {
        success: false,
        message: "Product name already exists!",
      };
    }
  }

  if (sku) {
    const existingSku = await Product.findOne({
      sku,
      is_deleted: 0,
      _id: { $ne: id },
    });

    if (existingSku) {
      return {
        success: false,
        message: "SKU already exists!",
      };
    }
  }

  const updatedProduct = await Product.findByIdAndUpdate(id, payload, {
    new: true,
    runValidators: true,
  });

  return { success: true, data: updatedProduct };
};

/* Get product with pagination */
export const getProducts = async ({
  page,
  limit,
  skip,
  product_type,
  diamond_type,
  diamond_filters,
  filters,
  sort_by,
  search,
  category_slug,
  subcategory_slug,
  user_id = null,
  currency,
}) => {
  const filter = { is_deleted: 0 };

  if (search) {
    filter.name = {
      $regex: search,
      $options: "i",
    };
  }

  if (category_slug) {
    const category = await Category.findOne({
      slug: category_slug,
      is_deleted: 0,
    });
    filter.category_id = category?._id;
  }

  if (subcategory_slug) {
    const subcategory = await Subcategory.findOne({
      slug: subcategory_slug,
      is_deleted: 0,
    });
    filter.subcategory_id = subcategory?._id;
  }

  if (product_type) {
    filter.product_type = product_type;
  }

  if (diamond_type) {
    if (product_type === "diamond") {
      filter["diamond_attributes.origin"] = {
        $regex: `^${diamond_type}$`,
        $options: "i",
      };
    } else {
      filter["diamonds.type"] = diamond_type;
    }
  }

  if (product_type === "diamond" && diamond_filters) {
    const dropdownFields = [
      "origin",
      "shape",
      "color",
      "clarity",
      "cut",
      "polish",
      "symmetry",
      "fluorescence",
      "certification_lab",
      "location",
    ];

    for (const field of dropdownFields) {
      const values = diamond_filters[field];
      if (values?.length) {
        filter[`diamond_attributes.${field}`] = { $in: values };
      }
    }

    const caratRange = {};
    if (diamond_filters.carat_min !== undefined) {
      caratRange.$gte = diamond_filters.carat_min;
    }
    if (diamond_filters.carat_max !== undefined) {
      caratRange.$lte = diamond_filters.carat_max;
    }
    if (Object.keys(caratRange).length) {
      filter.weight = caratRange;
    }

    const priceRange = {};
    if (diamond_filters.price_min !== undefined) {
      priceRange.$gte = diamond_filters.price_min;
    }
    if (diamond_filters.price_max !== undefined) {
      priceRange.$lte = diamond_filters.price_max;
    }
    if (Object.keys(priceRange).length) {
      filter.price = priceRange;
    }
  }

  const optionFilters = [];
  if (filters) {
    Object.entries(filters).forEach(([optionName, values]) => {
      if (Array.isArray(values) && values.length) {
        optionFilters.push({
          options: {
            $elemMatch: {
              name: optionName.toLowerCase(),
              values: {
                $elemMatch: {
                  value: {
                    $in: values,
                  },
                },
              },
            },
          },
        });
      }
    });
  }

  if (optionFilters.length) {
    filter.$and = optionFilters;
  }

  const products = await Product.find(filter).select({ updatedAt: 0 }).populate("subcategory_id");

  let wishlistProductIds = new Set();

  if (user_id) {
    const wishlist = await Wishlist.findOne({ user_id });
    if (wishlist) {
      wishlistProductIds = new Set(
        wishlist.products.map((item) => item.product_id.toString()),
      );
    }
  }

  const pricingSettings = await Globals.findOne();

  const productsWithPrice = products.map((product) => {
    let displayPrice = product.price;
    if (product.product_type === JEWELLERY) {
      displayPrice = calculateJewelleryPrice(
        product,
        pricingSettings,
        currency,
      );
    }

    const productData = product.toObject();
    if (product.product_type === "diamond") {
      productData.diamond_attributes = toPlainMap(product.diamond_attributes);
    }

    return {
      ...productData,
      display_price: displayPrice,
      is_wishlist: user_id
        ? wishlistProductIds.has(product._id.toString())
        : false,
    };
  });

  switch (sort_by) {
    case "name_asc":
      productsWithPrice.sort((a, b) => a.name.localeCompare(b.name));
      break;

    case "name_desc":
      productsWithPrice.sort((a, b) => b.name.localeCompare(a.name));
      break;

    case "price_low_high":
      productsWithPrice.sort((a, b) => a.display_price - b.display_price);
      break;

    case "price_high_low":
      productsWithPrice.sort((a, b) => b.display_price - a.display_price);
      break;

    default:
      productsWithPrice.sort(
        (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
      );
  }

  const total = productsWithPrice.length;
  const paginatedProducts = productsWithPrice.slice(skip, skip + limit);

  return {
    products: paginatedProducts,
    total,
  };
};

/* Get single product by id */
export const getSingleProduct = async (
  id,
  userId = null,
  guestId = null,
  currency,
) => {
  const query = mongoose.Types.ObjectId.isValid(id)
    ? {
      _id: id,
      is_deleted: 0,
    }
    : {
      slug: id,
      is_deleted: 0,
    };

  const product = await Product.findOne(query)
    .select("-updatedAt -__v")
    .populate("category_id")
    .populate("subcategory_id");

  if (!product) {
    return {
      success: false,
      message: "Product not found",
    };
  }

  const productData = product.toObject();
  productData.diamond_attributes = toPlainMap(product.diamond_attributes);

  const relatedProducts = await Product.find({
    _id: { $ne: product._id },
    subcategory_id: product.subcategory_id._id,
    is_deleted: 0,
  })
    .select("-updatedAt -__v -pricing")
    .limit(4);

  const pricingSettings = await Globals.findOne();
  let goldPrices = [];

  if (product.product_type === JEWELLERY) {
    goldPrices = calculateJewelleryVariantPrices(
      product,
      pricingSettings,
      currency,
    );
  }

  const updatedOptions = product.options.map((option) => {
    if (option.name.toLowerCase() !== "gold_type") {
      return option;
    }

    return {
      ...option.toObject(),
      values: option.values.map((gold) => {

        const variant = goldPrices.find(
          (item) => item.gold_type === gold.value
        );

        return {
          value: gold.value,
          is_disabled: gold.is_disabled,
          price: variant?.price || 0,
          currency: variant?.currency || currency,
        };
      }),
    };
  });

  const reviews = await Review.find({ product_id: product._id, is_deleted: 0 })
    .populate("user_id", "name")
    .sort({ createdAt: -1 });

  const totalReviews = reviews.length;

  const averageRating =
    totalReviews > 0
      ? reviews.reduce((sum, review) => sum + review.rating, 0) / totalReviews
      : 0;

  let myReview = null;
  let isInCart = null;

  if (userId) {
    myReview = await Review.findOne({
      product_id: product._id,
      user_id: userId,
      is_deleted: 0,
    }).select("rating review createdAt");

    isInCart = await Cart.exists({
      user_id: userId,
      "items.product_id": product._id,
    });
  }

  if (guestId) {
    isInCart = await Cart.exists({
      guest_id: guestId,
      "items.product_id": product._id,
    });
  }

  let isWishlist = false;

  if (userId) {
    const wishlist = await Wishlist.findOne({
      user_id: userId,
      "products.product_id": product._id,
    });

    isWishlist = !!wishlist;
  }

  const relatedProductsWithPrice = relatedProducts.map((item) => {
    let displayPrice = item.price;

    if (item.product_type === JEWELLERY) {
      displayPrice = calculateJewelleryPrice(item, pricingSettings, currency);
    }

    return {
      ...item.toObject(),
      diamond_attributes: toPlainMap(item.diamond_attributes),
      display_price: displayPrice,
    };
  });

  return {
    ...productData,
    options: updatedOptions,
    review_summary: {
      average_rating: Number(averageRating.toFixed(1)),
      total_reviews: totalReviews,
    },
    related_products: relatedProductsWithPrice,
    my_review: myReview,
    reviews,
    is_in_cart: !!isInCart,
    is_wishlist: isWishlist,
    in_stock: product.in_stock,
    success: true,
  };
};

/* Delete single product */
export const deleteProduct = async (id) => {
  const product = await Product.findOne({ _id: id, is_deleted: 0 });

  if (!product) {
    return {
      success: false,
      message: "Product not found",
    };
  }

  const result = await Product.findByIdAndUpdate(
    { _id: id },
    { is_deleted: 1 },
  );
  return {
    success: true,
    data: result,
  };
};
