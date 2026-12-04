/**
 * Foto de perfil cuando la persona no tiene una imagen propia.
 * Sexo en alumnos y personal: 0 masculino, 1 femenino.
 * No se borra el archivo compartido al reemplazar la foto de una persona.
 */

const ARCHIVOS = {
  alumno: { f: 'perfil-alumno-femenino.png', m: 'perfil-alumno-masculino.png' },
  maestro: { f: 'perfil-maestro-femenino.png', m: 'perfil-maestro-masculino.png' },
  apoderado: { f: 'perfil-apoderado-femenino.png', m: 'perfil-apoderado-masculino.png' },
};

const HOMBRES = new Set([
  'abel', 'alberto', 'alexander', 'alex', 'andres', 'anthony', 'axel', 'carlos', 'cesar',
  'daniel', 'david', 'dustin', 'eduardo', 'elmer', 'enzo', 'erick', 'erik', 'euler',
  'fredy', 'harold', 'ilich', 'irvin', 'jaime', 'javier', 'jeffry', 'jimmy', 'joel',
  'jonathan', 'jorge', 'jose', 'jossimar', 'juan', 'julio', 'jurgen', 'luis',
  'manuel', 'marcial', 'marco', 'mario', 'miguel', 'roberto', 'ronal', 'ruben', 'ruy',
  'silas', 'toribio', 'victor', 'walter', 'williams', 'apoderado',
  'pedro', 'pablo', 'diego', 'fernando', 'ricardo', 'oscar', 'raul', 'jhon', 'john',
  'franco', 'bruno', 'santiago', 'mateo', 'gabriel', 'hector', 'hugo', 'ivan', 'jesus',
  'leonardo', 'martin', 'samuel', 'sebastian', 'sergio', 'alonso', 'brayan', 'bryan',
  'christian', 'cristian', 'kevin', 'esteban', 'emilio', 'felipe', 'gustavo', 'hernan',
  'ignacio', 'joaquin', 'lorenzo', 'nicolas', 'ramiro', 'renato', 'rodrigo', 'alvaro',
  'arturo', 'benito', 'camilo', 'damian', 'efrain', 'elias', 'emanuel', 'emerson',
  'fabian', 'facundo', 'federico', 'felix', 'gerardo', 'gonzalo', 'gregorio',
  'guillermo', 'ismael', 'jhonny', 'jhonatan', 'josue', 'leonel', 'lucas', 'luciano',
  'marcos', 'mauricio', 'moises', 'nelson', 'omar', 'orlando', 'oswaldo', 'paul',
  'rafael', 'ramon', 'renzo', 'roman', 'salvador', 'saul', 'segundo', 'teodoro',
  'tomas', 'ulises', 'valentin', 'vicente', 'willy', 'wilmer', 'yordan',
]);

/** Nombres de mujer que no terminan en «a» y el criterio por terminación no alcanza. */
const MUJERES = new Set([
  'anais', 'angie', 'angely', 'anggie', 'beatriz', 'berliz', 'bonny', 'brendha',
  'carmen', 'carolay', 'cristhel', 'edith', 'flor', 'jazmin', 'jubel', 'mariluz',
  'medali', 'medali', 'medalid', 'milagritos', 'pilar', 'susy',
  'cinthia', 'cynthia', 'dany', 'denis', 'diana', 'dorkas', 'elizabeth', 'esthefany',
  'geraldine', 'geraldinne', 'graciela', 'ingrid', 'isabo', 'janeth', 'jenny', 'jeny',
  'jessica', 'jezabel', 'jhoysse', 'josselin', 'karem', 'karen', 'karol', 'karyn',
  'katherine', 'katia', 'kelly', 'kimberly', 'krystel', 'lady', 'leisy', 'lesly',
  'liz', 'lizbeth', 'lucy', 'luz', 'marilyn', 'marily', 'maryuri', 'mayumi',
  'melissa', 'meylyn', 'mirelly', 'miriam', 'mitxy', 'mylene', 'noemi', 'pamela',
  'priscila', 'rocio', 'roxana', 'ruth', 'sandy', 'sheyla', 'sofia', 'sonia',
  'tiffany', 'wendy', 'yasmin', 'yesenia', 'yoselyn', 'yuly', 'yelitza', 'arabel',
  'arletd', 'dharcy', 'medali', 'medali', 'yakery', 'yoshmira', 'rossbell',
  'rossemery', 'milba',
]);

