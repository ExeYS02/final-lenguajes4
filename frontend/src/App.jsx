import { Navigate, Route, Routes } from 'react-router-dom';
import MainLayout from './layouts/MainLayout';
import OperatorLayout from './layouts/OperatorLayout';
import UserLayout from './layouts/UserLayout';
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

function App() {
  return (
    <Routes>
      {/* Rutas públicas */}
      <Route element={<MainLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
      </Route>

      {/* Rutas del Portal de Huéspedes (Usuario) */}
      <Route path="/usuario" element={<UserLayout />}>
        <Route index element={<Navigate to="informacion" replace />} />
        <Route path="informacion" element={<InformacionUsuario />} />
        <Route path="habitaciones" element={<TiposHabitacionesServicios />} />
        <Route path="reservar" element={<ReservaHabitacion />} />
        <Route path="consulta" element={<ConsultaEmail />} />
      </Route>

      {/* Rutas del Portal de Operadores */}
      <Route path="/operador" element={<OperatorLayout />}>
        <Route index element={<Navigate to="habitaciones" replace />} />
        <Route path="habitaciones" element={<MapaHabitaciones />} />
        <Route path="reservas" element={<GestionReservas />} />
        <Route path="control-habitaciones" element={<ControlHabitaciones />} />
        <Route path="consultas" element={<ResponderMail />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
