import * as productService from "../services/product.service.js";

export async function list(req, res, next) {
  try {
    res.json(await productService.getAll());
  } catch (error) {
    next(error);
  }
}
