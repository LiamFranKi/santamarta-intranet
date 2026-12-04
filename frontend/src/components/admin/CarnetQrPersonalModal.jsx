import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { fotoUsuarioAdmin } from '../../utils/adminUsuariosFoto';
import { exportarCarnetPersonalPdf, generarImagenCarnetPersonal } from '../../utils/carnetQrPersonalPdf';
import api from '../../services/api';
import './CarnetQrPersonalModal.css';

const perfiles = {
  personal: { titulo: 'del personal', recurso: 'equipo', etiqueta: 'Personal' },
  alumno: { titulo: 'del alumno', recurso: 'alumnos', etiqueta: 'Alumno' },
  apoderado: { titulo: 'del apoderado', recurso: 'apoderados', etiqueta: 'Apoderado' },
};

async function cargarDatosCarnetAlumno(id) {
  const ruta = '/admin/usuarios/alumnos/' + id;
  const [ficha, matriculas, familiares] = await Promise.all([
    api.get(ruta),
    api.get(ruta + '/matriculas'),
    api.get(ruta + '/apoderados'),
  ]);
  const alumno = ficha.data;
  const matricula = (matriculas.data?.data || [])
    .filter((item) => Number(item.estado) === 0)
    .sort((a, b) => Number(b.anio || 0) - Number(a.anio || 0))[0];
  const apoderado = (familiares.data?.data || [])[0];
  const detalle = apoderado
    ? await api.get('/admin/usuarios/apoderados/' + apoderado.id).then(({ data }) => data).catch(() => null)
    : null;

  return {
    perfil: 'alumno',
    qr: alumno.qr_data || String(alumno.nro_documento || '').trim() || ('ALUMNO-' + id),
    nombres: alumno.nombres,
    apellidos: [alumno.apellido_paterno, alumno.apellido_materno].filter(Boolean).join(' '),
    dni: alumno.nro_documento,
    foto_url: fotoUsuarioAdmin(alumno.foto),
    avatar_url: alumno.avatar_asignado_url,
    grupo: [matricula?.nivel_nombre, matricula?.grado && (matricula.grado + '°'), matricula?.seccion].filter(Boolean).join(' '),
    apoderado: [apoderado?.nombres, apoderado?.apellido_paterno, apoderado?.apellido_materno].filter(Boolean).join(' '),
    telefono: apoderado?.telefono_celular || detalle?.telefono_celular || detalle?.telefono_fijo,
    direccion: detalle?.direccion || alumno.direccion,
  };
}

async function cargarCarnetApoderado(id, sigueAbierto) {
  const { data } = await api.get('/admin/usuarios/apoderados/' + id + '/detalle');
  const hijos = (data.hijos || []).map((hijo) => ({
    nombre: [hijo.nombres, hijo.apellido_paterno, hijo.apellido_materno].filter(Boolean).join(' '),
    grupo: [hijo.nivel_nombre, hijo.grado && (hijo.grado + '°'), hijo.seccion].filter(Boolean).join(' '),
  }));
  const datos = {
    perfil: 'apoderado',
    qr: 'APODERADO-' + id,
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

export default function CarnetQrPersonalModal({ persona, qr, perfil = 'personal', onClose }) {
  const { titulo, recurso, etiqueta } = perfiles[perfil];
  const [imagenes, setImagenes] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    let activa = true;
    const prepararCarnet = async () => {
      const esPersonal = perfil === 'personal';
      if (perfil === 'alumno') {
        const datos = await cargarDatosCarnetAlumno(persona.id);
        return activa ? generarImagenCarnetPersonal(datos) : '';
      }
      if (perfil === 'apoderado') return cargarCarnetApoderado(persona.id, () => activa);
      const email = String(persona.email || '').trim();
      const celular = String(persona.telefono_celular || '').trim();
      const necesitaDetalle = esPersonal && (!email || !celular);
      const detalle = necesitaDetalle
        ? await api.get('/admin/usuarios/' + recurso + '/' + persona.id).then(({ data }) => data).catch(() => null)
        : null;
      if (!activa) return '';
      const datos = { ...persona, ...detalle };
      const documento = String(datos.nro_documento || '').trim();
      const codigo = qr || String(datos.login_usuario || '').trim() || documento || ('DOCENTE-' + datos.id);
      return generarImagenCarnetPersonal({
        qr: codigo,
        perfil,
        nombres: datos.nombres,
        apellidos: datos.apellidos || [datos.apellido_paterno, datos.apellido_materno].filter(Boolean).join(' '),
        dni: documento || (esPersonal ? datos.login_usuario : ''),
        cargo: esPersonal ? datos.cargo || datos.usuario_tipo : etiqueta,
        rol: datos.usuario_tipo,
        foto_url: fotoUsuarioAdmin(datos.foto),
        email: esPersonal ? email || String(detalle?.email || '').trim() : '',
        telefono: esPersonal ? [celular, detalle?.telefono_celular, persona.telefono_fijo, detalle?.telefono_fijo]
          .map((valor) => String(valor || '').trim()).find(Boolean) : '',
      });
    };
    prepararCarnet().then((resultado) => {
      if (activa) setImagenes(Array.isArray(resultado) ? resultado : [resultado]);
    }).catch(() => {
      if (activa) setError('No se pudo preparar el carné. Cierra esta ventana y vuelve a abrirla.');
    });
    return () => { activa = false; };
  }, [persona, qr, perfil, recurso, etiqueta]);

  const imprimir = () => {
    try {
      exportarCarnetPersonalPdf(imagenes, { ...persona, apellidos: persona.apellidos || [persona.apellido_paterno, persona.apellido_materno].filter(Boolean).join(' ') });
    } catch {
      setError('No se pudo descargar el PDF.');
    }
  };

  return createPortal(
    <div className="carnet-per-overlay" onClick={onClose}>
      <div className="carnet-per-dialog" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="carnet-per-titulo">
        <div className="carnet-per-dialog-head">
          <h2 id="carnet-per-titulo">Carnet QR {titulo}</h2>
          <button type="button" className="carnet-per-x" onClick={onClose} aria-label="Cerrar">×</button>
        </div>
        {imagenes.length ? (
          imagenes.map((imagen, indice) => (
            <img key={indice} className="carnet-per-card" src={imagen} alt={`Carné de Santa Marta School, página ${indice + 1} de ${imagenes.length}`} />
          ))
        ) : !error && <p className="carnet-per-nota" role="status">Preparando carné…</p>}
        {error && <p className="carnet-per-nota" role="alert">{error}</p>}
        <p className="carnet-per-nota">PDF de 90 × 60 mm. Para conservar el tamaño, imprime al 100 %.</p>
        <div className="carnet-per-actions">
          <button type="button" className="carnet-per-btn carnet-per-btn-sec" onClick={onClose}>Cerrar</button>
          <button type="button" className="carnet-per-btn carnet-per-btn-pri" onClick={imprimir} disabled={!imagenes.length}>Descargar PDF</button>
        </div>
      </div>
    </div>,
    document.body
  );
}
