import * as brandService from '../services/brand.service.js';

export async function list(req, res, next) {
  try {
    res.json(await brandService.getAll());
  } catch (error) {
    next(error);
  }
}
