import React, { useState } from 'react';
import { Calendar as CalendarIcon, Users, Clock, AlertTriangle, Check, Loader2 } from 'lucide-react';

export default function NewSchedule() {
  const [formData, setFormData] = useState({
    fecha: '',
    hora: '',
    cantidad: 2,
    servicio: 'Entrega GIOTI'
  });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [results, setResults] = useState(null);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);

  const handleSuggest = async () => {
    if (!formData.fecha || !formData.hora) return;
    setLoading(true);
    setSaveSuccess(false);
    
    try {
      const response = await fetch('http://localhost:8001/recomendaciones/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          semana_id: 1, // Se ignora en backend, toma el último
          fecha: formData.fecha,
          hora: formData.hora,
          cantidad: formData.cantidad
        })
      });
      if(response.ok) {
        const data = await response.json();
        setResults(data);
        // Preseleccionar los que vienen marcados como recomendados
        const preselected = data.disponibles.filter(d => d.recomendado).map(d => d.empleado_id);
        setSelectedIds(preselected);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleSelect = (id) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter(x => x !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  const handleSave = async () => {
    if (!results || selectedIds.length === 0) return;
    setSaving(true);
    
    try {
      const participantes = selectedIds.map(id => ({
        empleado_id: id,
        estado: 'Confirmado'
      }));

      const response = await fetch('http://localhost:8001/entregas/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fecha: formData.fecha,
          hora: formData.hora,
          servicio: formData.servicio,
          participantes: participantes
        })
      });
      
      if(response.ok) {
        setSaveSuccess(true);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-8 max-w-5xl mx-auto space-y-8 animate-in fade-in duration-500">
      <header>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Nueva Programación</h1>
        <p className="text-slate-500 mt-1">Define los detalles y asigna a las personas disponibles.</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Formulario */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm lg:col-span-1 h-fit">
          <h2 className="text-lg font-semibold text-slate-900 mb-5 flex items-center gap-2">
            <CalendarIcon size={18} className="text-indigo-600" /> Detalles
          </h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Fecha de la Entrega</label>
              <input type="date" className="w-full border-slate-300 rounded-lg shadow-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm py-2 px-3 border outline-none" 
                value={formData.fecha} onChange={e => setFormData({...formData, fecha: e.target.value})} />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Hora Exacta</label>
              <input type="time" className="w-full border-slate-300 rounded-lg shadow-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm py-2 px-3 border outline-none" 
                value={formData.hora} onChange={e => setFormData({...formData, hora: e.target.value})} />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Personal Requerido</label>
              <input type="number" min="1" className="w-full border-slate-300 rounded-lg shadow-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm py-2 px-3 border outline-none" 
                value={formData.cantidad} onChange={e => setFormData({...formData, cantidad: parseInt(e.target.value)})} />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Servicio / Descripción</label>
              <input type="text" className="w-full border-slate-300 rounded-lg shadow-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm py-2 px-3 border outline-none" 
                value={formData.servicio} onChange={e => setFormData({...formData, servicio: e.target.value})} />
            </div>
            
            <button 
              onClick={handleSuggest}
              disabled={loading || !formData.fecha || !formData.hora}
              className="w-full mt-6 flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-3 px-4 rounded-xl transition-colors disabled:opacity-50 shadow-sm"
            >
              {loading ? <Loader2 size={18} className="animate-spin" /> : "Sugerir Personal"}
            </button>
          </div>
        </div>

        {/* Resultados del Motor */}
        <div className="lg:col-span-2 space-y-6">
          {!results ? (
            <div className="h-full min-h-[400px] border-2 border-dashed border-slate-200 rounded-2xl flex flex-col items-center justify-center text-slate-400 bg-slate-50/50">
              <Users size={48} className="mb-4 text-slate-300" />
              <p className="text-sm font-medium">Llena los datos a la izquierda y presiona "Sugerir"</p>
              <p className="text-xs mt-1">El motor evaluará disponibilidades en tiempo real.</p>
            </div>
          ) : (
            <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
              {/* Disponibles */}
              <div className="bg-white rounded-2xl border border-indigo-200 shadow-sm overflow-hidden">
                <div className="bg-indigo-50/70 px-6 py-4 border-b border-indigo-100 flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold text-indigo-900 flex items-center gap-2">
                      <Check size={18} className="text-indigo-600" /> Personal Disponible en este Horario
                    </h3>
                    <p className="text-xs text-indigo-700 mt-0.5 opacity-80">El sistema ha preseleccionado los mejores basados en carga de trabajo. Selecciona los que necesites.</p>
                  </div>
                  <span className="bg-indigo-600 text-white text-xs font-bold px-3 py-1 rounded-full shadow-sm">
                    {selectedIds.length} seleccionados
                  </span>
                </div>
                <div className="divide-y divide-slate-100">
                  {results.disponibles?.length > 0 ? results.disponibles.map((disp, i) => (
                    <div 
                      key={disp.empleado_id} 
                      className={`p-4 px-6 flex items-center justify-between transition-colors cursor-pointer ${selectedIds.includes(disp.empleado_id) ? 'bg-indigo-50/30' : 'hover:bg-slate-50'}`}
                      onClick={() => handleToggleSelect(disp.empleado_id)}
                    >
                      <div className="flex items-center gap-4">
                        <div className={`w-5 h-5 rounded flex items-center justify-center border transition-colors ${selectedIds.includes(disp.empleado_id) ? 'bg-indigo-600 border-indigo-600 text-white' : 'border-slate-300'}`}>
                          {selectedIds.includes(disp.empleado_id) && <Check size={14} strokeWidth={3} />}
                        </div>
                        <div className="w-10 h-10 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-sm shrink-0">
                          {disp.empleado.substring(0,2).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-medium text-slate-900">{disp.empleado}</p>
                          <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                            <Clock size={12} /> Turno actual: {disp.turno}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold text-slate-700">{disp.entregas_previas} GIOTI</p>
                        <p className="text-[10px] text-slate-400 uppercase tracking-wider">Previas</p>
                      </div>
                    </div>
                  )) : (
                    <div className="p-8 text-center text-slate-500 text-sm">Nadie tiene turno en este horario. Revisa tu programación.</div>
                  )}
                </div>
                
                {/* Botón de Guardar movido abajo de la tabla */}
                {results.disponibles?.length > 0 && (
                   <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-between items-center">
                     <span className="text-sm text-slate-500">
                        {selectedIds.length === 0 ? "Selecciona al menos una persona" : `Has seleccionado ${selectedIds.length} personas`}
                     </span>
                     <div className="flex items-center gap-3">
                       {saveSuccess && (
                         <div className="flex items-center text-sm font-medium text-emerald-600 bg-emerald-50 px-3 py-2 rounded-lg border border-emerald-200">
                           ¡Guardado en el Historial!
                         </div>
                       )}
                       <button 
                         onClick={handleSave}
                         disabled={saving || saveSuccess || selectedIds.length === 0}
                         className="bg-slate-900 hover:bg-slate-800 text-white font-medium py-2.5 px-6 rounded-lg text-sm transition-colors shadow-sm flex items-center gap-2 disabled:opacity-50"
                       >
                         {saving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
                         {saveSuccess ? 'Guardado' : 'Confirmar y Guardar'}
                       </button>
                     </div>
                   </div>
                )}
              </div>

              {/* No Disponibles */}
              {results.no_disponibles?.length > 0 && (
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="px-6 py-4 border-b border-slate-100">
                    <h3 className="font-semibold text-slate-700 flex items-center gap-2">
                      <AlertTriangle size={18} className="text-amber-500" /> Descartados por Horario
                    </h3>
                  </div>
                  <div className="p-5 bg-slate-50">
                    <div className="flex flex-wrap gap-2.5">
                      {results.no_disponibles.map((nd, i) => (
                        <div key={i} className="bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm flex items-center gap-2 shadow-sm">
                          <span className="font-medium text-slate-700">{nd.empleado}</span>
                          <span className="text-[11px] font-medium bg-rose-50 text-rose-600 px-2 py-0.5 rounded-full border border-rose-100">{nd.razon}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
