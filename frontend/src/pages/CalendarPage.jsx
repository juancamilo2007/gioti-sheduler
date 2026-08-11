import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, Clock, Users, X, CheckCircle, Info } from 'lucide-react';

export default function CalendarPage() {
  const [entregas, setEntregas] = useState([]);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [loading, setLoading] = useState(true);
  const [selectedDay, setSelectedDay] = useState(null);

  useEffect(() => { fetchHistory(); }, []);

  const fetchHistory = async () => {
    try {
      const res = await fetch('http://localhost:8001/entregas/');
      setEntregas(await res.json());
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const nextMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  const prevMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  const goToday = () => setCurrentDate(new Date());

  const todayStr = new Date().toISOString().split('T')[0];
  const monthNames = ["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"];
  const weekDays = ['Lun','Mar','Mié','Jue','Vie','Sáb','Dom'];

  const buildDays = () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const startOffset = new Date(year, month, 1).getDay() === 0 ? 6 : new Date(year, month, 1).getDay() - 1;

    const cells = [];
    for (let i = 0; i < startOffset; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${year}-${String(month + 1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
      cells.push({
        dayNumber: d,
        dateStr,
        entregas: entregas.filter(e => e.fecha === dateStr).sort((a, b) => a.hora.localeCompare(b.hora))
      });
    }
    while (cells.length % 7 !== 0) cells.push(null);

    return cells;
  };

  const days = buildDays();

  // Contar entregas del mes actual
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const monthPrefix = `${year}-${String(month + 1).padStart(2,'0')}`;
  const entregasDelMes = entregas.filter(e => e.fecha?.startsWith(monthPrefix)).length;

  const statusDot = (estado) => {
    if (estado === 'Realizada') return 'bg-emerald-500';
    if (estado === 'Cancelada') return 'bg-rose-400';
    return 'bg-amber-400';
  };

  const statusChip = (estado) => {
    if (estado === 'Realizada') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    if (estado === 'Cancelada') return 'bg-rose-50 text-rose-700 border-rose-200';
    return 'bg-amber-50 text-amber-700 border-amber-200';
  };

  return (
    <div className="p-6 h-full flex flex-col">
      {/* Header compacto */}
      <div className="flex items-center justify-between mb-5 shrink-0">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl shadow-sm">
            <button onClick={prevMonth} className="p-2.5 hover:bg-slate-50 rounded-l-xl transition-colors text-slate-500 hover:text-slate-800">
              <ChevronLeft size={18}/>
            </button>
            <h2 className="text-lg font-bold text-slate-800 w-48 text-center select-none">
              {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
            </h2>
            <button onClick={nextMonth} className="p-2.5 hover:bg-slate-50 rounded-r-xl transition-colors text-slate-500 hover:text-slate-800">
              <ChevronRight size={18}/>
            </button>
          </div>
          <button onClick={goToday} className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100 px-3 py-2 rounded-lg transition-colors border border-indigo-100">
            Hoy
          </button>
          <span className="text-sm text-slate-400 font-medium">{entregasDelMes} entregas este mes</span>
        </div>

        <div className="flex items-center gap-4 text-[11px] font-semibold text-slate-400">
          <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-amber-400 inline-block"/>Pendiente</span>
          <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-500 inline-block"/>Realizada</span>
          <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-rose-400 inline-block"/>Cancelada</span>
        </div>
      </div>

      {/* Calendario estilo bloque */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex-1 flex flex-col min-h-[500px]">
        
        {/* Cabecera días de la semana */}
        <div 
          className="shrink-0 border-b border-slate-200 bg-slate-50"
          style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))' }}
        >
          {weekDays.map((d, i) => (
            <div key={d} className={`text-center py-3 text-[11px] font-bold uppercase tracking-widest ${i < 6 ? 'border-r border-slate-200' : ''} ${i >= 5 ? 'text-slate-400' : 'text-slate-500'}`}>
              {d}
            </div>
          ))}
        </div>

        {/* Cuadrícula plana del calendario */}
        <div 
          className="flex-1 bg-slate-200 gap-px"
          style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
            gridAutoRows: '1fr'
          }}
        >
          {days.map((day, dIdx) => {
            if (!day) {
              return <div key={dIdx} className="bg-slate-50 w-full h-full" />;
            }

            const has = day.entregas.length > 0;
            const isToday = day.dateStr === todayStr;

            return (
              <div
                key={dIdx}
                onClick={() => has && setSelectedDay(day)}
                className={`relative flex flex-col p-2 overflow-hidden transition-all duration-150 w-full h-full bg-white
                  ${has ? 'cursor-pointer hover:bg-slate-50' : 'cursor-default'}
                `}
              >
                {/* Número */}
                <div className="flex items-center justify-between mb-1.5">
                  <span className={`text-sm font-semibold w-7 h-7 flex items-center justify-center rounded-full leading-none
                    ${isToday ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600'}
                  `}>
                    {day.dayNumber}
                  </span>
                </div>

                {/* Chips */}
                <div className="flex flex-col gap-1 overflow-hidden flex-1">
                  {day.entregas.slice(0, 4).map((e, i) => (
                    <div key={i} className={`flex items-center gap-1.5 px-2 py-1 rounded text-xs font-semibold truncate
                      ${e.estado === 'Realizada' ? 'bg-emerald-50 text-emerald-700 border-l-2 border-emerald-500' :
                        e.estado === 'Cancelada' ? 'bg-rose-50 text-rose-600 line-through border-l-2 border-rose-400' :
                        'bg-indigo-50 text-indigo-700 border-l-2 border-indigo-500'}
                    `}>
                      <span className="truncate">{e.hora} {e.servicio.split('-')[0]}</span>
                    </div>
                  ))}
                  {day.entregas.length > 4 && (
                    <span className="text-[10px] text-slate-500 font-bold pl-1 mt-0.5">+{day.entregas.length - 4} más...</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Modal lateral / overlay */}
      {selectedDay && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-md p-4 sm:p-6"
          onClick={e => { if (e.target === e.currentTarget) setSelectedDay(null); }}
        >
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-300 ring-1 ring-slate-900/5">
            
            {/* Header Ultra-Moderno */}
            <div className="px-8 pt-8 pb-6 shrink-0 flex items-start justify-between bg-white z-10 border-b border-slate-100">
              <div>
                <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight flex items-center gap-3.5">
                  <div className="flex items-center justify-center w-12 h-12 bg-indigo-50 text-indigo-600 rounded-2xl shadow-sm border border-indigo-100">
                    <CalendarIcon size={24} strokeWidth={2.5} />
                  </div>
                  {selectedDay.dayNumber} de {monthNames[currentDate.getMonth()]}
                </h2>
                <p className="text-slate-500 text-sm mt-4 font-medium flex items-center gap-2">
                  <span className="flex h-6 px-2.5 items-center justify-center rounded-full bg-indigo-50 border border-indigo-100 text-xs font-bold text-indigo-700">
                    {selectedDay.entregas.length}
                  </span>
                  {selectedDay.entregas.length === 1 ? 'Entrega programada' : 'Entregas programadas'} para este día
                </p>
              </div>
              <button 
                onClick={() => setSelectedDay(null)} 
                className="w-10 h-10 flex items-center justify-center bg-slate-50 hover:bg-slate-100 text-slate-400 hover:text-slate-700 rounded-full transition-all"
              >
                <X size={20} strokeWidth={2.5}/>
              </button>
            </div>

            {/* Contenido scrolleable - Minimalist Cards */}
            <div className="overflow-y-auto flex-1 p-8 space-y-6 bg-slate-50/50">
              {selectedDay.entregas.map(entrega => (
                <div key={entrega.id} className="bg-white rounded-3xl border border-slate-100 p-7 shadow-lg hover:shadow-xl transition-all relative overflow-hidden group">
                  
                  {/* Glowing Status Indicator (Premium Effect) */}
                  <div className={`absolute top-0 right-0 w-32 h-32 rounded-full blur-2xl opacity-20 -mr-10 -mt-10 pointer-events-none transition-opacity group-hover:opacity-30
                    ${entrega.estado === 'Realizada' ? 'bg-emerald-500' :
                      entrega.estado === 'Cancelada' ? 'bg-rose-500' :
                      'bg-amber-500'}
                  `}></div>

                  {/* Badges de la tarjeta */}
                  <div className="flex items-center gap-3 mb-5 relative z-10">
                    <span className="bg-slate-50 text-slate-700 border border-slate-200 px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-2 shadow-sm">
                      <Clock size={14} className="text-slate-400"/> {entrega.hora}
                    </span>
                    <span className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-2 shadow-sm
                      ${entrega.estado === 'Realizada' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                        entrega.estado === 'Cancelada' ? 'bg-rose-50 text-rose-700 border-rose-200' :
                        'bg-amber-50 text-amber-700 border-amber-200'}
                    `}>
                      <div className={`w-2 h-2 rounded-full shadow-sm ${statusDot(entrega.estado)}`}></div>
                      {entrega.estado || 'Pendiente'}
                    </span>
                  </div>

                  {/* Título */}
                  <h3 className="text-lg font-bold text-slate-900 mb-6 leading-snug relative z-10 tracking-tight pr-4">
                    {entrega.servicio}
                  </h3>

                  {/* Sección de Equipo */}
                  <div className="relative z-10">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3 pl-1">Equipo asignado</p>
                    <div className="space-y-3">
                      {entrega.participantes?.map(p => (
                        <div key={p.id} className="flex items-center gap-4 bg-slate-50/80 hover:bg-slate-50 p-3.5 rounded-2xl transition-colors border border-slate-100">
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 shadow-sm border
                            ${p.estado === 'Asistió' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' :
                              p.estado === 'No Asistió' ? 'bg-rose-50 text-rose-500 border-rose-100' :
                              'bg-white border-slate-200 text-slate-400'}
                          `}>
                            <Users size={16}/>
                          </div>
                          <span className={`text-sm font-semibold flex-1 ${p.estado === 'No Asistió' ? 'text-slate-400 line-through' : 'text-slate-700'}`}>
                            {p.empleado.nombre}
                          </span>
                          
                          {/* Botones de estado (solo visuales en el modal de calendario) */}
                          {p.estado === 'Asistió' && (
                            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-100 text-emerald-700 rounded-full text-xs font-bold border border-emerald-200 shadow-sm">
                              <CheckCircle size={14}/> Asistió
                            </div>
                          )}
                          {p.estado === 'No Asistió' && (
                            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-100 text-rose-600 rounded-full text-xs font-bold border border-rose-200 shadow-sm">
                              <X size={14}/> Faltó
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
