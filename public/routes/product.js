import { Router } from "express";
import * as productController from "../controllers/product.js";
import { optionalAuth, verifyAdminToken, verifytoken } from "../utills/jwt.helper.js";
import { validateRequest, validateRequestForParams, validateRequestForQuery } from "../middelware/validation.js";
import {
  bulkDiamondProductsValidation,
  createProductValidation,
  editProductValidation,
  getProductsValidation,
  productIdentifierValidation,
} from "../validation/product.js";
import { getProducts } from "../services/product.js";
import { commonIdValidation, paginationValidation } from "../validation/common.js";

const router = new Router();

/* Create product */
router.post("/", verifyAdminToken, validateRequest(createProductValidation), productController.createProduct);

/* Import diamond products in bulk */
router.post(
  "/bulk",
  verifyAdminToken,
  validateRequest(bulkDiamondProductsValidation),
  productController.bulkCreateDiamondProducts,
);

/* Get all product with filter */
router.post("/getProduct", optionalAuth, validateRequest(getProductsValidation), productController.getAllProduct);

/* Edit product */
router.put("/:id", verifyAdminToken, validateRequest(editProductValidation), productController.editProduct);

/* Get single product */
router.get("/:identifier", optionalAuth, validateRequestForParams(productIdentifierValidation), productController.getSingleProduct);

/* Delete product by id */
router.delete("/:id", verifyAdminToken, validateRequestForParams(commonIdValidation), productController.deleteProduct);

export default router;
