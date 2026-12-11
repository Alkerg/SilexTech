import * as bannerService from '../services/banner.service.js';

export async function list(req, res, next) {
  try {
    res.json(await bannerService.getActivos());
  } catch (error) {
    next(error);
  }
}
