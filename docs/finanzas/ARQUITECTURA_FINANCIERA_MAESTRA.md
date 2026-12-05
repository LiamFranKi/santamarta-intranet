# Santa Marta School 2027 — Documento maestro financiero

Sistema integral de gestión financiera, recaudación bancaria, pagos digitales y facturación electrónica.

- Proyecto: `C:\intranet-santamarta`
- Institución: Santa Marta School, inicial y primaria, Perú
- Conservado: 5 de diciembre de 2026
- Fase autorizada: solo F0 (diagnóstico y documentación)
- Documentos relacionados: `ROADMAP_FINANCIERO.md`, `DECISIONES_Y_PENDIENTES.md`, `.cursor/rules/arquitectura-financiera.mdc`, `.cursor/rules/pagos-bcp-modulo.mdc`

Este archivo es contexto permanente. Una conversación nueva no reemplaza lo que está escrito aquí. No implementar los tres motores, no emitir comprobantes reales y no cobrar en línea hasta que el propietario autorice la fase correspondiente.

Responsabilidades: ChatGPT dirige función, planificación, arquitectura conceptual e identidad visual. El trabajo de interfaces construye el frontend premium ya aprobado. Cursor programa backend, datos, APIs, seguridad e integraciones. El propietario aprueba lo funcional, administrativo y comercial. Las pantallas ya aprobadas no se modifican para adelantar esta visión.

---

## Parte A — Lo que el código hace hoy

Inspección del repositorio al 5 de diciembre de 2026. Esto es estado real, no la visión futura.

### Stack

Intranet monolítica: React 18 en `frontend/`, Express 5 y Node en `backend/`, MySQL mediante `mysql2`. Hay JWT, roles, módulos activables, auditoría general, correo, notificaciones push y generación de PDF en el cliente. No hay cola, workers, Redis ni microservicios. La zona horaria de negocio ya se trabaja como America/Lima. Cada tabla relevante lleva `colegio_id`; esta copia opera como un solo colegio y no debe convertirse ahora en plataforma multiempresa.

### Dos registros que no son el mismo libro

**Registro educativo: `pagos`.** Cada fila es matrícula, pensión, agenda o comedor de una matrícula.

- `tipo`: 0 matrícula, 1 pensión, 2 agenda, 3 comedor.
- `nro_pago`: 0 matrícula; 1..N pensión; códigos especiales 20, 21 y 22 (matrícula con agenda, reserva, cancelación); comedor como número real + 50 en el archivo del banco.
- `estado`: ACTIVO o ANULADO.
- `estado_pago`: PENDIENTE o CANCELADO.
- `forma_pago`: EFECTIVO, TARJETA, YAPE, TRANSFERENCIA. Es un dato de registro manual, no una pasarela.
- `lugar_pago`: CAJA o BANCO.
- También: monto, mora, fechas, observaciones, banco, número de movimiento, `comision_tarjeta`, `personal_id`.

La matrícula crea filas PENDIENTE (`backend/utils/pagoPendienteInsert.js`). El monto sale de `costos` (matrícula y pensión) y de la configuración del colegio (`total_pensiones`, `inicio_pensiones`, `monto_adicional`, `pensiones_vencimiento`, `pago_comedor`). Una pensión con monto 0 se excluye del archivo BCP; eso es lo más cercano a una beca, y no hay un módulo de becas ni de descuentos financieros.

**Registro comercial: `boletas`, `boletas_detalles`, `boletas_conceptos`, `boletas_categorias`, `boletas_subcategorias`.** Venta interna de productos, con stock, compras y caja chica. La venta guarda DNI y nombre del cliente. No apunta a `matriculas` ni entra al archivo del banco. Su numeración por sede (`Boleta_Configuracion`) no es una serie electrónica SUNAT.

Un pago de pensión y una venta de libros no comparten obligación, saldo ni conciliación.

### Recaudación BCP por TXT — operativa

Pantalla: Pagos escolares, pestañas Buscar alumnos, Importar/Exportar BCP e historial, y Boletear.

- API: `/api/admin/pagos/bcp/*` en `backend/routes/admin.pagos.routes.js`.
- Exportación CREP: `backend/utils/bcpCrepExport.js` y `bcpFormat.js`.
- Importación CDPG y número de operación: `backend/utils/bcpCdpgImport.js`.
- Configuración: claves `recaudo_nro_sucursal`, `recaudo_nro_cuenta`, `recaudo_razon_social`.
- Identificador de 30 caracteres: DNI (8) + `matricula_id` (6) + `nro_pago` (3). Es el contrato con el que el CDPG vuelve a encontrar el pago.
- Si el pago ya está CANCELADO, la importación no lo vuelve a tocar. Si la matrícula no existe, el lote no deja historial.
- Historial en `pagos_historial`.
- Al pagar la matrícula de una matrícula temporal (estado 4), pasa a regular (estado 0).

