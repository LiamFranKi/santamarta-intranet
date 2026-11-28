/**
 * Sedes y configuración de series de boleta / nota de débito.
 * Montaje: /api/admin/sedes
 */
const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const { query, execute } = require('../utils/mysql');

router.use(authenticateToken);

function colegioId(req) {
  return req.user.colegio_id;
}

function puedeGestionar(req) {
  const t = req.user?.tipo;
  return (
    t === 'ADMINISTRADOR' ||
    t === 'SECRETARIA' ||
    t === 'PROMOTORIA' ||
    t === 'CONTADOR' ||
    t === 'DIRECTOR'
  );
}

router.use((req, res, next) => {
  if (!puedeGestionar(req)) {
    return res.status(403).json({ error: 'No autorizado para sedes y boletas.' });
  }
  return next();
});

function parseId(raw) {
  const id = parseInt(raw, 10);
  return Number.isFinite(id) && id > 0 ? id : null;
}

function enteroNoNegativo(raw, fallback = 0) {
  const n = parseInt(raw, 10);
  if (!Number.isFinite(n) || n < 0) return fallback;
  return n;
}

function texto(raw, max) {
  return String(raw ?? '')
    .trim()
    .slice(0, max);
}

function mapSede(row) {
  if (!row) return null;
  return {
    id: row.id,
    nombre: row.nombre || '',
    codigo_sunat: row.codigo_sunat || '',
    prefijo_boleta: row.prefijo_boleta || '',
    direccion: row.direccion || '',
  };
}

function mapConfig(row, sedeId) {
  const base = row || {};
  return {
    sede_id: sedeId,
    serie: enteroNoNegativo(base.serie, 1),
    numero: enteroNoNegativo(base.numero, 1),
    serie_2: enteroNoNegativo(base.serie_2, 2),
    numero_2: enteroNoNegativo(base.numero_2, 1),
    serie_3: enteroNoNegativo(base.serie_3, 3),
    numero_3: enteroNoNegativo(base.numero_3, 1),
    serie_mora: enteroNoNegativo(base.serie_mora, 1),
    numero_mora: enteroNoNegativo(base.numero_mora, 1),
  };
}

async function sedeDelColegio(cid, sedeId) {
  const rows = await query(
    `SELECT id, nombre, codigo_sunat, prefijo_boleta, direccion
     FROM sedes WHERE id = ? AND colegio_id = ? LIMIT 1`,
    [sedeId, cid]
  );
  return rows?.[0] || null;
}

/** GET /api/admin/sedes */
router.get('/', async (req, res) => {
  try {
    const rows = await query(
      `SELECT id, nombre, codigo_sunat, prefijo_boleta, direccion
       FROM sedes WHERE colegio_id = ? ORDER BY id ASC`,
      [colegioId(req)]
    );
    res.json({ items: (rows || []).map(mapSede) });
  } catch (e) {
    console.error('[sedes] list', e);
    res.status(500).json({ error: e.message || 'Error al listar sedes' });
  }
});

/** GET /api/admin/sedes/:id */
router.get('/:id', async (req, res) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ error: 'Sede inválida.' });
    const row = await sedeDelColegio(colegioId(req), id);
    if (!row) return res.status(404).json({ error: 'Sede no encontrada.' });
    res.json({ item: mapSede(row) });
  } catch (e) {
    console.error('[sedes] get', e);
    res.status(500).json({ error: e.message || 'Error al cargar sede' });
  }
});

/** POST /api/admin/sedes */
router.post('/', async (req, res) => {
  try {
    const nombre = texto(req.body?.nombre, 500);
    if (!nombre) return res.status(400).json({ error: 'Indique el nombre de la sede.' });
    const codigo_sunat = texto(req.body?.codigo_sunat, 50);
    const prefijo_boleta = texto(req.body?.prefijo_boleta, 10);
    const direccion = texto(req.body?.direccion, 1000);

    const result = await execute(
      `INSERT INTO sedes (colegio_id, nombre, codigo_sunat, prefijo_boleta, direccion)
       VALUES (?, ?, ?, ?, ?)`,
      [colegioId(req), nombre, codigo_sunat, prefijo_boleta, direccion]
    );
    const newId = result?.insertId;
    if (newId) {
      try {
        await execute(
          `INSERT INTO boletas_configuracion
             (sede_id, serie, numero, serie_mora, numero_mora, serie_2, numero_2, serie_3, numero_3)
           VALUES (?, 1, 1, 1, 1, 2, 1, 3, 1)`,
          [newId]
        );
      } catch (eCfg) {
        console.warn('[sedes] config inicial:', eCfg.message);
      }
    }
    const row = newId ? await sedeDelColegio(colegioId(req), newId) : null;
    res.json({ success: true, item: mapSede(row) || { id: newId, nombre, codigo_sunat, prefijo_boleta, direccion } });
  } catch (e) {
    console.error('[sedes] create', e);
    res.status(500).json({ error: e.message || 'Error al crear sede' });
  }
});

