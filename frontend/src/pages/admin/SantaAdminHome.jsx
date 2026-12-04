import LanguageOutlined from '@mui/icons-material/LanguageOutlined';
import santaMartaLogo from '../santa-login/logo.png';
import PersonRemoveOutlined from '@mui/icons-material/PersonRemoveOutlined';
import AccessTimeOutlined from '@mui/icons-material/AccessTimeOutlined';
import TarjetasTardanzaAdminColegio from '../../components/TarjetasTardanzaAdminColegio';
import TarjetasTardanzaPersonal from '../../components/TarjetasTardanzaPersonal';
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AccountBalanceWalletOutlined, ArrowForward, AssessmentOutlined, AssignmentOutlined, BoltOutlined, CalendarMonthOutlined,
  CampaignOutlined, GroupsOutlined, InsightsOutlined, PersonOutline, SchoolOutlined,
  FamilyRestroomOutlined, MenuBookOutlined, PaymentsOutlined, WarningAmberOutlined,
} from '@mui/icons-material';
import CalendarioWidget from '../../components/CalendarioWidget';
import { useModulos } from '../../context/ModulosContext';
import { useColegio } from '../../context/ColegioContext';
import api from '../../services/api';
import { claveDeRuta } from '../../utils/modulosSistema';
import './SantaAdminHome.css';

const routes = {
  announcements: '/admin/comunicaciones/comunicados',
  events: '/admin/comunicaciones/eventos',
};

const shortcuts = [
  ['Matrícula', '/admin/matriculas', AssignmentOutlined, 'blue'],
  ['Estudiantes', '/admin/usuarios/alumnos', GroupsOutlined, 'green'],
  ['Calificaciones', '/admin/reportes/notas', AssessmentOutlined, 'yellow'],
  ['Tardanzas', '/admin/herramientas/tardanzas', AccessTimeOutlined, 'red'],
  ['Cursos', '/admin/academico/cursos', SchoolOutlined, 'green'],
  ['Reportes', '/admin/reportes/general', InsightsOutlined, 'blue'],
  ['Personal', '/admin/usuarios/equipo', PersonOutline, 'violet'],
  ['Web', '/admin/comunicaciones/web', LanguageOutlined, 'blue'],
];

function renderAttendanceMetrics(entries, onOpen, loading) {
  return entries.map(({ title, month, value, kind }) => {
    const Icon = kind === 'time' ? AccessTimeOutlined : PaymentsOutlined;
    const tone = kind === 'time' ? 'yellow' : 'violet';

    return (
      <button type="button" key={kind} className={`sms-metric sms-metric-action sms-tone-${tone}`}
        onClick={onOpen} aria-busy={loading}>
        <span className="sms-metric-heading">
          <span className="sms-metric-icon"><Icon aria-hidden="true" /></span>
          <span className="sms-metric-title">{title}<span className="sms-metric-month">{month}</span></span>
        </span>
        <strong>{value}</strong>
      </button>
    );
  });
}

const indicatorStyles = {
  grados: [MenuBookOutlined, 'green'],
  trabajadores: [GroupsOutlined, 'blue'],
  retirados: [PersonRemoveOutlined, 'yellow'],
  apoderados: [FamilyRestroomOutlined, 'red'],
  presupuesto: [AccountBalanceWalletOutlined, 'violet'],
  ingresos: [PaymentsOutlined, 'green'],
  deuda: [WarningAmberOutlined, 'yellow'],
  avanceCobranza: [InsightsOutlined, 'blue'],
};

