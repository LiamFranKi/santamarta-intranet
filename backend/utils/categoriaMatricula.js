const { mysqlReadPool } = require('./mysql');

function normalizarNombreCategoria(nombre) {
  return String(nombre || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .trim();
}

function esNombreCategoriaMatricula(nombre) {
  const n = normalizarNombreCategoria(nombre);
  return n.includes('MATRICUL');
}

/** Comparación en SQL que ignora tildes (Matrícula = MATRICULA). */
function sqlNombreNormalizado(columna) {
  return `REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(UPPER(TRIM(${columna})), 'Á', 'A'), 'É', 'E'), 'Í', 'I'), 'Ó', 'O'), 'Ú', 'U'), 'Ü', 'U')`;
}

function sqlEsCategoriaMatricula(columna) {
  const n = sqlNombreNormalizado(columna);
  return `(${n} LIKE '%MATRICUL%')`;
}

/**
 * Una sola categoría de matrícula por colegio.
 * El candado va en la misma conexión: dos aperturas simultáneas no insertan dos filas.
 */
async function asegurarCategoriaMatricula(colegioId, { nombre, descripcion = '', orden = 0 } = {}) {
  const conn = await mysqlReadPool.getConnection();
  const lock = `inst_cat_matricula_${colegioId}`;
  try {
    await conn.query('SELECT GET_LOCK(?, 8) AS ok', [lock]);
    const [rows] = await conn.query(
      `SELECT id, nombre FROM institucional_categorias WHERE colegio_id = ? ORDER BY id ASC`,
      [colegioId]
    );
    const found = (rows || []).find((r) => esNombreCategoriaMatricula(r.nombre));
    if (found) return found.id;
    const [result] = await conn.query(
      `INSERT INTO institucional_categorias (colegio_id, nombre, descripcion, orden, activo)
       VALUES (?, ?, ?, ?, 1)`,
      [colegioId, String(nombre || 'Matrícula').trim(), String(descripcion || '').trim(), parseInt(orden, 10) || 0]
    );
    return result.insertId;
  } finally {
    try {
      await conn.query('SELECT RELEASE_LOCK(?)', [lock]);
    } catch (_) {
      /* la conexión se libera igual */
    }
    conn.release();
  }
}

module.exports = {
  normalizarNombreCategoria,
  esNombreCategoriaMatricula,
  sqlEsCategoriaMatricula,
  asegurarCategoriaMatricula,
};
