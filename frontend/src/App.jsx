import { BrowserRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import ImportPDF from './pages/ImportPDF';
import NewSchedule from './pages/NewSchedule';
import HistoryPage from './pages/HistoryPage';
import CalendarPage from './pages/CalendarPage';
import { Calendar as CalendarIcon, History as HistoryIcon, Home, Upload, PlusSquare } from 'lucide-react';

function NavLink({ to, children, icon: Icon }) {
  const location = useLocation();
  const isActive = location.pathname === to;
  return (
    <Link 
      to={to} 
      className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors ${
        isActive ? 'bg-indigo-50 text-indigo-700 font-medium' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
      }`}
    >
      <Icon size={18} className={isActive ? 'text-indigo-600' : 'text-slate-400'} />
      {children}
    </Link>
  );
}

function App() {
  return (
    <Router>
      <div className="flex h-screen bg-slate-50 font-sans text-slate-900 selection:bg-indigo-100 selection:text-indigo-900">
        {/* Sidebar */}
        <div className="w-64 bg-white border-r border-slate-200 flex flex-col shadow-sm z-10">
          <div className="p-6 flex items-center gap-2">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-bold">
              G
            </div>
            <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-violet-600">
              GIOTI Scheduler
            </h1>
          </div>
          <nav className="flex-1 px-4 space-y-1.5 mt-2">
            <NavLink to="/" icon={Home}>Dashboard</NavLink>
            <NavLink to="/importar" icon={Upload}>Importar PDF</NavLink>
            <NavLink to="/programar" icon={PlusSquare}>Nueva Programación</NavLink>
            <NavLink to="/calendario" icon={CalendarIcon}>Calendario</NavLink>
            <NavLink to="/historial" icon={HistoryIcon}>Historial y Correos</NavLink>
          </nav>
        </div>

        {/* Main Content */}
        <div className="flex-1 overflow-auto">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/importar" element={<ImportPDF />} />
            <Route path="/programar" element={<NewSchedule />} />
            <Route path="/calendario" element={<CalendarPage />} />
            <Route path="/historial" element={<HistoryPage />} />
          </Routes>
        </div>
      </div>
    </Router>
  );
}

export default App;
