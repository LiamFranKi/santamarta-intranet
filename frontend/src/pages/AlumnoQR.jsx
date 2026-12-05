import AlumnoBannerBadgeOutlined from '@mui/icons-material/BadgeOutlined';
import React, { useEffect, useState } from 'react';
import DashboardLayout from '../components/DashboardLayout';
import api from '../services/api';
import Swal from 'sweetalert2';
import { datosCarnetQrAlumno } from '../utils/carnetQrPdf';
import { generarCarnetApoderado } from '../utils/carnetQrApoderado';
import { exportarCarnetPersonalPdf, generarImagenCarnetPersonal } from '../utils/carnetQrPersonalPdf';
import './AlumnoQR.css';

async function cargarCarnetAlumno(sigueAbierto) {
  const { data } = await api.get('/alumno/qr');
  if (!sigueAbierto()) return null;
  const persona = datosCarnetQrAlumno(data);
  return { persona, imagenes: [await generarImagenCarnetPersonal(persona)] };
}

async function cargarCarnetApoderado(sigueAbierto) {
  const [perfil, familia] = await Promise.all([api.get('/apoderado/perfil'), api.get('/apoderado/hijos')]);
  if (!sigueAbierto()) return null;
  const ficha = perfil.data;
  const hijos = [...new Map(familia.data.hijos.map(hijo => [hijo.id, hijo])).values()];
  const persona = {
    nombres: ficha.nombres,
    apellidos: [ficha.apellido_paterno, ficha.apellido_materno].filter(Boolean).join(' '),
  };
  const imagenes = await generarCarnetApoderado({ ...ficha, hijos }, sigueAbierto);
  return { persona, imagenes };
}

function CarnetQrPerfil({ cargarCarnet, descripcion }) {
  const [carnet, setCarnet] = useState(null);
  const [estado, setEstado] = useState('cargando');

  useEffect(() => {
    let activo = true;

    async function cargar() {
      try {
        const resultado = await cargarCarnet(() => activo);
        if (activo && resultado) {
          setCarnet(resultado);
          setEstado('listo');
        }
      } catch {
        if (activo) setEstado('error');
      }
    }

    cargar();
    return () => { activo = false; };
  }, [cargarCarnet]);

  function descargar() {
    try {
      exportarCarnetPersonalPdf(carnet.imagenes, carnet.persona);
    } catch {
      Swal.fire({ icon: 'error', title: 'Error', text: 'No se pudo generar el PDF.' });
    }
  }

  return (
    <DashboardLayout>
      <section className="alumno-qr">
        <header className="alumno-qr-header">
          <h1 className="sms-personal-banner-title"><span className="sms-personal-banner-icon" aria-hidden="true"><AlumnoBannerBadgeOutlined /></span><span>Carnet QR</span></h1>
          {carnet && <button type="button" className="alumno-qr-exportar" onClick={descargar}>Descargar PDF</button>}
        </header>
        {estado === 'cargando' && <p role="status">Preparando carnet…</p>}
        {estado === 'error' && <p role="alert">No se pudo cargar el carnet QR.</p>}
        {carnet && (
          <>
            {carnet.imagenes.map((imagen, indice) => (
              <img key={indice} className="alumno-qr-carnet" src={imagen}
                alt={carnet.imagenes.length > 1 ? descripcion + ' · página ' + (indice + 1) : descripcion} />
            ))}
            <p>PDF de 90 × 60 mm. Imprime al 100 % para conservar el tamaño.</p>
          </>
        )}
      </section>
    </DashboardLayout>
  );
}

export default function AlumnoQR() {
  return <CarnetQrPerfil cargarCarnet={cargarCarnetAlumno} descripcion="Credencial del alumno con su QR de asistencia" />;
}

export function ApoderadoQR() {
  return <CarnetQrPerfil cargarCarnet={cargarCarnetApoderado} descripcion="Credencial del apoderado con su QR de identificación" />;
}
