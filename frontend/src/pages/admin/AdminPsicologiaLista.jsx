import BannerPsychologyOutlined from '@mui/icons-material/PsychologyOutlined';
import React, { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Button,
  CircularProgress,
  MenuItem,
  Stack,
  TextField,
  Typography,
  Alert,
} from '@mui/material';
import api from '../../services/api';
import Swal from 'sweetalert2';
import { getStaticFileUrl } from '../../config/staticFiles';
import './AdminPsicologia.css';
import '../../components/psicologia/PiarStudio.css';
import { PIAR_ESTADO_LABEL } from '../../utils/piarEtiquetas';

/** Secciones habituales en el colegio (orden: UNICA primero). */
const SECCIONES_OPCIONES = ['UNICA', 'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

const LIMA_TZ = 'America/Lima';

function formatLimaSoloFecha(iso) {
  if (iso == null || iso === '') return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('es-PE', {
    timeZone: LIMA_TZ,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

/** Lista de números de grado según el nivel (usa grado_minimo/grado_maximo del catálogo si existen). */
function gradosParaNivel(nivel) {
  if (!nivel) return [];
  const gminRaw = nivel.grado_minimo;
  const gmaxRaw = nivel.grado_maximo;
  const gmin = gminRaw !== undefined && gminRaw !== null && gminRaw !== '' ? Number(gminRaw) : NaN;
  const gmax = gmaxRaw !== undefined && gmaxRaw !== null && gmaxRaw !== '' ? Number(gmaxRaw) : NaN;
  if (Number.isFinite(gmin) && Number.isFinite(gmax) && gmax >= gmin) {
    return Array.from({ length: gmax - gmin + 1 }, (_, i) => gmin + i);
  }
  const name = String(nivel.nombre || '').toLowerCase();
  if (name.includes('inicial')) return [1, 2, 3, 4, 5];
  if (name.includes('primaria')) return [1, 2, 3, 4, 5, 6];
  if (name.includes('secundaria')) return [1, 2, 3, 4, 5];
  return [1, 2, 3, 4, 5, 6];
}

function fotoAlumnoUrl(archivo) {
  if (!archivo || !String(archivo).trim()) return null;
  return getStaticFileUrl(`Static/Image/Fotos/${String(archivo).trim()}`);
}

function inicialesNombre(nombreCompleto) {
  const p = String(nombreCompleto || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!p.length) return '?';
  if (p.length === 1) return p[0].slice(0, 2).toUpperCase();
  return (p[0][0] + p[p.length - 1][0]).toUpperCase();
}

export default function AdminPsicologiaLista() {
  const navigate = useNavigate();
  const [meta, setMeta] = useState(null);
  const [loadMetaErr, setLoadMetaErr] = useState(null);
  const [sedeId, setSedeId] = useState('');
  const [nivelId, setNivelId] = useState('');
  const [grado, setGrado] = useState('');
  const [seccion, setSeccion] = useState('UNICA');
  const [turnoId, setTurnoId] = useState('');
  const [anio, setAnio] = useState('');
  const [matriculas, setMatriculas] = useState([]);
  const [ultimaBusqueda, setUltimaBusqueda] = useState('ninguna'); // 'grupo' | 'texto' | 'ninguna'
  const [buscarAqui, setBuscarAqui] = useState('');
  const [loadingBuscar, setLoadingBuscar] = useState(false);
  const [loadingBuscarAqui, setLoadingBuscarAqui] = useState(false);
  const [buscarErr, setBuscarErr] = useState(null);
  const [sinGrupo, setSinGrupo] = useState(false);
  const defaultsAppliedRef = useRef(false);
  /** Última lista cargada por aula (para volver al dejar vacío el campo y pulsar Enter). */
  const matriculasPorGrupoRef = useRef([]);
  const [pendientes, setPendientes] = useState([]);
  const [loadingPendientes, setLoadingPendientes] = useState(true);
  const [pendientesErr, setPendientesErr] = useState(null);
  const [marcandoLeidaId, setMarcandoLeidaId] = useState(null);
  const [piarLista, setPiarLista] = useState([]);
  const [loadingPiarLista, setLoadingPiarLista] = useState(true);
  const [piarListaErr, setPiarListaErr] = useState(null);
  const [tabActiva, setTabActiva] = useState('pendientes');
  const [piarQ, setPiarQ] = useState('');
  const [piarNivel, setPiarNivel] = useState('');
  const [piarGrado, setPiarGrado] = useState('');
  const [piarEstado, setPiarEstado] = useState('');

  const cargarPendientes = useCallback(() => {
    setLoadingPendientes(true);
    setPendientesErr(null);
    api
      .get('/admin/psicologia/derivaciones/pendientes', { params: { limit: 100 } })
      .then(({ data }) => {
        setPendientes(data.derivaciones || []);
      })
      .catch((e) => setPendientesErr(e.response?.data?.error || 'No se pudieron cargar las derivaciones pendientes'))
      .finally(() => setLoadingPendientes(false));
  }, []);

  useEffect(() => {
    api
      .get('/admin/psicologia/meta')
      .then(({ data }) => {
        setMeta(data);
        setLoadMetaErr(null);
      })
      .catch((e) => {
        setLoadMetaErr(e.response?.data?.error || 'No se pudieron cargar sedes/niveles');
      });
  }, []);

  useEffect(() => {
    cargarPendientes();
  }, [cargarPendientes]);

  const normFiltro = (s) =>
    String(s || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');

  const piarNiveles = useMemo(() => {
    const set = new Set((piarLista || []).map((p) => String(p.nivel_nombre || '').trim()).filter(Boolean));
    return [...set].sort((a, b) => a.localeCompare(b, 'es'));
  }, [piarLista]);

  const piarGrados = useMemo(() => {
    const set = new Set(
      (piarLista || [])
        .filter((p) => !piarNivel || String(p.nivel_nombre || '') === piarNivel)
        .map((p) => (p.grado != null && p.grado !== '' ? String(p.grado) : ''))
        .filter(Boolean)
    );
    return [...set].sort((a, b) => Number(a) - Number(b));
  }, [piarLista, piarNivel]);

  const piarFiltrado = useMemo(() => {
    const q = normFiltro(piarQ);
    return (piarLista || []).filter((p) => {
      if (piarNivel && String(p.nivel_nombre || '') !== piarNivel) return false;
      if (piarGrado && String(p.grado ?? '') !== String(piarGrado)) return false;
      if (piarEstado && String(p.estado) !== piarEstado) return false;
      if (!q) return true;
      const hay = [p.alumno_nombre, p.nro_documento, p.docente_responsable_nombre, p.grado, p.seccion, p.nivel_nombre]
        .map(normFiltro)
        .join(' ');
      return hay.includes(q);
    });
  }, [piarLista, piarQ, piarNivel, piarGrado, piarEstado]);

  const cargarPiarLista = useCallback(() => {
    setLoadingPiarLista(true);
    setPiarListaErr(null);
    api
      .get('/admin/psicologia/piar/lista')
      .then(({ data }) => setPiarLista(data.piar_lista || []))
      .catch((e) => setPiarListaErr(e.response?.data?.error || 'No se pudo cargar la lista PIAR'))
      .finally(() => setLoadingPiarLista(false));
  }, []);

  useEffect(() => {
    cargarPiarLista();
  }, [cargarPiarLista]);

  const marcarDerivacionLeida = async (id) => {
    setMarcandoLeidaId(id);
    try {
      await api.post(`/admin/psicologia/derivaciones/${id}/marcar-leida`);
      await Swal.fire({ icon: 'success', title: 'Marcada como vista', timer: 1200, showConfirmButton: false });
      cargarPendientes();
    } catch (e) {
      const msg = e.response?.data?.error || 'Error';
      await Swal.fire({
        icon: 'error',
        title: msg,
        html:
          msg.includes('Unknown column') || msg.includes('psicologia_leida')
            ? 'Ejecute en el servidor la migración <code>036_psicologia_derivacion_leida_piar_seguimiento_mysql.sql</code>.'
            : undefined,
      });
    } finally {
      setMarcandoLeidaId(null);
    }
  };

  /** Valores por defecto: sede San Martín, turno Mañana, nivel Inicial (si existe), primer grado del nivel, sección UNICA. */
  useEffect(() => {
    if (!meta || defaultsAppliedRef.current) return;
    defaultsAppliedRef.current = true;

    const anioAct = String(meta.anio_activo || new Date().getFullYear());
    setAnio(anioAct);

    const sedes = meta.sedes || [];
    const sedeSm = sedes.find((s) => /san\s*mart[ií]n/i.test(String(s.nombre || '')));
    if (sedeSm) setSedeId(String(sedeSm.id));
    else if (sedes.length === 1) setSedeId(String(sedes[0].id));
    else if (sedes.length) setSedeId(String(sedes[0].id));

    const turnos = meta.turnos || [];
    const turnoMan = turnos.find((t) => /mañana|manana/i.test(String(t.nombre || '')));
    if (turnoMan) setTurnoId(String(turnoMan.id));
    else if (turnos.length === 1) setTurnoId(String(turnos[0].id));
    else if (turnos.length) setTurnoId(String(turnos[0].id));

    const nivs = meta.niveles || [];
    const inicial = nivs.find((n) => /inicial/i.test(String(n.nombre || '')));
    const nivelElegido = inicial || nivs[0];
    if (nivelElegido) {
      setNivelId(String(nivelElegido.id));
      const gList = gradosParaNivel(nivelElegido);
      setGrado(gList.length ? String(gList[0]) : '');
    }

    setSeccion('UNICA');
  }, [meta]);

  const buscar = useCallback(async () => {
    setBuscarErr(null);
    setSinGrupo(false);
    setMatriculas([]);
    setUltimaBusqueda('ninguna');
    setBuscarAqui('');
    setLoadingBuscar(true);
    try {
      const params = {
        anio,
        nivel_id: nivelId,
        grado: String(grado),
        seccion: String(seccion || '').trim(),
        turno_id: turnoId,
      };
      if (sedeId !== '') params.sede_id = sedeId;
      const { data } = await api.get('/admin/psicologia/grupo', { params });
      if (!data.grupo?.id) {
        setSinGrupo(true);
        matriculasPorGrupoRef.current = [];
        return;
      }
      const list = data.matriculas || [];
      matriculasPorGrupoRef.current = list;
      setMatriculas(list);
      setUltimaBusqueda('grupo');
    } catch (e) {
      const msg = e.response?.data?.error || e.message;
      setBuscarErr(msg);
      matriculasPorGrupoRef.current = [];
    } finally {
      setLoadingBuscar(false);
    }
  }, [anio, nivelId, grado, seccion, turnoId, sedeId]);

  /** Enter en el campo pequeño: ≥2 caracteres → búsqueda en el colegio; vacío → vuelve al listado del aula si existe. */
  const ejecutarBuscarAqui = useCallback(async () => {
    const q = String(buscarAqui || '').trim();
    const anioN = parseInt(anio, 10);
    if (!Number.isFinite(anioN)) {
      await Swal.fire({ icon: 'warning', title: 'Indique un año escolar válido en el filtro.' });
      return;
    }
    setBuscarErr(null);
    if (q.length < 2) {
      const cached = matriculasPorGrupoRef.current;
      if (cached.length) {
        setMatriculas([...cached]);
        setUltimaBusqueda('grupo');
      } else {
        setMatriculas([]);
        setUltimaBusqueda('ninguna');
      }
      return;
    }
    setLoadingBuscarAqui(true);
    try {
      const { data } = await api.get('/admin/psicologia/alumnos-buscar', {
        params: { anio: anioN, q },
      });
      setMatriculas(data.matriculas || []);
      setUltimaBusqueda('texto');
    } catch (e) {
      const msg = e.response?.data?.error || e.message;
      setBuscarErr(msg);
      setMatriculas([]);
      setUltimaBusqueda('ninguna');
    } finally {
      setLoadingBuscarAqui(false);
    }
  }, [anio, buscarAqui]);

  if (loadMetaErr) {
    return (
      <div className="psi-page">
        <Alert severity="error">{loadMetaErr}</Alert>
      </div>
    );
  }

  if (!meta) {
    return (
      <Box className="psi-page" display="flex" justifyContent="center" p={4}>
        <CircularProgress />
      </Box>
    );
  }

  const nivelActual = (meta.niveles || []).find((n) => String(n.id) === String(nivelId));
  const gradosOpciones = nivelActual ? gradosParaNivel(nivelActual) : [];

  const onNivelChange = (id) => {
    setNivelId(id);
    const n = (meta.niveles || []).find((x) => String(x.id) === String(id));
    const gList = n ? gradosParaNivel(n) : [];
    setGrado(gList.length ? String(gList[0]) : '');
  };

  return (
    <div className="psi-page">
      <header className="psi-hero psi-hero--banner">
        <div className="psi-hero-icon sms-banner-icon-host" aria-hidden="true">
          <span className="sms-banner-icon" aria-hidden="true"><BannerPsychologyOutlined /></span>
          <span className="sms-banner-icon-legacy">
            🧠
          </span>
        </div>
        <div className="psi-hero-text">
          <h1>Psicología</h1>
          <p>
            Busque por aula y abra el expediente de cada estudiante: atenciones, derivaciones, actas con
            familias y PIAR.
          </p>
          <div className="psi-hero-meta">
            <span className="psi-hero-chip">
              {loadingPendientes ? '…' : `${pendientes.length} pendiente(s)`}
            </span>
            <span className="psi-hero-chip">
              {loadingPiarLista ? '…' : `${piarLista.length} PIAR`}
            </span>
          </div>
        </div>
      </header>

      <div
        className={`psi-help psi-help--${tabActiva === 'pendientes' ? 'amber' : tabActiva === 'piar' ? 'violet' : 'sky'}`}
      >
        <div className="psi-help-icon" aria-hidden="true">
          💡
        </div>
        <div>
          <h2>
            {tabActiva === 'pendientes'
              ? 'Derivaciones pendientes'
              : tabActiva === 'piar'
                ? 'Planes PIAR'
                : 'Búsqueda por aula'}
          </h2>
          <p>
            {tabActiva === 'pendientes'
              ? 'Marcá como vista cuando revises una derivación RECIBIDA. Abrir lleva al expediente sin quitarla del listado.'
              : tabActiva === 'piar'
                ? 'Consulta rápida de planes PIAR. Abrí el expediente del alumno desde la fila.'
                : 'Filtrá sede, nivel, grado y sección, o buscá por apellido/DNI en «Buscar aquí».'}
          </p>
        </div>
      </div>

      <div className="psi-toolbar">
        <nav className="psi-tabs" role="tablist" aria-label="Secciones de psicología">
          <button
            type="button"
            role="tab"
            aria-selected={tabActiva === 'pendientes'}
            className={`psi-tab psi-tab--amber${tabActiva === 'pendientes' ? ' is-active' : ''}`}
            onClick={() => setTabActiva('pendientes')}
          >
            Pendientes ({loadingPendientes ? '…' : pendientes.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tabActiva === 'piar'}
            className={`psi-tab psi-tab--violet${tabActiva === 'piar' ? ' is-active' : ''}`}
            onClick={() => setTabActiva('piar')}
          >
            PIAR ({loadingPiarLista ? '…' : piarLista.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tabActiva === 'buscar'}
            className={`psi-tab${tabActiva === 'buscar' ? ' is-active' : ''}`}
            onClick={() => setTabActiva('buscar')}
          >
            Buscar alumnos
          </button>
        </nav>
      </div>

      {tabActiva === 'pendientes' && (
      <div className="psi-pendientes-card">
        <div className="psi-pendientes-title">
          <span className="psi-card-ico" aria-hidden="true">
            📬
          </span>
          Derivaciones pendientes (RECIBIDA)
        </div>
        <p className="psi-pendientes-sub">
          Listado de derivaciones <strong>RECIBIDA</strong> que el equipo aún no ha marcado como vistas. Pulse{' '}
          <strong>Marcar vista</strong> cuando ya la revisó: dejará de aparecer aquí (sigue en el expediente del alumno). “Abrir” va al
          expediente sin quitarla del listado.
        </p>
        {pendientesErr && (
          <Alert severity="warning" sx={{ mb: 1 }}>
            {pendientesErr}
          </Alert>
        )}
        {loadingPendientes ? (
          <Box display="flex" justifyContent="center" py={2}>
            <CircularProgress size={28} />
          </Box>
        ) : pendientes.length === 0 ? (
          <p className="psi-muted" style={{ margin: 0 }}>
            No hay derivaciones pendientes en este momento.
          </p>
        ) : (
          <div className="psi-pendientes-table-wrap">
            <table className="psi-pendientes-table">
              <thead>
                <tr>
                  <th>Fecha (Lima)</th>
                  <th>Alumno</th>
                  <th>Docente</th>
                  <th>Urgencia</th>
                  <th>Resumen</th>
                  <th style={{ minWidth: 200 }}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {pendientes.map((p) => (
                  <tr key={p.id}>
                    <td>{formatLimaSoloFecha(p.created_at)}</td>
                    <td>{p.alumno_nombre || '—'}</td>
                    <td>{p.docente_nombre || '—'}</td>
                    <td>{p.urgencia}</td>
                    <td className="psi-pend-resumen">
                      {(p.descripcion_caso || '').slice(0, 80)}
                      {(p.descripcion_caso || '').length > 80 ? '…' : ''}
                    </td>
                    <td>
                      <div className="psi-pend-actions">
                        <button
                          type="button"
                          className="psi-pend-btn-vista"
                          disabled={marcandoLeidaId === p.id}
                          onClick={() => marcarDerivacionLeida(p.id)}
                        >
                          {marcandoLeidaId === p.id ? '…' : 'Marcar vista'}
                        </button>
                        <button
                          type="button"
                          className="psi-pend-btn-abrir"
                          onClick={() =>
                            navigate(
                              `/admin/psicologia/alumno/${p.alumno_id}${p.matricula_id != null ? `?matricula_id=${p.matricula_id}` : ''}`
                            )
                          }
                        >
                          Abrir
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      )}

      {tabActiva === 'piar' && (
      <div className="psi-pendientes-card psi-piar-card">
        <div className="psi-pendientes-title">
          <span className="psi-card-ico" aria-hidden="true">
            📋
          </span>
          Lista de alumnos con PIAR
          <span className="psi-piar-accordion__count" style={{ marginLeft: '0.5rem' }}>
            {loadingPiarLista
              ? '…'
              : piarLista.length === 0
                ? 'Sin registros'
                : piarFiltrado.length === piarLista.length
                  ? `${piarLista.length} registro${piarLista.length === 1 ? '' : 's'}`
                  : `${piarFiltrado.length} de ${piarLista.length}`}
          </span>
        </div>
        <p className="psi-pendientes-sub">
          Consulta rápida de planes PIAR registrados por Psicología (incluye versiones y estado actual).
        </p>
        <div className="psi-piar-filtros">
          <input
            type="search"
            value={piarQ}
            onChange={(e) => setPiarQ(e.target.value)}
            placeholder="Buscar por nombre, DNI, docente…"
            aria-label="Buscar PIAR"
          />
          <select
            value={piarNivel}
            onChange={(e) => {
              setPiarNivel(e.target.value);
              setPiarGrado('');
            }}
            aria-label="Filtrar por nivel"
          >
            <option value="">Todos los niveles</option>
            {piarNiveles.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
          <select value={piarGrado} onChange={(e) => setPiarGrado(e.target.value)} aria-label="Filtrar por grado">
            <option value="">Todos los grados</option>
            {piarGrados.map((g) => (
              <option key={g} value={g}>
                {g}°
              </option>
            ))}
          </select>
          <select value={piarEstado} onChange={(e) => setPiarEstado(e.target.value)} aria-label="Filtrar por estado">
            <option value="">Todos los estados</option>
            {Object.entries(PIAR_ESTADO_LABEL).map(([k, lab]) => (
              <option key={k} value={k}>
                {lab}
              </option>
            ))}
          </select>
        </div>
        {piarListaErr && (
          <Alert severity="warning" sx={{ mb: 1 }}>
            {piarListaErr}
          </Alert>
        )}
        {loadingPiarLista ? (
          <Box display="flex" justifyContent="center" py={2}>
            <CircularProgress size={28} />
          </Box>
        ) : piarLista.length === 0 ? (
          <p className="psi-muted" style={{ margin: 0 }}>
            No hay PIAR registrados todavía.
          </p>
        ) : piarFiltrado.length === 0 ? (
          <p className="psi-muted" style={{ margin: 0 }}>
            Ningún PIAR coincide con el filtro.
          </p>
        ) : (
          <div className="psi-lista-piar-grid">
            {piarFiltrado.map((p) => (
              <button
                key={p.id}
                type="button"
                className="psi-lista-piar-card"
                onClick={() => navigate(`/admin/psicologia/alumno/${p.alumno_id}?tab=piar`)}
              >
                <strong>{p.alumno_nombre || `Alumno ${p.alumno_id}`}</strong>
                {p.nro_documento ? <span>DNI {p.nro_documento}</span> : null}
                {p.nivel_nombre || p.grado ? (
                  <span>
                    {[p.nivel_nombre, p.grado != null && p.grado !== '' ? `${p.grado}°` : '', p.seccion]
                      .filter(Boolean)
                      .join(' ')}
                  </span>
                ) : null}
                <span>Año {p.anio}</span>
                <span>v{p.numero_version}</span>
                <span>{PIAR_ESTADO_LABEL[p.estado] || p.estado}</span>
                {p.docente_responsable_nombre ? <span>{p.docente_responsable_nombre}</span> : null}
                <div style={{ marginTop: 8, fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>
                  Actualización: {formatLimaSoloFecha(p.updated_at)}
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
      )}

      {tabActiva === 'buscar' && (
      <>
      <div className="psi-filter-card">
        <div className="psi-filter-title">
          <span className="psi-card-ico" aria-hidden="true">
            🔎
          </span>
          Buscar alumnos por grupo
        </div>
        <Stack direction="row" flexWrap="wrap" gap={1.5} alignItems="center" useFlexGap>
          {meta.sedes?.length > 0 && (
            <TextField
              select
              size="small"
              label="Sede"
              value={sedeId}
              onChange={(e) => setSedeId(e.target.value)}
              sx={{ minWidth: 180 }}
            >
              {(meta.sedes || []).map((s) => (
                <MenuItem key={s.id} value={String(s.id)}>
                  {s.nombre}
                </MenuItem>
              ))}
            </TextField>
          )}
          <TextField
            select
            size="small"
            label="Nivel"
            value={nivelId}
            onChange={(e) => onNivelChange(e.target.value)}
            sx={{ minWidth: 160 }}
            required
          >
            <MenuItem value="" disabled>
              Elija…
            </MenuItem>
            {(meta.niveles || []).map((n) => (
              <MenuItem key={n.id} value={String(n.id)}>
                {n.nombre}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            select
            size="small"
            label="Grado"
            value={grado}
            onChange={(e) => setGrado(e.target.value)}
            sx={{ minWidth: 120 }}
            required
            disabled={!nivelId || gradosOpciones.length === 0}
          >
            {!nivelId ? (
              <MenuItem value="" disabled>
                Elija nivel…
              </MenuItem>
            ) : (
              gradosOpciones.map((g) => (
                <MenuItem key={g} value={String(g)}>
                  {g}°
                </MenuItem>
              ))
            )}
          </TextField>
          <TextField
            select
            size="small"
            label="Sección"
            value={seccion}
            onChange={(e) => setSeccion(e.target.value)}
            sx={{ minWidth: 110 }}
            required
          >
            {SECCIONES_OPCIONES.map((sec) => (
              <MenuItem key={sec} value={sec}>
                {sec}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            select
            size="small"
            label="Turno"
            value={turnoId}
            onChange={(e) => setTurnoId(e.target.value)}
            sx={{ minWidth: 140 }}
            required
          >
            {(meta.turnos || []).map((t) => (
              <MenuItem key={t.id} value={String(t.id)}>
                {t.nombre}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            size="small"
            label="Año"
            type="number"
            value={anio}
            onChange={(e) => setAnio(e.target.value)}
            sx={{ width: 100 }}
            required
          />
          <Button variant="contained" onClick={buscar} disabled={loadingBuscar} sx={{ height: 40, flexShrink: 0 }}>
            {loadingBuscar ? <CircularProgress size={22} color="inherit" /> : 'Buscar'}
          </Button>
          <TextField
            className="psi-filter-buscar-aqui"
            size="small"
            label="Buscar"
            placeholder="Buscar aquí"
            value={buscarAqui}
            onChange={(e) => setBuscarAqui(e.target.value)}
            disabled={loadingBuscarAqui}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                ejecutarBuscarAqui();
              }
            }}
            sx={{
              flex: '1 1 100px',
              minWidth: 100,
              maxWidth: 220,
              '& .MuiInputBase-root': { height: 40 },
            }}
          />
        </Stack>
      </div>

      {buscarErr && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {buscarErr}
        </Alert>
      )}
      {sinGrupo && (
        <Alert severity="info" sx={{ mb: 2 }}>
          No se encontró un grupo con esos datos. Verifique sede, nivel, grado, sección, turno y año.
        </Alert>
      )}

      <div className="psi-grid">
        {matriculas.map((m, idx) => {
          const fotoUrl = fotoAlumnoUrl(m.foto_alumno);
          return (
            <button
              key={`${m.matricula_id}-${m.alumno_id}`}
              type="button"
              className={`psi-alumno-card psi-tone-${idx % 6}`}
              onClick={() =>
                navigate(`/admin/psicologia/alumno/${m.alumno_id}?matricula_id=${m.matricula_id}`)
              }
            >
              <div className="psi-alumno-card-body">
                <h3>{m.nombre_completo}</h3>
                {m.nro_documento ? <div className="sub">DNI / doc.: {m.nro_documento}</div> : null}
                {m.grupo_etiqueta ? <div className="sub psi-alumno-grupo">{m.grupo_etiqueta}</div> : null}
                <div className="sub">Matrícula #{m.matricula_id}</div>
                <span className="psi-badge psi-badge-exp">Abrir expediente →</span>
              </div>
              <div className="psi-alumno-card-foto" aria-hidden>
                <div className="psi-alumno-card-foto-fallback">{inicialesNombre(m.nombre_completo)}</div>
                {fotoUrl ? (
                  <img
                    className="psi-alumno-card-foto-img"
                    src={fotoUrl}
                    alt=""
                    loading="lazy"
                    onError={(e) => {
                      e.currentTarget.style.visibility = 'hidden';
                    }}
                  />
                ) : null}
              </div>
            </button>
          );
        })}
      </div>

      {matriculas.length === 0 && ultimaBusqueda === 'grupo' && !loadingBuscar && !sinGrupo && !buscarErr && (
        <Typography className="psi-muted" align="center" sx={{ py: 3 }}>
          El aula no tiene alumnos matriculados activos en ese año.
        </Typography>
      )}

      {matriculas.length === 0 && ultimaBusqueda === 'texto' && !loadingBuscarAqui && !buscarErr && (
        <Typography className="psi-muted" align="center" sx={{ py: 4 }}>
          No se encontraron alumnos con ese criterio en el año escolar indicado.
        </Typography>
      )}

      {matriculas.length === 0 && !loadingBuscar && !loadingBuscarAqui && !sinGrupo && !buscarErr && ultimaBusqueda === 'ninguna' && (
        <Typography className="psi-muted" align="center" sx={{ py: 4 }}>
          Pulse <strong>Buscar</strong> para listar el aula. En <strong>Buscar aquí</strong> puede escribir apellido, nombre o DNI y pulsar{' '}
          <strong>Enter</strong> (deje vacío y Enter para volver al aula si ya la cargó).
        </Typography>
      )}
      </>
      )}
    </div>
  );
}
