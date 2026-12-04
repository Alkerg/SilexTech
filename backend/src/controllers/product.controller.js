import * as productService from '../services/product.service.js';

export async function list(req, res, next) {
  try {
    res.json(await productService.getAll());
  } catch (error) {
    next(error);
  }
}

export async function getById(req, res, next) {
  try {
    const { id } = req.params;
    if (!/^[1-9]\d*$/.test(id)) {
      return res.status(400).json({ error: 'El id del producto no es válido' });
    }

    const producto = await productService.getById(id);
    if (!producto) {
      return res.status(404).json({ error: 'Producto no encontrado' });
    }

    res.json(producto);
  } catch (error) {
    next(error);
  }
}