const number = new Intl.NumberFormat('es-PE');
const percentage = new Intl.NumberFormat('es-PE', { style: 'percent', maximumFractionDigits: 1 });
const limaDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Lima' });
const dateLabel = new Intl.DateTimeFormat('es-PE', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const formatDate = (value) => {
  const date = new Date(String(value ?? '').slice(0, 10));
  return Number.isNaN(date.getTime()) ? '' : dateLabel.format(date);
};

function Summary({ endpoint, collection, params, upcoming = false }) {
  const [result, setResult] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    api.get(endpoint, { params, signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) {
          setResult({ entries: Array.isArray(data?.[collection]) ? data[collection] : [] });
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult({ error: true });
      });
    return () => controller.abort();
  }, [endpoint, collection, params]);

  if (!result) return <p className="sms-hint" role="status">Cargando…</p>;
  if (result.error) return <p className="sms-hint" role="status">No se pudo cargar la información.</p>;

  const today = limaDate.format(new Date());
  const entries = upcoming
    ? result.entries.filter((item) => item.estado === 'ACTIVO' && String(item.fecha_evento ?? '').slice(0, 10) >= today)
      .sort((a, b) => String(a.fecha_evento).localeCompare(String(b.fecha_evento)))
    : result.entries;

  if (!entries.length) return <p className="sms-hint">{upcoming ? 'Sin próximos eventos.' : 'Sin comunicados recientes.'}</p>;
  return (
    <ul className="sms-summary">
      {entries.slice(0, 3).map((item) => (
        <li key={item.id}>
          <strong>{upcoming ? item.titulo : item.descripcion}</strong>
          <span>{formatDate(upcoming ? item.fecha_evento : item.fecha_hora)}</span>
        </li>
      ))}
    </ul>
  );
}

function Panel({ title, icon: Icon, to, children, className = '' }) {
  return (
    <section className={`sms-panel ${className}`}>
      <div className="sms-panel-heading">
        <h2><Icon aria-hidden="true" /> {title}</h2>
        {to && <Link to={to}>Ver todos <ArrowForward fontSize="inherit" /></Link>}
      </div>
      {children}
    </section>
  );
}

const announcementParams = { page: 1, limit: 3 };
/** Las cuatro tarjetas de tardanza siguen en el código; Santa Marta no las muestra en el inicio. */
const MOSTRAR_TARJETAS_TARDANZA = false;

