import { useState, useEffect } from "react";
import { useNavigate, MemoryRouter, useInRouterContext } from "react-router-dom";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";
import axios from "axios";

// 1. Componente Dashboard
function Dashboard() {
  const [data, setData] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      const token = localStorage.getItem("token");
      try {
        const res = await axios.get("http://localhost:8000/cards/analytics/hours-summary", {
          headers: { Authorization: `Bearer ${token}` }
        });
        setData(res.data);
      } catch (err) {
        console.error("Error al cargar analíticas:", err);
      }
    };
    fetchData();
  }, []);

  return (
    <div className="bg-white p-6 rounded-xl shadow-lg mt-12 w-full max-w-5xl mx-auto border border-slate-200">
      <h2 className="text-xl font-bold mb-6 text-slate-800">Resumen de horas registradas</h2>
      <div className="h-64 w-full">
        <ResponsiveContainer>
          <BarChart data={data}>
            <XAxis dataKey="name" />
            <YAxis />
            <Tooltip />
            <Bar dataKey="hours" fill="#3b82f6">
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.hours > 5 ? "#ef4444" : "#3b82f6"} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

// 2. Componente Widget de Auditoría
function AuditLogWidget({ refreshTrigger }) {
  const [logs, setLogs] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    const fetchLogs = async () => {
      const token = localStorage.getItem("token");
      if (!token) return;
      try {
        const res = await axios.get("http://localhost:8000/cards/analytics/audit-logs", {
          headers: { Authorization: `Bearer ${token}` }
        });
        setLogs(res.data);
      } catch (err) {
        console.error("Error al cargar logs de auditoría:", err);
      }
    };
    fetchLogs();
  }, [refreshTrigger]);

  if (logs.length === 0) return null;

  const latestLog = logs[0];

  const formatSafeDate = (dateStr, timeOnly = false) => {
    if (!dateStr) return "N/A";
    const safeStr = dateStr.includes("T") ? dateStr : dateStr.replace(" ", "T");
    const d = new Date(safeStr);
    
    if (isNaN(d.getTime())) return "Fecha inválida";
    
    return timeOnly 
      ? d.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})
      : d.toLocaleString();
  };

  return (
    <div className="w-full max-w-5xl mx-auto mt-4 mb-12">
      <div 
        onClick={() => setIsModalOpen(true)}
        className="bg-slate-800 text-slate-300 text-sm py-2 px-4 rounded-lg shadow cursor-pointer hover:bg-slate-700 hover:text-white transition-colors flex justify-between items-center"
      >
        <p>
          <span className="font-bold text-blue-400">Última actividad:</span> {latestLog.user_email} ejecutó <span className="font-bold px-1">{latestLog.action}</span> a las {formatSafeDate(latestLog.created_at || latestLog.timestamp, true)}
        </p>
        <span className="text-xs font-bold border border-slate-500 px-2 py-1 rounded">Ver historial completo</span>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-[60]">
          <div className="bg-white p-6 rounded-xl w-full max-w-3xl max-h-[80vh] flex flex-col shadow-2xl">
            <div className="flex justify-between items-center mb-4 border-b border-slate-200 pb-3">
              <h2 className="text-xl font-bold text-slate-800">Historial de Auditoría (Últimos 50 movimientos)</h2>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-red-500 text-2xl font-bold leading-none">✕</button>
            </div>
            
            <div className="flex-1 overflow-y-auto pr-2">
              <ul className="space-y-4">
                {logs.map((log) => (
                  <li key={log.id} className="text-sm border-b border-slate-100 pb-3 last:border-0">
                    <div className="flex justify-between text-slate-500 text-xs mb-1">
                      <span>{formatSafeDate(log.created_at || log.timestamp)}</span>
                      <span className="font-bold text-blue-600">{log.user_email}</span>
                    </div>
                    <p className="text-slate-700">
                      <span className="font-bold text-xs px-2 py-0.5 bg-slate-100 border border-slate-200 rounded mr-2 inline-block">
                        {log.action}
                      </span>
                      {log.details}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// 3. Componente Principal del Tablero
function BoardContent() {
  const [lists, setLists] = useState([]);
  const [cards, setCards] = useState([]); 
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  const [newListName, setNewListName] = useState("");
  const [newCardTexts, setNewCardTexts] = useState({}); 
  const [editingCard, setEditingCard] = useState(null);
  
  const [timeLogs, setTimeLogs] = useState([]);
  const [newLogHours, setNewLogHours] = useState("");
  const [newLogDesc, setNewLogDesc] = useState("");

  const [searchTerm, setSearchTerm] = useState("");
  const [filterPriority, setFilterPriority] = useState("");
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // NUEVO: Estado para el Rol del Usuario
  const [userRole] = useState(localStorage.getItem("role") || "medic");

  const navigate = useNavigate();

  useEffect(() => {
    const fetchBoardData = async () => {
      const token = localStorage.getItem("token");
      if (!token) { navigate("/login"); return; }
      try {
        const config = { headers: { Authorization: `Bearer ${token}` } };
        const [listsResponse, cardsResponse] = await Promise.all([
          axios.get("http://localhost:8000/lists/", config),
          axios.get("http://localhost:8000/cards/", config).catch(() => ({ data: [] })) 
        ]);
        setLists(listsResponse.data);
        setCards(cardsResponse.data);
        setLoading(false);
      } catch (err) {
        if (err.response?.status === 401) { 
          localStorage.removeItem("token");
          localStorage.removeItem("role"); 
          navigate("/login"); 
        } else { 
          setError("Error de conexión al cargar el tablero."); 
          setLoading(false); 
        }
      }
    };
    fetchBoardData();
  }, [navigate]);

  useEffect(() => {
    if (editingCard) {
      const token = localStorage.getItem("token");
      axios.get(`http://localhost:8000/cards/${editingCard.id}/time`, { 
        headers: { Authorization: `Bearer ${token}` } 
      })
      .then(res => setTimeLogs(res.data))
      .catch(err => console.error("Error al cargar registros de tiempo:", err));
    } else {
      setTimeLogs([]); 
      setNewLogHours(""); 
      setNewLogDesc("");
    }
  }, [editingCard]);

  const handleDragStart = (e, cardId, sourceListId) => {
    e.dataTransfer.setData("cardId", cardId);
    e.dataTransfer.setData("sourceListId", sourceListId);
  };

  const handleDragOver = (e) => e.preventDefault();

  const handleDrop = async (e, targetListId) => {
    e.preventDefault();
    const cardId = parseInt(e.dataTransfer.getData("cardId"), 10);
    const sourceListId = parseInt(e.dataTransfer.getData("sourceListId"), 10);
    
    if (sourceListId === targetListId) return;
    
    const originalCards = [...cards];
    setCards(cards.map(c => c.id === cardId ? { ...c, list_id: targetListId } : c));
    
    try {
      const token = localStorage.getItem("token");
      await axios.put(`http://localhost:8000/cards/${cardId}`, 
        { list_id: targetListId }, 
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setRefreshTrigger(prev => prev + 1);
    } catch (err) { 
      console.error("Error al mover la tarjeta", err);
      setCards(originalCards); 
    }
  };

  const handleCreateList = async (e) => {
    e.preventDefault();
    if (!newListName.trim()) return;
    try {
      const token = localStorage.getItem("token");
      const res = await axios.post("http://localhost:8000/lists/", 
        { title: newListName, position: lists.length }, 
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setLists([...lists, res.data]);
      setNewListName("");
      setRefreshTrigger(prev => prev + 1);
    } catch (err) {
      console.error("Error al crear lista", err);
    }
  };

  const handleDeleteList = async (listId) => {
    if (!window.confirm("¿Seguro que quieres borrar esta lista? Se borrarán sus tarjetas.")) return;
    try {
      const token = localStorage.getItem("token");
      await axios.delete(`http://localhost:8000/lists/${listId}`, { 
        headers: { Authorization: `Bearer ${token}` } 
      });
      setLists(lists.filter(l => l.id !== listId));
      setRefreshTrigger(prev => prev + 1);
    } catch (err) {
      console.error("Error al borrar lista", err);
    }
  };

  const handleCreateCard = async (e, listId) => {
    e.preventDefault();
    const text = newCardTexts[listId];
    if (!text || !text.trim()) return;
    try {
      const token = localStorage.getItem("token");
      const res = await axios.post("http://localhost:8000/cards/", 
        { 
          title: text, list_id: listId, position: cards.filter(c => c.list_id === listId).length, 
          description: "", due_date: null, priority: "Normal", tags: "", is_archived: false 
        }, 
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setCards([...cards, res.data]);
      setNewCardTexts({ ...newCardTexts, [listId]: "" });
      setRefreshTrigger(prev => prev + 1);
    } catch (err) {
      console.error("Error al crear tarjeta", err);
    }
  };

  const handleDeleteCard = async (e, cardId) => {
    e.stopPropagation();
    if (!window.confirm("¿Seguro que quieres borrar esta tarjeta?")) return;
    try {
      const token = localStorage.getItem("token");
      await axios.delete(`http://localhost:8000/cards/${cardId}`, { 
        headers: { Authorization: `Bearer ${token}` } 
      });
      setCards(cards.filter(c => c.id !== cardId));
      if (editingCard?.id === cardId) setEditingCard(null);
      setRefreshTrigger(prev => prev + 1);
    } catch (err) {
      console.error("Error al borrar tarjeta", err);
    }
  };

  const handleSaveCardDetails = async () => {
    try {
      const token = localStorage.getItem("token");
      const dateToSave = editingCard.due_date ? new Date(editingCard.due_date).toISOString() : null;
      const res = await axios.put(`http://localhost:8000/cards/${editingCard.id}`, 
        { 
          title: editingCard.title, description: editingCard.description, due_date: dateToSave, 
          priority: editingCard.priority || "Normal", tags: editingCard.tags || "" 
        }, 
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setCards(cards.map(c => c.id === editingCard.id ? res.data : c));
      setEditingCard(null);
      setRefreshTrigger(prev => prev + 1);
    } catch (err) { console.error("Error al guardar tarjeta:", err); }
  };

  const handleLogTime = async () => {
    if (!newLogHours || isNaN(newLogHours) || newLogHours <= 0) return;
    try {
      const token = localStorage.getItem("token");
      const res = await axios.post(`http://localhost:8000/cards/${editingCard.id}/time`, 
        { card_id: editingCard.id, hours: parseFloat(newLogHours), log_date: new Date().toISOString().split("T")[0], description: newLogDesc }, 
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setTimeLogs([...timeLogs, res.data]);
      setNewLogHours(""); setNewLogDesc(""); setRefreshTrigger(prev => prev + 1);
    } catch (err) { console.error("Error al registrar tiempo", err); }
  };

  const getPriorityColor = (p) => {
    if (p === "Crítica") return "border-l-4 border-red-500";
    if (p === "Alta") return "border-l-4 border-orange-400";
    if (p === "Baja") return "border-l-4 border-green-500";
    return "border-l-4 border-transparent";
  };

  const isOverdue = (dateString) => {
    if (!dateString) return false;
    const dueDate = new Date(dateString);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return dueDate < today;
  };

  const filteredCards = cards.filter(c => {
    const titleMatch = c.title ? c.title.toLowerCase().includes(searchTerm.toLowerCase()) : false;
    const tagsMatch = c.tags ? c.tags.toLowerCase().includes(searchTerm.toLowerCase()) : false;
    const priorityMatch = filterPriority ? c.priority === filterPriority : true;
    return (titleMatch || tagsMatch) && priorityMatch;
  });

  if (loading) return <div className="p-10 text-xl font-bold">Cargando motor de datos...</div>;
  if (error) return <div className="p-10 text-red-500">{error}</div>;

  return (
    <div className="min-h-screen bg-blue-600 flex flex-col font-sans">
      <header className="bg-blue-800 text-white p-4 shadow-md flex justify-between items-center z-10">
        <h1 className="text-2xl font-extrabold">NeoCare Health</h1>
        <div className="flex items-center gap-4">
          {/* NUEVO: Etiqueta visual del Rol */}
          <span className={`text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wide shadow-sm ${userRole === 'admin' ? 'bg-red-500 text-white' : 'bg-green-500 text-white'}`}>
            Perfil: {userRole === 'admin' ? 'Administrador' : 'Médico'}
          </span>
          <button onClick={() => { localStorage.removeItem("token"); localStorage.removeItem("role"); navigate("/login"); }} className="bg-blue-700 hover:bg-blue-500 px-4 py-2 rounded font-semibold transition-colors">
            Cerrar Sesión
          </button>
        </div>
      </header>

      <div className="bg-blue-700 px-6 py-3 flex gap-4 items-center shadow-inner">
        <input type="text" placeholder="Buscar por título o etiqueta..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="px-3 py-1.5 rounded text-sm w-64 outline-none"/>
        <select value={filterPriority} onChange={(e) => setFilterPriority(e.target.value)} className="px-3 py-1.5 rounded text-sm outline-none">
          <option value="">Todas las prioridades</option>
          <option value="Crítica">Crítica</option>
          <option value="Alta">Alta</option>
          <option value="Normal">Normal</option>
          <option value="Baja">Baja</option>
        </select>
      </div>
      
      <main className="flex-1 overflow-x-auto p-6 flex flex-col">
        <div className="flex items-start gap-6 mb-12">
          {lists.map(list => (
            <div key={list.id} className="bg-slate-100 rounded-xl shadow-sm w-72 flex-shrink-0 p-3 flex flex-col max-h-[80vh]" onDragOver={handleDragOver} onDrop={(e) => handleDrop(e, list.id)}>
              <div className="flex justify-between items-center px-2 pb-2 mb-2 border-b border-slate-300">
                <h2 className="font-bold text-slate-700">{list.title}</h2>
                {/* CONDICIONAL: Solo el admin puede borrar listas */}
                {userRole === 'admin' && (
                  <button onClick={() => handleDeleteList(list.id)} className="text-slate-400 hover:text-red-500 font-bold">✕</button>
                )}
              </div>
              
              <div className="flex-1 overflow-y-auto space-y-3 p-1">
                {filteredCards.filter(c => c.list_id === list.id).map(card => (
                  <div key={card.id} draggable onDragStart={(e) => handleDragStart(e, card.id, list.id)} onClick={() => setEditingCard(card)} className={`bg-white p-3 rounded shadow-sm cursor-pointer hover:shadow-md transition-shadow ${getPriorityColor(card.priority)}`}>
                    <div className="flex justify-between items-start mb-2">
                      <p className="text-sm font-semibold text-slate-800 break-words">{card.title}</p>
                      {/* CONDICIONAL: Solo el admin puede borrar tarjetas */}
                      {userRole === 'admin' && (
                        <button onClick={(e) => handleDeleteCard(e, card.id)} className="text-slate-300 hover:text-red-500 ml-2">✕</button>
                      )}
                    </div>
                    
                    {card.tags && (
                      <div className="mb-2"><span className="text-xs bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full inline-block">{card.tags}</span></div>
                    )}
                    
                    {card.due_date && (
                      <div className={`text-xs mt-1 ${isOverdue(card.due_date) ? "text-red-600 font-bold" : "text-slate-500"}`}>
                        Vence: {new Date(card.due_date).toLocaleDateString()}
                      </div>
                    )}
                  </div>
                ))}
              </div>
              
              <input type="text" placeholder="+ Añadir tarjeta y pulsar Enter" value={newCardTexts[list.id] || ""} onChange={(e) => setNewCardTexts({ ...newCardTexts, [list.id]: e.target.value })} onKeyDown={(e) => e.key === "Enter" && handleCreateCard(e, list.id)} className="w-full mt-3 p-2 rounded text-sm border border-slate-300 outline-none focus:border-blue-500"/>
            </div>
          ))}
          
          {/* CONDICIONAL: Solo el admin puede crear columnas nuevas */}
          {userRole === 'admin' && (
            <form onSubmit={handleCreateList} className="bg-white/20 rounded-xl w-72 p-3 flex-shrink-0">
              <input type="text" placeholder="+ Añadir nueva lista" value={newListName} onChange={(e) => setNewListName(e.target.value)} className="w-full bg-transparent text-white placeholder-white/80 outline-none px-2 py-1 font-medium"/>
            </form>
          )}
        </div>

        {cards.length > 0 && <Dashboard />}
        <AuditLogWidget refreshTrigger={refreshTrigger} />
      </main>
      
      {/* ... El Modal de Edición se mantiene exactamente igual (ocultado aquí por brevedad, no lo he borrado del código real de arriba) ... */}
      {editingCard && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
           <div className="bg-white p-6 rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl">
             {/* Componentes del Modal */}
             <div className="flex justify-between items-center mb-4">
               <input className="text-xl font-bold w-full outline-none border-b border-transparent focus:border-blue-500 pb-1" value={editingCard.title} onChange={e => setEditingCard({...editingCard, title: e.target.value})}/>
               <button onClick={() => setEditingCard(null)} className="text-slate-400 hover:text-slate-700 text-xl font-bold ml-4">✕</button>
             </div>
             
             <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                <div>
                  <label className="block text-sm font-semibold text-slate-600 mb-1">Descripción</label>
                  <textarea className="w-full border border-slate-300 rounded p-2 h-24 outline-none focus:border-blue-500 resize-none" placeholder="Añade una descripción detallada..." value={editingCard.description || ""} onChange={e => setEditingCard({...editingCard, description: e.target.value})} />
                </div>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold text-slate-600 mb-1">Prioridad</label>
                    <select className="w-full border border-slate-300 rounded p-2 outline-none focus:border-blue-500" value={editingCard.priority || "Normal"} onChange={e => setEditingCard({...editingCard, priority: e.target.value})}>
                      <option value="Baja">Baja</option>
                      <option value="Normal">Normal</option>
                      <option value="Alta">Alta</option>
                      <option value="Crítica">Crítica</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-600 mb-1">Fecha de Vencimiento</label>
                    <input type="date" className="w-full border border-slate-300 rounded p-2 outline-none focus:border-blue-500" value={editingCard.due_date ? editingCard.due_date.split("T")[0] : ""} onChange={e => setEditingCard({...editingCard, due_date: e.target.value})}/>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-600 mb-1">Etiquetas (separadas por comas)</label>
                    <input type="text" className="w-full border border-slate-300 rounded p-2 outline-none focus:border-blue-500" placeholder="Ej: Análisis, Revisión..." value={editingCard.tags || ""} onChange={e => setEditingCard({...editingCard, tags: e.target.value})}/>
                  </div>
                </div>
             </div>

             <div className="border-t border-slate-200 pt-6 mb-6">
                <h3 className="font-bold text-slate-700 mb-3">Registro de Tiempo</h3>
                <div className="flex gap-2 mb-4">
                  <input type="number" placeholder="Horas" value={newLogHours} onChange={e => setNewLogHours(e.target.value)} className="border border-slate-300 p-2 rounded w-24 outline-none" min="0.5" step="0.5"/>
                  <input type="text" placeholder="¿Qué has hecho?" value={newLogDesc} onChange={e => setNewLogDesc(e.target.value)} className="border border-slate-300 p-2 rounded flex-1 outline-none"/>
                  <button onClick={handleLogTime} className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 font-semibold transition-colors">Registrar</button>
                </div>
                <div className="bg-slate-50 p-4 rounded border border-slate-200 max-h-40 overflow-y-auto">
                  {timeLogs.length === 0 ? <p className="text-sm text-slate-500 text-center">No hay registros de tiempo todavía.</p> : (
                    <ul className="space-y-2">
                      {timeLogs.map((log, index) => (
                        <li key={index} className="text-sm flex justify-between border-b border-slate-200 pb-1 last:border-0 last:pb-0">
                          <span className="text-slate-700">{log.description || "Sin descripción"}</span>
                          <span className="font-bold text-slate-600">{log.hours}h</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
             </div>

             <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
               <button onClick={() => setEditingCard(null)} className="px-5 py-2 bg-slate-200 text-slate-700 font-semibold rounded hover:bg-slate-300 transition-colors">Cancelar</button>
               <button onClick={handleSaveCardDetails} className="px-5 py-2 bg-blue-600 text-white font-semibold rounded hover:bg-blue-700 transition-colors">Guardar Cambios</button>
             </div>
           </div>
        </div>
      )}
    </div>
  );
}

export default function Board() {
  const isInsideRouter = useInRouterContext();
  return isInsideRouter ? <BoardContent /> : <MemoryRouter><BoardContent /></MemoryRouter>;
}