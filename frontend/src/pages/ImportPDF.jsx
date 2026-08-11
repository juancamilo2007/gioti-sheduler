import React, { useState, useRef, useEffect } from 'react';
import { UploadCloud, CheckCircle, AlertCircle, Loader2, Calendar, FileDown, Clock, Trash2 } from 'lucide-react';

export default function ImportPDF() {
  const [file, setFile] = useState(null);
  const [fechaInicio, setFechaInicio] = useState("");
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState(null);
  const fileInputRef = useRef(null);
  
  const [historialSemanas, setHistorialSemanas] = useState([]);
  const [loadingHistorial, setLoadingHistorial] = useState(true);

  useEffect(() => {
    fetchSemanas();
  }, []);

  const fetchSemanas = async () => {
    try {
      const res = await fetch('http://localhost:8001/semanas/');
      const data = await res.json();
      setHistorialSemanas(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingHistorial(false);
    }
  };

  const handleDeleteSemana = async (semanaId) => {
    if (!window.confirm("¿Estás seguro de que deseas eliminar este archivo de turnos? Se borrará el archivo físico y los turnos asociados, esto no se puede deshacer.")) return;
    
    try {
      const res = await fetch(`http://localhost:8001/semanas/${semanaId}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        fetchSemanas();
      } else {
        alert("Hubo un error eliminando el archivo.");
      }
    } catch (e) {
      console.error(e);
      alert("No se pudo contactar al servidor.");
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setStatus(null);
    }
  };

  const handleUpload = async () => {
    if (!file || !fechaInicio) return;
    setLoading(true);
    setStatus(null);

    const formData = new FormData();
    formData.append('file', file);
    formData.append('fecha_inicio', fechaInicio);

    try {
      const response = await fetch('http://localhost:8001/upload-pdf/', {
        method: 'POST',
        body: formData,
      });

      if (response.ok) {
        setStatus('success');
        fetchSemanas(); // Recargar el historial tras subir
      } else {
        setStatus('error');
      }
    } catch (error) {
      console.error(error);
      setStatus('error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-8 animate-in fade-in duration-500">
      <header>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Importar PDF</h1>
        <p className="text-slate-500 mt-1">Sube la malla de turnos exportada desde Teams indicando a qué semana pertenece.</p>
      </header>

      <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm space-y-6">
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
            <Calendar size={16} className="text-indigo-600"/> 
            ¿Cuál es el Lunes de esta semana?
          </label>
          <p className="text-xs text-slate-500 mb-3">El sistema calculará automáticamente el rango hasta el Domingo y lo usará para recomendar personal.</p>
          <input 
            type="date" 
            value={fechaInicio}
            onChange={(e) => setFechaInicio(e.target.value)}
            className="w-full max-w-md p-3 border border-slate-200 rounded-xl bg-slate-50 text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all shadow-sm"
          />
        </div>

        <div className="border-t border-slate-100 pt-6">
          <input 
            type="file" 
            accept=".pdf" 
            className="hidden" 
            ref={fileInputRef} 
            onChange={handleFileChange} 
          />
          
          {!file ? (
            <div 
              className={`border-2 border-dashed rounded-xl p-12 text-center transition-colors shadow-sm group ${fechaInicio ? 'border-indigo-200 bg-indigo-50/50 hover:bg-indigo-50 cursor-pointer' : 'border-slate-200 bg-slate-50 cursor-not-allowed opacity-60'}`}
              onClick={() => fechaInicio && fileInputRef.current?.click()}
            >
              <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 transition-transform shadow-sm ${fechaInicio ? 'bg-white text-indigo-600 group-hover:scale-110' : 'bg-slate-200 text-slate-400'}`}>
                <UploadCloud size={32} />
              </div>
              <h3 className="text-lg font-medium text-slate-900 mb-2">
                {fechaInicio ? 'Arrastra y suelta tu archivo aquí' : 'Selecciona una fecha primero'}
              </h3>
              <p className="text-slate-500">
                {fechaInicio ? 'o haz clic para buscar en tus carpetas (Solo PDF)' : 'Debes indicar a qué semana corresponde este archivo'}
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex items-center justify-between p-4 bg-slate-50 border border-slate-200 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-indigo-100 text-indigo-600 rounded-lg flex items-center justify-center">
                    <UploadCloud size={20} />
                  </div>
                  <div>
                    <p className="font-medium text-slate-900">{file.name}</p>
                    <p className="text-sm text-slate-500">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                  </div>
                </div>
                <button 
                  onClick={() => {setFile(null); setStatus(null);}}
                  className="text-sm text-slate-500 hover:text-red-600 font-medium"
                >
                  Cambiar archivo
                </button>
              </div>

              {status === 'success' && (
                <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-lg flex items-start gap-3 text-emerald-800">
                  <CheckCircle className="shrink-0 mt-0.5" size={20} />
                  <div>
                    <h4 className="font-medium">¡PDF Procesado exitosamente!</h4>
                    <p className="text-sm mt-1 opacity-90">Los turnos han sido guardados y el archivo ahora aparece en tu historial debajo.</p>
                  </div>
                </div>
              )}

              {status === 'error' && (
                <div className="p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3 text-red-800">
                  <AlertCircle className="shrink-0 mt-0.5" size={20} />
                  <div>
                    <h4 className="font-medium">Error al procesar el archivo</h4>
                    <p className="text-sm mt-1 opacity-90">Asegúrate de que el backend esté corriendo y que sea un PDF válido.</p>
                  </div>
                </div>
              )}

              {!status && (
                <button 
                  onClick={handleUpload}
                  disabled={loading || !fechaInicio}
                  className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-3 px-6 rounded-lg transition-colors shadow-sm disabled:opacity-70 disabled:cursor-not-allowed"
                >
                  {loading ? <Loader2 className="animate-spin" size={20} /> : <UploadCloud size={20} />}
                  {loading ? 'Procesando PDF e importando turnos...' : 'Subir y Procesar'}
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm space-y-6">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
            <Clock className="text-indigo-600"/> Historial de Archivos Cargados
          </h2>
          <p className="text-slate-500 mt-1 text-sm">Estos son todos los PDFs de Teams que el motor inteligente tiene disponibles en su memoria.</p>
        </div>

        {loadingHistorial ? (
          <div className="py-8 flex justify-center text-slate-400">
            <Loader2 className="animate-spin" size={24} />
          </div>
        ) : historialSemanas.length === 0 ? (
          <div className="py-8 text-center text-slate-500 text-sm">
            No hay ningún archivo cargado aún.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
            {historialSemanas.map((semana) => (
              <div key={semana.id} className="flex items-center justify-between p-4 bg-white hover:bg-slate-50 transition-colors">
                <div>
                  <h4 className="font-semibold text-slate-900 text-sm">
                    {semana.fecha_inicio === 'Autogenerado' 
                      ? 'Semana Anterior (Sin rango definido)' 
                      : `Semana del ${semana.fecha_inicio} al ${semana.fecha_fin}`}
                  </h4>
                  <p className="text-xs text-slate-500 mt-0.5">{semana.pdf_path}</p>
                </div>
                
                <div className="flex items-center gap-2">
                  <a 
                    href={`http://localhost:8001/download-pdf/${semana.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 hover:border-indigo-300 hover:text-indigo-700 hover:bg-indigo-50 text-slate-600 rounded-lg text-xs font-medium transition-colors shadow-sm"
                  >
                    <FileDown size={14} /> Descargar PDF
                  </a>
                  <button 
                    onClick={() => handleDeleteSemana(semana.id)}
                    className="flex items-center justify-center p-1.5 bg-white border border-slate-200 hover:border-red-300 hover:text-red-700 hover:bg-red-50 text-slate-400 rounded-lg transition-colors shadow-sm"
                    title="Eliminar archivo y turnos"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