/** PUT /api/admin/sedes/:id */
router.put('/:id', async (req, res) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ error: 'Sede inválida.' });
    const actual = await sedeDelColegio(colegioId(req), id);
    if (!actual) return res.status(404).json({ error: 'Sede no encontrada.' });

    const nombre = texto(req.body?.nombre, 500);
    if (!nombre) return res.status(400).json({ error: 'Indique el nombre de la sede.' });
    const codigo_sunat = texto(req.body?.codigo_sunat, 50);
    const prefijo_boleta = texto(req.body?.prefijo_boleta, 10);
    const direccion = texto(req.body?.direccion, 1000);

    await execute(
      `UPDATE sedes
       SET nombre = ?, codigo_sunat = ?, prefijo_boleta = ?, direccion = ?
       WHERE id = ? AND colegio_id = ?`,
      [nombre, codigo_sunat, prefijo_boleta, direccion, id, colegioId(req)]
    );
    const row = await sedeDelColegio(colegioId(req), id);
    res.json({ success: true, item: mapSede(row) });
  } catch (e) {
    console.error('[sedes] update', e);
    res.status(500).json({ error: e.message || 'Error al guardar sede' });
  }
});

/** GET /api/admin/sedes/:id/boletas */
router.get('/:id/boletas', async (req, res) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ error: 'Sede inválida.' });
    const sede = await sedeDelColegio(colegioId(req), id);
    if (!sede) return res.status(404).json({ error: 'Sede no encontrada.' });

    const rows = await query(
      `SELECT id, sede_id, serie, numero, serie_2, numero_2, serie_3, numero_3, serie_mora, numero_mora
       FROM boletas_configuracion WHERE sede_id = ? LIMIT 1`,
      [id]
    );
    res.json({
      sede: mapSede(sede),
      config: mapConfig(rows?.[0], id),
    });
  } catch (e) {
    console.error('[sedes] boletas get', e);
    res.status(500).json({ error: e.message || 'Error al cargar configuración de boletas' });
  }
});

/** PUT /api/admin/sedes/:id/boletas */
router.put('/:id/boletas', async (req, res) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ error: 'Sede inválida.' });
    const sede = await sedeDelColegio(colegioId(req), id);
    if (!sede) return res.status(404).json({ error: 'Sede no encontrada.' });

    const config = mapConfig(req.body || {}, id);
    const rows = await query(
      `SELECT id FROM boletas_configuracion WHERE sede_id = ? LIMIT 1`,
      [id]
    );

    if (rows?.[0]?.id) {
      await execute(
        `UPDATE boletas_configuracion
         SET serie = ?, numero = ?,
             serie_2 = ?, numero_2 = ?,
             serie_3 = ?, numero_3 = ?,
             serie_mora = ?, numero_mora = ?
         WHERE id = ? AND sede_id = ?`,
        [
          config.serie,
          config.numero,
          config.serie_2,
          config.numero_2,
          config.serie_3,
          config.numero_3,
          config.serie_mora,
          config.numero_mora,
          rows[0].id,
          id,
        ]
      );
    } else {
      await execute(
        `INSERT INTO boletas_configuracion
           (sede_id, serie, numero, serie_mora, numero_mora, serie_2, numero_2, serie_3, numero_3)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          id,
          config.serie,
          config.numero,
          config.serie_mora,
          config.numero_mora,
          config.serie_2,
          config.numero_2,
          config.serie_3,
          config.numero_3,
        ]
      );
    }

    const saved = await query(
      `SELECT id, sede_id, serie, numero, serie_2, numero_2, serie_3, numero_3, serie_mora, numero_mora
       FROM boletas_configuracion WHERE sede_id = ? LIMIT 1`,
      [id]
    );
    res.json({
      success: true,
      sede: mapSede(sede),
      config: mapConfig(saved?.[0], id),
    });
  } catch (e) {
    console.error('[sedes] boletas save', e);
    res.status(500).json({ error: e.message || 'Error al guardar configuración de boletas' });
  }
});

module.exports = router;
