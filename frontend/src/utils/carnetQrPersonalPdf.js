import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import { urlLogoConRespaldo } from './pdfReporteColegioLogo';
import escudoSantaMarta from '../pages/santa-login/logo.png';

export const CARD_W = 90;
export const CARD_H = 60;
const AZUL = '#0d264d';
const estilos = {
  apoderado: { acento: '#805111', claro: '#fbefd8', oscuro: '#593507', titulo: 'CREDENCIAL DEL APODERADO' },
};

function cargarImagen(url) {
  if (!url) return Promise.resolve(null);
  return new Promise((resolve) => {
    const imagen = new Image();
    imagen.crossOrigin = 'anonymous';
    imagen.onload = () => resolve(imagen);
    imagen.onerror = () => resolve(null);
    imagen.src = url;
  });
}

async function cargarPrimeraImagen(...urls) {
  for (const url of urls) {
    const imagen = await cargarImagen(url);
    if (imagen) return imagen;
  }
  return null;
}

function texto(ctx, valor, x, y, ancho, tamano, peso, color) {
  ctx.font = peso + ' ' + tamano + 'px Arial, sans-serif';
  const medida = ctx.measureText(valor).width;
  if (medida > ancho) ctx.font = peso + ' ' + (tamano * ancho / medida) + 'px Arial, sans-serif';
  ctx.fillStyle = color;
  ctx.fillText(valor, x, y);
}

