import React, { useEffect, useState } from 'react';
import DashboardLayout from '../components/DashboardLayout';
import api from '../services/api';
import Swal from 'sweetalert2';
import { datosCarnetQrAlumno } from '../utils/carnetQrPdf';
import { fotoUsuarioAdmin } from '../utils/adminUsuariosFoto';
import { exportarCarnetPersonalPdf, generarImagenCarnetPersonal } from '../utils/carnetQrPersonalPdf';
import './AlumnoQR.css';

function datosCarnetApoderado(ficha) {
  if (!ficha.id) throw new Error('No se encontró la ficha del apoderado.');
  return {
    perfil: 'apoderado',
    qr: 'APODERADO-' + ficha.id,
    nombres: ficha.nombres,
    apellidos: [ficha.apellido_paterno, ficha.apellido_materno].filter(Boolean).join(' '),
    dni: ficha.nro_documento,
    cargo: 'Apoderado',
    foto_url: fotoUsuarioAdmin(ficha.foto),
  };
}

function CarnetQrPerfil({ ruta, prepararDatos, descripcion }) {
  const [carnet, setCarnet] = useState(null);
  const [estado, setEstado] = useState('cargando');

  useEffect(() => {
    let activo = true;

    async function cargar() {
      try {
        const { data } = await api.get(ruta);
        if (!activo) return;
        const persona = prepararDatos(data);
        const imagen = await generarImagenCarnetPersonal(persona);
        if (activo) {
          setCarnet({ persona, imagen });
          setEstado('listo');
        }
      } catch {
        if (activo) setEstado('error');
      }
    }

    cargar();
    return () => { activo = false; };
  }, [ruta, prepararDatos]);

  function descargar() {
    try {
      exportarCarnetPersonalPdf(carnet.imagen, carnet.persona);
    } catch {
      Swal.fire({ icon: 'error', title: 'Error', text: 'No se pudo generar el PDF.' });
    }
  }

  return (
    <DashboardLayout>
      <section className="alumno-qr">
        <header className="alumno-qr-header">
          <h1>Carnet QR</h1>
          {carnet && <button type="button" className="alumno-qr-exportar" onClick={descargar}>Descargar PDF</button>}
        </header>
        {estado === 'cargando' && <p role="status">Preparando carnet…</p>}
        {estado === 'error' && <p role="alert">No se pudo cargar el carnet QR.</p>}
        {carnet && (
          <>
            <img className="alumno-qr-carnet" src={carnet.imagen} alt={descripcion} />
            <p>PDF de 90 × 60 mm. Imprime al 100 % para conservar el tamaño.</p>
          </>
        )}
      </section>
    </DashboardLayout>
  );
}

export default function AlumnoQR() {
  return <CarnetQrPerfil ruta="/alumno/qr" prepararDatos={datosCarnetQrAlumno} descripcion="Credencial del alumno con su QR de asistencia" />;
}

export function ApoderadoQR() {
  return <CarnetQrPerfil ruta="/apoderado/perfil" prepararDatos={datosCarnetApoderado} descripcion="Credencial del apoderado con su QR de identificación" />;
}
