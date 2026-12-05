import PersonalBannerBadgeOutlined from '@mui/icons-material/BadgeOutlined';
import React, { useEffect, useState } from 'react';
import DashboardLayout from '../components/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { exportarCarnetPersonalPdf, generarImagenCarnetPersonal } from '../utils/carnetQrPersonalPdf';
import './DocenteQR.css';

function DocenteQR() {
  const { user } = useAuth();
  const rol = user?.tipo;
  const [datos, setDatos] = useState(null);
  const [imagen, setImagen] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let activa = true;
    const cargar = async () => {
      try {
        const { data } = await api.get('/auth/mi-carnet');
        if (!activa) return;
        setDatos(data);
        const carnet = await generarImagenCarnetPersonal({
          qr: data.qr,
          nombres: data.nombres,
          apellidos: data.apellidos,
          dni: data.dni,
          cargo: data.cargo,
          rol,
          foto_url: data.foto_url,
          email: data.email,
          telefono: data.telefono,
        });
        if (activa) setImagen(carnet);
      } catch (err) {
        if (activa) {
          setError(err?.response?.data?.error || 'No se pudo cargar tu carné.');
        }
      }
    };
    cargar();
    return () => { activa = false; };
  }, [rol]);

  const descargar = () => {
    if (!imagen || !datos) return;
    try {
      exportarCarnetPersonalPdf(imagen, datos);
    } catch {
      setError('No se pudo descargar el PDF.');
    }
  };

  return (
    <DashboardLayout>
      <div className="docente-qr">
        <div className="page-header">
          <h1 className="sms-personal-banner-title"><span className="sms-personal-banner-icon" aria-hidden="true"><PersonalBannerBadgeOutlined /></span><span>Carnet QR</span></h1>
          <p>Carné de personal para registrar la asistencia. Imprime el PDF al 100 %.</p>
        </div>
        {error && <p className="mi-qr-estado" role="alert">{error}</p>}
        {!imagen && !error && <p className="mi-qr-estado">Preparando carné…</p>}
        {imagen && (
          <div className="mi-qr-panel">
            <img
              className="mi-qr-carnet"
              src={imagen}
              alt={'Carné de Santa Marta School de ' + [datos?.nombres, datos?.apellidos].filter(Boolean).join(' ')}
            />
            <button type="button" className="mi-qr-descargar" onClick={descargar}>
              Descargar PDF
            </button>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

export default DocenteQR;
