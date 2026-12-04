import BannerAssignmentOutlined from '@mui/icons-material/AssignmentOutlined';
import React, { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import DashboardLayout from '../../components/DashboardLayout';
import api from '../../services/api';
import EditOutlined from '@mui/icons-material/EditOutlined';
import DeleteOutline from '@mui/icons-material/DeleteOutline';
import './AdminActividades.css';
import '../DocenteActividades.css';
import '../DocenteGrupos.css';
import Swal from 'sweetalert2';
import { crearFechaLima, datetimeLocalAMysql, mysqlADatetimeLocal } from '../../utils/fechaLima';

const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const fechaCorta = new Intl.DateTimeFormat('es-PE', { day: 'numeric', month: 'short' });
const horaCorta = new Intl.DateTimeFormat('es-PE', { hour: '2-digit', minute: '2-digit' });

function AdminActividades() {
  const [loading, setLoading] = useState(true);
  const [errorCarga, setErrorCarga] = useState(false);
  const [todasLasActividades, setTodasLasActividades] = useState([]);
  const [mesSeleccionado, setMesSeleccionado] = useState(null);
  const [anio, setAnio] = useState(new Date().getFullYear());
  const [mostrarModal, setMostrarModal] = useState(false);
  const [actividadEditando, setActividadEditando] = useState(null);
  const [formulario, setFormulario] = useState({
    descripcion: '',
    lugar: '',
    detalles: '',
    fecha_inicio: '',
    fecha_fin: ''
  });

  const cargarTodasLasActividades = useCallback(async () => {
    setLoading(true);
    setErrorCarga(false);
    try {
      const anioActual = new Date().getFullYear();
      const { data } = await api.get('/docente/actividades', { params: { anio: anioActual } });
      setTodasLasActividades(data.actividades || []);
      setAnio(Number(data.anio) || anioActual);
    } catch {
      setErrorCarga(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    cargarTodasLasActividades();
  }, [cargarTodasLasActividades]);

  const abrirModalCrear = () => {
    setActividadEditando(null);
    setFormulario({
      descripcion: '',
      lugar: '',
      detalles: '',
      fecha_inicio: '',
      fecha_fin: ''
    });
    setMostrarModal(true);
  };

  const abrirModalEditar = (actividad) => {
    setActividadEditando(actividad);
    setFormulario({
      descripcion: actividad.descripcion || '',
      lugar: actividad.lugar || '',
      detalles: actividad.detalles || '',
      fecha_inicio: mysqlADatetimeLocal(actividad.fecha_inicio),
      fecha_fin: mysqlADatetimeLocal(actividad.fecha_fin || actividad.fecha_inicio)
    });
    setMostrarModal(true);
  };

  const cerrarModal = () => {
    setMostrarModal(false);
    setActividadEditando(null);
    setFormulario({
      descripcion: '',
      lugar: '',
      detalles: '',
      fecha_inicio: '',
      fecha_fin: ''
    });
  };

  const handleGuardarActividad = async (e) => {
    e.preventDefault();
    
    try {
      const datosEnviar = {
        ...formulario,
        fecha_inicio: datetimeLocalAMysql(formulario.fecha_inicio),
        fecha_fin: formulario.fecha_fin ? datetimeLocalAMysql(formulario.fecha_fin) : null
      };

      if (actividadEditando) {
        // Editar
        const response = await api.put(`/docente/actividades/${actividadEditando.id}`, datosEnviar);
        
        if (response.data.success) {
          Swal.fire({
            icon: 'success',
            title: '¡Éxito!',
            text: 'Actividad actualizada correctamente',
            timer: 2000,
            showConfirmButton: false
          });
          cerrarModal();
          cargarTodasLasActividades();
        }
      } else {
        // Crear
        const response = await api.post('/docente/actividades', datosEnviar);
        
        if (response.data.success) {
          Swal.fire({
            icon: 'success',
            title: '¡Éxito!',
            text: 'Actividad creada correctamente',
            timer: 2000,
            showConfirmButton: false
          });
          cerrarModal();
          cargarTodasLasActividades();
        }
      }
    } catch (error) {
      console.error('Error guardando actividad:', error);
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: error.response?.data?.error || 'Error al guardar actividad'
      });
    }
  };

  const handleEliminarActividad = async (actividad) => {
    const result = await Swal.fire({
      title: '¿Estás seguro?',
      text: `¿Deseas eliminar la actividad "${actividad.descripcion}"?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#6b7280',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar'
    });

    if (result.isConfirmed) {
      try {
        const response = await api.delete(`/docente/actividades/${actividad.id}`);
        
        if (response.data.success) {
          Swal.fire({
            icon: 'success',
            title: '¡Eliminado!',
            text: 'Actividad eliminada correctamente',
            timer: 2000,
            showConfirmButton: false
          });
          cargarTodasLasActividades();
        }
      } catch (error) {
        console.error('Error eliminando actividad:', error);
        Swal.fire({
          icon: 'error',
          title: 'Error',
          text: error.response?.data?.error || 'Error al eliminar actividad'
        });
      }
    }
  };

  const inicioMes = mesSeleccionado === null ? null : new Date(anio, mesSeleccionado, 1);
  const siguienteMes = mesSeleccionado === null ? null : new Date(anio, mesSeleccionado + 1, 1);
  const agenda = todasLasActividades
    .map((actividad) => {
      const inicio = crearFechaLima(actividad.fecha_inicio);
      const fin = crearFechaLima(actividad.fecha_fin);
      return { actividad, inicio, fin: fin && fin >= inicio ? fin : null };
    })
    .filter(({ inicio, fin }) => inicio && (!inicioMes || (inicio < siguienteMes && (fin || inicio) >= inicioMes)))
    .sort((a, b) => a.inicio - b.inicio);

  return (
    <DashboardLayout>
      <div className="docente-actividades admin-activities">
        <header className="actividades-header sms-action-banner">
          <span className="sms-banner-icon sms-banner-icon--added" aria-hidden="true"><BannerAssignmentOutlined /></span>
          <div className="sms-action-banner-copy">
            <h1 className="actividades-title">
              <span className="title-icon sms-banner-icon-legacy">📅</span>
              Calendario de Actividades
            </h1>
            <p className="actividades-subtitle">
              Año Académico {anio}
            </p>
          </div>
          <button
            type="button"
            className="btn-crear-actividad btn-primary"
            onClick={abrirModalCrear}
          >
            Crear actividad
          </button>
        </header>

        <section className="admin-activities-agenda" aria-labelledby="actividades-agenda" aria-busy={loading}>
          <div className="admin-activities-toolbar">
            <div>
              <h2 id="actividades-agenda">Agenda de actividades</h2>
              {!loading && !errorCarga && (
                <p aria-live="polite">{agenda.length} {agenda.length === 1 ? 'actividad' : 'actividades'}</p>
              )}
            </div>
            <label className="admin-activities-month">
              <span>Mes</span>
              <select value={mesSeleccionado ?? ''} onChange={(e) => setMesSeleccionado(e.target.value === '' ? null : Number(e.target.value))}>
                <option value="">Todo el año</option>
                {MESES.map((nombre, indice) => <option key={nombre} value={indice}>{nombre}</option>)}
              </select>
            </label>
          </div>

          {loading ? (
            <p className="admin-activities-state" role="status">Cargando actividades…</p>
          ) : errorCarga ? (
            <div className="admin-activities-state" role="alert">
              <p>No se pudo cargar la agenda.</p>
              <button className="btn-primary" type="button" onClick={cargarTodasLasActividades}>Reintentar</button>
            </div>
          ) : agenda.length === 0 ? (
            <div className="admin-activities-state">
              <BannerAssignmentOutlined aria-hidden="true" />
              <h3>No hay actividades programadas</h3>
              <p>{mesSeleccionado === null ? 'Año académico ' + anio : MESES[mesSeleccionado] + ' de ' + anio}</p>
            </div>
          ) : (
            <ul className="admin-activities-list">
              {agenda.map(({ actividad, inicio, fin }) => {
                const variosDias = fin && fin.toDateString() !== inicio.toDateString();
                return (
                  <li className="admin-activities-item" key={actividad.id}>
                    <div className="admin-activities-date">
                      <strong>{inicio.getDate()}</strong>
                      <span>{MESES[inicio.getMonth()].slice(0, 3)}</span>
                    </div>
                    <div className="admin-activities-copy">
                      <h3>{actividad.descripcion}</h3>
                      <p>
                        {variosDias ? fechaCorta.format(inicio) + ' – ' + fechaCorta.format(fin) + ' · ' : ''}
                        {horaCorta.format(inicio)}{fin && fin > inicio ? ' – ' + horaCorta.format(fin) : ''}
                      </p>
                      {actividad.lugar && <p>{actividad.lugar}</p>}
                      {actividad.detalles && <p>{actividad.detalles}</p>}
                    </div>
                    <div className="admin-activities-actions">
                      <button type="button" onClick={() => abrirModalEditar(actividad)} aria-label={'Editar ' + actividad.descripcion} title="Editar">
                        <EditOutlined aria-hidden="true" />
                      </button>
                      <button type="button" onClick={() => handleEliminarActividad(actividad)} aria-label={'Eliminar ' + actividad.descripcion} title="Eliminar">
                        <DeleteOutline aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {/* Modal de Crear/Editar Actividad */}
      {mostrarModal && createPortal(
        <div 
          className="modal-mensaje-overlay" 
          onClick={cerrarModal}
          style={{ zIndex: 100000 }}
        >
          <div 
            className="modal-mensaje-container" 
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-actividad-title"
            style={{ maxWidth: '700px' }}
          >
            <div className="modal-mensaje-header">
              <h2 id="modal-actividad-title">
                {actividadEditando ? '✏️ Editar Actividad' : '➕ Crear Nueva Actividad'}
              </h2>
              <button
                className="modal-mensaje-close"
                onClick={cerrarModal}
                type="button"
                aria-label="Cerrar modal"
              >
                ✕
              </button>
            </div>

            <div className="modal-mensaje-body">
              <form onSubmit={handleGuardarActividad}>
                <div className="form-group">
                  <label>Descripción *</label>
                  <input
                    type="text"
                    required
                    value={formulario.descripcion}
                    onChange={(e) => setFormulario({...formulario, descripcion: e.target.value})}
                    className="form-input"
                    placeholder="Ej: Reunión de padres de familia"
                  />
                </div>
                <div className="form-group">
                  <label>Lugar</label>
                  <input
                    type="text"
                    value={formulario.lugar}
                    onChange={(e) => setFormulario({...formulario, lugar: e.target.value})}
                    className="form-input"
                    placeholder="Ej: Auditorio principal"
                  />
                </div>
                <div className="form-group">
                  <label>Detalles</label>
                  <textarea
                    value={formulario.detalles}
                    onChange={(e) => setFormulario({...formulario, detalles: e.target.value})}
                    rows="4"
                    className="form-input"
                    placeholder="Información adicional sobre la actividad..."
                  />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label>Fecha Inicio *</label>
                    <input
                      type="datetime-local"
                      required
                      value={formulario.fecha_inicio}
                      onChange={(e) => setFormulario({...formulario, fecha_inicio: e.target.value})}
                      className="form-input"
                    />
                  </div>
                  <div className="form-group">
                    <label>Fecha Fin</label>
                    <input
                      type="datetime-local"
                      value={formulario.fecha_fin}
                      onChange={(e) => setFormulario({...formulario, fecha_fin: e.target.value})}
                      className="form-input"
                    />
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end', marginTop: '1.5rem' }}>
                  <button
                    type="button"
                    onClick={cerrarModal}
                    style={{
                      padding: '0.75rem 1.5rem',
                      background: '#f3f4f6',
                      color: '#374151',
                      border: 'none',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      fontSize: '1rem',
                      fontWeight: '600'
                    }}
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    style={{
                      padding: '0.75rem 1.5rem',
                      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                      color: 'white',
                      border: 'none',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      fontSize: '1rem',
                      fontWeight: '600'
                    }}
                  >
                    {actividadEditando ? 'Guardar Cambios' : 'Crear Actividad'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>,
        document.body
      )}
    </DashboardLayout>
  );
}

export default AdminActividades;