El detalle de posiciones está en `.cursor/rules/pagos-bcp-modulo.mdc`. No se cambia sin un TXT oficial. El boleteo de esa pantalla crea o marca impresiones y pagos temporales; no genera el ZIP del sistema antiguo y no llama a SUNAT. Boletear no cancela el pago. El cobro del banco es CREP/CDPG.

### Comprobantes internos — no son SUNAT

- `impresiones` se asocia a un `pago_id` y puede armar un JSON de boleta al estilo legado (`backend/utils/pagoImpresionJson.js`).
- El padre y el administrador descargan un PDF visual (`frontend/src/utils/generarPDFBoletaPago.js`).
- El colegio sigue emitiendo la boleta electrónica real en el portal SUNAT, una por una.
- Esos JSON y PDF no reemplazan un comprobante aceptado por SUNAT.

### Lo que el padre puede hacer

En la ficha del hijo (apoderado y docente con hijos a cargo) consulta obligaciones, saldos e historial y descarga el PDF interno. No elige deudas, no paga con tarjeta ni con billetera y no paga a varios hijos en una sola operación.

Si el colegio tiene activo el bloqueo de deudores, el sistema solo revisa pensiones vencidas (`backend/utils/deudaPensiones.js`). La matrícula no entra a ese bloqueo. Una venta comercial tampoco, porque no vive en `pagos`.

### Administración, reportes y permisos

- Roles que entran a pagos y facturación comercial: ADMINISTRADOR, SECRETARIA y, según la ruta, CAJERO.
- Módulos: `pagos.escolares`, `pagos.productos`, `pagos.ventas`, `pagos.compras`, `pagos.caja`, `reportes.deudores`, `config.recaudo`, `config.pagos`, `config.facturacion`, `config.cajero`.
- Reportes de deudores y pagadores sobre pensiones: `backend/utils/reportesGeneralDeudoresPagadores.js`.
- Estadísticas de pagos: KPIs en Admin → Estadísticas. El resto del plan (gráficos, deudores en esa pantalla, exportes) sigue pendiente y es otro documento: `docs/ESTADISTICAS_PAGOS_CONTEXTO_Y_PASOS.md`.
- `auditoria_logs` puede guardar usuario, acción, entidad y valores anteriores y nuevos. Los flujos de caja no arman todavía un expediente financiero completo.
- El mantenimiento de un pago de alumno sigue pudiendo anular o borrar, como en el legado. La visión futura prohíbe el borrado físico de un pago confirmado; eso no se altera en F0.

### Lo que no existe

Interconexión con el banco, pasarela, Yape o Plin integrados, webhooks de pago, XML UBL, firma digital, envío SOAP a SUNAT, CDR, grupos de cobranza, cuotas de una venta, intención de pago, aplicación de un pago a varias obligaciones, conciliación de comisiones, contracargos, outbox y el módulo «Mis Pagos y Obligaciones».

`colegios.comision_tarjeta_debito` y `comision_tarjeta_credito` son parámetros de la venta interna. No liquidan una pasarela ni se cargan solos al padre.

---

## Parte B — Visión que debe respetarse al diseñar

### Objetivo

Administrar, en un solo sistema coherente: matrículas, pensiones, cuotas de ingreso cuando existan, cuentas por cobrar, becas, descuentos, convenios, pagos parciales, libros, uniformes, materiales, movilidad, talleres y otros productos o servicios, ventas al contado y financiadas, cronogramas, recaudación bancaria, pagos digitales, conciliación, facturación SUNAT, notas de crédito y débito cuando correspondan, reportes, ingresos, comisiones y auditoría.

### Tres motores, un núcleo

1. **Recaudación bancaria.** Primero BCP por TXT. Después, si el convenio existe, interconexión. Más adelante otros bancos mediante adaptadores. Las reglas del BCP no se copian dentro de matrículas, ventas ni tesorería.
2. **Pagos digitales.** El padre paga en la intranet con los medios que la pasarela contratada habilite (tarjeta, Yape, Plin u otros). Ningún proveedor está elegido. Culqi, Niubiz, Izipay y Mercado Pago son alternativas por evaluar, no una decisión comercial.
3. **Facturación electrónica SUNAT.** Emisión con validez tributaria por el mecanismo oficial. Se evaluará el SEE del contribuyente y los servicios web oficiales. No se scrapea el portal. No se asume que emitir hoy por SOL habilita el software propio. Un OSE solo se usa si la norma o la condición del colegio lo exigen.

