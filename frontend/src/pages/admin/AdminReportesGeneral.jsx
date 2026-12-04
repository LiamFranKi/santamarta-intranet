import BannerAssessmentOutlined from '@mui/icons-material/AssessmentOutlined';
import React, { useMemo, useState } from 'react';
import DashboardLayout from '../../components/DashboardLayout';
import ReporteListaAlumnosMatriculados from './reportesGeneral/ReporteListaAlumnosMatriculados';
import ReporteResumenAlumnosMatriculados from './reportesGeneral/ReporteResumenAlumnosMatriculados';
import ReporteListaAlumnosRetirados from './reportesGeneral/ReporteListaAlumnosRetirados';
import ReporteAlumnosDeudores from './reportesGeneral/ReporteAlumnosDeudores';
import ReporteAlumnosPagadores from './reportesGeneral/ReporteAlumnosPagadores';
import ReporteAlumnosPuntuales from './reportesGeneral/ReporteAlumnosPuntuales';
import ReporteResumenIngresos from './reportesGeneral/ReporteResumenIngresos';
import ReporteListaMaestrosPorAula from './reportesGeneral/ReporteListaMaestrosPorAula';
import ReporteListaPersonal from './reportesGeneral/ReporteListaPersonal';
import ReporteAsistenciaMensual from './reportesGeneral/ReporteAsistenciaMensual';
import ReporteAsistenciaConsolidado from './reportesGeneral/ReporteAsistenciaConsolidado';
import ReporteMontoPagarReal from './reportesGeneral/ReporteMontoPagarReal';
import ReporteAlumnos from './reportesGeneral/ReporteAlumnos';
import ReporteDeudaAnual from './reportesGeneral/ReporteDeudaAnual';
import ReporteRankingNotas from './reportesGeneral/ReporteRankingNotas';
import ReporteConducta from './reportesGeneral/ReporteConducta';
import ReporteAsistenciaPersonal from './reportesGeneral/ReporteAsistenciaPersonal';
import ReporteHorariosPersonal from './reportesGeneral/ReporteHorariosPersonal';
import ReporteCurriculumsPersonal from './reportesGeneral/ReporteCurriculumsPersonal';
import ReporteConsolidadoPromedios from './reportesGeneral/ReporteConsolidadoPromedios';
import ReporteConsolidadoPromediosDetallado from './reportesGeneral/ReporteConsolidadoPromediosDetallado';
import ReporteExamenesVirtuales from './reportesGeneral/ReporteExamenesVirtuales';
import ReporteIncidenciasEstrellas from './reportesGeneral/ReporteIncidenciasEstrellas';
import ReporteAvatar from './reportesGeneral/ReporteAvatar';
import ReporteNominasAlumnos from './reportesGeneral/ReporteNominasAlumnos';
import ReportePadronEmergencias, {
  ReportePadronEmergenciasBlanco,
} from './reportesGeneral/ReportePadronEmergencias';
import './AdminEstadisticas.css';
import './AdminReportesGeneral.css';

