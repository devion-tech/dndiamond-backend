import { errorHandler, getPagination, success } from "../helpers/response.js";
import * as productService from "../services/product.js";
import { createDiamondProductValidation } from "../validation/product.js";

/* Create profuct by admin API */
export const createProduct = async (req, res) => {
  try {
    const result = await productService.createProduct(req.body);
    if (!result.success) {
      return errorHandler(res, result.message, 400);
    }
    return success(res, result.data, "Product Added successfully", 201);
  } catch (error) {
    return errorHandler(res, "Internal server error", 500);
  }
};

/* Import diamond products in bulk */
export const bulkCreateDiamondProducts = async (req, res, next) => {
  try {
    const results = [];

    for (const [index, product] of req.body.products.entries()) {
      const { error, value } = createDiamondProductValidation.validate(product, {
        abortEarly: false,
      });

      if (error) {
        results.push({
          row: index + 1,
          success: false,
          errors: error.details.map((detail) => ({
            field: detail.path.join(".") || "product",
            message: detail.message,
          })),
        });
        continue;
      }

      const result = await productService.createProduct(value);
      if (!result.success) {
        results.push({
          row: index + 1,
          success: false,
          errors: [{ field: "product", message: result.message }],
        });
        continue;
      }

      results.push({
        row: index + 1,
        success: true,
        product_id: result.data._id,
      });
    }

    const importedCount = results.filter((result) => result.success).length;
    const failedCount = results.length - importedCount;

    return success(
      res,
      {
        total: results.length,
        imported_count: importedCount,
        failed_count: failedCount,
        results,
      },
      "Bulk diamond import processed",
    );
  } catch (error) {
    next(error);
  }
};

/* Edit product by admin API */
export const editProduct = async (req, res) => {
  try {
    const result = await productService.editProduct(req.params.id, req.body);
    if (!result.success) {
      return errorHandler(res, result.message, 400);
    }
    return success(res, result.data, "Product updated successfully", 200);
  } catch (error) {
    return errorHandler(res, "Internal server error", 500);
  }
};

/* Get product by all user */
export const getAllProduct = async (req, res, next) => {
  try {
    const currency = req.headers["x-currency"] || "HKD";
    const body = req.body;
    const { pageNumber, pageLimit, skip } = await getPagination(body);
    const result = await productService.getProducts({
      page: pageNumber,
      limit: pageLimit,
      skip,
      product_type: body.product_type,
      diamond_type: body.diamond_type,
      diamond_filters: body.diamond_filters,
      filters: body.filters,
      sort_by: body.sort_by,
      search: body.search,
      category_slug: body.category_slug,
      subcategory_slug: body.subcategory_slug,
      user_id: req?.user?._id,
      currency,
    });

    return success(
      res,
      {
        products: result.products,
        pagination: {
          total: result.total,
          page: pageNumber,
          limit: pageLimit,
          total_pages: Math.ceil(result.total / pageLimit),
        },
      },
      "Products fetched successfully",
    );
  } catch (error) {
    next(error);
  }
};

/* Get single product by id */
export const getSingleProduct = async (req, res, next) => {
  try {
    const currency = req.headers["x-currency"] || "HKD";
    const result = await productService.getSingleProduct(
      req.params.identifier,
      req?.user?._id,
      req?.query?.guest_id,
      currency,
    );
    if (!result.success) {
      return errorHandler(res, result.message);
    }

    return success(res, result, "Product fetched successfully!", 200);
  } catch (error) {
    next(error);
  }
};

/* Delete product by id */
export const deleteProduct = async (req, res, next) => {
  try {
    const result = await productService.deleteProduct(req.params.id);
    if (!result.success) {
      return errorHandler(res, result.message, 404);
    }

    return success(res, {}, "Product delete successfully!", 200);
  } catch (error) {
    next(error);
  }
};