Los tres leen y actualizan las mismas obligaciones. Una pensión de S/ 350 puede ofrecerse por BCP, tarjeta o Yape. Cuando uno la cobra, los demás dejan de ofrecerla después de sincronizar.

### Recaudación de hoy que hay que conservar

Generar TXT de deuda, importar TXT de recaudación, validar formato, registrar archivos enviados y recibidos, detectar duplicados, procesar pagos, conciliar, informar observados y rechazados, guardar historial y auditar errores. El padre consulta en el banco con el código del alumno. Las pensiones se ordenan por vencimiento. El convenio actual puede exigir pago secuencial de pensiones. Esa regla no se extiende sola a una deuda comercial.

Cada obligación, educativa o comercial, debe poder expresar: identificador, alumno, responsable, tipo, concepto, descripción, importe original, descuentos, saldo, emisión, vencimiento, número de cuota y total de cuotas, estado, referencia bancaria, origen, grupo de cobranza e historial. Los nombres técnicos se adaptan a las tablas actuales; no se crean todas las tablas de la lista conceptual sin revisar el esquema.

### Grupos de cobranza

El sistema debe poder ordenar obligaciones por vencimiento. Todavía no está confirmado que el convenio BCP permita mezclarlas, ni que una deuda comercial pueda bloquear una pensión. Hay que evaluar protección al consumidor.

- Grupo A, cobranza educativa: matrícula, pensiones y cuota de ingreso si existe.
- Grupo B, cobranza comercial: libros, uniformes, productos y servicios contratados.
- Grupo C, otros grupos si hicieran falta.

Cada grupo puede tener su prioridad y su pago secuencial solo con autorización. Por defecto, el grupo B no bloquea al grupo A.

### Venta financiada por el colegio

Ejemplo: libros por S/ 500 en cinco cuotas de S/ 100, con vencimientos configurables. La administración, con permiso, define número de cuotas, cuota inicial, periodicidad, fechas, importes iguales o distintos, descuentos, amortizaciones, pagos anticipados, refinanciamiento, anulación, devolución y ajustes auditados. Eso no es un financiamiento de tarjeta ni del banco.

### Pagos digitales y comisiones

Flujo objetivo: el padre elige obligaciones; el backend verifica saldos; se crea una intención de pago; la pasarela autoriza; el backend comprueba el resultado; se aplica el importe; se actualizan saldos; se sincronizan canales; se pide el comprobante cuando corresponda; se notifica.

Varios hijos pueden reunirse en un pago. Un pago no implica una sola boleta. La aplicación contable separa las obligaciones.

Se registran por separado: importe pagado, importe aplicado, comisión, impuesto de la comisión, otros cargos, neto, fechas de operación y de liquidación, referencias y diferencias. Ejemplo de referencia: pensión S/ 350, comisión hipotética 3,5 % = S/ 12,25, neto S/ 337,75. El padre quedó al día en S/ 350. Los S/ 12,25 no son su deuda. Cualquier recargo al padre exige evaluación legal y comercial previa.

### Facturación electrónica

Documentos a soportar de forma progresiva: boleta, factura, nota de crédito, nota de débito, resumen diario y comunicación de baja cuando correspondan, consulta de estado y constancia de recepción.

Evaluar, con la especificación vigente al momento de construir: UBL 2.1, catálogos SUNAT, firma, series y correlativos transaccionales, SOAP u otro protocolo oficial, CDR, PDF, QR y consulta de validez.

Referencias iniciales, a verificar antes de usar:

- https://cpe.sunat.gob.pe/
- https://cpe.sunat.gob.pe/guias-y-manuales
- Pruebas: `https://e-beta.sunat.gob.pe/ol-ti-itcpfegem-beta/billService?wsdl`
- Producción: `https://e-factura.sunat.gob.pe/ol-ti-itcpfegem/billService?wsdl`

El catálogo de conceptos configura si la operación es gravada, exonerada, inafecta o gratuita, con su tasa y sus descuentos. La boleta EB01-13308 (06/10/2026, MSET, mensualidad de septiembre, S/ 332.50 exonerados, IGV 0) documenta el proceso actual. No declara el tratamiento de libros, uniformes ni talleres.

El hecho económico, la obligación de pago, el cobro y el hecho generador del comprobante son momentos distintos. Una cuota pagada no dispara sola una boleta nueva. La emisión automática será configurable. Mientras se desarrolle, solo existe el entorno de pruebas.

Estados internos a evaluar, alineados después a SUNAT: pendiente de emisión, en generación, generado, firmado, pendiente de envío, enviado, pendiente de respuesta, aceptado, aceptado con observaciones, rechazado, pendiente de regularización, pendiente de anulación y anulado. No se reemite otro comprobante ante una respuesta ambigua sin consultar el original.

