import React from 'react';
import DocenteTutoria from './DocenteTutoria';

/** Tutoría General: supervisión. Puede eliminar incidencias y quitar presentación/tardanza/olvido QR (recalcula conducta). */
function DocenteTutoriaGeneral() {
  return (
    <DocenteTutoria
      apiPrefix="/docente/tutoria-general"
      basePath="/docente/tutoria-general"
      soloLectura
      puedeQuitarDescuentosConducta
      puedeEliminarIncidencias
      titulo="Tutoría General"
      subtitulo="Supervisión de todos los niveles del colegio"
    />
  );
}

export default DocenteTutoriaGeneral;
