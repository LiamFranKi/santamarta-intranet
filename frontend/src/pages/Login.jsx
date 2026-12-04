import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Swal from 'sweetalert2';
import {
  ArrowForward, AutoStoriesOutlined, DarkMode, LightModeOutlined, LockOutlined,
  MenuBookOutlined, PersonOutline, VisibilityOffOutlined, VisibilityOutlined,
} from '@mui/icons-material';
import santaLogo from './santa-login/logo.png';
import './SantaLogin.css';
import { useAuth } from '../context/AuthContext';
import { useColegio } from '../context/ColegioContext';
import { rutaPostLoginSegunRol } from '../utils/hijosDeepLink';
import './Login.css';
import './LoginPlantillas.css';

function Login() {
  const [night, setNight] = useState(() => localStorage.getItem('santa-login-theme') === 'night');
  const toggleNight = () => {
    const nextNight = !night;
    setNight(nextNight);
    localStorage.setItem('santa-login-theme', nextNight ? 'night' : 'day');
  };
  const [loadedDayBackground, setLoadedDayBackground] = useState('');
  const [failedLogoUrl, setFailedLogoUrl] = useState('');
  const [usuario, setUsuario] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [puedeAperturar, setPuedeAperturar] = useState(false);

  const { login, isAuthenticated, user } = useAuth();
  const {
    loading: loadingColegio,
    error: errorColegio,
    logo,
    logoDesdeConfig,
    logoBlanco,
    logoBlancoDesdeConfig,
    textoIntranet,
    nombreIntranet,
    loginPlantilla,
    loginFondoModo,
    loginFondo,
    colorPrincipal,
  } = useColegio();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const irTrasLogin = (tipo) => {
    navigate(rutaPostLoginSegunRol(tipo, searchParams.get('next')));
  };

  // Resolver URL base en tiempo de ejecución (no en compilación)
  const apiBaseUrl = useMemo(() => {
    const hostname = window.location.hostname || '';
    const isLocalhost = hostname === 'localhost' || hostname === '127.0.0.1';
    
    if (isLocalhost) {
      return 'http://localhost:5000';
    }
    return window.location.origin;
  }, []); // Solo calcular una vez al montar el componente

  const plantilla = ['partido', 'tarjeta', 'amplio', 'compacto'].includes(loginPlantilla)
    ? loginPlantilla
    : 'actual';
  const nombreVisible = (textoIntranet || '').trim() || (nombreIntranet || '').trim() || 'Intranet';

  const fondoUrl = useMemo(() => {
    if (loginFondoModo !== 'imagen' || !loginFondo) return '';
    const raw = String(loginFondo);
    if (raw.startsWith('http://') || raw.startsWith('https://')) return raw;
    return `${apiBaseUrl}${raw.startsWith('/') ? raw : `/${raw}`}`;
  }, [apiBaseUrl, loginFondo, loginFondoModo]);

  useEffect(() => {
    if (plantilla !== 'actual' || !fondoUrl) return undefined;

    const image = new Image();
    image.onload = () => setLoadedDayBackground(fondoUrl);
    image.src = fondoUrl;

    return () => {
      image.onload = null;
    };
  }, [fondoUrl, plantilla]);

  const logoUrl = useMemo(() => {
    if (logoDesdeConfig && logo) {
      const raw = String(logo);
      if (raw.startsWith('http://') || raw.startsWith('https://')) return raw;
      return `${apiBaseUrl}${raw.startsWith('/') ? raw : `/${raw}`}`;
    }
    return santaLogo;
  }, [apiBaseUrl, logo, logoDesdeConfig]);

  const logoBlancoUrl = useMemo(() => {
    if (!logoBlancoDesdeConfig || !logoBlanco) return '';
    const raw = String(logoBlanco);
    if (raw.startsWith('http://') || raw.startsWith('https://')) return raw;
    return `${apiBaseUrl}${raw.startsWith('/') ? raw : `/${raw}`}`;
  }, [apiBaseUrl, logoBlanco, logoBlancoDesdeConfig]);

  useEffect(() => {
    if (isAuthenticated && user) {
      irTrasLogin(user.tipo);
    }
  }, [isAuthenticated, user, navigate, searchParams]);

  useEffect(() => {
    let vivo = true;
    fetch(`${apiBaseUrl}/api/apertura/estado`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (vivo && data?.necesita_instalacion) setPuedeAperturar(true);
      })
      .catch(() => {});
    return () => { vivo = false; };
  }, [apiBaseUrl]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!usuario || !password) {
      Swal.fire({
        icon: 'warning',
        title: 'Campos requeridos',
        text: 'Por favor ingresa tu usuario y contraseña',
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 3000,
        timerProgressBar: true,
      });
      return;
    }

    setSubmitting(true);
    try {
      const result = await login(usuario, password);
      if (!result?.success) {
        Swal.fire({
          icon: 'error',
          title: 'Error de autenticación',
          text: result?.error || 'No se pudo iniciar sesión',
          toast: true,
          position: 'top-end',
          showConfirmButton: false,
          timer: 4000,
          timerProgressBar: true,
        });
        return;
      }

      Swal.fire({
        icon: 'success',
        title: '¡Bienvenido!',
        text: `Hola ${result.user?.nombres || result.user?.usuario || usuario}`,
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 1800,
        timerProgressBar: true,
      });

      irTrasLogin(result.user?.tipo);
    } catch (error) {
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: 'Error al conectar con el servidor',
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 4000,
        timerProgressBar: true,
      });
    } finally {
      setSubmitting(false);
    }
  };


  if (plantilla === 'actual') {
    const logoPreferido = night && logoBlancoUrl ? logoBlancoUrl : logoUrl;
    const logoVisible = logoPreferido === failedLogoUrl
      ? (logoUrl !== failedLogoUrl ? logoUrl : santaLogo)
      : logoPreferido;
    return (
      <main
        className="santa-login"
        data-theme={night ? 'night' : 'day'}
        style={!night && fondoUrl && loadedDayBackground === fondoUrl ? { '--santa-campus': `url("${fondoUrl}")` } : undefined}
      >
        <div className="santa-login__layout">
          <button
            className="santa-login__theme"
            type="button"
            aria-label={night ? 'Activar modo día' : 'Activar modo noche'}
            onClick={toggleNight}
          >
            {night ? <LightModeOutlined /> : <DarkMode />}
          </button>
          <header className="santa-login__intro">
            <p className="santa-login__eyebrow">Intranet institucional</p>
            <h1>{nombreVisible}</h1>
            <p className="santa-login__description">Conectados para aprender,<br />acompañar y crecer juntos.</p>
            <div className="santa-login__levels">
              <span><AutoStoriesOutlined /> Inicial</span>
              <span><MenuBookOutlined /> Primaria</span>
            </div>
          </header>

          <section className="santa-login__card" aria-labelledby="santa-login-title">
            <div className="santa-login__brand">
              <img
                src={logoVisible}
                alt=""
                onError={() => {
                  if (logoPreferido !== santaLogo) setFailedLogoUrl(logoPreferido);
                }}
              />
              <p>{nombreVisible}</p>
            </div>
            <h2 id="santa-login-title">Iniciar Sesión</h2>
            <p className="santa-login__subtitle">Ingresa tus credenciales para acceder a la intranet.</p>

            <form className="santa-login__form" onSubmit={handleSubmit} aria-busy={submitting}>
              <label className="santa-login__field">
                <PersonOutline />
                <input
                  aria-label="Usuario o correo institucional"
                  placeholder="Usuario o correo institucional"
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  value={usuario}
                  onChange={(event) => setUsuario(event.target.value)}
                  disabled={submitting}
                />
              </label>
              <div className="santa-login__field">
                <LockOutlined />
                <input
                  aria-label="Contraseña"
                  placeholder="Contraseña"
                  autoComplete="current-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  disabled={submitting}
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  onClick={() => setShowPassword((visible) => !visible)}
                >
                  {showPassword ? <VisibilityOffOutlined /> : <VisibilityOutlined />}
                </button>
              </div>
              <details className="santa-login__help">
                <summary>¿Olvidaste tu contraseña?</summary>
                <p>Comunícate con la administración del colegio para recuperar el acceso.</p>
              </details>
              <button className="santa-login__submit" type="submit" disabled={submitting}>
                {submitting ? 'Ingresando…' : <>Ingresar a la Intranet <ArrowForward /></>}
              </button>
              {loadingColegio && <p className="santa-login__status" role="status">Cargando configuración del colegio…</p>}
              {errorColegio && !loadingColegio && (
                <p className="santa-login__status" role="alert">No se pudo cargar la configuración del colegio.</p>
              )}
              {puedeAperturar && (
                <p className="santa-login__status">Esta base todavía no tiene colegio. <a href="/apertura">Aperturar el sistema</a></p>
              )}
            </form>
          </section>
        </div>
        <div className="santa-login__ribbon" aria-hidden="true" />
      </main>
    );
  }

  const fondoStyle = fondoUrl
    ? { background: `center / cover no-repeat url("${fondoUrl}")` }
    : (colorPrincipal && plantilla !== 'actual' ? { background: colorPrincipal } : undefined);
  const pageStyle = colorPrincipal ? { '--login-acento': colorPrincipal } : undefined;

  return (
    <div
      className={plantilla === 'actual' ? 'login-page' : `login-page login-plantilla-${plantilla}`}
      style={pageStyle}
    >
      <div className="login-background" style={fondoStyle} />

      <div className="login-container-simple">
        <div className="login-card-wide">
          {/* Panel Izquierdo: Branding */}
          <div
            className="login-branding-left"
            style={plantilla === 'partido' && fondoUrl ? {
              backgroundImage: `linear-gradient(180deg, rgba(15,23,42,0.25), rgba(15,23,42,0.45)), url("${fondoUrl}")`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            } : undefined}
          >
            <div className="branding-content">
              <div className="brand-logo-main">
                <h1>{nombreVisible}</h1>
              </div>

              <p className="brand-description">
                Accede a tu aula virtual gamificada, chatea con ASISTENTE IA y lleva tu aprendizaje al siguiente nivel.
              </p>

              <div className="brand-features-list">
                <div className="feature-item">
                  <span className="feature-icon">🎮</span>
                  <span>Aula Virtual Gamificada</span>
                </div>
                <div className="feature-item">
                  <span className="feature-icon">🤖</span>
                  <span>Asistente IA</span>
                </div>
                <div className="feature-item">
                  <span className="feature-icon">📲</span>
                  <span>Aplicación PWA Instalable</span>
                </div>
              </div>
            </div>
          </div>

          {/* Panel Derecho: Formulario */}
          <div className="login-form-right">
            {/* Logo en esquina superior derecha */}
            <div className="form-logo-container">
              <img 
                src={logoUrl} 
                alt="Logo" 
                className="form-logo"
                crossOrigin="anonymous"
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.style.display = 'none';
                }}
              />
            </div>

            <div className="form-header">
              <h2>Iniciar Sesión</h2>
              <p>Ingresa tus credenciales para acceder</p>
            </div>

            <form className="login-form" onSubmit={handleSubmit}>
              <div className="form-group">
                <label htmlFor="usuario">Usuario</label>
                <div className="input-wrapper">
                  <span className="input-icon">👤</span>
                  <input
                    id="usuario"
                    type="text"
                    inputMode="text"
                    placeholder="Ingresa tu usuario"
                    value={usuario}
                    onChange={(e) => setUsuario(e.target.value)}
                    autoComplete="username"
                    disabled={submitting}
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="password">Contraseña</label>
                <div className="input-wrapper input-wrapper-password">
                  <span className="input-icon">🔒</span>
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Ingresa tu contraseña"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                    disabled={submitting}
                  />
                  <button
                    className="toggle-password"
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  >
                    {showPassword ? '🙈' : '👁️'}
                  </button>
                </div>
              </div>

              <button className="btn-submit" type="submit" disabled={submitting}>
                {submitting ? (
                  <>
                    <span className="spinner" /> <span>Ingresando...</span>
                  </>
                ) : (
                  <>
                    <span>Iniciar Sesión</span> <span>→</span>
                  </>
                )}
              </button>

              {loadingColegio ? (
                <div className="login-hint">Cargando configuración del colegio...</div>
              ) : errorColegio ? (
                <div className="login-hint login-hint--warn" role="alert">
                  No se pudo cargar la configuración del colegio desde el servidor. Si el problema continúa, el servicio
                  puede estar en mantenimiento o la base de datos no responde (comuníquese con administración).
                </div>
              ) : null}
              {puedeAperturar && (
                <p className="login-hint">
                  Esta base todavía no tiene colegio.{' '}
                  <a href="/apertura">Aperturar el sistema</a>
                </p>
              )}
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;

