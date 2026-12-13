import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BedDouble,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock,
  Compass,
  DoorClosed,
  Eye,
  EyeOff,
  Headphones,
  KeyRound,
  Loader2,
  LockOpen,
  Mail,
  Phone,
  RefreshCw,
  ShieldCheck,
  Ticket,
  User,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import NationalitySelect from '../components/NationalitySelect';
import SafeImage from '../components/SafeImage';
import { OTHER_NATIONALITY } from '../constants/nationalities';
import { formatARS } from '../constants/roomsCatalog';
import { useAuth } from '../context/useAuth';
import {
  actualizarContrasenaRecuperada,
  getDefaultRouteByRole,
  localizarReservaPublica,
  loginWithPassword,
  registerUsuario,
  solicitarOtpRecuperacion,
  verificarOtpRecuperacion,
} from '../services/authService';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const OTP_EXPIRY_SECONDS = 300; // 5 minutos
const OTP_RESEND_COOLDOWN = 60; // 60 segundos

const INITIAL_LOGIN_FORM = {
  email: '',
  password: '',
};

const INITIAL_RESERVATION_FORM = {
  codigo: '',
  apellido: '',
};

const INITIAL_REGISTER_FORM = {
  nombre: '',
  apellido: '',
  email: '',
  telefono: '',
  nacionalidad: '',
  nacionalidadPersonalizada: '',
  password: '',
};

const INITIAL_RECOVERY_FORM = {
  email: '',
  otp: '',
  newPassword: '',
  confirmPassword: '',
};

const RESERVA_ESTADO_META = {
  confirmada: {
    label: 'Confirmada',
    className:
      'bg-secondary-fixed text-on-secondary-fixed border border-brand-gold/40',
  },
  pendiente: {
    label: 'Pendiente de pago',
    className:
      'bg-amber-50 text-amber-800 border border-amber-200',
  },
  finalizada: {
    label: 'Finalizada',
    className:
      'bg-surface-container text-on-surface-variant border border-outline-variant/50',
  },
  cancelada: {
    label: 'Cancelada',
    className:
      'bg-error-container text-on-error-container border border-error/25',
  },
  liberada: {
    label: 'Liberada',
    className:
      'bg-error-container text-on-error-container border border-error/25',
  },
};

