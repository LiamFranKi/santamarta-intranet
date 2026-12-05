import { fotoUsuarioAdmin } from './adminUsuariosFoto';
import { generarImagenCarnetPersonal } from './carnetQrPersonalPdf';

export async function generarCarnetApoderado(data, sigueAbierto) {
  if (!data.id) throw new Error('No se encontró la ficha del apoderado.');
  const hijos = (data.hijos || []).map((hijo) => ({
    nombre: [hijo.nombres, hijo.apellido_paterno, hijo.apellido_materno].filter(Boolean).join(' '),
    grupo: [hijo.nivel_nombre, hijo.grado && (hijo.grado + '°'), hijo.seccion].filter(Boolean).join(' '),
  }));
  const datos = {
    perfil: 'apoderado',
    qr: 'APODERADO-' + data.id,
    nombres: data.nombres,
    apellidos: [data.apellido_paterno, data.apellido_materno].filter(Boolean).join(' '),
    dni: data.nro_documento,
    telefono: data.telefono_celular || data.telefono_fijo,
    foto_url: fotoUsuarioAdmin(data.foto),
  };
  const paginas = [];
  const porPagina = 3;
  const total = Math.max(1, Math.ceil(hijos.length / porPagina));
  for (let pagina = 0; pagina < total && sigueAbierto(); pagina++) {
    const inicio = pagina * porPagina;
    paginas.push(await generarImagenCarnetPersonal({
      ...datos,
      hijos: hijos.slice(inicio, inicio + porPagina),
      continuacion: pagina > 0,
    }));
  }
  return paginas;
}