function dibujarCarnetAlumno(ctx, datos, logo, foto, codigo) {
  const marino = '#07183e';
  const azul = '#064aa1';
  const cielo = '#dbe9fc';
  const fondo = ctx.createLinearGradient(26, 0, 90, 60);
  fondo.addColorStop(0, '#e2edff');
  fondo.addColorStop(0.4, '#fff');
  fondo.addColorStop(1, '#e8f1fd');
  ctx.fillStyle = fondo;
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(17, 0);
  ctx.bezierCurveTo(34, 9, 32, 43, 20, 60);
  ctx.lineTo(0, 60);
  ctx.closePath();
  ctx.clip();
  ctx.fillStyle = azul;
  ctx.fillRect(0, 0, 32, 60);
  if (foto) {
    const escala = Math.max(30 / foto.width, 60 / foto.height) * 0.9;
    const ancho = foto.width * escala;
    const alto = foto.height * escala;
    ctx.drawImage(foto, (30 - ancho) / 2, (60 - alto) / 2, ancho, alto);
  } else {
    const iniciales = ((datos.nombres || '').charAt(0) + (datos.apellidos || '').charAt(0)).toUpperCase();
    texto(ctx, iniciales || 'A', 13, 30, 22, 8, 700, '#fff');
  }
  ctx.restore();
  ctx.beginPath();
  ctx.moveTo(17, 0);
  ctx.bezierCurveTo(34, 9, 32, 43, 20, 60);
  ctx.lineWidth = 0.65;
  ctx.strokeStyle = '#fff';
  ctx.stroke();

  // Las curvas comparten los extremos para que las franjas lleguen al borde de corte.
  const franjas = [
    ['#0a9b32', 66, 16, 30, 43],
    ['#ffd025', 65, 12, 29, 46],
    ['#ec103d', 72, 9, 21, 48],
    [azul, 74, 6, 11, 52],
  ];
  for (const [color, inicio, borde, fin, alto] of franjas) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(inicio, 0);
    ctx.bezierCurveTo(78, 1, 82, borde, 90, borde);
    ctx.lineTo(90, 0);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, alto);
    ctx.bezierCurveTo(5, 54, fin * 0.65, 59, fin, 60);
    ctx.lineTo(0, 60);
    ctx.fill();
  }

  const caja = (x, y, ancho, alto, radio, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, ancho, alto, radio);
    ctx.fill();
  };
  const icono = (trazo, x, y, color = azul) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(0.13, 0.13);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.8;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke(new Path2D(trazo));
    ctx.restore();
  };
  if (logo) {
    const ajuste = Math.min(9 / logo.width, 10.5 / logo.height);
    ctx.drawImage(logo, 35.7 - logo.width * ajuste / 2, 6.4 - logo.height * ajuste / 2, logo.width * ajuste, logo.height * ajuste);
  }
  ctx.fillStyle = marino;
  ctx.fillRect(41.15, 3, 0.12, 7);
  ctx.textAlign = 'left';
  texto(ctx, 'Santa Marta', 43, 4.9, 33, 4, 700, marino);
  texto(ctx, 'School', 43, 8.9, 30, 4, 700, marino);
  ctx.fillStyle = '#a6c3e9';
  ctx.fillRect(31.5, 13.9, 52.5, 0.12);
  caja(39, 12.1, 36, 3.75, 2, azul);
  ctx.textAlign = 'center';
  texto(ctx, 'CREDENCIAL DEL ALUMNO', 57, 14, 33, 2.25, 700, '#fff');

  const centroDatos = 45.85;
  const etiquetaCentrada = (valor, trazo, y, tamano, color) => {
    const anchoDisponible = 20;
    ctx.font = '700 ' + tamano + 'px Arial, sans-serif';
    const anchoTexto = Math.min(anchoDisponible, ctx.measureText(valor).width);
    const inicio = centroDatos - (anchoTexto + 4.35) / 2;
    icono(trazo, inicio, y - 1.6, color);
    texto(ctx, valor, inicio + 4.35 + anchoTexto / 2, y, anchoDisponible, tamano, 700, color);
  };
  texto(ctx, datos.nombres || 'Alumno', centroDatos, 20.25, 29, 3.05, 700, marino);
  texto(ctx, datos.apellidos || '', centroDatos, 23.95, 29, 3.05, 700, marino);
  caja(centroDatos - 10, 27, 20, 4, 2, '#cfe3fb');
  etiquetaCentrada('Alumno', 'M2 10l10-4 10 4-10 4z M6 12v5l6 3 6-3v-5 M22 10v6', 29.1, 2.45, azul);
  caja(31.5, 32.15, 28.7, 4, 2, cielo);
  etiquetaCentrada('DNI: ' + (datos.dni || 'Sin registro'), 'M3 6h18v12H3z M13 10h5m-5 4h5 M7 10a1.4 1.4 0 1 0 2.8 0a1.4 1.4 0 1 0-2.8 0 M6 15h5', 34.2, 2.15, marino);
  caja(31.5, 37.55, 28.7, 4.25, 2, '#ffea92');
  etiquetaCentrada(datos.grupo || 'Sin matrícula registrada', 'M2 8l10-5 10 5-10 5z M2 12l10 5 10-5 M2 16l10 5 10-5', 39.7, 2.35, marino);

  ctx.fillStyle = '#c6d6ec';
  ctx.fillRect(61.7, 19, 0.14, 22.75);
  ctx.save();
  ctx.shadowColor = '#abc3df';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 5;
  caja(64, 17.4, 23, 26, 2.8, '#fff');
  ctx.restore();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(codigo, 64.5, 17.55, 22, 22);
  ctx.imageSmoothingEnabled = true;
  caja(64.6, 39.75, 21.8, 3.05, 1.55, azul);
  ctx.textAlign = 'center';
  icono('M8 4H4v4 M16 4h4v4 M20 16v4h-4 M4 16v4h4', 66.2, 39.7, '#fff');
  texto(ctx, 'QR de asistencia', 77.1, 41.3, 17, 1.85, 700, '#fff');

  ctx.fillStyle = '#a6c3e9';
  ctx.fillRect(30.3, 44.65, 56.8, 0.13);
  ctx.textAlign = 'left';
  const contactos = [
    ['Apoderado:', datos.apoderado, 48, 'M12 12a4 4 0 1 0 0-8a4 4 0 0 0 0 8 M4 21v-2a8 6 0 0 1 16 0v2z'],
    ['Tel. apoderado:', datos.telefono, 51, 'M6 3l4 5-2 3a14 14 0 0 0 5 5l3-2 5 4-2 3C11 22 2 13 3 5z'],
    ['Dirección:', datos.direccion, 48, 'M19 10c0 4-7 11-7 11S5 14 5 10a7 7 0 0 1 14 0z M15 10a3 3 0 1 0-6 0a3 3 0 1 0 6 0'],
  ];
  contactos.forEach(([etiqueta, valor, x, trazo], indice) => {
    const y = 45.65 + indice * 3.8;
    caja(30.3, y, 56.8, 3.65, 1.825, cielo);
    caja(30.3, y, 5.5, 3.65, 1.825, '#cfe3fb');
    icono(trazo, 31.5, y + 0.25);
    texto(ctx, etiqueta, 37, y + 1.85, x - 37 - 0.6, 1.8, 700, marino);
    texto(ctx, valor || 'Sin registro', x, y + 1.85, 85.2 - x, 1.85, 500, marino);
  });
}

