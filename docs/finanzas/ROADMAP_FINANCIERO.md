# Roadmap financiero — Santa Marta School

Fecha de corte: 5 de diciembre de 2026.

Este orden es una propuesta. No autoriza desarrollo. Cada fase empieza solo con aprobación del propietario. El detalle funcional está en `ARQUITECTURA_FINANCIERA_MAESTRA.md` y el estado de cada decisión en `DECISIONES_Y_PENDIENTES.md`.

## Lectura del avance real

| Fase | Nombre | Estado en el código |
|---|---|---|
| F0 | Diagnóstico y documentación | Hecha en esta intervención |
| F1 | Núcleo financiero central | No iniciada. Hoy el núcleo educativo es la tabla `pagos` |
| F2 | Recaudación BCP por TXT | Parcialmente operativa. No rehacerla |
| F3 | Ventas y financiamiento | Parcial. Hay ventas al contado internas, sin cuotas ligadas al alumno |
| F4 | SUNAT en pruebas | No existe |
| F5 | SUNAT en producción | No autorizada |
| F6 | Interconexión BCP | No existe y no hay documentación del banco |
| F7 | Pagos digitales | No existe. El padre solo consulta |
| F8 | Automatización integral | No iniciada |

## F0 — Diagnóstico y documentación

Objetivo: entender el sistema actual y dejar esta visión por escrito.

Hecho: revisión del código, mapa de módulos, riesgos, propuesta por fases y documentos permanentes. No se implementaron integraciones ni se tocaron tablas, pantallas ni procesos de recaudo.

## F1 — Núcleo financiero central

Objetivo: una sola obligación por deuda, compartida por los tres motores futuros, sin romper lo que ya cobra el colegio.

Trabajo propuesto, todavía no autorizado:

- Tratar `pagos` como el libro de obligaciones educativas. No crear una deuda paralela para el banco o para la pasarela.
- Catálogo de conceptos y grupos de cobranza (educativa y comercial) encima de ese libro.
- Saldos, pagos parciales, aplicaciones de un pago a varias obligaciones y de varias operaciones a una obligación.
- Descuentos y becas como atributos de la obligación, no como un segundo saldo.
- Auditoría de cambios sensibles y permisos más finos que el rol actual.
- Prevención de duplicados: unicidad, transacción, idempotencia y reserva temporal cuando el canal lo permita.

Condición: compatible con matrícula, CREP/CDPG, boleteo e historial actuales. Sin migración de producción hasta aprobar el modelo.

## F2 — Recaudación BCP mediante TXT

Objetivo: conservar y fortalecer el recaudo que el colegio ya usa.

Ya existe:

- Exportación CREP, importación CDPG, importación de número de operación, historial y boleteo de impresiones.
- Configuración `recaudo_nro_sucursal`, `recaudo_nro_cuenta`, `recaudo_razon_social`.
- Identificador legado de 30 caracteres: DNI + matrícula + número de pago.

Pendiente, y solo después del TXT oficial anonimizado:

- Contrastar posiciones reales contra `backend/utils/bcpFormat.js`. No inventar otro formato.
- Conceptos distintos de matrícula, pensión, agenda y comedor, si el convenio lo permite.
- Grupos de cobranza separados dentro del archivo, si el banco lo permite.
- Reportes de observados y rechazados más explícitos que el manejo actual de matrícula no encontrada.

La modalidad TXT no se elimina cuando exista interconexión.

## F3 — Ventas y financiamiento

Objetivo: libros, uniformes, materiales, movilidad, talleres y otros servicios, al contado o en cuotas del colegio.

Ya existe, separado de `pagos`:

- Catálogo, stock, ventas, compras y caja chica en tablas `boletas*`.
- Esas ventas no generan obligaciones del alumno ni entran al archivo BCP.

Pendiente y sujeto a reglas comerciales y tributarias aprobadas:

- Plan de cuotas, cuota inicial, fechas e importes distintos.
- Cada cuota como obligación del mismo núcleo, grupo comercial.
- El financiamiento del colegio no se confunde con el de una tarjeta o un banco.
- Por defecto, una cuota comercial no bloquea una pensión.

## F4 — Facturación electrónica SUNAT en pruebas

Objetivo: motor propio de comprobantes, solo contra el entorno de pruebas.

No empezar hasta separar el hecho del pago y el hecho de la emisión. Una cuota cobrada no genera sola una boleta.

Incluye, cuando se autorice: XML UBL vigente, catálogos SUNAT, firma, series propias, envío, CDR, estados, PDF y reintentos. No scrapear el portal. No usar la serie EB01 como si fuera la serie del software propio. No emitir comprobantes reales.

## F5 — Facturación electrónica en producción

Solo con modalidad tributaria confirmada, certificado vigente, series autorizadas, validación del contador, pruebas satisfactorias, plan de contingencia y aprobación expresa del propietario.

## F6 — Interconexión BCP

Sustituir el intercambio manual de archivos por el mecanismo que el banco contrate. No asumir API REST. No borrar el TXT. Requiere convenio, documentación, credenciales de prueba y reglas de extorno.

## F7 — Pagos digitales

Pago desde la intranet del padre: tarjetas y billeteras según la pasarela contratada. Ningún proveedor está elegido.

Depende de F1 (una sola obligación, idempotencia y reserva) y de la sincronización con BCP para no cobrar dos veces. La confirmación válida es un webhook autenticado o una consulta del backend, no la pantalla del navegador. La comisión no es deuda del padre.

## F8 — Automatización integral

Conciliación multicanal, reportes, dashboard, notificaciones fieles al estado real, recuperación de operaciones pendientes y documentación para reutilizar los motores en otro colegio sin copiar el RUC ni el convenio de Santa Marta.

## Dependencias

```text
F0 (hecho)
  -> F1 núcleo sobre `pagos`
       -> F3 cuotas comerciales
       -> F4 SUNAT pruebas -> F5 producción
       -> F7 pagos digitales
  -> F2 TXT (ya parcial; se verifica, no se reescribe)
       -> F6 interconexión, sin apagar el TXT
F1 + F2 + F6 + F7
  -> F8 conciliación multicanal
```

F2 puede seguir operando mientras se diseña F1. F4 no debe adelantarse a la separación entre cobro y emisión. F7 no debe adelantarse al control de duplicados de F1. F6 no empieza sin documentos del banco.

## Siguiente fase recomendada

Cuando el propietario autorice trabajo nuevo, la siguiente fase es **F1 en modo diseño compatible**: modelo del núcleo apoyado en `pagos`, grupos de cobranza y reglas de no duplicar, sin migración y sin integraciones externas.

F2 no se rehace. Su siguiente tarea real es contrastar el formato con un TXT oficial, y esa tarea espera el archivo del banco.
