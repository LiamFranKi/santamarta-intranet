import BannerLocationOnOutlined from '@mui/icons-material/LocationOnOutlined';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CircularProgress, IconButton, TextField } from '@mui/material';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import CloseIcon from '@mui/icons-material/Close';
import SaveOutlinedIcon from '@mui/icons-material/SaveOutlined';
import Swal from 'sweetalert2';
import api from '../../services/api';
import './pagosEscolares/AdminPagosEscolares.css';
import './AdminSedes.css';

const EMPTY_SEDE = {
  id: null,
  nombre: '',
  codigo_sunat: '',
  prefijo_boleta: '',
  direccion: '',
};

const EMPTY_CONFIG = {
  serie: 1,
  numero: 1,
  serie_2: 2,
  numero_2: 1,
  serie_3: 3,
  numero_3: 1,
  serie_mora: 1,
  numero_mora: 1,
};

function numField(v) {
  const n = parseInt(v, 10);
  return Number.isFinite(n) && n >= 0 ? String(n) : '0';
}

function ModalShell({ title, onClose, children, footer, wide }) {
  return (
    <div className="as-modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className={`as-modal${wide ? ' as-modal--wide' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="as-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="as-modal__head">
          <h2 id="as-modal-title">{title}</h2>
          <IconButton size="small" onClick={onClose} aria-label="Cerrar">
            <CloseIcon fontSize="small" />
          </IconButton>
        </header>
        <div className="as-modal__body">{children}</div>
        {footer ? <footer className="as-modal__foot">{footer}</footer> : null}
      </div>
    </div>
  );
}

function SerieFila({ label, serie, numero, onSerie, onNumero }) {
  return (
    <div className="as-serie-row">
      <span className="as-serie-row__label">{label}</span>
      <TextField
        size="small"
        label="Serie"
        value={serie}
        onChange={(e) => onSerie(e.target.value.replace(/[^\d]/g, ''))}
        inputProps={{ inputMode: 'numeric' }}
      />
      <TextField
        size="small"
        label="Nº"
        value={numero}
        onChange={(e) => onNumero(e.target.value.replace(/[^\d]/g, ''))}
        inputProps={{ inputMode: 'numeric' }}
      />
    </div>
  );
}

