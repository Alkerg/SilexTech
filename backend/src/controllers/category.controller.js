import * as categoryService from '../services/category.service.js';

export async function list(req, res, next) {
  try {
    res.json(await categoryService.getAll());
  } catch (error) {
    next(error);
  }
}
