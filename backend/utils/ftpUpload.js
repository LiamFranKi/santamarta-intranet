/**
 * Antes este módulo abría SFTP hacia el servidor de otra intranet.
 * Santa Marta Schools guarda los archivos en su propia carpeta Static. No hay subida remota.
 */

async function uploadToPHPServer(file) {
  if (!file) throw new Error('No se proporcionó archivo para subir');
  return file.filename;
}

async function deleteFromPHPServer() {
  return;
}

const UPLOAD_PATHS = {};

module.exports = {
  uploadToPHPServer,
  deleteFromPHPServer,
  UPLOAD_PATHS,
};
