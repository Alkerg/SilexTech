import assert from 'node:assert/strict';
import { after, afterEach, before, describe, it, mock } from 'node:test';

process.env.JWT_SECRET ||= 'test-jwt-secret';

const { default: db } = await import('../src/config/db.js');
const { default: app } = await import('../app.js');

/** Simula la BD según el tipo de consulta y registra cada llamada. */
function mockDb({ total = 2, items = [], categorias = [], marcas = [] } = {}) {
  const llamadas = [];
  mock.method(db, 'query', async (sql, params) => {
    llamadas.push({ sql, params });
    if (/COUNT\(\*\)::int AS total/.test(sql)) return { rows: [{ total }] };
    if (/GROUP BY p\.id_categoria/.test(sql)) return { rows: categorias };
    if (/GROUP BY m\.id_marca/.test(sql)) return { rows: marcas };
    return { rows: items };
  });
  return {
    llamadas,
    consultaItems: () => llamadas.find((l) => /LIMIT \$\d+ OFFSET \$\d+/.test(l.sql)),
  };
}

describe('GET /api/productos/buscar', () => {
  let server;
  let baseUrl;

  before(async () => {
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}/api/productos/buscar`;
        resolve();
      });
    });
  });

  afterEach(() => {
    mock.restoreAll();
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  it('sin filtros devuelve la primera página con total, paginación y facetas', async () => {
    const { consultaItems } = mockDb({
      total: 30,
      items: [{ id: '1', titulo: 'RTX 4090', categoria_nombre: 'GPU', marca_nombre: 'NVIDIA' }],
      categorias: [
        { id_categoria: '1', nombre: 'GPU', count: 20 },
        { id_categoria: null, nombre: null, count: 10 },
      ],
      marcas: [
        { id_marca: '3', nombre: 'NVIDIA', count: 12 },
        { id_marca: null, nombre: null, count: 18 },
      ],
    });

    const res = await fetch(baseUrl);
    assert.equal(res.status, 200);
    const body = await res.json();

    assert.equal(body.total, 30);
    assert.equal(body.pagina, 1);
    assert.equal(body.limite, 12);
    assert.equal(body.totalPaginas, 3);
    assert.equal(body.items[0].titulo, 'RTX 4090');
    // Los productos sin categoría/marca no aparecen como opción de filtro.
    assert.deepEqual(body.facetas.categorias, [{ id_categoria: '1', nombre: 'GPU', count: 20 }]);
    assert.deepEqual(body.facetas.marcas, [{ id_marca: '3', nombre: 'NVIDIA', count: 12 }]);

    const { sql, params } = consultaItems();
    assert.match(sql, /WHERE p\.activo = TRUE\s+ORDER BY/);
    assert.match(sql, /ORDER BY p\.id ASC/);
    assert.deepEqual(params, [12, 0]);
  });

  it('aplica todos los filtros como parámetros y pagina con limite/offset', async () => {
    const { consultaItems } = mockDb({ total: 20 });

    const qs = new URLSearchParams({
      q: 'rtx',
      categoria: '1',
      subcategoria: '4',
      marcas: '3,5,3',
      precio_min: '100',
      precio_max: '2500.50',
      orden: 'precio_desc',
      pagina: '2',
      limite: '6',
    });
    const res = await fetch(`${baseUrl}?${qs}`);
    assert.equal(res.status, 200);

    const { sql, params } = consultaItems();
    assert.match(sql, /extensions\.unaccent\(p\.titulo\) ILIKE extensions\.unaccent\(\$1\)/);
    assert.match(sql, /p\.id_categoria = \$2/);
    assert.match(sql, /p\.id_subcategoria = \$3/);
    assert.match(sql, /p\.marca_id = ANY\(\$4::bigint\[\]\)/);
    assert.match(sql, /DESC, p\.id ASC/);
    assert.deepEqual(params, ['%rtx%', '1', '4', ['3', '5'], '100', '2500.50', 6, 6]);
  });

  it('calcula las facetas ignorando el filtro que cada una controla', async () => {
    const { llamadas } = mockDb();

    await fetch(`${baseUrl}?q=rtx&categoria=1&marcas=3&precio_min=100`);

    const facetaCategorias = llamadas.find((l) => /GROUP BY p\.id_categoria/.test(l.sql));
    assert.deepEqual(facetaCategorias.params, ['%rtx%']);

    const facetaMarcas = llamadas.find((l) => /GROUP BY m\.id_marca/.test(l.sql));
    assert.deepEqual(facetaMarcas.params, ['%rtx%', '1']);
  });

  it('escapa los comodines de LIKE en el texto buscado', async () => {
    const { consultaItems } = mockDb();

    await fetch(`${baseUrl}?q=${encodeURIComponent('100%_\\')}`);

    assert.equal(consultaItems().params[0], '%100\\%\\_\\\\%');
  });

  it('devuelve la última página si la pedida ya no existe', async () => {
    const { consultaItems } = mockDb({ total: 7 });

    const res = await fetch(`${baseUrl}?pagina=50&limite=6`);
    const body = await res.json();

    assert.equal(body.pagina, 2);
    assert.deepEqual(consultaItems().params, [6, 6]);
  });

  it('responde 400 ante parámetros inválidos sin consultar la base de datos', async () => {
    const { llamadas } = mockDb();

    const invalidos = [
      'categoria=abc',
      'subcategoria=0',
      'marcas=1,x',
      'precio_min=-5',
      'precio_max=1e9',
      'orden=titulo;DROP TABLE productos',
      'pagina=0',
      'limite=500',
      `q=${'a'.repeat(101)}`,
      'q=a&q=b',
    ];
    for (const qs of invalidos) {
      const res = await fetch(`${baseUrl}?${qs}`);
      assert.equal(res.status, 400, `"${qs}" debería ser inválido`);
      assert.ok((await res.json()).error);
    }
    assert.equal(llamadas.length, 0);
  });

  it('no confunde /buscar con /:id', async () => {
    mockDb();
    const res = await fetch(baseUrl);
    assert.equal(res.status, 200);
  });
});