const REPORT_CATALOG = [
  {
    id: 'matricula',
    titulo: 'Matrícula',
    icon: '🎒',
    tone: 'matricula',
    resumen: 'Listas, antigüedad, retirados y nóminas.',
    items: [
      {
        id: 'lista-matriculados',
        label: 'Lista matriculados',
        icon: '👥',
        ayuda:
          'Consulte alumnos matriculados por sede, nivel, grado, sección y turno. Puede exportar a PDF con datos del alumno y apoderado.',
        Component: ReporteListaAlumnosMatriculados,
      },
      {
        id: 'resumen-matriculados',
        label: 'Resumen matriculados',
        icon: '📊',
        ayuda: 'Totales por grupo, nivel y sexo para una vista rápida de cobertura.',
        Component: ReporteResumenAlumnosMatriculados,
      },
      {
        id: 'lista-retirados',
        label: 'Lista retirados',
        icon: '🚪',
        ayuda: 'Alumnos retirados del año: útil para seguimiento administrativo.',
        Component: ReporteListaAlumnosRetirados,
      },
      {
        id: 'nominas',
        label: 'Nóminas de alumnos',
        icon: '📝',
        ayuda: 'Registro académico por grado con cuadros para anotaciones; vista previa y PDF.',
        Component: ReporteNominasAlumnos,
      },
      {
        id: 'alumnos-matricula',
        label: 'Reporte de alumnos',
        icon: '🧒',
        ayuda: 'Listado de matriculados con antigüedad (nuevos o antiguos en el colegio).',
        Component: ReporteAlumnos,
      },
      {
        id: 'padron-emergencias',
        label: 'Padrón emergencias',
        icon: '🚨',
        ayuda:
          'Padrón lleno con apoderados y contactos de emergencia, más la hoja de control de recojo. Excel y PDF por grado o de todo el colegio.',
        Component: ReportePadronEmergencias,
      },
      {
        id: 'padron-emergencias-blanco',
        label: 'Padrón emergencias (en blanco)',
        icon: '📝',
        ayuda:
          'Misma plantilla, solo con alumnos. Las columnas de persona autorizada quedan vacías para completar a mano. Incluye padrón y control de recojo.',
        Component: ReportePadronEmergenciasBlanco,
      },
    ],
  },
  {
    id: 'pagos',
    titulo: 'Pagos',
    icon: '💳',
    tone: 'pagos',
    resumen: 'Deudas, cobros, ingresos y montos.',
    items: [
      {
        id: 'deudores',
        label: 'Alumnos deudores',
        icon: '💳',
        ayuda: 'Saldo pendiente por concepto (matrícula y mensualidades).',
        Component: ReporteAlumnosDeudores,
      },
      {
        id: 'pagadores',
        label: 'Alumnos pagadores',
        icon: '✅',
        ayuda: 'Conceptos cancelados al 100% (matrícula y mensualidades).',
        Component: ReporteAlumnosPagadores,
      },
      {
        id: 'puntuales',
        label: 'Alumnos puntuales',
        icon: '⏱️',
        ayuda: 'Alumnos al día hasta el mes elegido, sin mora en ningún mes.',
        Component: ReporteAlumnosPuntuales,
      },
      {
        id: 'ingresos',
        label: 'Resumen de ingresos',
        icon: '📈',
        ayuda: 'Ingresos cobrados en un rango de fechas (diario, mensual o anual).',
        Component: ReporteResumenIngresos,
      },
      {
        id: 'monto-real',
        label: 'Monto a pagar real',
        icon: '💰',
        ayuda: 'Montos de matrícula y pensiones asignados, agrupados por aula.',
        Component: ReporteMontoPagarReal,
      },
      {
        id: 'deuda-anual',
        label: 'Deuda anual',
        icon: '📅',
        ayuda: 'Deuda pendiente por alumno: matrícula y pensiones del año.',
        Component: ReporteDeudaAnual,
      },
    ],
  },
  {
    id: 'personal',
    titulo: 'Personal',
    icon: '👨‍🏫',
    tone: 'personal',
    resumen: 'Docentes, personal y asistencia.',
    items: [
      {
        id: 'maestros-aula',
        label: 'Maestros por aula',
        icon: '🏫',
        ayuda: 'Docentes asignados por curso en el grupo seleccionado.',
        Component: ReporteListaMaestrosPorAula,
      },
      {
        id: 'lista-personal',
        label: 'Lista de personal',
        icon: '🪪',
        ayuda: 'Personal del colegio: cargo, contacto y datos básicos.',
        Component: ReporteListaPersonal,
      },
      {
        id: 'curriculums-personal',
        label: 'Currículums',
        icon: '📄',
        ayuda: 'Descargue el CV de un trabajador o de todo el personal activo, con filtro por perfil (docente, auxiliar, etc.).',
        Component: ReporteCurriculumsPersonal,
      },
      {
        id: 'asistencia-personal',
        label: 'Asistencia del personal',
        icon: '🕒',
        ayuda: 'Marcaciones, tardanzas y descuentos por rango de fechas.',
        Component: ReporteAsistenciaPersonal,
      },
      {
        id: 'horarios-personal',
        label: 'Horarios',
        icon: '🗓️',
        ayuda: 'Horario de clases de cada docente (lunes a viernes, curso y grado), igual al de «Mi horario».',
        Component: ReporteHorariosPersonal,
      },
    ],
  },
  {
    id: 'academico',
    titulo: 'Académico',
    icon: '📚',
    tone: 'academico',
    resumen: 'Asistencia, conducta, rankings, consolidados, exámenes, incidencias y avatar.',
    items: [
      {
        id: 'asistencia-mensual',
        label: 'Asistencia mensual',
        icon: '📆',
        ayuda: 'Asistencia diaria de alumnos del grupo (lunes a viernes del mes).',
        Component: ReporteAsistenciaMensual,
      },
      {
        id: 'asistencia-consolidado',
        label: 'Consolidado asistencia',
        icon: '📊',
        ayuda: 'Todas las aulas: tardanzas, faltas y no justificadas. Clic para ver alumnos y días. Exporta el consolidado a Excel.',
        Component: ReporteAsistenciaConsolidado,
      },
      {
        id: 'conducta',
        label: 'Conducta',
        icon: '🧭',
        ayuda:
          'Promedio de conducta por alumno. Elija todo el colegio, un nivel, un salón o un alumno. El 1.º, 2.º y 3.º son el promedio final; el 4.º muestra cómo van ahora.',
        Component: ReporteConducta,
      },
      {
        id: 'ranking-notas',
        label: 'Ranking de notas',
        icon: '🏆',
        ayuda: 'Orden de mérito del aula por bimestre: puntaje, promedio y puesto.',
        Component: ReporteRankingNotas,
      },
      {
        id: 'consolidado',
        label: 'Consolidado promedios',
        icon: '📐',
        ayuda: 'Promedios por curso o indicador (Inicial) de todas las aulas, por bimestre.',
        Component: ReporteConsolidadoPromedios,
      },
      {
        id: 'consolidado-det',
        label: 'Consolidado detallado',
        icon: '🧮',
        ayuda: 'Indicadores por curso y PROM de cada aula. Solo exportación Excel.',
        Component: ReporteConsolidadoPromediosDetallado,
      },
      {
        id: 'examenes-virtuales',
        label: 'Exámenes virtuales',
        icon: '📝',
        ayuda:
          'Exámenes del aula virtual del año en curso, agrupados por grupo, asignatura y docente, con notas de cada alumno. Bimestre, nivel, grado, docente y fechas son opcionales. Exportación PDF/Excel.',
        Component: ReporteExamenesVirtuales,
      },
      {
        id: 'incidencias-estrellas',
        label: 'Incidencias y estrellas',
        icon: '⭐',
        ayuda:
          'Incidencias y estrellas del personal, más vestimenta y olvido de QR del ingreso. Elija Todos, solo incidencias o solo estrellas. Bimestre, nivel, grado y docente son opcionales (el ingreso se registra con QR).',
        Component: ReporteIncidenciasEstrellas,
      },
      {
        id: 'avatar',
        label: 'Avatar',
        icon: '🎭',
        ayuda:
          'Canjes y desbloqueos de avatar, más ranking de estrellas. Sin filtro es ranking general; con nivel o grado, el alcance se ajusta. Bimestre, docente (tutor) y fechas son opcionales.',
        Component: ReporteAvatar,
      },
    ],
  },
];

