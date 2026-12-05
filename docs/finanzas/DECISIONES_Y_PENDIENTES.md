# Decisiones y pendientes — sistema financiero

Fecha: 5 de diciembre de 2026.
Fuente: documento maestro del propietario y revisión del código en `C:\intranet-santamarta`.

Ninguna fase posterior a F0 está autorizada para implementarse.

## Decisiones aprobadas

Estas definiciones ya rigen. No hace falta volver a discutirlas para respetarlas.

1. Santa Marta es la copia de trabajo. No se despliegan ni se reinician procesos de Vanguard Schools.
2. El desarrollo completo de BCP en línea, pasarelas y SUNAT no está autorizado. Esta etapa es de contexto, diagnóstico y propuesta.
3. Los tres motores futuros (recaudación bancaria, pagos digitales y facturación SUNAT) comparten las mismas obligaciones, pagos, clientes y saldos. No habrá una deuda por canal.
4. La recaudación BCP por archivos TXT se conserva, también cuando exista interconexión.
5. El formato CREP/CDPG vigente es el ya implementado desde el legado. No se inventa otro formato. Un TXT real anonimizado todavía debe contrastarse.
6. La deuda educativa actual es la tabla `pagos`, ligada a la matrícula. No se crea un segundo libro en paralelo.
7. Por defecto, una deuda comercial no impide pagar matrícula ni pensión. El bloqueo actual solo evalúa pensiones y así debe seguir mientras no haya una regla legal aprobada.
8. El financiamiento directo del colegio y el financiamiento de una tarjeta o un banco son operaciones distintas.
9. El padre cancela el importe de su obligación. La comisión de una pasarela no se convierte en saldo del padre ni se le traslada sola.
10. La confirmación visual del navegador no marca una obligación como pagada.
11. No se almacenan PAN, CVV, claves bancarias ni OTP. No se guardan secretos en código, commits ni en esta documentación.
12. RUC, razón social, series, banco, pasarela y credenciales salen de configuración. No se hardcodean en un motor reutilizable.
13. No se continúa la serie EB01 del portal SUNAT sin verificar la regla aplicable.
14. No se presentan como válidos un PDF interno, un JSON de impresión ni un comprobante rechazado.
15. El estado del pago y el estado tributario del comprobante son independientes. Una caída de SUNAT no revierte un pago confirmado.
16. No se eliminan físicamente pagos confirmados ni comprobantes emitidos. La corrección es anulación, reversión o ajuste auditado.
17. No se convierte esta intranet en plataforma multiempresa ni se agregan microservicios en esta etapa. El diseño solo deja los motores desacoplados para una reutilización futura.
18. Las pantallas ya aprobadas no se rediseñan para adelantar esta visión.
19. Pruebas con datos sintéticos o anonimizados. Producción de comprobantes o cobros exige aprobación expresa.
20. ChatGPT define función y arquitectura conceptual. Cursor implementa backend, datos, seguridad e integraciones cuando la fase esté autorizada. El propietario aprueba lo funcional, administrativo y comercial.

## Propuestas pendientes de aprobación

No implementarlas como si ya estuvieran cerradas.

- Lista de entidades nuevas (`obligaciones`, `intenciones de pago`, `aplicaciones`, `comisiones`, `documentos electrónicos`, etc.). Primero se reutiliza el esquema actual.
- Nombres de eventos (`payment.confirmed`, `tax_document.accepted`, etc.) y uso de transactional outbox. El proyecto no tiene cola ni workers.
- Estados internos del comprobante. Deben alinearse a la respuesta real de SUNAT cuando exista el motor.
- Series de ejemplo B001 y F001. No son configuración del colegio.
- Grupos de cobranza A educativa, B comercial y C configurable, y si un grupo usa pago secuencial.
- Mezclar pensiones y cuotas comerciales en el mismo servicio BCP, o contratar servicios separados.
- Orden cronológico único de todas las obligaciones frente al padre y frente al banco.
- Momento de emisión tributaria de una venta financiada: al vender, al cobrar cada cuota, o según otra regla del contador.
- Pasarela (Culqi, Niubiz, Izipay, Mercado Pago u otra). Ninguna está contratada.
- Modalidad SEE del contribuyente frente a OSE o frente a seguir emitiendo por el portal SOL.
- Dashboard financiero y módulo del padre «Mis Pagos y Obligaciones». El diseño visual lo definirá después el trabajo de interfaces, con aprobación del propietario.
- Permisos finos (conciliar, devolver, emitir, configurar tributario). Hoy el acceso es por rol y por módulo.
- Cambiar montos `float` a `DECIMAL`. Es un riesgo, no una migración autorizada.
- Reutilizar los motores en Vanguard Schools u otro colegio. Solo es un criterio de diseño.

