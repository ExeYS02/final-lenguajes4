import { Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import MainLayout from './layouts/MainLayout';
import OperatorLayout from './layouts/OperatorLayout';
import UserLayout from './layouts/UserLayout';
import AdminLayout from './layouts/AdminLayout';
import Home from './pages/Home';
import Login from './pages/Login';
import MapaHabitaciones from './pages/operador/MapaHabitaciones';
import GestionReservas from './pages/operador/GestionReservas';
import ControlHabitaciones from './pages/operador/ControlHabitaciones';
import ResponderMail from './pages/operador/ResponderMail';
import InformacionUsuario from './pages/usuario/InformacionUsuario';
import TiposHabitacionesServicios from './pages/usuario/TiposHabitacionesServicios';
import ReservaHabitacion from './pages/usuario/ReservaHabitacion';
import ConsultaEmail from './pages/usuario/ConsultaEmail';
import DashboardAdmin from './pages/admin/DashboardAdmin';
import GestionHabitacionesAdmin from './pages/admin/GestionHabitacionesAdmin';
import GestionOperadoresAdmin from './pages/admin/GestionOperadoresAdmin';

function App() {
  return (
    <Routes>
      {/* Rutas públicas */}
      <Route element={<MainLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
      </Route>

      {/* Rutas protegidas del Portal de Huéspedes (Usuario) */}
      <Route element={<ProtectedRoute allowedRoles={['usuario']} />}>
        <Route path="/usuario" element={<UserLayout />}>
          <Route index element={<Navigate to="informacion" replace />} />
          <Route path="informacion" element={<InformacionUsuario />} />
          <Route
            path="habitaciones"
            element={<TiposHabitacionesServicios />}
          />
          <Route path="reservar" element={<ReservaHabitacion />} />
          <Route path="consulta" element={<ConsultaEmail />} />
        </Route>
      </Route>

      {/* Rutas protegidas del Portal de Operadores */}
      <Route element={<ProtectedRoute allowedRoles={['operador']} />}>
        <Route path="/operador" element={<OperatorLayout />}>
          <Route index element={<Navigate to="habitaciones" replace />} />
          <Route path="habitaciones" element={<MapaHabitaciones />} />
          <Route path="reservas" element={<GestionReservas />} />
          <Route
            path="control-habitaciones"
            element={<ControlHabitaciones />}
          />
          <Route path="consultas" element={<ResponderMail />} />
        </Route>
      </Route>

      {/* Rutas protegidas del Portal de Administrador */}
      <Route element={<ProtectedRoute allowedRoles={['administrador']} />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<DashboardAdmin />} />
          <Route path="habitaciones" element={<GestionHabitacionesAdmin />} />
          <Route path="operadores" element={<GestionOperadoresAdmin />} />

          {/* Pantallas de Usuario dentro del Portal de Administrador */}
          <Route path="usuario">
            <Route index element={<Navigate to="informacion" replace />} />
            <Route path="informacion" element={<InformacionUsuario />} />
            <Route
              path="habitaciones"
              element={<TiposHabitacionesServicios />}
            />
            <Route path="reservar" element={<ReservaHabitacion />} />
            <Route path="consulta" element={<ConsultaEmail />} />
          </Route>

          {/* Pantallas de Operador dentro del Portal de Administrador */}
          <Route path="operador">
            <Route index element={<Navigate to="habitaciones" replace />} />
            <Route path="habitaciones" element={<MapaHabitaciones />} />
            <Route path="reservas" element={<GestionReservas />} />
            <Route
              path="control-habitaciones"
              element={<ControlHabitaciones />}
            />
            <Route path="consultas" element={<ResponderMail />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
