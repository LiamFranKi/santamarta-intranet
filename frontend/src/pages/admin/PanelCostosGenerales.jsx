import React, { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import AddRounded from '@mui/icons-material/AddRounded';
import CloseRounded from '@mui/icons-material/CloseRounded';
import DeleteOutlineRounded from '@mui/icons-material/DeleteOutlineRounded';
import EditOutlined from '@mui/icons-material/EditOutlined';
import Swal from 'sweetalert2';
import api from '../../services/api';

const vacio = { id: null, descripcion: '', matricula: '', pension: '' };

export default function PanelCostosGenerales() {
  const [lista, setLista] = useState([]);
  const [form, setForm] = useState(vacio);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);

  const cargar = useCallback(async () => {
    setCargando(true);
    try {
      const { data } = await api.get('/admin/usuarios/costos-generales');
      setLista(Array.isArray(data?.costos) ? data.costos : []);
    } catch (e) {
      Swal.fire({ icon: 'error', text: e.response?.data?.error || 'No se pudo cargar la lista de tarifas' });
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  useEffect(() => {
    if (!modalAbierto) return undefined;
    const onKey = (ev) => {
      if (ev.key === 'Escape' && !guardando) setModalAbierto(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modalAbierto, guardando]);

  const abrirNuevo = () => {
    setForm(vacio);
    setModalAbierto(true);
  };

  const abrirEditar = (row) => {
    setForm({
      id: row.id,
      descripcion: row.descripcion || '',
      matricula: row.matricula,
      pension: row.pension,
    });
    setModalAbierto(true);
  };

  const cerrar = () => {
    if (guardando) return;
    setModalAbierto(false);
  };

  const guardar = async () => {
    setGuardando(true);
    try {
      const body = {
        descripcion: form.descripcion,
        matricula: form.matricula,
        pension: form.pension,
      };
      if (form.id) await api.put(`/admin/usuarios/costos-generales/${form.id}`, body);
      else await api.post('/admin/usuarios/costos-generales', body);
      setModalAbierto(false);
      setForm(vacio);
      await cargar();
    } catch (e) {
      Swal.fire({ icon: 'error', text: e.response?.data?.error || 'No se pudo guardar la tarifa' });
    } finally {
      setGuardando(false);
    }
  };

  const eliminar = async (row) => {
    const ok = await Swal.fire({
      icon: 'warning',
      title: 'Quitar esta tarifa',
      text: row.descripcion,
      showCancelButton: true,
      confirmButtonText: 'Quitar',
      cancelButtonText: 'Cancelar',
    });
    if (!ok.isConfirmed) return;
    try {
      await api.delete(`/admin/usuarios/costos-generales/${row.id}`);
      await cargar();
    } catch (e) {
      Swal.fire({ icon: 'info', text: e.response?.data?.error || 'No se pudo quitar la tarifa' });
    }
  };

  const moneda = (n) => `S/ ${Number(n || 0).toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  const modal = modalAbierto ? createPortal(
    <div className="cfg-tarifas-overlay" onClick={cerrar} role="presentation">
      <div
        className="cfg-tarifas-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cfg-tarifas-titulo"
        onClick={(ev) => ev.stopPropagation()}
      >
        <div className="cfg-tarifas-modal-head">
          <h3 id="cfg-tarifas-titulo">{form.id ? 'Editar tarifa' : 'Nueva tarifa'}</h3>
          <button type="button" className="cfg-tarifas-cerrar" onClick={cerrar} aria-label="Cerrar">
            <CloseRounded fontSize="small" />
          </button>
        </div>
        <div className="cfg-tarifas-modal-body">
          <label className="cfg-tarifas-campo">
            <span>Nombre</span>
            <input
              type="text"
              value={form.descripcion}
              autoFocus
              onChange={(e) => setForm((f) => ({ ...f, descripcion: e.target.value }))}
              placeholder="Costo Inicial Nuevo"
            />
          </label>
          <div className="cfg-tarifas-montos">
            <label className="cfg-tarifas-campo">
              <span>Matrícula</span>
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.matricula}
                onChange={(e) => setForm((f) => ({ ...f, matricula: e.target.value }))}
              />
            </label>
            <label className="cfg-tarifas-campo">
              <span>Pensión mensual</span>
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.pension}
                onChange={(e) => setForm((f) => ({ ...f, pension: e.target.value }))}
              />
            </label>
          </div>
          <p className="cfg-tarifas-nota">
            Si esta tarifa ya está en matrículas, el monto nuevo pasa a ser el de esos alumnos.
          </p>
        </div>
        <div className="cfg-tarifas-modal-foot">
          <button type="button" className="cfg-tarifas-btn cfg-tarifas-btn--ghost" onClick={cerrar} disabled={guardando}>
            Cancelar
          </button>
          <button type="button" className="cfg-tarifas-btn cfg-tarifas-btn--primary" onClick={guardar} disabled={guardando}>
            {guardando ? 'Guardando…' : 'Guardar'}
          </button>
        </div>
      </div>
    </div>,
    document.body
  ) : null;

  return (
    <div className="config-panel-card cfg-tarifas">
      <div className="config-panel-card-header config-panel-card-header--violet cfg-tarifas-head">
        <span className="config-panel-card-ico" aria-hidden="true">S/</span>
        <span>Tarifas del colegio</span>
        <button type="button" className="cfg-tarifas-nuevo" onClick={abrirNuevo}>
          <AddRounded fontSize="small" />
          Nuevo
        </button>
      </div>
      <div className="config-section">
        <p className="config-section-desc">
          Esta lista es la de Matrículas, en «Tarifa del colegio (GENERAL)».
        </p>
        <div className="config-table-wrap">
          <table className="cfg-tarifas-table">
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Matrícula</th>
                <th>Pensión</th>
                <th className="cfg-tarifas-col-acc">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {cargando ? (
                <tr><td colSpan={4} className="cfg-tarifas-vacio">Cargando…</td></tr>
              ) : lista.length === 0 ? (
                <tr><td colSpan={4} className="cfg-tarifas-vacio">Todavía no hay tarifas. Use Nuevo para agregar la primera.</td></tr>
              ) : lista.map((row) => (
                <tr key={row.id}>
                  <td className="cfg-tarifas-nombre">{row.descripcion}</td>
                  <td className="cfg-tarifas-money">{moneda(row.matricula)}</td>
                  <td className="cfg-tarifas-money">{moneda(row.pension)}</td>
                  <td className="cfg-tarifas-col-acc">
                    <div className="cfg-tarifas-actions">
                      <button type="button" className="cfg-tarifas-icon cfg-tarifas-icon--edit" onClick={() => abrirEditar(row)} aria-label={`Editar ${row.descripcion}`} title="Editar">
                        <EditOutlined fontSize="small" />
                      </button>
                      <button type="button" className="cfg-tarifas-icon cfg-tarifas-icon--del" onClick={() => eliminar(row)} aria-label={`Quitar ${row.descripcion}`} title="Quitar">
                        <DeleteOutlineRounded fontSize="small" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {modal}
    </div>
  );
}
