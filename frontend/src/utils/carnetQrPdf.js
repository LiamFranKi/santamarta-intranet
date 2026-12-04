import { jsPDF } from 'jspdf';
import { CARD_W, CARD_H, generarImagenCarnetPersonal } from './carnetQrPersonalPdf';

export function datosCarnetQrAlumno(ficha) {
  return {
    perfil: 'alumno',
    qr: ficha.qr_data || ficha.nro_documento,
    nombres: ficha.nombres,
    apellidos: [ficha.apellido_paterno, ficha.apellido_materno].filter(Boolean).join(' '),
    dni: ficha.nro_documento,
    grupo: ficha.grupo,
    apoderado: ficha.apoderado_nombre,
    telefono: ficha.apoderado_celular,
    direccion: ficha.direccion,
    avatar_url: ficha.avatar_asignado_url,
    foto_base64: ficha.foto_base64,
    foto_url: ficha.foto_url,
    logo_base64: ficha.logo_base64,
    logo_url: ficha.logo_url,
  };
}

const COLUMNAS = 2;
const POR_HOJA = 8;
const MARGEN = 10;
const SEPARACION_X = 10;
const SEPARACION_Y = 8;

export async function exportGrupoCarnetsPdfA4(carnets, { fileBase = 'Carnets_QR_grupo' } = {}) {
  if (!Array.isArray(carnets) || carnets.length === 0) {
    throw new Error('No hay carnets para exportar');
  }

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  for (let i = 0; i < carnets.length; i += 1) {
    const posicion = i % POR_HOJA;
    if (i > 0 && posicion === 0) doc.addPage();
    const x = MARGEN + (posicion % COLUMNAS) * (CARD_W + SEPARACION_X);
    const y = MARGEN + Math.floor(posicion / COLUMNAS) * (CARD_H + SEPARACION_Y);
    const datos = datosCarnetQrAlumno(carnets[i]);
    const imagen = await generarImagenCarnetPersonal(datos, { escala: 12 });
    doc.addImage(imagen, 'PNG', x, y, CARD_W, CARD_H, undefined, 'FAST');
  }

  doc.save(fileBase + '_' + Date.now() + '.pdf');
}