Se conservan XML, XML firmado, envío, respuesta, CDR, PDF, fechas, código, estado, historial, obligaciones relacionadas y evidencia de entrega.

El PDF puede llevar la identidad del colegio. Un PDF bien diseñado no es un comprobante válido.

Datos de contexto institucional, solo en configuración: IEP. SANTA MARTA SCHOOL S.A.C., RUC 20600536207, Perú, PEN, America/Lima.

### Relaciones que no son uno a uno

Una obligación puede pagarse en varias operaciones. Un pago puede cubrir varias obligaciones y varios hijos. Una venta puede tener varias cuotas y documentarse antes de cobrarlas todas. Un comprobante puede reunir conceptos y luego ajustarse con nota de crédito. También existen anticipos, pagos sin aplicar, devoluciones, extornos y contracargos.

### Duplicados — requisito crítico

Hace falta identificador único, idempotencia, transacción, unicidad, control de concurrencia, validación de saldo, reserva temporal si el proveedor la permite, expiración de la orden, sincronización, reconciliación, detección de duplicados y tratamiento del excedente.

Mientras el TXT sea manual, la intranet y el BCP pueden desfasarse. Decir que una validación local elimina ese riesgo sería falso. La interconexión reduce el hueco y no desaparece la concurrencia entre canales.

### Procesos que no deben caerse juntos

Conviene evaluar eventos internos y un procesamiento reintentable. Nombres tentativos, a adaptar a las convenciones del proyecto: `obligation.created`, `payment.initiated`, `payment.confirmed`, `payment.applied`, `payment.reversed`, `collection.reconciled`, `obligation.settled`, `tax_document.requested`, `tax_document.generated`, `tax_document.submitted`, `tax_document.accepted`, `tax_document.rejected`, `notification.requested`.

Si SUNAT no responde, el pago confirmado permanece y el comprobante queda pendiente dentro del plazo permitido.

El flujo integrado objetivo va de la obligación publicada en los canales autorizados hasta el pago aplicado, la conciliación, el comprobante, el PDF, la publicación en la intranet y el aviso al padre, con auditoría en cada paso.

### Avisos y dashboard

Canales previstos: intranet, push de la PWA, correo y otros que se autoricen. Los textos tienen que decir el estado real. No se anuncia una boleta válida si SUNAT todavía no la aceptó.

El dashboard administrativo (diseño posterior) medirá obligaciones, recaudación, pendiente, vencido, medio de pago, banco, ventas, cuotas comerciales, comisiones, liquidaciones, diferencias, boletas en cada estado, extornos, devoluciones y contracargos. Filtros: año, fecha, nivel, grado, sección, alumno, concepto, proveedor, medio y estado.

### Permisos y seguridad

Separar, como mínimo: consultar, crear y modificar obligaciones; registrar y conciliar pagos; descuentos; financiamientos; devoluciones; extornos; emitir; notas de crédito; configuración tributaria; configuración bancaria; indicadores globales; auditoría.

Toda acción sensible guarda usuario, fecha, hora, operación, identificador, valores anteriores y posteriores, motivo y referencia externa.

Secretos bancarios, de SUNAT, de la pasarela y certificados quedan fuera del código y de estos documentos. Ambientes de desarrollo, prueba y producción separados. PCI DSS según el modelo de integración que se contrate: tokenización o checkout de la pasarela, HTTPS, webhooks firmados, idempotencia, moneda, importe y expiración.

### Reutilización futura

Los motores no deben depender del nombre del colegio, de un RUC, de un logo, de una serie, de un banco ni de una pasarela. Cada institución futura tendría su configuración, certificado, series, convenio y reglas, con aislamiento de datos. Eso no autoriza a partir Santa Marta en microservicios ahora.

### Pendientes que bloquean decisiones

Del banco: conceptos adicionales, cuotas, mismo código de alumno, orden de pago, servicios separados, interconexión, costos, documentación, pruebas, tarjetas o billeteras del propio banco, sincronización con pasarelas, conciliación, extornos y duplicados. El propietario enviará después un TXT real anonimizado.

De SUNAT y del contador: condición tributaria, SEE, OSE, certificado, credenciales, series, tratamiento de cada concepto, momento de emisión, ventas financiadas, notas de crédito y contingencia.

### Prohibiciones de implementación hasta nueva autorización

No construir los tres motores completos. No migrar tablas de producción. No borrar funciones ni alterar el TXT que ya funciona. No contratar servicios. No emitir ni cobrar de verdad. No usar credenciales reales. No presentar una conexión simulada como real. No detener procesos ajenos a Santa Marta. No incorporar tecnología nueva sin una fase que la justifique.

El orden de fases, el estado de cada una y la recomendación de continuar por F1 están en `ROADMAP_FINANCIERO.md`.