## Dependencias externas

- Autorización del propietario para salir de F0.
- TXT de deuda y de recaudación, anonimizado, más el manual o convenio que fije el formato.
- Confirmación del ejecutivo BCP sobre conceptos, cuotas, código de alumno, orden de pago, servicios separados, interconexión, costos, pruebas, extornos y cruce con pasarelas.
- Confirmación del contador y de SUNAT sobre condición tributaria, SEE, OSE, certificado, series y tratamiento de cada concepto.
- Contrato de pasarela, comisiones, liquidación y webhooks, antes de cualquier checkout.
- Certificado digital y credenciales de prueba, recién en la fase que corresponda. No se pegan en el repositorio.

## Requisitos bancarios pendientes

1. Recaudar conceptos distintos de pensiones.
2. Registrar cuotas comerciales.
3. Usar el mismo código de alumno para varias obligaciones.
4. Orden cronológico de pago.
5. Separar recaudación educativa y comercial.
6. Contratar servicios independientes.
7. Requisitos de Interconexión BCP, protocolo incluido. No asumir REST.
8. Costos y tarifas.
9. Documentación técnica y ambiente de pruebas.
10. Tarjetas y billeteras dentro de la oferta del banco, si existieran.
11. Sincronizar pagos hechos por una pasarela para que dejen de publicarse en el banco.
12. Conciliación, extornos y prevención de pagos duplicados mientras el TXT siga siendo manual.

## Requisitos tributarios pendientes

1. Condición tributaria del colegio.
2. Habilitación del SEE del contribuyente.
3. Obligación o no de usar un OSE.
4. Certificado digital tributario y credenciales.
5. Series autorizadas para software propio. EB01 es la serie del portal, no una serie a heredar.
6. Tratamiento de pensiones, matrículas, libros, uniformes, movilidad y otros servicios: gravado, exonerado, inafecto o gratuito.
7. Momento obligatorio de emisión por tipo de operación.
8. Ventas financiadas: una boleta por la venta, una por cuota, u otra figura.
9. Notas de crédito, débito y devoluciones.
10. Plazos, resumen diario, comunicación de baja y contingencia.

Referencia documental, no una regla para todos los conceptos: boleta EB01-13308 del 06/10/2026, concepto MSET, mensualidad de septiembre, S/ 332.50, operación exonerada, IGV S/ 0.00.

Datos institucionales de contexto, a leer desde configuración y no desde el código del motor:

- Razón social: IEP. SANTA MARTA SCHOOL S.A.C.
- RUC: 20600536207
- País: Perú
- Moneda: PEN
- Zona horaria: America/Lima

## Riesgos

- Dos registros ya conviven: `pagos` (alumno y matrícula) y `boletas` (venta de productos, sin alumno). Un tercer registro rompería la fuente única.
- Entre la exportación CREP y la importación CDPG el banco puede cobrar una deuda que la intranet ya cobró por otro canal. Una validación local no cierra ese hueco.
- El identificador bancario actual (DNI + matrícula + número de pago) no representa libros, cuotas ni un pago de varios hijos.
- El código de `nro_pago` (0, 1–10, 20–22, 51–60) es una regla BCP. No debe filtrarse a ventas ni a SUNAT.
- El administrador todavía puede borrar un pago. Eso choca con la auditoría futura; no se cambia el comportamiento en F0.
- Los permisos distinguen administrador, secretaría y cajero, más un interruptor de módulo. No distinguen conciliar, devolver o emitir.
- `auditoria_logs` existe y puede guardar valores anteriores y nuevos, pero los flujos de pago no dejan todavía un expediente financiero completo.
- Montos en `float`. Conviene `DECIMAL` cuando se autorice un cambio de esquema, no antes.
- No hay cola ni outbox. Un reintento de SUNAT, si se autoriza, debe caber en el proceso Node actual antes de sumar infraestructura.
- El PDF del padre y el JSON de impresión pueden parecer una boleta. No lo son frente a SUNAT.
- Publicar conceptos comerciales en el mismo recaudo, o dejar que bloqueen la pensión, puede chocar con las normas de protección al consumidor. No se implementa sin criterio legal.

## Cambios futuros que no se hacen ahora

- Interconexión BCP, checkout, Yape, Plin, tarjetas y webhooks.
- XML, firma, SOAP y CDR de SUNAT.
- Cuotas de libros, uniformes, movilidad y talleres dentro del estado de cuenta del alumno.
- Pantalla del padre para pagar en línea y pagar a varios hijos en una sola operación.
- Dashboard de los indicadores del documento maestro.
- Aislamiento multiempresa para otros colegios.