export default function AdminSedes() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filtro, setFiltro] = useState('');
  const [menuId, setMenuId] = useState(null);
  const [sedeForm, setSedeForm] = useState(null);
  const [boletasForm, setBoletasForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const menuRef = useRef(null);

  const cargar = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/sedes');
      setItems(data.items || []);
    } catch (e) {
      Swal.fire({ icon: 'error', title: 'Error', text: e.response?.data?.error || 'No se pudieron cargar las sedes.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  useEffect(() => {
    if (menuId == null) return undefined;
    const onDoc = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuId(null);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [menuId]);

  const filtrados = useMemo(() => {
    const q = filtro.trim().toLowerCase();
    if (!q) return items;
    return items.filter((s) =>
      [s.nombre, s.codigo_sunat, s.prefijo_boleta, s.direccion]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q))
    );
  }, [items, filtro]);

  const abrirNueva = () => setSedeForm({ ...EMPTY_SEDE });
  const abrirEditar = (row) => {
    setMenuId(null);
    setSedeForm({
      id: row.id,
      nombre: row.nombre || '',
      codigo_sunat: row.codigo_sunat || '',
      prefijo_boleta: row.prefijo_boleta || '',
      direccion: row.direccion || '',
    });
  };

  const abrirBoletas = async (row) => {
    setMenuId(null);
    try {
      const { data } = await api.get(`/admin/sedes/${row.id}/boletas`);
      setBoletasForm({
        sede: data.sede || row,
        config: { ...EMPTY_CONFIG, ...(data.config || {}) },
      });
    } catch (e) {
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: e.response?.data?.error || 'No se pudo cargar la configuración de boletas.',
      });
    }
  };

  const guardarSede = async () => {
    if (!sedeForm) return;
    const nombre = String(sedeForm.nombre || '').trim();
    if (!nombre) {
      Swal.fire({ icon: 'warning', title: 'Falta el nombre', text: 'Escriba el nombre de la sede.' });
      return;
    }
    setSaving(true);
    try {
      const payload = {
        nombre,
        codigo_sunat: String(sedeForm.codigo_sunat || '').trim(),
        prefijo_boleta: String(sedeForm.prefijo_boleta || '').trim(),
        direccion: String(sedeForm.direccion || '').trim(),
      };
      if (sedeForm.id) {
        await api.put(`/admin/sedes/${sedeForm.id}`, payload);
      } else {
        await api.post('/admin/sedes', payload);
      }
      setSedeForm(null);
      await cargar();
      Swal.fire({ icon: 'success', title: 'Guardado', timer: 1400, showConfirmButton: false });
    } catch (e) {
      Swal.fire({ icon: 'error', title: 'Error', text: e.response?.data?.error || 'No se pudo guardar la sede.' });
    } finally {
      setSaving(false);
    }
  };

  const guardarBoletas = async () => {
    if (!boletasForm?.sede?.id) return;
    setSaving(true);
    try {
      const c = boletasForm.config || {};
      await api.put(`/admin/sedes/${boletasForm.sede.id}/boletas`, {
        serie: numField(c.serie),
        numero: numField(c.numero),
        serie_2: numField(c.serie_2),
        numero_2: numField(c.numero_2),
        serie_3: numField(c.serie_3),
        numero_3: numField(c.numero_3),
        serie_mora: numField(c.serie_mora),
        numero_mora: numField(c.numero_mora),
      });
      setBoletasForm(null);
      Swal.fire({ icon: 'success', title: 'Configuración guardada', timer: 1400, showConfirmButton: false });
    } catch (e) {
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: e.response?.data?.error || 'No se pudo guardar la configuración.',
      });
    } finally {
      setSaving(false);
    }
  };

  const patchConfig = (key, value) => {
    setBoletasForm((prev) =>
      prev
        ? {
            ...prev,
            config: { ...prev.config, [key]: value },
          }
        : prev
    );
  };

  return (
    <div className="pe-wrap as-page">
      <header className="pe-header">
        <span className="sms-banner-icon sms-banner-icon--added" aria-hidden="true"><BannerLocationOnOutlined /></span>
        <h1>Sedes</h1>
        <p>Lista de sedes y el número siguiente de boleta o nota de débito de cada una.</p>
      </header>

      <div className="as-toolbar">
        <button type="button" className="pe-btn pe-btn--primary pe-btn--icon" onClick={abrirNueva}>
          <AddCircleOutlineIcon fontSize="small" />
          Registrar nuevo
        </button>
        <TextField
          size="small"
          label="Filtrar"
          value={filtro}
          onChange={(e) => setFiltro(e.target.value)}
          className="as-filtro"
        />
      </div>

      <section className="as-card">
        <h2 className="as-card__title">Lista de sedes</h2>
        {loading ? (
          <div className="pe-loading-inline">
            <CircularProgress size={26} />
            <span>Cargando sedes…</span>
          </div>
        ) : filtrados.length === 0 ? (
          <p className="as-empty">No hay sedes con ese filtro.</p>
        ) : (
          <div className="as-table-wrap">
            <table className="as-table">
              <thead>
                <tr>
                  <th>Nombre</th>
                  <th className="as-col-opciones">Opciones</th>
                </tr>
              </thead>
              <tbody>
                {filtrados.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <strong>{s.nombre}</strong>
                      {s.prefijo_boleta ? (
                        <span className="as-meta">Prefijo {s.prefijo_boleta}</span>
                      ) : null}
                    </td>
                    <td className="as-col-opciones">
                      <div className="as-menu-wrap" ref={menuId === s.id ? menuRef : null}>
                        <button
                          type="button"
                          className="as-opciones-btn"
                          onClick={() => setMenuId((cur) => (cur === s.id ? null : s.id))}
                        >
                          Opciones
                          <MoreVertIcon fontSize="small" />
                        </button>
                        {menuId === s.id ? (
                          <div className="as-menu" role="menu">
                            <button type="button" role="menuitem" onClick={() => abrirBoletas(s)}>
                              <ReceiptLongOutlinedIcon fontSize="small" />
                              Configuración boletas
                            </button>
                            <button type="button" role="menuitem" onClick={() => abrirEditar(s)}>
                              <EditOutlinedIcon fontSize="small" />
                              Editar sede
                            </button>
                          </div>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="as-count">
              Mostrando {filtrados.length} de {items.length}
            </p>
          </div>
        )}
      </section>

      {sedeForm ? (
        <ModalShell
          title={sedeForm.id ? 'Editar sede' : 'Registrar sede'}
          onClose={() => setSedeForm(null)}
          footer={
            <>
              <button type="button" className="pe-btn" onClick={() => setSedeForm(null)} disabled={saving}>
                Cancelar
              </button>
              <button type="button" className="pe-btn pe-btn--primary" onClick={guardarSede} disabled={saving}>
                <SaveOutlinedIcon fontSize="small" />
                Guardar datos
              </button>
            </>
          }
        >
          <div className="as-form-grid">
            <TextField
              size="small"
              label="Nombre"
              required
              value={sedeForm.nombre}
              onChange={(e) => setSedeForm({ ...sedeForm, nombre: e.target.value })}
              fullWidth
            />
            <TextField
              size="small"
              label="Código SUNAT"
              value={sedeForm.codigo_sunat}
              onChange={(e) => setSedeForm({ ...sedeForm, codigo_sunat: e.target.value })}
              fullWidth
            />
            <TextField
              size="small"
              label="Prefijo boleta"
              value={sedeForm.prefijo_boleta}
              onChange={(e) => setSedeForm({ ...sedeForm, prefijo_boleta: e.target.value })}
              fullWidth
            />
            <TextField
              size="small"
              label="Dirección"
              value={sedeForm.direccion}
              onChange={(e) => setSedeForm({ ...sedeForm, direccion: e.target.value })}
              fullWidth
              multiline
              minRows={2}
            />
          </div>
        </ModalShell>
      ) : null}

      {boletasForm ? (
        <ModalShell
          title={`Configuración de boletas · ${boletasForm.sede?.nombre || ''}`}
          onClose={() => setBoletasForm(null)}
          wide
          footer={
            <>
              <button type="button" className="pe-btn" onClick={() => setBoletasForm(null)} disabled={saving}>
                Cancelar
              </button>
              <button type="button" className="pe-btn pe-btn--primary" onClick={guardarBoletas} disabled={saving}>
                <SaveOutlinedIcon fontSize="small" />
                Guardar datos
              </button>
            </>
          }
        >
          <p className="as-help">
            Estos números son el siguiente correlativo que usará el sistema al emitir. Puede subirlos o bajarlos
            según necesite. Serie 1 = ventas, serie 2 = talleres, serie 3 = transferencias; la nota de débito es
            para mora.
          </p>
          <div className="as-panel as-panel--boletas">
            <h3>Boletas</h3>
            <SerieFila
              label="Serie / Nº"
              serie={String(boletasForm.config.serie ?? '')}
              numero={String(boletasForm.config.numero ?? '')}
              onSerie={(v) => patchConfig('serie', v)}
              onNumero={(v) => patchConfig('numero', v)}
            />
            <SerieFila
              label="Serie / Nº (002)"
              serie={String(boletasForm.config.serie_2 ?? '')}
              numero={String(boletasForm.config.numero_2 ?? '')}
              onSerie={(v) => patchConfig('serie_2', v)}
              onNumero={(v) => patchConfig('numero_2', v)}
            />
            <SerieFila
              label="Serie / Nº (003)"
              serie={String(boletasForm.config.serie_3 ?? '')}
              numero={String(boletasForm.config.numero_3 ?? '')}
              onSerie={(v) => patchConfig('serie_3', v)}
              onNumero={(v) => patchConfig('numero_3', v)}
            />
          </div>
          <div className="as-panel as-panel--debito">
            <h3>Notas de débito</h3>
            <SerieFila
              label="Serie / Nº"
              serie={String(boletasForm.config.serie_mora ?? '')}
              numero={String(boletasForm.config.numero_mora ?? '')}
              onSerie={(v) => patchConfig('serie_mora', v)}
              onNumero={(v) => patchConfig('numero_mora', v)}
            />
          </div>
        </ModalShell>
      ) : null}
    </div>
  );
}