export default function AdminReportesGeneral() {
  const [activeCat, setActiveCat] = useState(REPORT_CATALOG[0].id);
  const [activeReportId, setActiveReportId] = useState(REPORT_CATALOG[0].items[0].id);

  const categoria = useMemo(
    () => REPORT_CATALOG.find((c) => c.id === activeCat) || REPORT_CATALOG[0],
    [activeCat]
  );

  const informe = useMemo(
    () => categoria.items.find((i) => i.id === activeReportId) || categoria.items[0],
    [categoria, activeReportId]
  );

  const seleccionarCategoria = (catId) => {
    const cat = REPORT_CATALOG.find((c) => c.id === catId);
    if (!cat) return;
    setActiveCat(catId);
    setActiveReportId(cat.items[0].id);
  };

  const ActiveComponent = informe.Component;

  return (
    <DashboardLayout>
      <div className="admin-estadisticas-page rg-page">
        <header className="rg-hero">
          <div className="rg-hero-icon sms-banner-icon-host" aria-hidden="true">
            <span className="sms-banner-icon" aria-hidden="true"><BannerAssessmentOutlined /></span>
            <span className="sms-banner-icon-legacy">
              🗂️
            </span>
          </div>
          <div className="rg-hero-text">
            <h1>Reportes generales</h1>
            <p>
              Elija una categoría y luego el informe. Todos los reportes anteriores siguen disponibles; solo cambia
              la navegación para encontrarlos más rápido.
            </p>
          </div>
        </header>

        <nav className="rg-tabs-cat" aria-label="Categorías de reportes">
          {REPORT_CATALOG.map((cat) => (
            <button
              key={cat.id}
              type="button"
              className={`rg-tab-cat rg-tab-cat--${cat.tone} ${activeCat === cat.id ? 'is-active' : ''}`}
              onClick={() => seleccionarCategoria(cat.id)}
            >
              <span className="rg-tab-cat-icon" aria-hidden="true">
                {cat.icon}
              </span>
              <span className="rg-tab-cat-body">
                <strong>{cat.titulo}</strong>
                <small>{cat.resumen}</small>
              </span>
            </button>
          ))}
        </nav>

        <div className={`rg-shell rg-shell--${categoria.tone}`}>
          <nav className="rg-tabs-report" aria-label={`Informes de ${categoria.titulo}`}>
            {categoria.items.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`rg-tab-report ${activeReportId === item.id ? 'is-active' : ''}`}
                onClick={() => setActiveReportId(item.id)}
              >
                <span aria-hidden="true">{item.icon}</span>
                {item.label}
              </button>
            ))}
          </nav>

          <div className={`rg-help rg-help--${categoria.tone}`}>
            <div className="rg-help-icon" aria-hidden="true">
              {informe.icon}
            </div>
            <div>
              <h2>{informe.label}</h2>
              <p>{informe.ayuda}</p>
            </div>
          </div>

          <div className="rg-active-panel" key={informe.id}>
            <ActiveComponent />
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
