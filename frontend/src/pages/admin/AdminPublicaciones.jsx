import BannerArticleOutlined from '@mui/icons-material/ArticleOutlined';
import React, { useState } from 'react';
import DashboardLayout from '../../components/DashboardLayout';
import PublicacionFormCard from '../../components/PublicacionFormCard';
import PublicacionesCardFeed from '../../components/PublicacionesCardFeed';
import '../DocenteGrupos.css';
import './AdminPublicaciones.css';

export default function AdminPublicaciones() {
  const [refreshPublicaciones, setRefreshPublicaciones] = useState(0);
  const [mostrarFormulario, setMostrarFormulario] = useState(false);

  return (
    <DashboardLayout>
      <div className="docente-grupos admin-publicaciones-page">
        <header className="page-header sms-action-banner">
          <span className="sms-banner-icon sms-banner-icon--added" aria-hidden="true"><BannerArticleOutlined /></span>
          <div className="sms-action-banner-copy">
            <h1>Publicaciones</h1>
            <p>Comparte avisos con docentes, alumnos y apoderados.</p>
          </div>
          <button
            type="button"
            className="admin-publicaciones-btn"
            aria-expanded={mostrarFormulario}
            onClick={() => setMostrarFormulario((prev) => !prev)}
          >
            {mostrarFormulario ? 'Cancelar' : 'Nueva publicación'}
          </button>
        </header>

        {mostrarFormulario && (
            <div className="grupos-list-section mundo-card admin-publicaciones-form-card">
              <PublicacionFormCard
                onPublicacionCreada={() => {
                  setRefreshPublicaciones((n) => n + 1);
                  setMostrarFormulario(false);
                }}
                onCancel={() => setMostrarFormulario(false)}
              />
            </div>
        )}

        <section className="admin-publicaciones-listado sms-comms-panel" aria-labelledby="admin-feed-title">
          <h2 className="sms-comms-panel-title" id="admin-feed-title">Publicaciones recientes</h2>
          <PublicacionesCardFeed refreshTrigger={refreshPublicaciones} layout="grid" />
        </section>
      </div>
    </DashboardLayout>
  );
}