function dibujarCredencialInstitucional(ctx, datos, logo, foto, codigo, esPersonal) {
  const azul = '#074993';
  const marino = '#07183e';
  const fondo = ctx.createLinearGradient(0, 0, 90, 60);
  fondo.addColorStop(0, '#dfebfd');
  fondo.addColorStop(0.52, '#ffffff');
  fondo.addColorStop(1, '#e1eeff');
  const caja = (x, y, w, h, radio, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radio);
    ctx.fill();
  };
  const icono = (trazo, x, y, color = marino, escala = 0.12) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(escala, escala);
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = color;
    ctx.stroke(new Path2D(trazo));
    ctx.restore();
  };
  caja(0, 0, 90, 60, 3.5, fondo);
  ctx.save();
  ctx.clip();
  for (const [color, superior, inferior] of [['#168d35', 15, 29], ['#ffd220', 12, 23], ['#e7183c', 9, 17], [azul, 6.5, 10]]) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(60 + superior, 0);
    ctx.bezierCurveTo(78, 2, 84, superior, 90, superior);
    ctx.lineTo(90, 0);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, 43 + superior / 2);
    ctx.quadraticCurveTo(8, 57, inferior, 60);
    ctx.lineTo(0, 60);
    ctx.fill();
  }
  ctx.fillStyle = azul;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(25, 0);
  ctx.quadraticCurveTo(12, 17, 14, 37);
  ctx.lineTo(0, 45);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(10, 4.5);
  ctx.lineTo(17, 4.5);
  ctx.quadraticCurveTo(19, 4.5, 21, 6.4);
  ctx.lineTo(28, 12);
  ctx.quadraticCurveTo(30, 14, 29, 17);
  ctx.lineTo(24, 37);
  ctx.quadraticCurveTo(23, 42, 18, 42);
  ctx.lineTo(12, 42);
  ctx.quadraticCurveTo(10, 42, 7, 40);
  ctx.lineTo(2, 36);
  ctx.quadraticCurveTo(0, 34, 0, 31);
  ctx.lineTo(0, 21);
  ctx.quadraticCurveTo(0, 19, 1, 16);
  ctx.lineTo(5, 8);
  ctx.quadraticCurveTo(7, 4.5, 10, 4.5);
  ctx.closePath();
  // El trazo se pinta sobre el mismo borde del recorte.
  ctx.fillStyle = '#cddff6';
  ctx.fill();
  ctx.clip();
  if (foto) {
    const ajuste = Math.max(30 / foto.width, 38 / foto.height);
    const w = foto.width * ajuste;
    const h = foto.height * ajuste;
    ctx.drawImage(foto, (29 - w) / 2, 4.5 + (38 - h) * 0.2, w, h);
  } else {
    texto(ctx, ((datos.nombres || '').charAt(0) + (datos.apellidos || '').charAt(0)).toUpperCase() || 'A', 14, 23, 20, 7, 700, azul);
  }
  ctx.lineWidth = 0.85;
  ctx.strokeStyle = '#fff';
  ctx.stroke();
  ctx.restore();

  if (logo) {
    const ajuste = Math.min(9 / logo.width, 9.5 / logo.height);
    ctx.drawImage(logo, 37 - logo.width * ajuste / 2, 5.8 - logo.height * ajuste / 2, logo.width * ajuste, logo.height * ajuste);
  }
  ctx.fillStyle = marino;
  ctx.fillRect(42.3, 2.5, 0.13, 6.6);
  ctx.textAlign = 'left';
  texto(ctx, 'Santa Marta', 44, 4.4, 29, 3.8, 700, marino);
  texto(ctx, 'School', 44, 8, 24, 3.8, 700, marino);
  caja(31.4, 11.2, 49, 4, 1.6, '#ffc911');
  caja(32.5, 11.2, 46.8, 4, 1.6, azul);
  ctx.textAlign = 'center';
  texto(ctx, esPersonal ? 'CREDENCIAL DEL PERSONAL' : 'CREDENCIAL DEL APODERADO', 55.9, 13.32, 44, 2.35, 700, '#fff');

  ctx.textAlign = 'left';
  texto(ctx, datos.nombres || (esPersonal ? 'Personal' : 'Apoderado'), 31.3, 18.7, 30, 3.1, 700, marino);
  texto(ctx, datos.apellidos || '', 31.3, 22.1, 30, 3.1, 700, marino);
  caja(30.3, 25, 23.7, 4, 2, '#cde2fa');
  caja(30.3, 25, 6.2, 4, 2, azul);
  icono('M8 11a4 4 0 1 0 0-8a4 4 0 0 0 0 8 M1 21v-2a7 7 0 0 1 14 0v2z M15 5a3 3 0 0 1 0 6m2 2a6 6 0 0 1 5 6v2h-4', 32.1, 25.6, '#fff');
  const rol = esPersonal ? String(datos.rol || datos.cargo || 'Personal').replaceAll('_', ' ').toLocaleLowerCase('es') : 'apoderado';
  texto(ctx, rol.charAt(0).toLocaleUpperCase('es') + rol.slice(1), 38, 27.1, 14.8, 2.45, 700, azul);
  const campos = [
    ['DNI', datos.dni, 'M2 5h20v14H2z M13 9h6m-6 5h6 M6 9h3m-4 5h5'],
    ['Teléfono', datos.telefono, 'M6 3l4 5-2 3a14 14 0 0 0 5 5l3-2 5 4-2 3C11 22 2 13 3 5z'],
  ];
  campos.forEach(([etiqueta, valor, trazo], indice) => {
    const y = 30 + indice * (esPersonal ? 5.4 : 5);
    const alto = esPersonal ? 4.4 : 4;
    caja(30.3, y, 30.6, alto, alto / 2, '#dceafa');
    icono(trazo, 31.5, y + (esPersonal ? 0.60 : 0.32));
    texto(ctx, etiqueta + ': ' + (valor || 'Sin registro'), 35.2, y + alto / 2, 24.5, 2.1, 700, marino);
  });

  ctx.fillStyle = '#a6bddd';
  ctx.fillRect(62.3, 17, 0.13, 22);
  caja(64.3, 16.15, 23.5, 24.4, 2.4, '#fff');
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(codigo, 65.45, 16.4, 21.2, 21.2);
  ctx.imageSmoothingEnabled = true;
  caja(64.8, 37.9, 22.5, 2.2, 1.1, azul);
  ctx.textAlign = 'center';
  texto(ctx, esPersonal ? 'QR de asistencia' : 'QR de identificación', 76.05, 39.03, 21, 1.58, 700, '#fff');

  ctx.fillStyle = azul;
  ctx.fillRect(15, 43.6, 68, 0.12);
  caja(31.4, 41.7, 28.6, 3.85, 1.4, azul);
  if (esPersonal) {
    texto(ctx, 'Información del cargo', 45.7, 43.68, 26, 2.4, 700, '#fff');
    const filas = [
      ['Cargo', datos.cargo, '#f7faff', 'M3 7h18v14H3z M8 7V3h8v4 M3 12h18'],
      ['Correo', datos.email, '#ffe98b', 'M2 5h20v14H2z M2 6l10 8 10-8'],
    ];
    ctx.textAlign = 'left';
    filas.forEach(([etiqueta, valor, color, trazo], indice) => {
      const y = 46.4 + indice * 5.75;
      caja(10, y, 76, 5.05, 2.5, color);
      icono(trazo, 14.8, y + 0.75, marino, 0.15);
      ctx.fillStyle = azul;
      ctx.fillRect(20.2, y + 1, 0.12, 3.05);
      texto(ctx, etiqueta + ':  ' + (valor || 'Sin registro'), 22, y + 2.55, 61, 2.55, 700, marino);
    });
    ctx.restore();
    return;
  }
  texto(ctx, datos.continuacion ? 'Hijos a cargo (cont.)' : 'Hijos a cargo', 45.7, 43.68, 26, 2.4, 700, '#fff');
  if (!datos.hijos.length) {
    texto(ctx, 'Sin hijos vinculados', 49.5, 50, 60, 2.15, 600, marino);
  }
  const alto = datos.hijos.length === 3 ? 3.65 : 4.9;
  datos.hijos.forEach((hijo, i) => {
    const y = 46.4 + i * (alto + 0.45);
    caja(10, y, 76, alto, alto / 2, '#f7faff');
    caja(12.2, y + 0.35, 6, alto - 0.7, 1.5, '#cde2fa');
    ctx.fillStyle = azul;
    ctx.beginPath();
    ctx.arc(15.2, y + alto / 2 - 0.38, 0.58, 0, 2 * Math.PI);
    ctx.fill();
    caja(14.1, y + alto / 2 + 0.34, 2.2, 0.73, 0.35, azul);
    caja(62, y + 0.35, 23, alto - 0.7, 1.5, '#ffe98b');
    ctx.textAlign = 'left';
    texto(ctx, hijo.nombre, 20.1, y + alto / 2, 40.5, 2.05, 700, marino);
    ctx.textAlign = 'center';
    texto(ctx, hijo.grupo || 'Sin grupo registrado', 73.5, y + alto / 2, 21, 1.95, 700, marino);
  });
  ctx.restore();
}

