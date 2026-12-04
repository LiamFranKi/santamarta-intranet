import BannerManageSearchOutlined from '@mui/icons-material/ManageSearchOutlined';
import AssessmentOutlined from '@mui/icons-material/AssessmentOutlined';
import VisibilityOutlined from '@mui/icons-material/VisibilityOutlined';
import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, useSearchParams, useParams, Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { esPaqueteCoordinador, esPaqueteAcademico, esCoordinador } from '../../utils/coordinadorAcceso';
import DashboardLayout from '../../components/DashboardLayout';
import BirthdayWidget from '../../components/BirthdayWidget';
import EleccionesCampanaBanner from '../../components/EleccionesCampanaBanner';
import TarjetasTardanzaAdminColegio from '../../components/TarjetasTardanzaAdminColegio';
import TarjetasTardanzaPersonal from '../../components/TarjetasTardanzaPersonal';
import api from '../../services/api';
import Swal from 'sweetalert2';
import './Dashboard.css';
import './AdminEstadisticas.css';
import AdminUsuariosEquipo from './AdminUsuariosEquipo';
import AdminUsuariosEquipoTabla from './AdminUsuariosEquipoTabla';
import AdminUsuariosAlumnos from './AdminUsuariosAlumnos';
import AdminUsuariosAlumnosTabla from './AdminUsuariosAlumnosTabla';
import AdminUsuariosApoderados from './AdminUsuariosApoderados';
import AdminConfiguracion from './AdminConfiguracion';
import AdminModulos from './AdminModulos';
import AdminApertura from './AdminApertura';
import AdminConfigCumpleanos from './AdminConfigCumpleanos';
import AdminConfigIndicadores from './AdminConfigIndicadores';
import AdminSedes from './AdminSedes';
import AdminMatriculas from './AdminMatriculas';
import AdminAcademico from './AdminAcademico';
import AdminCnebPiloto from './AdminCnebPiloto';
import AdminPsicologiaLista from './AdminPsicologiaLista';
import AdminPsicologiaExpediente from './AdminPsicologiaExpediente';
import AdminReportesDeudores from './AdminReportesDeudores';
import AdminReportesGeneral from './AdminReportesGeneral';
import AdminReportesTemas from './AdminReportesTemas';
import AdminReportesNotas from './AdminReportesNotas';
import DashboardCharts from './DashboardCharts';
import SantaAdminHome from './SantaAdminHome';
import { useColegio } from '../../context/ColegioContext';
const PSICOLOGA_RUTAS_ADMIN = [
  '/admin/psicologia',
  '/admin/usuarios/alumnos',
  '/admin/usuarios/apoderados',
  '/admin/academico/grados'
];

function rutaAdminPermitidaCoordinador(pathname, tipo) {
  const p = String(pathname || '');
  if (p === '/admin/reportes' || p.startsWith('/admin/reportes/')) return true;
  const ok = [
    '/admin/perfil',
    '/admin/institucional',
    '/admin/comunicaciones/web',
    '/admin/comunicaciones/publicaciones',
    '/admin/comunicaciones/conexiones',
    '/admin/comunicaciones/actividades',
    '/admin/comunicaciones/comunicados',
    '/admin/comunicaciones/eventos',
    '/admin/comunicaciones/notificaciones',
    '/admin/usuarios/equipo',
    '/admin/usuarios/alumnos',
    '/admin/usuarios/apoderados',
    '/admin/documentos-gestion',
    '/admin/herramientas/vocabularios',
    '/admin/herramientas/reuniones',
    '/admin/mensajes',
    '/admin/gestion-operativa',
  ];
  if (esCoordinador(tipo)) {
    ok.push('/admin/herramientas/tardanzas');
    if (p === '/admin/config' || p === '/admin/config/') return true;
  }
  if (esPaqueteAcademico(tipo)) {
    ok.push(
      '/admin/academico/niveles',
      '/admin/academico/grados',
      '/admin/academico/cursos',
      '/admin/academico/asignaturas',
      '/admin/academico/areas',
      '/admin/cneb',
    );
  }
  return ok.some((base) => p === base || p.startsWith(`${base}/`));
}

