import React, { useState, useEffect } from 'react';
import { Calendar, Clock, CheckCircle, FileText, Search, Edit, Trash2, X, Users, Loader2 } from 'lucide-react';

export default function HistoryPage() {
  const [entregas, setEntregas] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Modal de Correo
  const [emailModalOpen, setEmailModalOpen] = useState(false);
  const [emailText, setEmailText] = useState("");
  const [copied, setCopied] = useState(false);
  
  // Modal de Edición
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingEntrega, setEditingEntrega] = useState(null);
  const [editLoading, setEditLoading] = useState(false);
  const [editSaving, setEditSaving] = useState(false);
  const [editResults, setEditResults] = useState(null);
  const [editSelectedIds, setEditSelectedIds] = useState([]);

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    try {
      const res = await fetch('http://localhost:8001/entregas/');
      const data = await res.json();
      setEntregas(data);
    } catch (error) {
      console.error("Error fetching history:", error);
    } finally {
      setLoading(false);
    }
  };

  const deleteEntrega = async (id) => {
    if(!window.confirm("¿Seguro que deseas cancelar esta entrega?")) return;
    try {
      const res = await fetch(`http://localhost:8001/entregas/${id}`, { method: 'DELETE' });
      if(res.ok) fetchHistory();
    } catch (e) {
      console.error(e);
    }
  };

  const updateEntregaEstado = async (id, newEstado) => {
    try {
      const res = await fetch(`http://localhost:8001/entregas/${id}/estado`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ estado: newEstado })
      });
      if(res.ok) fetchHistory();
    } catch (e) { console.error(e); }
  };

  const updateParticipanteEstado = async (id, newEstado) => {
    try {
      const res = await fetch(`http://localhost:8001/participantes/${id}/estado`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ estado: newEstado })
      });
      if(res.ok) fetchHistory();
    } catch (e) { console.error(e); }
  };

  const generateEmail = (fecha, entregasList) => {
    let text = `Buen día.\n\nDe acuerdo con la programación definida para las entregas de servicio GIOTI, les informo que han sido programados para acompañar las sesiones del próximo ${fecha}, de acuerdo con el siguiente horario:\n\n`;
    
    // Ordenar cronológicamente (funciona perfecto con formato 24h ej. "11:00" vs "14:30")
    const entregasOrdenadas = [...entregasList].sort((a, b) => a.hora.localeCompare(b.hora));
    
    entregasOrdenadas.forEach((e, idx) => {
      text += `Entrega ${idx + 1} (${e.servicio})\n`;
      text += `Hora: ${e.hora}\n`;
      const nombres = e.participantes.map(p => p.empleado.nombre).join(', ');
      text += `Personal asignado: ${nombres}\n\n`;
    });
    
    text += `Les agradezco conectarse con puntualidad a la hora indicada. En caso de presentarse alguna novedad que les impida asistir, por favor informarla con la mayor anticipación posible para realizar los ajustes necesarios.\n\nMuchas gracias.`;
    
    setEmailText(text);
    setCopied(false);
    setEmailModalOpen(true);
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(emailText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const openEditModal = (entrega) => {
    setEditingEntrega({...entrega});
    setEditSelectedIds(entrega.participantes.map(p => p.empleado_id));
    setEditResults(null);
    setEditModalOpen(true);
  };

  const checkEditAvailability = async () => {
    setEditLoading(true);
    try {
      const response = await fetch('http://localhost:8001/recomendaciones/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          semana_id: 1, 
          fecha: editingEntrega.fecha,
          hora: editingEntrega.hora,
          cantidad: 2
        })
      });
      if(response.ok) {
        const data = await response.json();
        setEditResults(data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setEditLoading(false);
    }
  };

  const saveEdit = async () => {
    if (editSelectedIds.length === 0) return;
    setEditSaving(true);
    try {
      const participantes = editSelectedIds.map(id => ({
        empleado_id: id,
        estado: 'Confirmado'
      }));

      const res = await fetch(`http://localhost:8001/entregas/${editingEntrega.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fecha: editingEntrega.fecha,
          hora: editingEntrega.hora,
          servicio: editingEntrega.servicio,
          participantes: participantes
        })
      });
      
      if(res.ok) {
        setEditModalOpen(false);
        fetchHistory();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setEditSaving(false);
    }
  };

  const handleToggleSelect = (id) => {
    if (editSelectedIds.includes(id)) {
      setEditSelectedIds(editSelectedIds.filter(x => x !== id));
    } else {
      setEditSelectedIds([...editSelectedIds, id]);
    }
  };

  // Agrupar entregas por fecha
  const groupedEntregas = entregas.reduce((acc, curr) => {
    if(!acc[curr.fecha]) acc[curr.fecha] = [];
    acc[curr.fecha].push(curr);
    return acc;
  }, {});

  return (
    <div className="p-8 max-w-5xl mx-auto space-y-8 animate-in fade-in duration-500">
      <header className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Historial y Correos</h1>
          <p className="text-slate-500 mt-1">Agrupado por días para fácil generación de notificaciones.</p>
        </div>
      </header>

      {loading ? (
        <div className="h-64 flex items-center justify-center text-slate-400">
          Cargando historial...
        </div>
      ) : Object.keys(groupedEntregas).length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-500 shadow-sm flex flex-col items-center">
          <Calendar size={48} className="text-slate-300 mb-4" />
          <h3 className="text-lg font-medium text-slate-900 mb-1">Aún no hay entregas</h3>
          <p className="text-sm">Ve a Nueva Programación para guardar tu primera entrega.</p>
        </div>
      ) : (
        <div className="space-y-8">
          {Object.entries(groupedEntregas).map(([fecha, entregasList]) => (
            <div key={fecha} className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden animate-in slide-in-from-bottom-4">
              
              {/* Cabecera de la Cajita del Día */}
              <div className="bg-indigo-50/50 border-b border-slate-200 px-6 py-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="bg-white p-2 rounded-lg border border-indigo-100 shadow-sm text-indigo-600">
                    <Calendar size={20} />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-slate-800">{fecha}</h2>
                    <p className="text-xs text-slate-500">{entregasList.length} entregas programadas</p>
                  </div>
                </div>
                <button 
                  onClick={() => generateEmail(fecha, entregasList)}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors shadow-sm"
                >
                  <FileText size={16} /> Generar Correo de este Día
                </button>
              </div>

              {/* Lista de entregas del día */}
              <div className="divide-y divide-slate-100">
                {[...entregasList].sort((a, b) => a.hora.localeCompare(b.hora)).map((entrega) => (
                  <div key={entrega.id} className="p-6 flex items-center justify-between hover:bg-slate-50/50 transition-colors">
                    <div className="flex gap-6">
                      <div className="flex flex-col items-center justify-center bg-slate-100 text-slate-700 font-bold text-lg rounded-xl w-16 h-16 shrink-0">
                        <Clock size={16} className="text-slate-400 mb-0.5" />
                        <span>{entrega.hora}</span>
                      </div>
                      
                      <div className="space-y-2">
                        <div className="flex items-center gap-3">
                          <p className="font-semibold text-slate-900 text-lg">{entrega.servicio}</p>
                          
                          <div className="relative group">
                            <select
                              value={entrega.estado || 'Pendiente'}
                              onChange={(e) => updateEntregaEstado(entrega.id, e.target.value)}
                              className={`appearance-none text-xs flex items-center gap-1 font-bold w-fit pl-3 pr-8 py-1.5 rounded-full border outline-none cursor-pointer transition-all duration-300 shadow-sm focus:ring-4 ${
                                entrega.estado === 'Realizada' ? 'bg-emerald-100/50 text-emerald-700 border-emerald-200 hover:border-emerald-400 hover:bg-emerald-100 focus:ring-emerald-500/20' :
                                entrega.estado === 'Cancelada' ? 'bg-rose-100/50 text-rose-700 border-rose-200 hover:border-rose-400 hover:bg-rose-100 focus:ring-rose-500/20' :
                                'bg-amber-100/50 text-amber-700 border-amber-200 hover:border-amber-400 hover:bg-amber-100 focus:ring-amber-500/20'
                              }`}
                            >
                              <option value="Pendiente">⏳ Pendiente</option>
                              <option value="Realizada">✅ Realizada</option>
                              <option value="Cancelada">❌ Cancelada</option>
                            </select>
                            <div className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none transition-transform group-hover:translate-y-[-40%]">
                              <svg width="10" height="6" viewBox="0 0 10 6" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <path d="M1 1L5 5L9 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                              </svg>
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-col gap-2 mt-3 pl-2 border-l-2 border-slate-100">
                          {entrega.participantes?.map(p => (
                            <div key={p.id} className="flex items-center justify-between bg-slate-50/50 hover:bg-slate-100/50 px-3 py-2 rounded-lg transition-colors border border-transparent hover:border-slate-200">
                              <div className="flex items-center gap-2.5">
                                <div className={`w-6 h-6 rounded-full flex items-center justify-center shadow-sm ${p.estado === 'Asistió' ? 'bg-emerald-100 text-emerald-600' : p.estado === 'No Asistió' ? 'bg-rose-100 text-rose-600' : 'bg-white text-slate-400 border border-slate-200'}`}>
                                  <Users size={12} />
                                </div>
                                <span className={`text-sm font-medium transition-all ${p.estado === 'No Asistió' ? 'text-slate-400 line-through opacity-70' : 'text-slate-700'}`}>
                                  {p.empleado.nombre}
                                </span>
                              </div>
                              
                              <div className="relative group">
                                <select
                                  value={p.estado || 'Pendiente'}
                                  onChange={(e) => updateParticipanteEstado(p.id, e.target.value)}
                                  className={`appearance-none text-xs font-semibold px-3 pr-7 py-1 rounded-md outline-none border cursor-pointer transition-all shadow-sm focus:ring-2 ${
                                    p.estado === 'Asistió' ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:border-emerald-400 hover:bg-emerald-100 focus:ring-emerald-500/20' :
                                    p.estado === 'No Asistió' ? 'bg-rose-50 text-rose-700 border-rose-200 hover:border-rose-400 hover:bg-rose-100 focus:ring-rose-500/20' :
                                    'bg-white text-slate-500 border-slate-200 hover:border-slate-400 hover:bg-slate-50 focus:ring-slate-500/20'
                                  }`}
                                >
                                  <option value="Pendiente">Sin marcar</option>
                                  <option value="Asistió">✔ Asistió</option>
                                  <option value="No Asistió">✖ Faltó</option>
                                </select>
                                <div className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none transition-transform group-hover:translate-y-[-30%]">
                                  <svg width="8" height="5" viewBox="0 0 10 6" fill="none" xmlns="http://www.w3.org/2000/svg">
                                    <path d="M1 1L5 5L9 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                  </svg>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button 
                        onClick={() => openEditModal(entrega)}
                        className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors border border-transparent hover:border-indigo-100" title="Editar / Re-asignar"
                      >
                        <Edit size={18} />
                      </button>
                      <button 
                        onClick={() => deleteEntrega(entrega.id)}
                        className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors border border-transparent hover:border-rose-100" title="Cancelar entrega"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal de Email */}
      {emailModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <h3 className="font-semibold text-slate-800 flex items-center gap-2"><FileText size={18} className="text-indigo-600"/> Correo Generado</h3>
              <button onClick={() => setEmailModalOpen(false)} className="text-slate-400 hover:text-slate-600"><X size={20}/></button>
            </div>
            <div className="p-6">
              <textarea 
                readOnly
                value={emailText}
                className="w-full h-64 p-4 border border-slate-200 rounded-xl bg-slate-50 text-sm font-medium text-slate-700 focus:outline-none resize-none"
              />
            </div>
            <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex justify-end">
              <button 
                onClick={copyToClipboard}
                className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-lg text-sm font-medium transition-colors flex items-center gap-2"
              >
                {copied ? <CheckCircle size={16} /> : <FileText size={16} />}
                {copied ? "¡Copiado!" : "Copiar al Portapapeles"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Edición */}
      {editModalOpen && editingEntrega && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white z-10">
              <h3 className="font-semibold text-slate-800 flex items-center gap-2"><Edit size={18} className="text-indigo-600"/> Editar Programación</h3>
              <button onClick={() => setEditModalOpen(false)} className="text-slate-400 hover:text-slate-600"><X size={20}/></button>
            </div>
            
            <div className="p-6 space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Fecha</label>
                  <input type="date" value={editingEntrega.fecha} onChange={e => setEditingEntrega({...editingEntrega, fecha: e.target.value})} className="w-full border-slate-300 rounded-lg p-2 border text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Hora</label>
                  <input type="time" value={editingEntrega.hora} onChange={e => setEditingEntrega({...editingEntrega, hora: e.target.value})} className="w-full border-slate-300 rounded-lg p-2 border text-sm" />
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1">Servicio</label>
                  <input type="text" value={editingEntrega.servicio} onChange={e => setEditingEntrega({...editingEntrega, servicio: e.target.value})} className="w-full border-slate-300 rounded-lg p-2 border text-sm" />
                </div>
              </div>
              
              <button 
                onClick={checkEditAvailability}
                disabled={editLoading}
                className="w-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium py-2 rounded-lg transition-colors flex items-center justify-center gap-2 text-sm"
              >
                {editLoading ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
                Verificar Disponibilidad para esta Hora
              </button>

              {editResults && (
                <div className="space-y-4 border-t border-slate-100 pt-6">
                  <h4 className="font-medium text-slate-800">Selecciona el personal</h4>
                  <div className="grid grid-cols-2 gap-3">
                    {editResults.disponibles?.map(disp => (
                      <div 
                        key={disp.empleado_id}
                        onClick={() => handleToggleSelect(disp.empleado_id)}
                        className={`p-3 rounded-lg border cursor-pointer flex items-center gap-3 transition-colors ${editSelectedIds.includes(disp.empleado_id) ? 'bg-indigo-50 border-indigo-300' : 'bg-white border-slate-200 hover:bg-slate-50'}`}
                      >
                        <div className={`w-5 h-5 rounded flex items-center justify-center border ${editSelectedIds.includes(disp.empleado_id) ? 'bg-indigo-600 border-indigo-600 text-white' : 'border-slate-300'}`}>
                          {editSelectedIds.includes(disp.empleado_id) && <CheckCircle size={14} />}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-slate-900">{disp.empleado}</p>
                          <p className="text-xs text-slate-500">Turno: {disp.turno}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                  {editResults.disponibles?.length === 0 && <p className="text-sm text-slate-500 text-center py-4">Nadie disponible</p>}
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex justify-end gap-3 sticky bottom-0">
              <button onClick={() => setEditModalOpen(false)} className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-800">Cancelar</button>
              <button 
                onClick={saveEdit}
                disabled={editSaving || editSelectedIds.length === 0}
                className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white px-6 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2"
              >
                {editSaving ? <Loader2 size={16} className="animate-spin" /> : "Guardar Cambios"}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