export default function SantaAdminHome({ stats, cards, loadingStats, onCambiarAnio }) {
  const { activo, webActiva } = useModulos();
  const { logo, logoDesdeConfig, logoBlanco, textoIntranet, nombreIntranet } = useColegio();
  const marcaIntranet = (textoIntranet || '').trim() || (nombreIntranet || '').trim() || 'Intranet';
  const origenEstatico = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
    ? 'http://localhost:5000'
    : window.location.origin;
  const urlLogo = (raw, fallback) => {
    if (!raw) return fallback;
    const value = String(raw);
    if (value.startsWith('http://') || value.startsWith('https://')) return value;
    return `${origenEstatico}${value.startsWith('/') ? value : `/${value}`}`;
  };
  const logoColorMovil = logoDesdeConfig && logo ? urlLogo(logo, santaMartaLogo) : santaMartaLogo;
  const logoBlancoMovil = logoBlanco ? urlLogo(logoBlanco, logoColorMovil) : logoColorMovil;
  const budget = Number(stats?.presupuesto_anual);
  const income = Number(stats?.total_ingresos ?? NaN);
  const collectionRate = Number.isFinite(budget) && budget > 0 && Number.isFinite(income)
    ? percentage.format(income / budget)
    : '—';
  const activeYear = stats?.anio ?? stats?.anio_activo;
  const canReadWithdrawals = activo('reportes.general');
  const [withdrawals, setWithdrawals] = useState(null);

  useEffect(() => {
    if (!activeYear || !canReadWithdrawals) return undefined;
    const controller = new AbortController();
    api.get('/admin/reportes/general/alumnos-retirados', {
      params: { anio: activeYear },
      signal: controller.signal,
    }).then(({ data }) => {
      if (!controller.signal.aborted && data?.total != null && Number.isFinite(Number(data.total))) {
        setWithdrawals({ year: activeYear, total: Number(data.total) });
      }
    }).catch(() => {});
    return () => controller.abort();
  }, [activeYear, canReadWithdrawals]);

  const metrics = cards.filter(({ key }) => key !== 'alumnos');
  metrics.splice(3, 0, {
    key: 'retirados',
    title: 'Total Retirados',
    value: canReadWithdrawals && withdrawals && withdrawals.year === activeYear
      ? number.format(withdrawals.total)
      : '—',
  });
  metrics.push({
    key: 'avanceCobranza',
    title: activeYear ? `Avance de Cobranza (${activeYear})` : 'Avance de Cobranza',
    value: loadingStats ? '—' : collectionRate,
  });
  const allowed = (path) => {
    const module = claveDeRuta(path);
    return module === 'web.pagina' ? webActiva : !module || activo(module);
  };
  const links = shortcuts.filter(([, path]) => allowed(path));
  const activitiesEnabled = allowed('/admin/comunicaciones/actividades');

  return (
    <div className="sms-home">
      <section className="sms-academic-summary" aria-label="Resumen académico" aria-busy={loadingStats}>
        <div className="sms-mobile-identity">
          <img className="sms-mobile-logo sms-mobile-logo--color" src={logoColorMovil} alt="" width="28" height="28" onError={(event) => { if (event.currentTarget.getAttribute('src') !== santaMartaLogo) event.currentTarget.src = santaMartaLogo; }} />
          <img className="sms-mobile-logo sms-mobile-logo--white" src={logoBlancoMovil} alt="" width="28" height="28" />
          <span>{marcaIntranet}</span>
        </div>
        <div className="sms-academic-item sms-tone-blue">
          <span className="sms-metric-icon"><CalendarMonthOutlined aria-hidden="true" /></span>
          <div className="sms-year-block">
            <h2>Año académico</h2>
            <select
              className="sms-year-select"
              aria-label="Año académico de los indicadores"
              value={stats?.anio ?? ''}
              disabled={loadingStats || !(stats?.anios || []).length}
              onChange={(e) => onCambiarAnio?.(Number(e.target.value))}
            >
              {(stats?.anios || []).map((y) => (
                <option key={y} value={y}>
                  {y}{Number(y) === Number(stats?.anio_activo) ? ' · actual' : ''}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="sms-academic-item sms-tone-green">
          <span className="sms-metric-icon"><SchoolOutlined aria-hidden="true" /></span>
          <div>
            <h2>Total de Alumnos</h2>
            <strong>{stats?.total_alumnos == null ? '—' : number.format(stats.total_alumnos)}</strong>
          </div>
        </div>
      </section>

      <section className="sms-metrics" aria-label="Indicadores institucionales" aria-busy={loadingStats}>
        {metrics.map(({ key, title, value }) => {
          const [Icon, tone] = indicatorStyles[key];
          return (
            <article key={key} className={`sms-metric sms-tone-${tone}`}>
              <div className="sms-metric-heading">
                <span className="sms-metric-icon"><Icon aria-hidden="true" /></span>
                <h2>{title}</h2>
              </div>
              <strong>{value}</strong>
            </article>
          );
        })}
        {MOSTRAR_TARJETAS_TARDANZA && (
          <>
            <TarjetasTardanzaAdminColegio renderMetrics={renderAttendanceMetrics} />
            <TarjetasTardanzaPersonal renderMetrics={renderAttendanceMetrics} />
          </>
        )}
      </section>

      {links.length > 0 && (
        <Panel title="Accesos Rápidos" icon={BoltOutlined} className="sms-quick">
          <div className="sms-shortcuts">
            {links.map(([label, route, Icon, color]) => (
              <Link to={route} key={route} className={`sms-tone-${color}`}>
                <Icon aria-hidden="true" /> <span>{label}</span>
              </Link>
            ))}
          </div>
        </Panel>
      )}

      <div className="sms-widgets">
        {activitiesEnabled && (
          <Panel title="Calendario institucional" icon={CalendarMonthOutlined} className="sms-calendar">
            <CalendarioWidget fullWeek />
          </Panel>
        )}
        {allowed(routes.announcements) && (
          <Panel title="Comunicados recientes" icon={CampaignOutlined} to={routes.announcements} className="sms-announcements">
            <Summary endpoint="/docente/comunicados" collection="comunicados" params={announcementParams} />
          </Panel>
        )}
        {allowed(routes.events) && (
          <Panel title="Próximos eventos" icon={CalendarMonthOutlined} to={routes.events} className="sms-events">
            <Summary endpoint="/admin/eventos" collection="eventos" upcoming />
          </Panel>
        )}
      </div>
    </div>
  );
}

