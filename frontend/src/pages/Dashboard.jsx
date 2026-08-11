import React, { useEffect, useState } from 'react';

export default function Dashboard() {
  const [stats, setStats] = useState({
    personas_activas: 0,
    entregas_programadas: 0,
    ultima_semana: "Cargando..."
  });

  useEffect(() => {
    fetch('http://localhost:8001/dashboard-stats/')
      .then(res => res.json())
      .then(data => setStats(data))
      .catch(err => console.error(err));
  }, []);

  return (
    <div className="p-8 max-w-5xl mx-auto space-y-8 animate-in fade-in duration-500">
      <header>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Dashboard</h1>
        <p className="text-slate-500 mt-1">Resumen de la semana y entregas programadas.</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
          <div className="text-sm font-medium text-slate-500 mb-1">Último PDF cargado</div>
          <div className="text-2xl font-semibold text-slate-900 truncate" title={stats.ultima_semana}>
            {stats.ultima_semana === "Ninguno" ? "Ninguno" : stats.ultima_semana.replace('.pdf', '')}
          </div>
          <div className="text-xs text-slate-400 mt-2">Archivo procesado</div>
        </div>
        
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
          <div className="text-sm font-medium text-slate-500 mb-1">Personal Activo</div>
          <div className="text-2xl font-semibold text-slate-900">{stats.personas_activas} <span className="text-sm font-normal text-slate-500">Personas</span></div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
          <div className="text-sm font-medium text-slate-500 mb-1">Entregas Programadas</div>
          <div className="text-2xl font-semibold text-indigo-600">{stats.entregas_programadas} <span className="text-sm font-normal text-slate-500 text-indigo-400/80">Totales</span></div>
        </div>
      </div>
    </div>
  );
}