function sinTilde(valor) {
  return String(valor || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function fotoVacia(foto) {
  const s = String(foto == null ? '' : foto).trim();
  return !s || s === 'null' || s === 'undefined';
}

function esArchivoPerfilDefecto(nombre) {
  const base = String(nombre || '').split(/[/\\]/).pop();
  return /^perfil-(alumno|maestro|apoderado)-(femenino|masculino)\.png$/i.test(base || '');
}

/** 1 es femenino. 0 y 2 son masculino (ficha antigua y formulario de matrícula). */
function esFemeninoSexo(sexo) {
  return parseInt(sexo, 10) === 1;
}

function esFemeninoPorNombre(nombres) {
  const tokens = sinTilde(nombres).split(/\s+/).filter(Boolean);
  const primero = tokens[0] || '';
  if (!primero) return false;
  if (HOMBRES.has(primero)) return false;
  if (MUJERES.has(primero)) return true;
  if (/(a|ia|na|ela|ita|eth|lyn|ly|ay)$/.test(primero)) return true;
  for (const token of tokens.slice(1)) {
    if (HOMBRES.has(token)) continue;
    if (MUJERES.has(token) || /a$/.test(token)) return true;
  }
  return false;
}

/**
 * Apoderados no tienen columna sexo. Parentesco 2 es madre en el formulario actual.
 * Parentesco 0 está vacío en el padrón, así que no se usa como «padre».
 */
function esFemeninoApoderado({ parentesco, nombres, sexo } = {}) {
  if (sexo != null && String(sexo).trim() !== '' && !Number.isNaN(parseInt(sexo, 10))) {
    const n = parseInt(sexo, 10);
    if (n === 0 || n === 1 || n === 2) return n === 1;
  }
  const p = parseInt(parentesco, 10);
  if (p === 2) return true;
  if (p === 1) return false;
  return esFemeninoPorNombre(nombres);
}

function archivoPerfilDefecto(rol, sexo) {
  const tabla = ARCHIVOS[rol] || ARCHIVOS.maestro;
  return esFemeninoSexo(sexo) ? tabla.f : tabla.m;
}

function archivoApoderado(datos) {
  return archivoPerfilDefecto('apoderado', esFemeninoApoderado(datos) ? 1 : 0);
}

/** Conserva una foto subida. Si está vacía o es el dibujo base, devuelve el dibujo del rol y el sexo. */
function fotoParaGuardar(fotoActual, rol, sexo) {
  if (!fotoVacia(fotoActual) && !esArchivoPerfilDefecto(fotoActual)) {
    return String(fotoActual).trim();
  }
  if (rol === 'apoderado' && sexo && typeof sexo === 'object') {
    return archivoApoderado(sexo);
  }
  return archivoPerfilDefecto(rol, sexo);
}

function fotoNombreDeSesion(row) {
  const tipo = String(row?.tipo || '').toUpperCase();
  const personalId = parseInt(row?.personal_id, 10) || 0;
  const alumnoId = parseInt(row?.alumno_id, 10) || 0;
  const apoderadoId = parseInt(row?.apoderado_id, 10) || 0;
  if (tipo === 'ALUMNO' || (alumnoId && tipo !== 'APODERADO' && !personalId)) {
    return fotoParaGuardar(row.alumno_foto, 'alumno', row.alumno_sexo);
  }
  if (tipo === 'APODERADO' || (apoderadoId && !personalId)) {
    if (!fotoVacia(row.apoderado_foto) && !esArchivoPerfilDefecto(row.apoderado_foto)) {
      return String(row.apoderado_foto).trim();
    }
    return archivoApoderado({
      parentesco: row.apoderado_parentesco,
      nombres: row.apoderado_nombres,
      sexo: row.apoderado_sexo,
    });
  }
  if (personalId) return fotoParaGuardar(row.personal_foto, 'maestro', row.personal_sexo);
  if (alumnoId) return fotoParaGuardar(row.alumno_foto, 'alumno', row.alumno_sexo);
  return archivoPerfilDefecto('maestro', 0);
}

module.exports = {
  archivoPerfilDefecto,
  archivoApoderado,
  esArchivoPerfilDefecto,
  esFemeninoSexo,
  esFemeninoApoderado,
  esFemeninoPorNombre,
  fotoParaGuardar,
  fotoNombreDeSesion,
  fotoVacia,
};