/** Rutas /admin/* que la psicóloga puede abrir sin redirigir al panel (comunicaciones, perfil, bandeja, etc.). */
function rutaAdminPermitidaPsicologa(pathname) {
  if (pathname === '/admin/psicologa-dashboard') return true;
  if (pathname === '/admin/perfil' || pathname.startsWith('/admin/perfil/')) return true;
  if (pathname === '/admin/mensajes' || pathname.startsWith('/admin/mensajes/')) return true;
  if (pathname.startsWith('/admin/comunicaciones/')) return true;
  if (pathname === '/admin/reportes/incidencias' || pathname.startsWith('/admin/reportes/incidencias/')) {
    return true;
  }
  if (pathname === '/admin/vanguarcito' || pathname === '/admin/comunicaciones/chat-vanguard' || pathname === '/chat') return true;
  if (pathname === '/admin/notificaciones' || pathname.startsWith('/admin/notificaciones/')) return true;
  return PSICOLOGA_RUTAS_ADMIN.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

const coloresPasteles = [
  'linear-gradient(135deg, #e8f5e9 0%, #c8e6c9 100%)',   // Verde menta
  'linear-gradient(135deg, #e3f2fd 0%, #bbdefb 100%)',   // Azul cielo
  'linear-gradient(135deg, #fff3e0 0%, #ffe0b2 100%)',   // Naranja suave
  'linear-gradient(135deg, #fce4ec 0%, #f8bbd9 100%)',   // Rosa pastel
  'linear-gradient(135deg, #f3e5f5 0%, #e1bee7 100%)',   // Lavanda
  'linear-gradient(135deg, #e0f7fa 0%, #b2ebf2 100%)',   // Cyan pastel
  'linear-gradient(135deg, #fff8e1 0%, #ffecb3 100%)',   // Ámbar suave
  'linear-gradient(135deg, #efebe9 0%, #d7ccc8 100%)',   // Marrón claro
];

function Dashboard() {
  const { user } = useAuth();
  const { mascotaNombre } = useColegio();
  const [stats, setStats] = useState(null);
  const [loadingStats, setLoadingStats] = useState(true);
  const [anioConsulta, setAnioConsulta] = useState(null);
  const [kpis, setKpis] = useState(null);
  const [loadingKpis, setLoadingKpis] = useState(true);
  const [errorKpis, setErrorKpis] = useState(null);
  const [deudasNivel, setDeudasNivel] = useState([]);
  const [deudasNivelMeta, setDeudasNivelMeta] = useState(null);
  const [loadingNiveles, setLoadingNiveles] = useState(true);

  useEffect(() => {
    if (user?.tipo === 'PSICOLOGA' || esPaqueteCoordinador(user?.tipo)) {
      setStats(null);
      setLoadingStats(false);
      return;
    }
    setLoadingStats(true);
    const params = anioConsulta ? { anio: anioConsulta } : undefined;
    api.get('/admin/dashboard', { params }).then(res => {
      setStats(res.data);
    }).catch(() => setStats(null)).finally(() => setLoadingStats(false));
  }, [user?.tipo, anioConsulta]);

  // KPIs pesados de pagos: después del dashboard, para no saturar MySQL a la vez
  useEffect(() => {
    if (user?.tipo === 'PSICOLOGA' || esPaqueteCoordinador(user?.tipo)) {
      setKpis(null);
      setErrorKpis(null);
      setLoadingKpis(false);
      setDeudasNivel([]);
      setDeudasNivelMeta(null);
      setLoadingNiveles(false);
      return;
    }
    if (loadingStats || !stats?.anio) return undefined;
    const anio = stats.anio;
    setLoadingKpis(true);
    setLoadingNiveles(true);
    const t = setTimeout(() => {
      api.get('/admin/estadisticas/kpis', { params: { anio } })
        .then((res) => setKpis(res.data))
        .catch((err) => setErrorKpis(err.response?.data?.error || 'Error al cargar estadísticas por concepto'))
        .finally(() => setLoadingKpis(false));

      api.get('/admin/estadisticas/deudas-por-nivel', { params: { anio } })
        .then((res) => {
          setDeudasNivel(res.data?.niveles || []);
          setDeudasNivelMeta({
            alumnos_al_dia: res.data?.alumnos_al_dia ?? 0,
            cantidad_deudores: res.data?.cantidad_deudores ?? 0,
            pensiones_vencidas: res.data?.pensiones_vencidas || [],
          });
        })
        .catch(() => {
          setDeudasNivel([]);
          setDeudasNivelMeta(null);
        })
        .finally(() => setLoadingNiveles(false));
    }, 400);
    return () => clearTimeout(t);
  }, [user?.tipo, loadingStats, stats?.anio]);

  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (location.pathname === '/admin/dashboard') setAnioConsulta(null);
  }, [location.pathname]);
  const [searchParams] = useSearchParams();
  const routeParams = useParams();

  // Mapeo de rutas a títulos y descripciones
  const routeInfo = {
    '/admin/matriculas': {
      title: '📋 Gestión de Matrículas',
      description: 'Administra las matrículas de los alumnos',
      icon: '📋'
    },
    '/admin/usuarios/equipo': {
      title: '👥 Personal',
      description: 'Personal del colegio (docentes, administración, etc.) y tipo de usuario',
      icon: '👥'
    },
    '/admin/usuarios/alumnos': {
      title: '👨‍🎓 Alumnos',
      description: 'Gestiona los alumnos del sistema',
      icon: '👨‍🎓'
    },
    '/admin/usuarios/apoderados': {
      title: '👨‍👩‍👧‍👦 Apoderados',
      description: 'Gestiona los apoderados de los alumnos',
      icon: '👨‍👩‍👧‍👦'
    },
    '/admin/academico/niveles': {
      title: '🎓 Niveles Académicos',
      description: 'Gestiona los niveles académicos (Inicial, Primaria, Secundaria)',
      icon: '🎓'
    },
    '/admin/academico/grados': {
      title: '📚 Grados',
      description: 'Gestiona los grados académicos',
      icon: '📚'
    },
    '/admin/academico/cursos': {
      title: '📖 Cursos',
      description: 'Gestiona los cursos del sistema',
      icon: '📖'
    },
    '/admin/academico/asignaturas': {
      title: '📝 Asignaturas',
      description: 'Gestiona las asignaturas por grupo',
      icon: '📝'
    },
    '/admin/academico/areas': {
      title: '📊 Áreas',
      description: 'Gestiona las áreas académicas',
      icon: '📊'
    },
    '/admin/cneb': {
      title: 'Evaluación CNEB',
      description: 'Sesiones, cotejo, conclusión AD/A/B/C y catálogo MINEDU',
      icon: '📗'
    },
    '/admin/avatares': {
      title: '🎮 Gamificación',
      description: 'Avatares por bimestre y género con sus accesorios',
      icon: '🎮'
    },
    '/admin/notificaciones': {
      title: '🔔 Notificaciones',
      description: 'Gestiona las notificaciones del sistema',
      icon: '🔔'
    },
    '/admin/comunicaciones/notificaciones': {
      title: '🔔 Notificaciones',
      description: 'Envío masivo a campanita y dispositivos (push)',
      icon: '🔔'
    },
    '/admin/comunicaciones/publicaciones': {
      title: '📢 Publicaciones',
      description: 'Gestiona las publicaciones del colegio',
      icon: '📢'
    },
    '/admin/comunicaciones/conexiones': {
      title: '🔗 Conexiones familiares',
      description: 'Gestiona las conexiones entre familias y el colegio',
      icon: '🔗'
    },
    '/admin/reportes/incidencias': {
      title: '⚠️ Incidencias',
      description: 'Registro y seguimiento de incidencias',
      icon: '⚠️'
    },
    '/admin/comunicaciones/actividades': {
      title: '📅 Actividades',
      description: 'Gestiona las actividades escolares',
      icon: '📅'
    },
    '/admin/comunicaciones/comunicados': {
      title: '📣 Comunicados',
      description: 'Gestiona los comunicados oficiales',
      icon: '📣'
    },
    '/admin/herramientas/examenes': {
      title: '📝 Exámenes personal',
      description: 'Herramientas de exámenes y evaluaciones',
      icon: '📝'
    },
    '/admin/herramientas/encuestas': {
      title: '📋 Encuestas',
      description: 'Crea y gestiona encuestas',
      icon: '📋'
    },
    '/admin/herramientas/vocabularios': {
      title: '📖 Vocabularios',
      description: 'Gestiona vocabularios y glosarios',
      icon: '📖'
    },
    '/admin/herramientas/supervision': {
      title: '🎯 Supervisión',
      description: 'Instrumentos de rúbrica, supervisores y registro por docente',
      icon: '🎯'
    },
    '/admin/herramientas/tardanzas': {
      title: '⏱️ Tardanzas',
      description: 'Marcaciones por QR y descuentos del personal',
      icon: '⏱️'
    },
    '/admin/vanguarcito': {
      title: '🌟 __MASCOTA__',
      description: 'Gestiona el módulo __MASCOTA__',
      icon: '🌟'
    },
    '/admin/comunicaciones/chat-vanguard': {
      title: '💬 Chat institucional',
      description: 'Asistente y módulo __MASCOTA__',
      icon: '💬'
    },
    '/admin/reportes/general': {
      title: '🗂️ Reportes generales',
      description: 'Consultas y exportaciones transversales del colegio',
      icon: '🗂️'
    },
    '/admin/reportes/temas': {
      title: '📚 Temas del aula virtual',
      description: 'Consulta por grupo (nivel · grado · sección), curso o docente',
      icon: '📚'
    },
    '/admin/reportes/asistencias': {
      title: '📊 Reportes de Asistencias',
      description: 'Genera reportes de asistencias',
      icon: '📊'
    },
    '/admin/reportes/notas': {
      title: '📊 Reportes de Notas',
      description: 'Genera reportes de notas y calificaciones',
      icon: '📊'
    },
    '/admin/reportes/estadisticas': {
      title: '📈 Estadísticas',
      description: 'Visualiza estadísticas generales del sistema',
      icon: '📈'
    },
    '/admin/reportes/deudores': {
      title: '📋 Deudores',
      description: 'Lista de deudores y exportación a PDF',
      icon: '📋'
    },
    '/admin/config': {
      title: '⚙️ Configuración general',
      description: 'Datos del colegio, recaudo, notas y archivos',
      icon: '⚙️'
    },
    '/admin/config/cumpleanos': {
      title: '🎂 Cumpleaños',
      description: 'Plantillas de felicitaciones automáticas del colegio',
      icon: '🎂'
    },
    '/admin/config/indicadores': {
      title: '📊 Indicadores',
      description: 'Plantillas de criterios para niveles cuantitativos',
      icon: '📊'
    },
    '/admin/config/sedes': {
      title: '🏢 Sedes',
      description: 'Sedes del colegio y series de boleta o nota de débito',
      icon: '🏢'
    },
    '/admin/auditoria': {
      title: '🧾 Auditoría',
      description: 'Visualiza los logs de auditoría del sistema',
      icon: '🧾'
    },
    '/admin/pagos-facturas/buscar-pagos': {
      title: '💳 Pagos escolares',
      description: 'Buscar alumnos, BCP, boletear e historial de importaciones',
      icon: '💳'
    },
    '/admin/pagos-facturas/productos': {
      title: '📦 Productos',
      description: 'Catálogo de productos y servicios facturables',
      icon: '📦'
    },
    '/admin/pagos-facturas/ventas': {
      title: '🛒 Ventas',
      description: 'Registro de ventas',
      icon: '🛒'
    },
    '/admin/pagos-facturas/compras': {
      title: '🧾 Compras',
      description: 'Registro de compras',
      icon: '🧾'
    },
    '/admin/pagos-facturas/caja-chica': {
      title: '💵 Caja Chica',
      description: 'Movimientos de caja chica',
      icon: '💵'
    },
    '/admin/psicologia': {
      title: '🧠 Psicología',
      description: 'Búsqueda de alumnos y expediente (atenciones, derivaciones, actas, PIAR)',
      icon: '🧠'
    },
    '/admin/psicologa-dashboard': {
      title: '🧠 Panel de psicología',
      description: 'Resumen y accesos rápidos',
      icon: '🧠'
    }
  };
  
  const currentRouteInfo =
    routeInfo[location.pathname] ||
    (location.pathname.startsWith('/admin/psicologia/alumno')
      ? {
          title: '🧠 Expediente psicológico',
          description: 'Atenciones, derivación, reuniones con familias y PIAR',
          icon: '🧠'
        }
      : {
          title: '📊 Dashboard',
          description: 'Aquí tienes un resumen de tu sistema educativo',
          icon: '📊'
        });

  if (user?.tipo === 'PSICOLOGA' && location.pathname.startsWith('/admin/academico/') && location.pathname !== '/admin/academico/grados') {
    return <Navigate to="/admin/academico/grados" replace />;
  }

  if (
    user?.tipo === 'PSICOLOGA'
    && location.pathname.startsWith('/admin/')
    && !rutaAdminPermitidaPsicologa(location.pathname)
  ) {
    return <Navigate to="/admin/psicologa-dashboard" replace />;
  }

  if (
    esPaqueteCoordinador(user?.tipo)
    && location.pathname.startsWith('/admin/')
    && !rutaAdminPermitidaCoordinador(location.pathname, user?.tipo)
  ) {
    return <Navigate to="/docente/dashboard" replace />;
  }

  // Si es una ruta específica de admin (pero NO el dashboard principal), mostrar contenido específico (placeholder)
  const isAdminRoute = location.pathname.startsWith('/admin/') && location.pathname !== '/admin/dashboard';
  
  if (isAdminRoute) {
    if (location.pathname === '/admin/apertura') {
      if (!user?.es_superadmin) return <Navigate to="/admin/dashboard" replace />;
      return (
        <DashboardLayout>
          <div className="dashboard-container">
            <AdminApertura />
          </div>
        </DashboardLayout>
      );
    }
    if (location.pathname === '/admin/modulos') {
      if (!user?.es_superadmin) return <Navigate to="/admin/dashboard" replace />;
      return (
        <DashboardLayout>
          <div className="dashboard-container">
            <AdminModulos />
          </div>
        </DashboardLayout>
      );
    }
    if (location.pathname === '/admin/usuarios/equipo') {
      const VistaEquipo =
        searchParams.get('vista') === 'tabla' ? AdminUsuariosEquipoTabla : AdminUsuariosEquipo;
      return (
        <DashboardLayout>
          <div className="dashboard-container">
            <VistaEquipo />
          </div>
        </DashboardLayout>
      );
    }
    if (location.pathname === '/admin/usuarios/alumnos') {
      const VistaAlumnos =
        searchParams.get('vista') === 'tabla' ? AdminUsuariosAlumnosTabla : AdminUsuariosAlumnos;
      return (
        <DashboardLayout>
          <div className="dashboard-container">
            <VistaAlumnos />
          </div>
        </DashboardLayout>
      );
    }
    if (location.pathname === '/admin/usuarios/apoderados') {
      return (
        <DashboardLayout>
          <div className="dashboard-container">
            <AdminUsuariosApoderados />
          </div>
        </DashboardLayout>
      );
    }
    if (location.pathname === '/admin/config') {
      return (
        <DashboardLayout>
          <div className="dashboard-container">
            <AdminConfiguracion />
          </div>
        </DashboardLayout>
      );
    }
    if (location.pathname === '/admin/config/cumpleanos') {
      return (
        <DashboardLayout>
          <div className="dashboard-container">
            <AdminConfigCumpleanos />
          </div>
        </DashboardLayout>
      );
    }
    if (location.pathname === '/admin/config/indicadores') {
      return (
        <DashboardLayout>
          <div className="dashboard-container">
            <AdminConfigIndicadores />
          </div>
        </DashboardLayout>
      );
    }
    if (location.pathname === '/admin/config/sedes') {
      return (
        <DashboardLayout>
          <div className="dashboard-container">
            <AdminSedes />
          </div>
        </DashboardLayout>
      );
    }
    if (location.pathname === '/admin/matriculas') {
      return (
        <DashboardLayout>
          <div className="dashboard-container">
            <AdminMatriculas />
          </div>
        </DashboardLayout>
      );
    }
    if (location.pathname === '/admin/psicologia') {
      return (
        <DashboardLayout>
          <div className="dashboard-container">
            <AdminPsicologiaLista />
          </div>
        </DashboardLayout>
      );
    }
    if (location.pathname.startsWith('/admin/psicologia/alumno/')) {
      const alumnoId = parseInt(routeParams?.alumnoId, 10);
      if (!Number.isFinite(alumnoId)) {
        return (
          <DashboardLayout>
            <div className="dashboard-container">
              <p>Alumno no válido.</p>
            </div>
          </DashboardLayout>
        );
      }
      return (
        <DashboardLayout>
          <div className="dashboard-container">
            <AdminPsicologiaExpediente alumnoId={alumnoId} />
          </div>
        </DashboardLayout>
      );
    }
    if (location.pathname.startsWith('/admin/cneb')) {
      return (
        <DashboardLayout>
          <div className="dashboard-container">
            <AdminCnebPiloto />
          </div>
        </DashboardLayout>
      );
    }
    if (location.pathname.startsWith('/admin/academico/')) {
      return (
        <DashboardLayout>
          <div className="dashboard-container">
            <AdminAcademico />
          </div>
        </DashboardLayout>
      );
    }
    if (location.pathname === '/admin/reportes/general') {
      return <AdminReportesGeneral />;
    }
    if (location.pathname === '/admin/reportes/temas') {
      return <AdminReportesTemas />;
    }
    if (location.pathname === '/admin/reportes/deudores') {
      return <AdminReportesDeudores />;
    }
    if (location.pathname === '/admin/reportes/notas') {
      return <AdminReportesNotas />;
    }

    return (
      <DashboardLayout>
        <div className={location.pathname === '/admin/auditoria' ? 'dashboard-container sms-audit' : 'dashboard-container'}>
          <div className="dashboard-welcome">
            <span className="sms-banner-icon sms-banner-icon--added" aria-hidden="true"><BannerManageSearchOutlined /></span>
            <h1 style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>
              <span className="sms-banner-icon-legacy">{currentRouteInfo.icon} </span>
              {String(currentRouteInfo.title || '').split('__MASCOTA__').join(mascotaNombre)}
            </h1>
            <p style={{ fontSize: '1.1rem', color: '#6b7280' }}>
              {String(currentRouteInfo.description || '').split('__MASCOTA__').join(mascotaNombre)}
            </p>
          </div>

          <div style={{
            backgroundColor: 'white',
            borderRadius: '12px',
            padding: '3rem',
            marginTop: '2rem',
            boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
            textAlign: 'center'
          }}>
            <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>🚧</div>
            <h2 style={{ color: '#374151', marginBottom: '1rem' }}>
              Módulo en Desarrollo
            </h2>
            <p style={{ color: '#6b7280', fontSize: '1.1rem', maxWidth: '600px', margin: '0 auto' }}>
              Esta funcionalidad está siendo desarrollada. Pronto estará disponible para su uso.
            </p>
            <button
              onClick={() => navigate(user?.tipo === 'PROMOTORIA' ? '/promotoria/dashboard' : '/admin/dashboard')}
              style={{
                marginTop: '2rem',
                padding: '0.75rem 2rem',
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                fontSize: '1rem',
                fontWeight: '600',
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
              onMouseEnter={(e) => { e.target.style.transform = 'scale(1.05)'; }}
              onMouseLeave={(e) => { e.target.style.transform = 'scale(1)'; }}
            >
              Volver al Dashboard Principal
            </button>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  const handleVerDeudas = async (row) => {
    const moneda = kpis?.moneda || stats?.moneda || 'S/';
    const anio = kpis?.anio || stats?.anio_activo || new Date().getFullYear();

    const fmtM = (n) =>
      n == null || n === '' ? '—' : `${moneda} ${parseFloat(n).toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

    Swal.fire({ title: 'Cargando...', allowOutsideClick: false, didOpen: () => { Swal.showLoading(); } });
    try {
      const { data } = await api.get('/admin/estadisticas/deudas-por-aula', {
        params: { tipo: row.tipo, anio }
      });
      Swal.close();

      const aulas = (data.aulas || []).slice();
      const titulo = `Saldo por aula — ${data.concepto || row.concepto} (${data.anio || anio})`;

      if (aulas.length === 0) {
        Swal.fire({
          title: titulo,
          html: '<p style="color:#6b7280">No hay datos por aula para este concepto.</p>',
          confirmButtonText: 'Cerrar',
          width: 520,
        });
        return;
      }

      const totalDeuda = aulas.reduce((s, a) => s + (parseFloat(a.deuda_total) || 0), 0);
      const totalPagado = aulas.reduce((s, a) => s + (parseFloat(a.pagado) || 0), 0);
      const totalSaldo = aulas.reduce((s, a) => s + (parseFloat(a.saldo) || 0), 0);
      const conceptoNombre = data.concepto || row.concepto || '';
      const anioResp = data.anio || anio;

      const filasTabla = aulas.map(
        (a, i) => {
          const par = i % 2 === 0;
          const rowBg = par ? 'background:linear-gradient(135deg,#faf8fc 0%,#f5f0fa 100%)' : 'background:linear-gradient(135deg,#f5f0fa 0%,#efe8f5 100%)';
          const aulaEsc = (a.aula || '').replace(/"/g, '&quot;');
          return `<tr style="${rowBg}">
          <td style="text-align:center;padding:12px 14px;border-bottom:1px solid #e8e0e8">${a.aula}</td>
          <td style="text-align:center;padding:12px 14px;border-bottom:1px solid #e8e0e8;font-variant-numeric:tabular-nums">${fmtM(a.deuda_total)}</td>
          <td style="text-align:center;padding:12px 14px;border-bottom:1px solid #e8e0e8;font-variant-numeric:tabular-nums">${fmtM(a.pagado)}</td>
          <td style="text-align:center;padding:12px 14px;border-bottom:1px solid #e8e0e8;font-weight:700;color:#c43e00;font-variant-numeric:tabular-nums">${fmtM(a.saldo)}</td>
          <td class="admin-modal-deudas-ver-col"><button type="button" class="admin-modal-ver-detalle-btn" data-grupo-id="${a.grupo_id}" data-aula="${aulaEsc}" data-tipo="${row.tipo}" data-anio="${anioResp}" data-concepto="${(conceptoNombre).replace(/"/g, '&quot;')}" title="Ver Detalle" aria-label="Ver Detalle">👁️</button></td>
        </tr>`;
        }
      ).join('');

      const notaAula =
        '<p class="admin-estadisticas-modal-hint">Si un alumno pagó de más, Pagado llega solo hasta su tarifa y el saldo queda en cero. Ese excedente no se resta del saldo de otros alumnos.</p>';

      const tablaHtml = `
        ${notaAula}
        <div class="admin-modal-deudas-tabla-wrap">
        <table class="admin-modal-deudas-tabla">
          <thead>
            <tr>
              <th>Aula</th>
              <th>Tarifa</th>
              <th>Pagado</th>
              <th>Saldo pendiente</th>
              <th class="admin-modal-deudas-ver-col">Ver</th>
            </tr>
          </thead>
          <tbody>
            ${filasTabla}
          </tbody>
          <tfoot>
            <tr>
              <td>Total</td>
              <td>${fmtM(totalDeuda)}</td>
              <td>${fmtM(totalPagado)}</td>
              <td class="admin-modal-deudas-saldo-total">${fmtM(totalSaldo)}</td>
              <td class="admin-modal-deudas-ver-col"></td>
            </tr>
          </tfoot>
        </table>
        </div>
      `;

      const cardsAulasHtml = aulas.map((a, i) => {
        const aulaEsc = (a.aula || '').replace(/"/g, '&quot;');
        const color = coloresPasteles[i % coloresPasteles.length];
        return `
        <div class="admin-modal-aula-card" style="background:${color}">
          <div class="admin-modal-aula-card-header">
            <span class="admin-modal-aula-card-title">${a.aula}</span>
            <button type="button" class="admin-modal-ver-detalle-btn" data-grupo-id="${a.grupo_id}" data-aula="${aulaEsc}" data-tipo="${row.tipo}" data-anio="${anioResp}" data-concepto="${(conceptoNombre).replace(/"/g, '&quot;')}" title="Ver Detalle" aria-label="Ver Detalle">👁️</button>
          </div>
          <div class="admin-modal-aula-card-body">
            <div class="admin-modal-aula-card-row"><span class="admin-modal-aula-card-label">Tarifa</span><span class="admin-modal-aula-card-value">${fmtM(a.deuda_total)}</span></div>
            <div class="admin-modal-aula-card-row"><span class="admin-modal-aula-card-label">Pagado</span><span class="admin-modal-aula-card-value admin-modal-aula-card-pagado">${fmtM(a.pagado)}</span></div>
            <div class="admin-modal-aula-card-row"><span class="admin-modal-aula-card-label">Saldo pendiente</span><span class="admin-modal-aula-card-value admin-modal-aula-card-saldo">${fmtM(a.saldo)}</span></div>
          </div>
        </div>`;
      }).join('');

      const primeraCapaHtml = `<div class="admin-modal-deudas-body" data-tipo="${row.tipo}" data-anio="${anioResp}" data-concepto="${(conceptoNombre).replace(/"/g, '&quot;')}"><div class="admin-modal-deudas-desktop-table">${tablaHtml}</div><div class="admin-modal-deudas-aula-cards">${cardsAulasHtml}</div></div>`;

      const abrirModalSaldoPorAula = () => {
        Swal.fire({
          title: titulo,
          html: primeraCapaHtml,
          width: '92%',
          padding: 0,
          showCloseButton: true,
          showConfirmButton: false,
          customClass: { popup: location.pathname === '/admin/dashboard' ? 'admin-modal-deudas-aula sms-finance-dialog' : 'admin-modal-deudas-aula', htmlContainer: 'admin-modal-deudas-html' },
          didOpen: (container) => {
            container.querySelectorAll('.admin-modal-ver-detalle-btn').forEach((btn) => {
              btn.addEventListener('click', async () => {
                const grupoId = btn.getAttribute('data-grupo-id');
                const aula = btn.getAttribute('data-aula') || '';
                const tipo = btn.getAttribute('data-tipo');
                const anioVal = btn.getAttribute('data-anio');
                const concepto = btn.getAttribute('data-concepto') || '';
                if (!grupoId) return;
                Swal.fire({ title: 'Cargando...', allowOutsideClick: false, didOpen: () => { Swal.showLoading(); } });
                try {
                  const { data: res } = await api.get('/admin/estadisticas/deudas-por-aula/alumnos', {
                    params: { tipo, anio: anioVal, grupo_id: grupoId }
                  });
                  Swal.close();
                  const alumnos = res.alumnos || [];
                  const monedaAl = res.moneda || moneda;
                  const fmtAl = (n) => n == null || n === '' ? '—' : `${monedaAl} ${parseFloat(n).toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
                  const filasAl = alumnos.map((al, idx) => {
                    const par = idx % 2 === 0;
                    const bg = par ? 'background:linear-gradient(135deg,#faf8fc 0%,#f5f0fa 100%)' : 'background:linear-gradient(135deg,#f5f0fa 0%,#efe8f5 100%)';
                    return `<tr style="${bg}"><td style="text-align:center;padding:10px 14px;border-bottom:1px solid #e8e0e8">${al.nombre || '—'}</td><td style="text-align:center;padding:10px 14px;border-bottom:1px solid #e8e0e8;font-variant-numeric:tabular-nums">${fmtAl(al.deuda_total)}</td><td style="text-align:center;padding:10px 14px;border-bottom:1px solid #e8e0e8;font-variant-numeric:tabular-nums">${fmtAl(al.pagado)}</td><td style="text-align:center;padding:10px 14px;border-bottom:1px solid #e8e0e8;font-weight:700;color:#c43e00;font-variant-numeric:tabular-nums">${fmtAl(al.saldo)}</td></tr>`;
                  }).join('');
                  const totalD = alumnos.reduce((s, al) => s + (parseFloat(al.deuda_total) || 0), 0);
                  const totalP = alumnos.reduce((s, al) => s + (parseFloat(al.pagado) || 0), 0);
                  const totalS = alumnos.reduce((s, al) => s + (parseFloat(al.saldo) || 0), 0);
                  const tablaAl = `
                  <div class="admin-modal-deudas-alumno-desktop-table">
                  <div class="admin-modal-deudas-tabla-wrap">
                  <table class="admin-modal-deudas-tabla admin-modal-deudas-tabla-centrada">
                    <thead><tr><th>Alumno</th><th>Tarifa</th><th>Pagado</th><th>Saldo pendiente</th></tr></thead>
                    <tbody>${filasAl}</tbody>
                    <tfoot><tr style="background:linear-gradient(135deg,#d4c8e8 0%,#c4b0dc 100%);font-weight:700"><td style="text-align:center">Total</td><td style="text-align:center">${fmtAl(totalD)}</td><td style="text-align:center">${fmtAl(totalP)}</td><td class="admin-modal-deudas-saldo-total" style="text-align:center">${fmtAl(totalS)}</td></tr></tfoot>
                  </table>
                  </div>
                  </div>`;
                  const cardsAlumnosHtml = alumnos.map((al, i) => {
                    const color = coloresPasteles[i % coloresPasteles.length];
                    const nombreEsc = (al.nombre || '—').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
                    return `
                    <div class="admin-modal-alumno-card" style="background:${color}">
                      <div class="admin-modal-alumno-card-header">
                        <span class="admin-modal-alumno-card-title">${nombreEsc}</span>
                      </div>
                      <div class="admin-modal-alumno-card-body">
                        <div class="admin-modal-alumno-card-row"><span class="admin-modal-alumno-card-label">Tarifa</span><span class="admin-modal-alumno-card-value">${fmtAl(al.deuda_total)}</span></div>
                        <div class="admin-modal-alumno-card-row"><span class="admin-modal-alumno-card-label">Pagado</span><span class="admin-modal-alumno-card-value admin-modal-alumno-card-pagado">${fmtAl(al.pagado)}</span></div>
                        <div class="admin-modal-alumno-card-row"><span class="admin-modal-alumno-card-label">Saldo pendiente</span><span class="admin-modal-alumno-card-value admin-modal-alumno-card-saldo">${fmtAl(al.saldo)}</span></div>
                      </div>
                    </div>`;
                  }).join('');
                  const htmlAlumnos = `<div class="admin-modal-deudas-body"><div class="admin-modal-volver-wrap"><button type="button" class="admin-modal-volver-btn" title="Volver">← Volver</button></div>${tablaAl}<div class="admin-modal-deudas-alumno-cards">${cardsAlumnosHtml}</div></div>`;
                  Swal.fire({
                    title: `Alumnos - ${aula.replace(/&quot;/g, '"')} (${concepto})`,
                    html: htmlAlumnos,
                    width: '92%',
                    padding: 0,
                    showCloseButton: true,
                    showConfirmButton: false,
                    customClass: { popup: location.pathname === '/admin/dashboard' ? 'admin-modal-deudas-aula admin-modal-deudas-alumnos sms-finance-dialog' : 'admin-modal-deudas-aula admin-modal-deudas-alumnos', htmlContainer: 'admin-modal-deudas-html' },
                    didOpen: (c) => {
                      c.querySelector('.admin-modal-volver-btn')?.addEventListener('click', () => {
                        Swal.close();
                        setTimeout(() => abrirModalSaldoPorAula(), 10);
                      });
                    },
                  });
                } catch (e) {
                  Swal.fire({ icon: 'error', title: 'Error', text: e.response?.data?.error || 'No se pudo cargar el detalle de alumnos.', confirmButtonText: 'Cerrar' });
                }
              });
            });
          },
        });
      };

      abrirModalSaldoPorAula();
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: err.response?.data?.error || 'No se pudo cargar el detalle por aula.',
        confirmButtonText: 'Cerrar',
      });
    }
  };

  const fmt = (n) => (n == null || n === '' ? '—' : typeof n === 'number' ? n.toLocaleString('es-PE', { minimumFractionDigits: 0, maximumFractionDigits: 2 }) : String(n));
  const fmtMonto = (n, moneda = stats?.moneda || 'S/') => (n == null || n === '' ? '—' : `${moneda} ${parseFloat(n).toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);

  const anio = stats?.anio ?? stats?.anio_activo ?? '—';
  const cards = [
    { key: 'grados', title: 'Total Grados', icon: '📚', value: loadingStats ? '—' : fmt(stats?.total_grados), color: coloresPasteles[0] },
    { key: 'trabajadores', title: 'Total Trabajadores', icon: '👥', value: loadingStats ? '—' : fmt(stats?.total_trabajadores), color: coloresPasteles[1] },
    { key: 'alumnos', title: 'Total Alumnos', icon: '👨‍🎓', value: loadingStats ? '—' : fmt(stats?.total_alumnos), color: coloresPasteles[2] },
    { key: 'apoderados', title: 'Total Apoderados', icon: '👨‍👩‍👧‍👦', value: loadingStats ? '—' : fmt(stats?.total_apoderados), color: coloresPasteles[3] },
    {
      key: 'presupuesto',
      title: `Presupuesto Anual (${anio})`,
      subtitle: 'Suma de tarifas (matrícula + pensiones)',
      icon: '📋',
      value: loadingStats ? '—' : (stats?.presupuesto_anual != null ? fmtMonto(stats.presupuesto_anual) : '—'),
      color: coloresPasteles[4],
    },
    {
      key: 'ingresos',
      title: `Total Ingresos (${anio})`,
      subtitle: 'Lo aplicado a la tarifa. Presupuesto − deuda',
      icon: '💰',
      value: loadingStats ? '—' : fmtMonto(stats?.total_ingresos),
      color: coloresPasteles[5],
    },
    {
      key: 'deuda',
      title: `Total Deuda (${anio})`,
      subtitle: 'Saldo de matrícula y pensiones, sin pagos de más',
      icon: '⚠️',
      value: loadingStats ? '—' : fmtMonto(stats?.total_deuda),
      color: coloresPasteles[6],
    },
  ];

  const santaAdminHome = user?.tipo === 'ADMINISTRADOR' && location.pathname === '/admin/dashboard';
  const statsGrid = (
    <div className="admin-stats-grid" aria-label="Indicadores institucionales" aria-busy={loadingStats}>
      {cards.map((card) => (
        <div key={card.key} className="admin-stat-card" style={{ background: card.color }}>
          <div className="admin-stat-icon">{card.icon}</div>
          <div className="admin-stat-content">
            <h3 className="admin-stat-title">{card.title}</h3>
            {card.subtitle && <span className="admin-stat-subtitle">{card.subtitle}</span>}
            <div className="admin-stat-value">{card.value}</div>
          </div>
        </div>
      ))}
    </div>
  );
  const details = (
      <div className="dashboard-container">
        {!santaAdminHome && user?.tipo === 'ADMINISTRADOR' && <TarjetasTardanzaAdminColegio />}
        {!santaAdminHome && <TarjetasTardanzaPersonal />}
        {!santaAdminHome && statsGrid}

        {/* Cuadro de Estadísticas por Matrícula y Meses (pagos/pensiones) */}
        {(user?.tipo === 'ADMINISTRADOR' || user?.tipo === 'PROMOTORIA') && (
          <div className="admin-estadisticas-content" style={{ marginTop: '0.75rem' }}>
            {errorKpis && (
              <div className="admin-estadisticas-error">
                {errorKpis}
              </div>
            )}
            {loadingKpis ? (
              <p className="admin-estadisticas-placeholder">Cargando estadísticas por concepto...</p>
            ) : (
              <>
                {kpis && Array.isArray(kpis.conceptos) && kpis.conceptos.length > 0 ? (
                  <div className="admin-estadisticas-table-wrapper">
                    <h2 className="admin-estadisticas-subtitle">Estadísticas de pagos (matrícula y pensiones)</h2>
                    {!santaAdminHome && <p className="admin-estadisticas-lead">
                      Tarifa: monto esperado del concepto. Pagado: solo hasta la tarifa de cada alumno; si pagó de más, el excedente no se cuenta. Saldo pendiente: lo que falta, y queda en cero cuando ya cubrió la tarifa.
                    </p>}

                    {/* Solo móvil: cards por concepto */}
                    <div className="admin-estadisticas-mobile-cards">
                      {kpis.conceptos.map((row, index) => (
                        <div
                          key={row.tipo}
                          className="admin-estadisticas-concept-card"
                          style={santaAdminHome ? undefined : { background: coloresPasteles[index % coloresPasteles.length] }}
                        >
                          <div className="admin-estadisticas-concept-card-header">
                            <span className="admin-estadisticas-concept-card-title">{row.concepto}</span>
                            <button
                              type="button"
                              className="admin-estadisticas-concept-card-btn"
                              onClick={() => handleVerDeudas(row)}
                              title="Ver Deudas"
                              aria-label="Ver Deudas"
                            >
                              {santaAdminHome ? <VisibilityOutlined aria-hidden="true" /> : '👁️'}
                            </button>
                          </div>
                          <div className="admin-estadisticas-concept-card-body">
                            <div className="admin-estadisticas-concept-card-row">
                              <span className="admin-estadisticas-concept-card-label">Tarifa total</span>
                              <span className="admin-estadisticas-concept-card-value">{fmtMonto(row.total_pagar, kpis.moneda)}</span>
                            </div>
                            <div className="admin-estadisticas-concept-card-row">
                              <span className="admin-estadisticas-concept-card-label">Pagado</span>
                              <span className="admin-estadisticas-concept-card-value admin-estadisticas-concept-card-pagado">{fmtMonto(row.pagado, kpis.moneda)}</span>
                            </div>
                            <div className="admin-estadisticas-concept-card-row">
                              <span className="admin-estadisticas-concept-card-label">Saldo pendiente</span>
                              <span className="admin-estadisticas-concept-card-value admin-estadisticas-concept-card-saldo">{fmtMonto(row.deuda, kpis.moneda)}</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Solo escritorio: tabla + gráfico */}
                    <div className="admin-estadisticas-desktop">
                    <div className="admin-estadisticas-table-card">
                      <table className="admin-estadisticas-table">
                        <thead>
                          <tr>
                            <th>Concepto</th>
                            <th>Tarifa total</th>
                            <th>Pagado</th>
                            <th>Saldo pendiente</th>
                            <th className="admin-estadisticas-deudas-col">Ver</th>
                          </tr>
                        </thead>
                        <tbody>
                          {kpis.conceptos.map((row) => (
                            <tr key={row.tipo}>
                              <td>{row.concepto}</td>
                              <td>{fmtMonto(row.total_pagar, kpis.moneda)}</td>
                              <td>{fmtMonto(row.pagado, kpis.moneda)}</td>
                              <td>{fmtMonto(row.deuda, kpis.moneda)}</td>
                              <td className="admin-estadisticas-deudas-col">
                                <button
                                  className="admin-estadisticas-deudas-btn"
                                  type="button"
                                  onClick={() => handleVerDeudas(row)}
                                  title="Ver Deudas"
                                  aria-label="Ver Deudas"
                                >
                                  {santaAdminHome ? <VisibilityOutlined aria-hidden="true" /> : '👁️'}
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot>
                          <tr>
                            <td><strong>Total</strong></td>
                            <td>{fmtMonto(kpis.conceptos.reduce((s, r) => s + (parseFloat(r.total_pagar) || 0), 0), kpis.moneda)}</td>
                            <td>{fmtMonto(kpis.conceptos.reduce((s, r) => s + (parseFloat(r.pagado) || 0), 0), kpis.moneda)}</td>
                            <td>{fmtMonto(kpis.conceptos.reduce((s, r) => s + (parseFloat(r.deuda) || 0), 0), kpis.moneda)}</td>
                            <td className="admin-estadisticas-deudas-col"></td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>

                    </div>

                    <DashboardCharts
                      premium={santaAdminHome}
                      kpis={kpis}
                      niveles={deudasNivel}
                      nivelesMeta={deudasNivelMeta}
                      loadingNiveles={loadingNiveles}
                      moneda={kpis.moneda || stats?.moneda || 'S/'}
                    />
                  </div>
                ) : (
                  <p className="admin-estadisticas-placeholder">No hay datos de estadísticas por concepto disponibles.</p>
                )}
              </>
            )}
          </div>
        )}
      </div>
  );

  return (
    <DashboardLayout>
      <BirthdayWidget />
      <EleccionesCampanaBanner />
      {santaAdminHome ? (
        <>
          <SantaAdminHome
            stats={stats}
            cards={cards}
            loadingStats={loadingStats}
            onCambiarAnio={(anio) => setAnioConsulta(anio)}
          />
          <section className="sms-finance" aria-labelledby="sms-finance-heading">
            <div className="sms-panel-heading">
              <h2 id="sms-finance-heading"><AssessmentOutlined aria-hidden="true" /> Estadísticas y Controles Administrativos</h2>
            </div>
            {details}
          </section>
        </>
      ) : details}
    </DashboardLayout>
  );
}

export default Dashboard;