function formatCountdown(totalSeconds) {
  const safe = Math.max(0, totalSeconds);
  const mins = String(Math.floor(safe / 60)).padStart(2, '0');
  const secs = String(safe % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

function formatReadableDate(iso) {
  if (!iso) return '—';
  const [y, m, d] = String(iso).split('-').map(Number);
  if (!y || !m || !d) return iso;
  return new Date(y, m - 1, d).toLocaleDateString('es-AR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function getInputClasses(hasError, hasRightControl = false) {
  const paddingRight = hasRightControl ? 'pr-12' : 'pr-4';
  if (hasError) {
    return `w-full pl-10 ${paddingRight} py-3 bg-error-container/15 rounded-xl border border-error/70 text-on-surface text-sm placeholder:text-outline/70 focus:outline-none focus:bg-surface-container-lowest focus:border-error focus:shadow-md transition-all duration-300`;
  }
  return `w-full pl-10 ${paddingRight} py-3 bg-surface-container-low rounded-xl border border-brand-sand/60 text-on-surface text-sm placeholder:text-outline/70 focus:outline-none focus:bg-surface-container-lowest focus:border-brand-gold focus:shadow-md transition-all duration-300`;
}

function Login() {
  const navigate = useNavigate();
  const {
    session,
    perfil,
    loading: authLoading,
    isRecoveryFlow,
    setIsRecoveryFlow,
    syncAuthenticatedState,
    signOut,
  } = useAuth();

  // Modo unificado: 'login' | 'reservation' | 'register' | 'recovery'
  const [viewMode, setViewMode] = useState('login');

  // Estados controlados independientes por modo
  const [loginForm, setLoginForm] = useState(INITIAL_LOGIN_FORM);
  const [reservationForm, setReservationForm] = useState(
    INITIAL_RESERVATION_FORM
  );
  const [registerForm, setRegisterForm] = useState(INITIAL_REGISTER_FORM);
  const [recoveryForm, setRecoveryForm] = useState(INITIAL_RECOVERY_FORM);

  // Estado del flujo de recuperación (1: correo, 2: código OTP, 3: nueva clave)
  const [recoveryStep, setRecoveryStep] = useState(1);
  const [recoveryUserId, setRecoveryUserId] = useState(null);
  const [otpSecondsLeft, setOtpSecondsLeft] = useState(0);
  const [resendCooldown, setResendCooldown] = useState(0);

  // Visibilidad de contraseñas
  const [showPassword, setShowPassword] = useState(false);
  const [showRegisterPassword, setShowRegisterPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Validaciones, carga, mensajes y modal de reserva
  const [fieldErrors, setFieldErrors] = useState({});
  const [feedback, setFeedback] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [resendingOtp, setResendingOtp] = useState(false);
  const [locatedReservation, setLocatedReservation] = useState(null);

  // Redirección automática si el usuario ya tiene sesión válida (fuera de recuperación)
  useEffect(() => {
    if (
      !authLoading &&
      session &&
      perfil &&
      !isRecoveryFlow &&
      viewMode !== 'recovery'
    ) {
      navigate(getDefaultRouteByRole(perfil.rol), { replace: true });
    }
  }, [authLoading, session, perfil, isRecoveryFlow, viewMode, navigate]);

  // Cronómetro de expiración del OTP (5 min) y espera de reenvío (60 s)
  useEffect(() => {
    if (viewMode !== 'recovery' || recoveryStep !== 2) return undefined;
    if (otpSecondsLeft <= 0 && resendCooldown <= 0) return undefined;

    const timer = window.setInterval(() => {
      setOtpSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [viewMode, recoveryStep, otpSecondsLeft, resendCooldown]);

  // Cierre del modal de reserva localizada con tecla Escape
  useEffect(() => {
    if (!locatedReservation) return undefined;
    const handleEsc = (event) => {
      if (event.key === 'Escape') setLocatedReservation(null);
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [locatedReservation]);

  /**
   * Cambia de modo limpiando TODOS los campos, errores, alertas y contraseñas
   * para evitar cualquier arrastre de datos entre pantallas o pestañas.
   */
  const changeViewMode = async (nextMode, { nextFeedback = null } = {}) => {
    const leavingRecovery = viewMode === 'recovery' && nextMode !== 'recovery';

    setLoginForm(INITIAL_LOGIN_FORM);
    setReservationForm(INITIAL_RESERVATION_FORM);
    setRegisterForm(INITIAL_REGISTER_FORM);
    setRecoveryForm(INITIAL_RECOVERY_FORM);
    setRecoveryStep(1);
    setRecoveryUserId(null);
    setOtpSecondsLeft(0);
    setResendCooldown(0);
    setShowPassword(false);
    setShowRegisterPassword(false);
    setShowNewPassword(false);
    setShowConfirmPassword(false);
    setFieldErrors({});
    setFeedback(nextFeedback);
    setLocatedReservation(null);
    setViewMode(nextMode);

    if (leavingRecovery && (isRecoveryFlow || session)) {
      setIsRecoveryFlow(false);
      if (session) {
        try {
          await signOut();
        } catch {
          // Ignorar si la sesión temporal ya se cerró
        }
      }
    }
  };

  const clearFieldError = (fieldName) => {
    setFieldErrors((prev) => {
      if (!prev[fieldName]) return prev;
      const next = { ...prev };
      delete next[fieldName];
      return next;
    });
    if (feedback?.type === 'error') {
      setFeedback(null);
    }
  };

  // =========================================================================
  // 1. INICIO DE SESIÓN NORMAL
  // =========================================================================
  const validateLoginForm = () => {
    const errors = {};
    const email = loginForm.email.trim();

    if (!email) {
      errors.email = 'Ingrese su correo electrónico.';
    } else if (!EMAIL_REGEX.test(email)) {
      errors.email =
        'Ingrese un correo electrónico válido (ej. nombre@correo.com).';
    }

    if (!loginForm.password) {
      errors.password = 'Ingrese su contraseña.';
    } else if (loginForm.password.length < 6) {
      errors.password = 'La contraseña debe tener al menos 6 caracteres.';
    }

    return errors;
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    const errors = validateLoginForm();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setFeedback(null);
      return;
    }

    setSubmitting(true);
    setFieldErrors({});
    setFeedback(null);

    try {
      setIsRecoveryFlow(false);
      const result = await loginWithPassword({
        email: loginForm.email,
        password: loginForm.password,
      });

      syncAuthenticatedState({
        session: result.session,
        perfil: result.perfil,
      });
      navigate(getDefaultRouteByRole(result.perfil.rol), { replace: true });
    } catch (err) {
      setFeedback({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'No pudimos iniciar sesión. Verifique sus credenciales.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  // =========================================================================
  // 2. REGISTRO DE NUEVO USUARIO (+ NACIONALIDAD BUSCABLE)
  // =========================================================================
  const validateRegisterForm = () => {
    const errors = {};
    const nombre = registerForm.nombre.trim();
    const apellido = registerForm.apellido.trim();
    const email = registerForm.email.trim();
    const digitsOnlyPhone = registerForm.telefono.replace(/\D/g, '');

    if (!nombre) {
      errors.nombre = 'Ingrese su nombre.';
    } else if (nombre.length < 2) {
      errors.nombre = 'El nombre debe tener al menos 2 caracteres.';
    }

    if (!apellido) {
      errors.apellido = 'Ingrese su apellido.';
    } else if (apellido.length < 2) {
      errors.apellido = 'El apellido debe tener al menos 2 caracteres.';
    }

    if (!email) {
      errors.email = 'Ingrese su correo electrónico.';
    } else if (!EMAIL_REGEX.test(email)) {
      errors.email =
        'Ingrese un correo electrónico válido (ej. nombre@correo.com).';
    }

    if (!registerForm.telefono.trim()) {
      errors.telefono = 'Ingrese un teléfono de contacto.';
    } else if (digitsOnlyPhone.length < 7) {
      errors.telefono = 'Ingrese un teléfono válido (al menos 7 dígitos).';
    }

    if (!registerForm.nacionalidad) {
      errors.nacionalidad = 'Seleccione su nacionalidad.';
    }

    if (!registerForm.password) {
      errors.password = 'Cree una contraseña para su cuenta.';
    } else if (registerForm.password.length < 6) {
      errors.password = 'La contraseña debe tener al menos 6 caracteres.';
    }

    return errors;
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    const errors = validateRegisterForm();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setFeedback(null);
      return;
    }

    setSubmitting(true);
    setFieldErrors({});
    setFeedback(null);

    const resolvedNationality =
      registerForm.nacionalidad === OTHER_NATIONALITY
        ? registerForm.nacionalidadPersonalizada.trim() || OTHER_NATIONALITY
        : registerForm.nacionalidad;

    try {
      setIsRecoveryFlow(false);
      const result = await registerUsuario({
        nombre: registerForm.nombre,
        apellido: registerForm.apellido,
        email: registerForm.email,
        telefono: registerForm.telefono,
        nacionalidad: resolvedNationality,
        password: registerForm.password,
      });

      if (!result.requiresEmailConfirmation && result.session && result.perfil) {
        syncAuthenticatedState({
          session: result.session,
          perfil: result.perfil,
        });
        navigate(getDefaultRouteByRole(result.perfil.rol), { replace: true });
        return;
      }

      await changeViewMode('login', {
        nextFeedback: {
          type: 'success',
          message:
            '¡Cuenta creada con éxito! Revise su correo electrónico para confirmarla y luego inicie sesión.',
        },
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'No pudimos completar el registro. Intente nuevamente.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  // =========================================================================
  // 3. CONSULTA RÁPIDA POR CÓDIGO DE RESERVA + APELLIDO
  // =========================================================================
  const validateReservationForm = () => {
    const errors = {};
    const codigo = reservationForm.codigo.trim();
    const apellido = reservationForm.apellido.trim();

    if (!codigo) {
      errors.codigo = 'Ingrese el código de su reserva (ej. HM-0001).';
    } else if (codigo.length < 3) {
      errors.codigo = 'Ingrese un código de reserva válido (ej. HM-0001).';
    }

    if (!apellido) {
      errors.apellido = 'Ingrese el apellido del titular de la reserva.';
    } else if (apellido.length < 2) {
      errors.apellido = 'El apellido debe tener al menos 2 caracteres.';
    }

    return errors;
  };

  const handleReservationLookupSubmit = async (e) => {
    e.preventDefault();
    const errors = validateReservationForm();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setFeedback(null);
      return;
    }

    setSubmitting(true);
    setFieldErrors({});
    setFeedback(null);

    try {
      const reserva = await localizarReservaPublica({
        codigo: reservationForm.codigo,
        apellido: reservationForm.apellido,
      });
      setLocatedReservation(reserva);
    } catch (err) {
      setFeedback({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'No encontramos ninguna reserva con esos datos.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  // =========================================================================
  // 4. RECUPERACIÓN DE CONTRASEÑA CON OTP DE 6 DÍGITOS (3 PASOS)
  // =========================================================================
  const handleRecoverySendOtp = async (e) => {
    e.preventDefault();
    const email = recoveryForm.email.trim();
    const errors = {};

    if (!email) {
      errors.recoveryEmail = 'Ingrese el correo electrónico de su cuenta.';
    } else if (!EMAIL_REGEX.test(email)) {
      errors.recoveryEmail =
        'Ingrese un correo electrónico válido (ej. nombre@correo.com).';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setFeedback(null);
      return;
    }

    setSubmitting(true);
    setFieldErrors({});
    setFeedback(null);

    try {
      setIsRecoveryFlow(true);
      await solicitarOtpRecuperacion(email);
      setRecoveryForm((prev) => ({ ...prev, email: email.toLowerCase(), otp: '' }));
      setRecoveryStep(2);
      setOtpSecondsLeft(OTP_EXPIRY_SECONDS);
      setResendCooldown(OTP_RESEND_COOLDOWN);
      setFeedback({
        type: 'success',
        message:
          'Enviamos un código de verificación de 6 dígitos a su correo. Tiene 5 minutos para ingresarlo.',
      });
    } catch (err) {
      setIsRecoveryFlow(false);
      setFeedback({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'No pudimos enviar el código de verificación.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendCooldown > 0 || resendingOtp) return;

    setResendingOtp(true);
    setFieldErrors({});
    setFeedback(null);

    try {
      await solicitarOtpRecuperacion(recoveryForm.email);
      setRecoveryForm((prev) => ({ ...prev, otp: '' }));
      setOtpSecondsLeft(OTP_EXPIRY_SECONDS);
      setResendCooldown(OTP_RESEND_COOLDOWN);
      setFeedback({
        type: 'success',
        message:
          'Enviamos un nuevo código de 6 dígitos a su correo electrónico.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'No pudimos reenviar el código en este momento.',
      });
    } finally {
      setResendingOtp(false);
    }
  };

  const handleRecoveryVerifyOtp = async (e) => {
    e.preventDefault();
    const cleanOtp = recoveryForm.otp.replace(/\D/g, '');
    const errors = {};

    if (otpSecondsLeft <= 0) {
      errors.otp =
        'El código de verificación expiró. Solicite uno nuevo con "Reenviar código".';
    } else if (!cleanOtp) {
      errors.otp = 'Ingrese el código de 6 dígitos enviado a su correo.';
    } else if (cleanOtp.length !== 6) {
      errors.otp = 'El código debe contener exactamente 6 dígitos numéricos.';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setFeedback(null);
      return;
    }

    setSubmitting(true);
    setFieldErrors({});
    setFeedback(null);

    try {
      setIsRecoveryFlow(true);
      const { user: recoveredUser } = await verificarOtpRecuperacion({
        email: recoveryForm.email,
        token: cleanOtp,
      });
      setRecoveryUserId(recoveredUser?.id ?? null);
      setRecoveryStep(3);
      setFeedback({
        type: 'success',
        message:
          'Código verificado correctamente. Ahora defina su nueva contraseña.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'El código ingresado es incorrecto o expiró.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleRecoveryUpdatePassword = async (e) => {
    e.preventDefault();
    const errors = {};

    if (!recoveryForm.newPassword) {
      errors.newPassword = 'Ingrese su nueva contraseña.';
    } else if (recoveryForm.newPassword.length < 6) {
      errors.newPassword =
        'La nueva contraseña debe tener al menos 6 caracteres.';
    }

    if (!recoveryForm.confirmPassword) {
      errors.confirmPassword = 'Confirme su nueva contraseña.';
    } else if (recoveryForm.newPassword !== recoveryForm.confirmPassword) {
      errors.confirmPassword = 'Las contraseñas ingresadas no coinciden.';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setFeedback(null);
      return;
    }

    setSubmitting(true);
    setFieldErrors({});
    setFeedback(null);

    try {
      await actualizarContrasenaRecuperada({
        userId: recoveryUserId,
        newPassword: recoveryForm.newPassword,
      });
      setIsRecoveryFlow(false);
      await changeViewMode('login', {
        nextFeedback: {
          type: 'success',
          message:
            'Su contraseña se actualizó correctamente. Ya puede iniciar sesión con su nueva clave.',
        },
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'No se pudo actualizar la contraseña. Intente nuevamente.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const isAuthTabsMode = viewMode === 'login' || viewMode === 'reservation';

  const reservaEstadoMeta = locatedReservation
    ? RESERVA_ESTADO_META[locatedReservation.estado] || {
        label: locatedReservation.estado,
        className: 'bg-surface-container text-on-surface',
      }
    : null;

  return (
    <div className="relative w-full min-h-[calc(100vh-8.5rem)] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-12 bg-surface overflow-hidden">
      {/* Halos decorativos suaves */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-secondary-fixed/30 blur-3xl" />
        <div className="absolute -bottom-24 -right-24 w-[30rem] h-[30rem] rounded-full bg-surface-container-high/60 blur-3xl" />
        <div className="absolute top-1/2 left-1/4 -translate-y-1/2 w-64 h-64 rounded-full bg-secondary-container/20 blur-2xl" />
      </div>

      {/* Tarjeta Split Editorial */}
      <div className="relative z-10 w-full max-w-6xl grid grid-cols-1 lg:grid-cols-12 rounded-2xl overflow-hidden shadow-2xl bg-surface-container-lowest border border-brand-sand/40">
        {/* Columna Izquierda: Fotografía y cita */}
        <div className="lg:col-span-5 relative hidden lg:flex flex-col justify-between p-12 bg-brand-charcoal text-surface-container-lowest overflow-hidden">
          <div className="absolute inset-0 transition-transform duration-1000 ease-out hover:scale-105">
            <SafeImage
              src="/images/login-suite.jpg"
              alt="Suite principal de Hotel Mortadela al atardecer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="absolute inset-0 bg-gradient-to-t from-primary/90 via-primary/45 to-primary/25" />

          <div className="relative z-10 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-surface-container-lowest/90 backdrop-blur-md text-on-surface">
              <span className="w-1.5 h-1.5 rounded-full bg-secondary" />
              <span className="uppercase tracking-widest text-[10px] font-semibold">
                Portal Integral
              </span>
            </div>
            <span className="text-surface-container-lowest/90 uppercase tracking-widest text-[10px] font-semibold">
              Privé Salon
            </span>
          </div>

          <div className="relative z-10 mt-auto pt-24 text-surface-container-lowest">
            <div className="w-10 h-0.5 bg-secondary-fixed mb-6" />
            <blockquote className="font-serif text-2xl italic leading-snug mb-3 text-white">
              “Un refugio de serenidad atemporal concebido para quienes aprecian
              el arte de la discreción.”
            </blockquote>
            <p className="text-surface-container-high uppercase tracking-widest text-[11px] font-semibold">
              Concierge Mortadela • Buenos Aires
            </p>
          </div>
        </div>

        {/* Columna Derecha: Formularios */}
        <div className="lg:col-span-7 flex flex-col justify-center px-6 py-10 sm:px-12 sm:py-14 md:px-16 bg-surface-container-lowest">
          {/* Sub-barra superior */}
          <div className="flex items-center justify-between pb-6 mb-8 border-b border-brand-sand/40">
            <div className="flex items-center gap-2 text-secondary">
              <KeyRound className="w-4 h-4" aria-hidden="true" />
              <span className="text-[11px] font-semibold tracking-[0.16em] uppercase">
                Portal Privado
              </span>
            </div>
            <Link
              to="/#consultas"
              className="flex items-center gap-1.5 text-on-surface-variant hover:text-secondary transition-colors duration-300 text-xs font-medium"
            >
              <Headphones className="w-4 h-4" aria-hidden="true" />
              <span>Atención Personalizada</span>
            </Link>
          </div>

          <div className="max-w-md w-full mx-auto">
            {/* Banner global de feedback (error / éxito) */}
            {feedback && (
              <div
                role="alert"
                className={`mb-6 p-3.5 rounded-xl text-xs sm:text-[13px] leading-relaxed flex items-start gap-2.5 border ${
                  feedback.type === 'success'
                    ? 'bg-secondary-fixed/50 text-on-secondary-fixed border-brand-gold/40'
                    : 'bg-error-container/70 text-on-error-container border-error/30'
                }`}
              >
                {feedback.type === 'success' ? (
                  <CheckCircle2
                    className="w-4 h-4 text-secondary shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                ) : (
                  <AlertCircle
                    className="w-4 h-4 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                )}
                <span>{feedback.message}</span>
              </div>
            )}

            {/* =========================================================== */}
            {/* MODO REGISTRO                                               */}
            {/* =========================================================== */}
            {viewMode === 'register' && (
              <>
                <div className="mb-7">
                  <span className="text-[11px] uppercase text-secondary font-semibold tracking-[0.2em] block mb-2">
                    Nuevo Registro
                  </span>
                  <h1 className="font-serif text-4xl text-on-surface tracking-tight mb-2">
                    Crear cuenta
                  </h1>
                  <p className="text-sm text-on-surface-variant leading-relaxed">
                    Complete los siguientes campos con sus datos personales para
                    registrarse en el sistema.
                  </p>
                </div>

                <form
                  key="register-form"
                  noValidate
                  className="space-y-4"
                  onSubmit={handleRegisterSubmit}
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="register-nombre"
                        className="block text-[11px] uppercase tracking-wider text-on-surface-variant font-semibold mb-1.5"
                      >
                        Nombre
                      </label>
                      <div className="relative group">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-outline group-focus-within:text-secondary transition-colors">
                          <User className="w-4 h-4" aria-hidden="true" />
                        </div>
                        <input
                          id="register-nombre"
                          name="nombre"
                          type="text"
                          autoComplete="given-name"
                          placeholder="Su nombre"
                          value={registerForm.nombre}
                          onChange={(e) => {
                            setRegisterForm((prev) => ({
                              ...prev,
                              nombre: e.target.value,
                            }));
                            clearFieldError('nombre');
                          }}
                          aria-invalid={Boolean(fieldErrors.nombre)}
                          className={getInputClasses(
                            Boolean(fieldErrors.nombre)
                          )}
                        />
                      </div>
                      {fieldErrors.nombre && (
                        <p className="mt-1.5 text-xs text-error font-medium">
                          {fieldErrors.nombre}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="register-apellido"
                        className="block text-[11px] uppercase tracking-wider text-on-surface-variant font-semibold mb-1.5"
                      >
                        Apellido
                      </label>
                      <div className="relative group">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-outline group-focus-within:text-secondary transition-colors">
                          <User className="w-4 h-4" aria-hidden="true" />
                        </div>
                        <input
                          id="register-apellido"
                          name="apellido"
                          type="text"
                          autoComplete="family-name"
                          placeholder="Su apellido"
                          value={registerForm.apellido}
                          onChange={(e) => {
                            setRegisterForm((prev) => ({
                              ...prev,
                              apellido: e.target.value,
                            }));
                            clearFieldError('apellido');
                          }}
                          aria-invalid={Boolean(fieldErrors.apellido)}
                          className={getInputClasses(
                            Boolean(fieldErrors.apellido)
                          )}
                        />
                      </div>
                      {fieldErrors.apellido && (
                        <p className="mt-1.5 text-xs text-error font-medium">
                          {fieldErrors.apellido}
                        </p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="register-email"
                      className="block text-[11px] uppercase tracking-wider text-on-surface-variant font-semibold mb-1.5"
                    >
                      Correo Electrónico
                    </label>
                    <div className="relative group">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-outline group-focus-within:text-secondary transition-colors">
                        <Mail className="w-4 h-4" aria-hidden="true" />
                      </div>
                      <input
                        id="register-email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        placeholder="su-cuenta@correo.com"
                        value={registerForm.email}
                        onChange={(e) => {
                          setRegisterForm((prev) => ({
                            ...prev,
                            email: e.target.value,
                          }));
                          clearFieldError('email');
                        }}
                        aria-invalid={Boolean(fieldErrors.email)}
                        className={getInputClasses(Boolean(fieldErrors.email))}
                      />
                    </div>
                    {fieldErrors.email && (
                      <p className="mt-1.5 text-xs text-error font-medium">
                        {fieldErrors.email}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="register-telefono"
                      className="block text-[11px] uppercase tracking-wider text-on-surface-variant font-semibold mb-1.5"
                    >
                      Teléfono
                    </label>
                    <div className="relative group">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-outline group-focus-within:text-secondary transition-colors">
                        <Phone className="w-4 h-4" aria-hidden="true" />
                      </div>
                      <input
                        id="register-telefono"
                        name="telefono"
                        type="tel"
                        autoComplete="tel"
                        placeholder="Ej. +54 11 1234-5678"
                        value={registerForm.telefono}
                        onChange={(e) => {
                          setRegisterForm((prev) => ({
                            ...prev,
                            telefono: e.target.value,
                          }));
                          clearFieldError('telefono');
                        }}
                        aria-invalid={Boolean(fieldErrors.telefono)}
                        className={getInputClasses(
                          Boolean(fieldErrors.telefono)
                        )}
                      />
                    </div>
                    {fieldErrors.telefono && (
                      <p className="mt-1.5 text-xs text-error font-medium">
                        {fieldErrors.telefono}
                      </p>
                    )}
                  </div>

                  {/* Nacionalidad (30 países populares con buscador + Otro) */}
                  <NationalitySelect
                    id="register-nacionalidad"
                    label="Nacionalidad"
                    value={registerForm.nacionalidad}
                    customValue={registerForm.nacionalidadPersonalizada}
                    onChange={(nextCountry) => {
                      setRegisterForm((prev) => ({
                        ...prev,
                        nacionalidad: nextCountry,
                      }));
                      clearFieldError('nacionalidad');
                    }}
                    onCustomChange={(nextCustom) =>
                      setRegisterForm((prev) => ({
                        ...prev,
                        nacionalidadPersonalizada: nextCustom,
                      }))
                    }
                    error={fieldErrors.nacionalidad}
                  />

                  <div>
                    <label
                      htmlFor="register-password"
                      className="block text-[11px] uppercase tracking-wider text-on-surface-variant font-semibold mb-1.5"
                    >
                      Contraseña
                    </label>
                    <div className="relative group">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-outline group-focus-within:text-secondary transition-colors">
                        <LockOpen className="w-4 h-4" aria-hidden="true" />
                      </div>
                      <input
                        id="register-password"
                        name="password"
                        type={showRegisterPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        placeholder="Mínimo 6 caracteres"
                        value={registerForm.password}
                        onChange={(e) => {
                          setRegisterForm((prev) => ({
                            ...prev,
                            password: e.target.value,
                          }));
                          clearFieldError('password');
                        }}
                        aria-invalid={Boolean(fieldErrors.password)}
                        className={getInputClasses(
                          Boolean(fieldErrors.password),
                          true
                        )}
                      />
                      <button
                        type="button"
                        onClick={() => setShowRegisterPassword((prev) => !prev)}
                        aria-label="Alternar visibilidad de contraseña"
                        className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-outline hover:text-on-surface transition-colors cursor-pointer"
                      >
                        {showRegisterPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                    {fieldErrors.password && (
                      <p className="mt-1.5 text-xs text-error font-medium">
                        {fieldErrors.password}
                      </p>
                    )}
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full group py-3.5 px-8 rounded-full bg-primary text-on-primary text-xs uppercase tracking-[0.2em] font-semibold transition-all duration-300 hover:bg-secondary shadow-lg hover:shadow-xl active:scale-[0.99] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                    >
                      {submitting ? (
                        <>
                          <Loader2
                            className="w-4 h-4 animate-spin"
                            aria-hidden="true"
                          />
                          <span>Registrando...</span>
                        </>
                      ) : (
                        <>
                          <span>Confirmar registración</span>
                          <ArrowRight
                            className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1"
                            aria-hidden="true"
                          />
                        </>
                      )}
                    </button>
                  </div>

                  <p className="text-center text-xs text-on-surface-variant pt-1">
                    ¿Ya eres cliente habitual?{' '}
                    <button
                      type="button"
                      onClick={() => changeViewMode('login')}
                      className="text-secondary font-semibold hover:text-on-surface transition-colors underline underline-offset-4 decoration-secondary-fixed cursor-pointer"
                    >
                      Inicia Sesión
                    </button>
                  </p>
                </form>
              </>
            )}

            {/* =========================================================== */}
            {/* MODO RECUPERAR CONTRASEÑA (OTP 6 DÍGITOS EN 3 PASOS)        */}
            {/* =========================================================== */}
            {viewMode === 'recovery' && (
              <>
                <div className="mb-7">
                  <span className="text-[11px] uppercase text-secondary font-semibold tracking-[0.2em] block mb-2">
                    Recuperación de Acceso
                  </span>
                  <h1 className="font-serif text-4xl text-on-surface tracking-tight mb-2">
                    {recoveryStep === 1 && 'Recuperar contraseña'}
                    {recoveryStep === 2 && 'Verificar código'}
                    {recoveryStep === 3 && 'Nueva contraseña'}
                  </h1>
                  <p className="text-sm text-on-surface-variant leading-relaxed">
                    {recoveryStep === 1 &&
                      'Ingrese el correo electrónico asociado a su cuenta. Verificaremos su registro y le enviaremos un código de 6 dígitos.'}
                    {recoveryStep === 2 &&
                      `Ingrese el código de 6 dígitos que enviamos a ${recoveryForm.email}.`}
                    {recoveryStep === 3 &&
                      'Su identidad fue verificada. Defina una nueva contraseña segura para volver a ingresar.'}
                  </p>
                </div>

                {/* Indicador de pasos */}
                <div className="grid grid-cols-3 gap-2 mb-7">
                  {[
                    { step: 1, label: '1. Correo' },
                    { step: 2, label: '2. Código OTP' },
                    { step: 3, label: '3. Nueva clave' },
                  ].map(({ step, label }) => {
                    const isCurrent = recoveryStep === step;
                    const isDone = recoveryStep > step;
                    return (
                      <div
                        key={step}
                        className={`text-center py-2 px-2 rounded-xl text-[11px] font-semibold tracking-wide border transition-colors ${
                          isCurrent
                            ? 'bg-secondary-fixed/60 text-on-secondary-fixed border-brand-gold/50'
                            : isDone
                              ? 'bg-surface-container-low text-secondary border-brand-sand/70'
                              : 'bg-surface-container-low/50 text-outline border-brand-sand/40'
                        }`}
                      >
                        {label}
                      </div>
                    );
                  })}
                </div>

                {/* Paso 1: Solicitar correo */}
                {recoveryStep === 1 && (
                  <form
                    key="recovery-step-1"
                    noValidate
                    className="space-y-6"
                    onSubmit={handleRecoverySendOtp}
                  >
                    <div>
                      <label
                        htmlFor="recovery-email"
                        className="block text-[11px] uppercase tracking-wider text-on-surface-variant font-semibold mb-1.5"
                      >
                        Correo Electrónico Registrado
                      </label>
                      <div className="relative group">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-outline group-focus-within:text-secondary transition-colors">
                          <Mail className="w-4 h-4" aria-hidden="true" />
                        </div>
                        <input
                          id="recovery-email"
                          name="recoveryEmail"
                          type="email"
                          autoComplete="email"
                          placeholder="su-cuenta@correo.com"
                          value={recoveryForm.email}
                          onChange={(e) => {
                            setRecoveryForm((prev) => ({
                              ...prev,
                              email: e.target.value,
                            }));
                            clearFieldError('recoveryEmail');
                          }}
                          aria-invalid={Boolean(fieldErrors.recoveryEmail)}
                          className={getInputClasses(
                            Boolean(fieldErrors.recoveryEmail)
                          )}
                        />
                      </div>
                      {fieldErrors.recoveryEmail && (
                        <p className="mt-1.5 text-xs text-error font-medium">
                          {fieldErrors.recoveryEmail}
                        </p>
                      )}
                    </div>

                    <div className="pt-1 space-y-3">
                      <button
                        type="submit"
                        disabled={submitting}
                        className="w-full group py-3.5 px-8 rounded-full bg-primary text-on-primary text-xs uppercase tracking-[0.2em] font-semibold transition-all duration-300 hover:bg-secondary shadow-lg hover:shadow-xl active:scale-[0.99] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                      >
                        {submitting ? (
                          <>
                            <Loader2
                              className="w-4 h-4 animate-spin"
                              aria-hidden="true"
                            />
                            <span>Verificando y enviando...</span>
                          </>
                        ) : (
                          <>
                            <span>Enviar código de 6 dígitos</span>
                            <ArrowRight
                              className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1"
                              aria-hidden="true"
                            />
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => changeViewMode('login')}
                        className="w-full py-2.5 px-4 rounded-full text-xs font-semibold text-on-surface-variant hover:text-on-surface transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Volver a iniciar sesión</span>
                      </button>
                    </div>
                  </form>
                )}

                {/* Paso 2: Ingresar OTP de 6 dígitos + Cronómetro */}
                {recoveryStep === 2 && (
                  <form
                    key="recovery-step-2"
                    noValidate
                    className="space-y-5"
                    onSubmit={handleRecoveryVerifyOtp}
                  >
                    {/* Cronómetro de vigencia (5:00) */}
                    <div
                      className={`flex items-center justify-between px-4 py-3 rounded-xl border text-xs ${
                        otpSecondsLeft > 0
                          ? 'bg-surface-container-low border-brand-sand/60 text-on-surface-variant'
                          : 'bg-error-container/50 border-error/30 text-on-error-container'
                      }`}
                    >
                      <span className="flex items-center gap-2 font-medium">
                        <Clock
                          className="w-4 h-4 text-secondary shrink-0"
                          aria-hidden="true"
                        />
                        <span>
                          {otpSecondsLeft > 0
                            ? 'Vigencia del código OTP'
                            : 'El código ha expirado'}
                        </span>
                      </span>
                      <span className="font-mono text-sm font-bold tracking-wider">
                        {formatCountdown(otpSecondsLeft)}
                      </span>
                    </div>

                    <div>
                      <label
                        htmlFor="recovery-otp"
                        className="block text-[11px] uppercase tracking-wider text-on-surface-variant font-semibold mb-1.5"
                      >
                        Código de Verificación (6 dígitos)
                      </label>
                      <div className="relative group">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-outline group-focus-within:text-secondary transition-colors">
                          <KeyRound className="w-4 h-4" aria-hidden="true" />
                        </div>
                        <input
                          id="recovery-otp"
                          name="otp"
                          type="text"
                          inputMode="numeric"
                          autoComplete="one-time-code"
                          maxLength={6}
                          placeholder="000000"
                          value={recoveryForm.otp}
                          onChange={(e) => {
                            const digits = e.target.value
                              .replace(/\D/g, '')
                              .slice(0, 6);
                            setRecoveryForm((prev) => ({
                              ...prev,
                              otp: digits,
                            }));
                            clearFieldError('otp');
                          }}
                          aria-invalid={Boolean(fieldErrors.otp)}
                          className={`${getInputClasses(
                            Boolean(fieldErrors.otp)
                          )} tracking-[0.45em] font-mono text-base font-semibold text-center pl-4`}
                        />
                      </div>
                      {fieldErrors.otp && (
                        <p className="mt-1.5 text-xs text-error font-medium">
                          {fieldErrors.otp}
                        </p>
                      )}
                    </div>

                    <div className="space-y-3 pt-1">
                      <button
                        type="submit"
                        disabled={submitting || otpSecondsLeft <= 0}
                        className="w-full group py-3.5 px-8 rounded-full bg-primary text-on-primary text-xs uppercase tracking-[0.2em] font-semibold transition-all duration-300 hover:bg-secondary shadow-lg hover:shadow-xl active:scale-[0.99] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                      >
                        {submitting ? (
                          <>
                            <Loader2
                              className="w-4 h-4 animate-spin"
                              aria-hidden="true"
                            />
                            <span>Verificando código...</span>
                          </>
                        ) : (
                          <>
                            <span>Verificar código</span>
                            <ArrowRight
                              className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1"
                              aria-hidden="true"
                            />
                          </>
                        )}
                      </button>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                        <button
                          type="button"
                          onClick={handleResendOtp}
                          disabled={resendCooldown > 0 || resendingOtp}
                          className="inline-flex items-center gap-1.5 text-secondary font-semibold hover:text-on-surface transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <RefreshCw
                            className={`w-3.5 h-3.5 ${
                              resendingOtp ? 'animate-spin' : ''
                            }`}
                            aria-hidden="true"
                          />
                          <span>
                            {resendCooldown > 0
                              ? `Reenviar código en ${resendCooldown}s`
                              : resendingOtp
                                ? 'Reenviando...'
                                : 'Reenviar código'}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => changeViewMode('login')}
                          className="text-on-surface-variant hover:text-on-surface font-medium transition-colors cursor-pointer"
                        >
                          Cancelar
                        </button>
                      </div>
                    </div>
                  </form>
                )}

                {/* Paso 3: Definir nueva contraseña */}
                {recoveryStep === 3 && (
                  <form
                    key="recovery-step-3"
                    noValidate
                    className="space-y-5"
                    onSubmit={handleRecoveryUpdatePassword}
                  >
                    <div>
                      <label
                        htmlFor="recovery-new-password"
                        className="block text-[11px] uppercase tracking-wider text-on-surface-variant font-semibold mb-1.5"
                      >
                        Nueva Contraseña
                      </label>
                      <div className="relative group">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-outline group-focus-within:text-secondary transition-colors">
                          <LockOpen className="w-4 h-4" aria-hidden="true" />
                        </div>
                        <input
                          id="recovery-new-password"
                          name="newPassword"
                          type={showNewPassword ? 'text' : 'password'}
                          autoComplete="new-password"
                          placeholder="Mínimo 6 caracteres"
                          value={recoveryForm.newPassword}
                          onChange={(e) => {
                            setRecoveryForm((prev) => ({
                              ...prev,
                              newPassword: e.target.value,
                            }));
                            clearFieldError('newPassword');
                          }}
                          aria-invalid={Boolean(fieldErrors.newPassword)}
                          className={getInputClasses(
                            Boolean(fieldErrors.newPassword),
                            true
                          )}
                        />
                        <button
                          type="button"
                          onClick={() => setShowNewPassword((prev) => !prev)}
                          aria-label="Alternar visibilidad de nueva contraseña"
                          className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-outline hover:text-on-surface transition-colors cursor-pointer"
                        >
                          {showNewPassword ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                      {fieldErrors.newPassword && (
                        <p className="mt-1.5 text-xs text-error font-medium">
                          {fieldErrors.newPassword}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="recovery-confirm-password"
                        className="block text-[11px] uppercase tracking-wider text-on-surface-variant font-semibold mb-1.5"
                      >
                        Confirmar Nueva Contraseña
                      </label>
                      <div className="relative group">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-outline group-focus-within:text-secondary transition-colors">
                          <LockOpen className="w-4 h-4" aria-hidden="true" />
                        </div>
                        <input
                          id="recovery-confirm-password"
                          name="confirmPassword"
                          type={showConfirmPassword ? 'text' : 'password'}
                          autoComplete="new-password"
                          placeholder="Repita su nueva contraseña"
                          value={recoveryForm.confirmPassword}
                          onChange={(e) => {
                            setRecoveryForm((prev) => ({
                              ...prev,
                              confirmPassword: e.target.value,
                            }));
                            clearFieldError('confirmPassword');
                          }}
                          aria-invalid={Boolean(fieldErrors.confirmPassword)}
                          className={getInputClasses(
                            Boolean(fieldErrors.confirmPassword),
                            true
                          )}
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setShowConfirmPassword((prev) => !prev)
                          }
                          aria-label="Alternar visibilidad de confirmación"
                          className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-outline hover:text-on-surface transition-colors cursor-pointer"
                        >
                          {showConfirmPassword ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                      {fieldErrors.confirmPassword && (
                        <p className="mt-1.5 text-xs text-error font-medium">
                          {fieldErrors.confirmPassword}
                        </p>
                      )}
                    </div>

                    <div className="pt-1 space-y-3">
                      <button
                        type="submit"
                        disabled={submitting}
                        className="w-full group py-3.5 px-8 rounded-full bg-primary text-on-primary text-xs uppercase tracking-[0.2em] font-semibold transition-all duration-300 hover:bg-secondary shadow-lg hover:shadow-xl active:scale-[0.99] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                      >
                        {submitting ? (
                          <>
                            <Loader2
                              className="w-4 h-4 animate-spin"
                              aria-hidden="true"
                            />
                            <span>Actualizando contraseña...</span>
                          </>
                        ) : (
                          <>
                            <span>Guardar nueva contraseña</span>
                            <ArrowRight
                              className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1"
                              aria-hidden="true"
                            />
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => changeViewMode('login')}
                        className="w-full py-2.5 px-4 rounded-full text-xs font-semibold text-on-surface-variant hover:text-on-surface transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Cancelar y volver a iniciar sesión</span>
                      </button>
                    </div>
                  </form>
                )}
              </>
            )}

            {/* =========================================================== */}
            {/* MODOS CON PESTAÑAS: INGRESO Y CÓDIGO DE RESERVA             */}
            {/* =========================================================== */}
            {isAuthTabsMode && (
              <>
                <div className="mb-8">
                  <span className="text-[11px] uppercase text-secondary font-semibold tracking-[0.2em] block mb-2">
                    Bienvenido
                  </span>
                  <h1 className="font-serif text-4xl text-on-surface tracking-tight mb-2">
                    Acceso al sistema
                  </h1>
                  <p className="text-sm text-on-surface-variant leading-relaxed">
                    Ingrese sus credenciales para ingresar a su portal
                    personalizado y poder realizar las acciones que necesite.
                  </p>
                </div>

                {/* Selector de pestañas (limpia campos al alternar) */}
                <div
                  className="flex rounded-full p-1 bg-surface-container-low mb-8"
                  role="tablist"
                  aria-label="Modo de acceso"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={viewMode === 'login'}
                    onClick={() => {
                      if (viewMode !== 'login') changeViewMode('login');
                    }}
                    className={`flex-1 py-2.5 px-4 rounded-full text-xs font-medium text-center transition-all duration-300 cursor-pointer ${
                      viewMode === 'login'
                        ? 'bg-surface-container-lowest text-on-surface shadow-sm'
                        : 'text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    Ingreso
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={viewMode === 'reservation'}
                    onClick={() => {
                      if (viewMode !== 'reservation') {
                        changeViewMode('reservation');
                      }
                    }}
                    className={`flex-1 py-2.5 px-4 rounded-full text-xs font-medium text-center transition-all duration-300 cursor-pointer ${
                      viewMode === 'reservation'
                        ? 'bg-surface-container-lowest text-on-surface shadow-sm'
                        : 'text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    Código de Reserva
                  </button>
                </div>

                {/* Formulario 1: Ingreso con Correo y Contraseña */}
                {viewMode === 'login' ? (
                  <form
                    key="login-form"
                    noValidate
                    className="space-y-6"
                    onSubmit={handleLoginSubmit}
                  >
                    <div>
                      <div className="flex justify-between items-center mb-1.5 gap-2">
                        <label
                          htmlFor="login-email"
                          className="text-[11px] uppercase tracking-wider text-on-surface-variant font-semibold"
                        >
                          Correo Electrónico
                        </label>
                        <span className="text-xs text-outline hidden sm:inline">
                          Ej. d.salinas@dominio.com
                        </span>
                      </div>
                      <div className="relative group">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-outline group-focus-within:text-secondary transition-colors">
                          <Mail className="w-4 h-4" aria-hidden="true" />
                        </div>
                        <input
                          id="login-email"
                          name="email"
                          type="email"
                          autoComplete="email"
                          placeholder="su-cuenta@hotelmortadela.com"
                          value={loginForm.email}
                          onChange={(e) => {
                            setLoginForm((prev) => ({
                              ...prev,
                              email: e.target.value,
                            }));
                            clearFieldError('email');
                          }}
                          aria-invalid={Boolean(fieldErrors.email)}
                          className={getInputClasses(
                            Boolean(fieldErrors.email)
                          )}
                        />
                      </div>
                      {fieldErrors.email && (
                        <p className="mt-1.5 text-xs text-error font-medium">
                          {fieldErrors.email}
                        </p>
                      )}
                    </div>

                    <div>
                      <div className="flex justify-between items-center mb-1.5 gap-2">
                        <label
                          htmlFor="login-password"
                          className="text-[11px] uppercase tracking-wider text-on-surface-variant font-semibold"
                        >
                          Contraseña Privada
                        </label>
                        <button
                          type="button"
                          onClick={() => changeViewMode('recovery')}
                          className="text-xs text-secondary hover:text-on-surface transition-colors underline underline-offset-4 decoration-secondary-fixed cursor-pointer"
                        >
                          ¿Olvidó su contraseña?
                        </button>
                      </div>
                      <div className="relative group">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-outline group-focus-within:text-secondary transition-colors">
                          <LockOpen className="w-4 h-4" aria-hidden="true" />
                        </div>
                        <input
                          id="login-password"
                          name="password"
                          type={showPassword ? 'text' : 'password'}
                          autoComplete="current-password"
                          placeholder="••••••••••••"
                          value={loginForm.password}
                          onChange={(e) => {
                            setLoginForm((prev) => ({
                              ...prev,
                              password: e.target.value,
                            }));
                            clearFieldError('password');
                          }}
                          aria-invalid={Boolean(fieldErrors.password)}
                          className={getInputClasses(
                            Boolean(fieldErrors.password),
                            true
                          )}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          aria-label="Alternar visibilidad de contraseña"
                          className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-outline hover:text-on-surface transition-colors cursor-pointer"
                        >
                          {showPassword ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                      {fieldErrors.password && (
                        <p className="mt-1.5 text-xs text-error font-medium">
                          {fieldErrors.password}
                        </p>
                      )}
                    </div>

                    <div className="pt-2">
                      <button
                        type="submit"
                        disabled={submitting}
                        className="w-full group py-3.5 px-8 rounded-full bg-primary text-on-primary text-xs uppercase tracking-[0.2em] font-semibold transition-all duration-300 hover:bg-secondary shadow-lg hover:shadow-xl active:scale-[0.99] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                      >
                        {submitting ? (
                          <>
                            <Loader2
                              className="w-4 h-4 animate-spin"
                              aria-hidden="true"
                            />
                            <span>Verificando credenciales...</span>
                          </>
                        ) : (
                          <>
                            <span>Ingresar al Santuario</span>
                            <ArrowRight
                              className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1"
                              aria-hidden="true"
                            />
                          </>
                        )}
                      </button>
                    </div>

                    <p className="text-center text-xs text-on-surface-variant pt-1">
                      ¿Todavía no tienes cuenta?{' '}
                      <button
                        type="button"
                        onClick={() => changeViewMode('register')}
                        className="text-secondary font-semibold hover:text-on-surface transition-colors underline underline-offset-4 decoration-secondary-fixed cursor-pointer"
                      >
                        Registrate
                      </button>
                    </p>
                  </form>
                ) : (
                  /* Formulario 2: Consulta Rápida por Código de Reserva */
                  <form
                    key="reservation-form"
                    noValidate
                    className="space-y-6"
                    onSubmit={handleReservationLookupSubmit}
                  >
                    <div>
                      <label
                        htmlFor="reservation-code"
                        className="block text-[11px] uppercase tracking-wider text-on-surface-variant font-semibold mb-1.5"
                      >
                        Código de Confirmación (Locator)
                      </label>
                      <div className="relative group">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-outline group-focus-within:text-secondary transition-colors">
                          <Ticket className="w-4 h-4" aria-hidden="true" />
                        </div>
                        <input
                          id="reservation-code"
                          name="codigo"
                          type="text"
                          autoComplete="off"
                          placeholder="Ej. HM-0001"
                          value={reservationForm.codigo}
                          onChange={(e) => {
                            setReservationForm((prev) => ({
                              ...prev,
                              codigo: e.target.value.toUpperCase(),
                            }));
                            clearFieldError('codigo');
                          }}
                          aria-invalid={Boolean(fieldErrors.codigo)}
                          className={`${getInputClasses(
                            Boolean(fieldErrors.codigo)
                          )} uppercase`}
                        />
                      </div>
                      {fieldErrors.codigo && (
                        <p className="mt-1.5 text-xs text-error font-medium">
                          {fieldErrors.codigo}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="guest-lastname"
                        className="block text-[11px] uppercase tracking-wider text-on-surface-variant font-semibold mb-1.5"
                      >
                        Apellido Principal del Huésped
                      </label>
                      <div className="relative group">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-outline group-focus-within:text-secondary transition-colors">
                          <UserCheck className="w-4 h-4" aria-hidden="true" />
                        </div>
                        <input
                          id="guest-lastname"
                          name="apellido"
                          type="text"
                          autoComplete="off"
                          placeholder="Ej. Salinas"
                          value={reservationForm.apellido}
                          onChange={(e) => {
                            setReservationForm((prev) => ({
                              ...prev,
                              apellido: e.target.value,
                            }));
                            clearFieldError('apellido');
                          }}
                          aria-invalid={Boolean(fieldErrors.apellido)}
                          className={getInputClasses(
                            Boolean(fieldErrors.apellido)
                          )}
                        />
                      </div>
                      {fieldErrors.apellido && (
                        <p className="mt-1.5 text-xs text-error font-medium">
                          {fieldErrors.apellido}
                        </p>
                      )}
                    </div>

                    <div className="pt-2">
                      <button
                        type="submit"
                        disabled={submitting}
                        className="w-full group py-3.5 px-8 rounded-full bg-secondary text-on-secondary text-xs uppercase tracking-[0.2em] font-semibold transition-all duration-300 hover:bg-primary shadow-lg hover:shadow-xl active:scale-[0.99] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                      >
                        {submitting ? (
                          <>
                            <Loader2
                              className="w-4 h-4 animate-spin"
                              aria-hidden="true"
                            />
                            <span>Buscando reserva...</span>
                          </>
                        ) : (
                          <>
                            <span>Localizar Mi Estadía</span>
                            <Compass
                              className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1"
                              aria-hidden="true"
                            />
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                )}
              </>
            )}

            {/* Insignia Portal Seguro */}
            <div className="mt-8 flex justify-center">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-surface-container-low border border-brand-sand/60 text-[11px] text-on-surface-variant uppercase tracking-[0.14em] font-semibold">
                <ShieldCheck
                  className="w-4 h-4 text-secondary shrink-0"
                  aria-hidden="true"
                />
                <span>Portal Seguro</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Modal de Resumen Rápido de Reserva (énfasis en Piso y N° Habitación) */}
      {locatedReservation && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="located-reservation-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-brand-charcoal/65 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLocatedReservation(null);
          }}
        >
          <div className="relative w-full max-w-lg bg-surface-container-lowest rounded-2xl border border-brand-sand shadow-2xl overflow-hidden ambient-shadow">
            {/* Cabecera */}
            <div className="px-6 pt-6 pb-4 border-b border-brand-sand/50 flex items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1.5">
                  <span className="text-[11px] uppercase tracking-[0.2em] font-semibold text-secondary">
                    Reserva {locatedReservation.codigo}
                  </span>
                  {reservaEstadoMeta && (
                    <span
                      className={`text-[10px] uppercase tracking-wider font-semibold px-2.5 py-0.5 rounded-full ${reservaEstadoMeta.className}`}
                    >
                      {reservaEstadoMeta.label}
                    </span>
                  )}
                </div>
                <h2
                  id="located-reservation-title"
                  className="font-serif text-3xl text-on-surface"
                >
                  Resumen de su Estadía
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setLocatedReservation(null)}
                aria-label="Cerrar resumen de reserva"
                className="w-9 h-9 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {/* Bloque Principal Destacado: Piso y Número de Habitación */}
              <div className="bg-brand-charcoal text-white rounded-2xl p-5 border border-brand-gold/30 shadow-md">
                <p className="text-[10px] uppercase tracking-[0.22em] text-brand-gold font-semibold mb-3">
                  Ubicación Asignada en el Hotel
                </p>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-white/10 rounded-xl p-3.5 border border-white/10">
                    <span className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-stone-300 mb-1">
                      <Building2
                        className="w-3.5 h-3.5 text-brand-gold"
                        aria-hidden="true"
                      />
                      Piso
                    </span>
                    <p className="font-serif text-3xl font-semibold text-white leading-none">
                      Piso {locatedReservation.habitacionPiso}
                    </p>
                  </div>

                  <div className="bg-white/10 rounded-xl p-3.5 border border-white/10">
                    <span className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-stone-300 mb-1">
                      <DoorClosed
                        className="w-3.5 h-3.5 text-brand-gold"
                        aria-hidden="true"
                      />
                      Habitación N°
                    </span>
                    <p className="font-serif text-3xl font-semibold text-brand-gold leading-none">
                      {locatedReservation.habitacionNumero}
                    </p>
                  </div>
                </div>

                <div className="mt-3.5 pt-3 border-t border-white/10 flex items-center gap-2 text-xs text-stone-200">
                  <BedDouble
                    className="w-4 h-4 text-brand-gold shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    <strong>{locatedReservation.habitacionTipo}</strong>
                    {locatedReservation.habitacionNombre
                      ? ` · ${locatedReservation.habitacionNombre}`
                      : ''}
                  </span>
                </div>
              </div>

              {/* Compilación de datos de la reserva */}
              <div className="bg-surface-container-low/70 rounded-xl p-4 border border-brand-sand/50 space-y-3 text-xs sm:text-sm">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-on-surface-variant">Titular</span>
                  <span className="font-semibold text-on-surface text-right">
                    {locatedReservation.huespedNombre}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span className="text-on-surface-variant flex items-center gap-1.5">
                    <CalendarDays
                      className="w-3.5 h-3.5 text-secondary"
                      aria-hidden="true"
                    />
                    Fechas de estadía
                  </span>
                  <span className="font-semibold text-on-surface text-right">
                    {formatReadableDate(locatedReservation.fechaIngreso)} →{' '}
                    {formatReadableDate(locatedReservation.fechaEgreso)} (
                    {locatedReservation.noches}{' '}
                    {locatedReservation.noches === 1 ? 'noche' : 'noches'})
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span className="text-on-surface-variant flex items-center gap-1.5">
                    <Users
                      className="w-3.5 h-3.5 text-secondary"
                      aria-hidden="true"
                    />
                    Huéspedes
                  </span>
                  <span className="font-semibold text-on-surface">
                    {locatedReservation.cantHuespedes}{' '}
                    {locatedReservation.cantHuespedes === 1
                      ? 'persona'
                      : 'personas'}
                  </span>
                </div>

                <div className="pt-2.5 border-t border-brand-sand/50 flex items-center justify-between gap-3">
                  <span className="text-on-surface-variant">
                    Total de estadía (ARS)
                  </span>
                  <span className="font-semibold text-on-surface">
                    {formatARS(locatedReservation.total)}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span className="text-on-surface-variant">Total abonado</span>
                  <span className="font-semibold text-secondary">
                    {formatARS(locatedReservation.totalAbonado)}
                  </span>
                </div>
              </div>

              {/* Acciones del modal */}
              <div className="flex flex-col sm:flex-row gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setLocatedReservation(null)}
                  className="flex-1 py-3 px-5 rounded-full border border-brand-sand text-xs uppercase tracking-[0.16em] font-semibold text-on-surface hover:bg-surface-container-low transition-colors cursor-pointer"
                >
                  Cerrar
                </button>
                <button
                  type="button"
                  onClick={() => changeViewMode('login')}
                  className="flex-1 py-3 px-5 rounded-full bg-primary text-on-primary hover:bg-secondary text-xs uppercase tracking-[0.16em] font-semibold transition-colors cursor-pointer flex items-center justify-center gap-2"
                >
                  <span>Ingresar a mi cuenta</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Login;
