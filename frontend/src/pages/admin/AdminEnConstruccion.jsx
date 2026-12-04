import React from 'react';
import ConstructionOutlined from '@mui/icons-material/ConstructionOutlined';
import DashboardLayout from '../../components/DashboardLayout';
import './AdminUsuarios.css';

export default function AdminEnConstruccion({ titulo }) {
  return (
    <DashboardLayout>
      <div className="admin-usu-wrap">
        <header className="admin-usu-header sms-action-banner">
          <span className="sms-banner-icon sms-banner-icon--added" aria-hidden="true"><ConstructionOutlined /></span>
          <div className="sms-action-banner-copy"><h1>{titulo}</h1></div>
        </header>
        <section className="sms-comms-panel" aria-label={titulo}>
          <div className="sms-comms-empty">
            <ConstructionOutlined aria-hidden="true" />
            <p>Esta sección está en construcción.</p>
          </div>
        </section>
      </div>
    </DashboardLayout>
  );
}