export async function generarImagenCarnetPersonal(datos, { escala = 24 } = {}) {
  const perfil = datos.perfil || 'personal';
  const qr = String(datos.qr || '').trim();
  if (!qr) throw new Error('Esta persona no tiene un código QR.');
  const [logo, foto, qrData] = await Promise.all([
    cargarPrimeraImagen(datos.logo_base64, datos.logo_url).then(async (imagen) =>
      imagen || cargarPrimeraImagen(await urlLogoConRespaldo('/assets/logos/logo.png'), escudoSantaMarta)
    ),
    cargarPrimeraImagen(datos.avatar_url, datos.foto_base64, datos.foto_url),
    QRCode.toDataURL(qr, { errorCorrectionLevel: 'M', margin: 4, scale: 22 }),
  ]);
  const codigo = await cargarImagen(qrData);
  if (!codigo) throw new Error('No se pudo generar el código QR.');

  const lienzo = document.createElement('canvas');
  lienzo.width = CARD_W * escala;
  lienzo.height = CARD_H * escala;
  const ctx = lienzo.getContext('2d');
  ctx.scale(escala, escala);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (perfil === 'alumno') {
    dibujarCarnetAlumno(ctx, datos, logo, foto, codigo);
    return lienzo.toDataURL('image/png');
  }
  if (perfil === 'personal' || (perfil === 'apoderado' && Array.isArray(datos.hijos))) {
    dibujarCredencialInstitucional(ctx, datos, logo, foto, codigo, perfil === 'personal');
    return lienzo.toDataURL('image/png');
  }

  const { acento, claro, oscuro, titulo } = estilos[perfil];
  ctx.fillStyle = '#f7faf8';
  ctx.fillRect(0, 0, CARD_W, CARD_H);
  const franja = ctx.createLinearGradient(0, 0, 29, CARD_H);
  franja.addColorStop(0, acento);
  franja.addColorStop(1, oscuro);
  ctx.fillStyle = franja;
  ctx.fillRect(0, 0, 29, CARD_H);
  ctx.fillStyle = acento;
  ctx.fillRect(29, 0, 0.65, CARD_H);

  if (logo) {
    const ajuste = Math.min(8.5 / logo.width, 8.5 / logo.height);
    const ancho = logo.width * ajuste;
    const alto = logo.height * ajuste;
    ctx.drawImage(logo, 37 - ancho / 2, 8 - alto / 2, ancho, alto);
  }
  texto(ctx, 'Santa Marta School', 64, 6.7, 43, 3.9, 700, AZUL);
  texto(ctx, titulo, 64, 11.1, 43, 1.95, 700, acento);
  ctx.fillStyle = '#d8e5df';
  ctx.fillRect(32, 14.4, 55, 0.25);

  const nombres = String(datos.nombres || '').trim();
  const apellidos = String(datos.apellidos || '').trim();
  if (foto) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, 29, CARD_H);
    ctx.clip();
    const ajuste = Math.max(29 / foto.width, CARD_H / foto.height);
    const ancho = foto.width * ajuste;
    const alto = foto.height * ajuste;
    ctx.drawImage(foto, (29 - ancho) / 2, (CARD_H - alto) * 0.12, ancho, alto);
    ctx.restore();
  } else {
    const iniciales = (nombres.charAt(0) + apellidos.charAt(0)).toUpperCase();
    texto(ctx, iniciales || perfil.charAt(0).toUpperCase(), 14.5, CARD_H / 2, 21, 6, 700, '#fff');
  }

  texto(ctx, nombres || apellidos || 'Personal', 43, 20.2, 22, 3.2, 700, AZUL);
  if (nombres && apellidos) texto(ctx, apellidos, 43, 24.4, 22, 3.2, 700, AZUL);
  texto(ctx, String(datos.cargo || 'Personal'), 43, 30.5, 22, 2.65, 700, acento);

  ctx.fillStyle = claro;
  ctx.beginPath();
  ctx.roundRect(33, 35, 20, 7, 1.4);
  ctx.fill();
  texto(ctx, 'DNI  ' + (datos.dni || '—'), 43, 38.5, 17, 2.3, 700, AZUL);

  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.roundRect(54, 15, 35, 36, 2);
  ctx.fill();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(codigo, 54.35, 15, 34.3, 34.3);
  ctx.imageSmoothingEnabled = true;
  texto(ctx, 'QR DE IDENTIFICACIÓN', 71.5, 50.2, 31, 1.65, 700, acento);

  return lienzo.toDataURL('image/png');
}

export function exportarCarnetPersonalPdf(imagen, persona) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: [CARD_W, CARD_H] });
  const paginas = Array.isArray(imagen) ? imagen : [imagen];
  paginas.forEach((pagina, indice) => {
    if (indice > 0) doc.addPage();
    doc.addImage(pagina, 'PNG', 0, 0, CARD_W, CARD_H);
  });
  const base = [persona.apellidos, persona.nombres].filter(Boolean).join('_').trim().replace(/\s+/g, '_') || 'Personal';
  doc.save('Carnet_QR_' + base + '.pdf');
}
