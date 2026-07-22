import { useState, useEffect } from "react";
import { useNavigate, MemoryRouter, useInRouterContext } from "react-router-dom";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";
import axios from "axios";
import { Toaster, toast } from "react-hot-toast";

// 1. Componente Dashboard
function Dashboard() {
  const [data, setData] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      const token = localStorage.getItem("token");
      try {
        const res = await axios.get("https://neocarehealth.onrender.com/cards/analytics/hours-summary", {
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
    <div className="bg-white p-4 sm:p-6 rounded-xl shadow-lg mt-12 w-full max-w-5xl mx-auto border border-slate-200 transition-all hover:shadow-xl">
      <h2 className="text-xl font-bold mb-6 text-slate-800">Resumen de horas registradas</h2>
      <div className="h-64 w-full">
        <ResponsiveContainer>
          <BarChart data={data}>
            <XAxis dataKey="name" />
            <YAxis />
            <Tooltip cursor={{ fill: "rgba(59, 130, 246, 0.1)" }} />
            <Bar dataKey="hours" fill="#3b82f6" radius={[4, 4, 0, 0]}>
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
        const res = await axios.get("https://neocarehealth.onrender.com/cards/analytics/audit-logs", {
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
      ? d.toLocaleTimeString([], {hour: "2-digit", minute:"2-digit"})
      : d.toLocaleString();
  };

  return (
    <div className="w-full max-w-5xl mx-auto mt-4 mb-12">
      <div 
        onClick={() => setIsModalOpen(true)}
        className="bg-slate-800 text-slate-300 text-sm py-2 px-4 rounded-lg shadow cursor-pointer hover:bg-slate-700 hover:text-white transition-all transform hover:-translate-y-0.5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2"
      >
        <p>
          <span className="font-bold text-blue-400">Última actividad:</span> {latestLog.user_email} ejecutó <span className="font-bold px-1">{latestLog.action}</span> a las {formatSafeDate(latestLog.created_at || latestLog.timestamp, true)}
        </p>
        <span className="text-xs font-bold border border-slate-500 px-2 py-1 rounded w-full sm:w-auto text-center">Ver historial completo</span>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-[60] transition-opacity">
          <div className="bg-white p-6 rounded-xl w-full max-w-3xl max-h-[80vh] flex flex-col shadow-2xl animate-fade-in-up">
            <div className="flex justify-between items-center mb-4 border-b border-slate-200 pb-3">
              <h2 className="text-xl font-bold text-slate-800">Historial de Auditoría (Últimos 50 movimientos)</h2>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-full w-8 h-8 flex items-center justify-center text-xl font-bold transition-colors">✕</button>
            </div>
            
            <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
              <ul className="space-y-4">
                {logs.map((log) => (
                  <li key={log.id} className="text-sm border-b border-slate-100 pb-3 last:border-0 hover:bg-slate-50 p-2 rounded transition-colors">
                    <div className="flex justify-between text-slate-500 text-xs mb-1">
                      <span>{formatSafeDate(log.created_at || log.timestamp)}</span>
                      <span className="font-bold text-blue-600">{log.user_email}</span>
                    </div>
                    <p className="text-slate-700">
                      <span className="font-bold text-xs px-2 py-0.5 bg-slate-200 text-slate-700 rounded mr-2 inline-block">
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
  
  // Feedback visual de Drag & Drop
  const [dragOverListId, setDragOverListId] = useState(null);

  const [userRole] = useState(localStorage.getItem("role") || "medic");

  const navigate = useNavigate();

  useEffect(() => {
    const fetchBoardData = async () => {
      const token = localStorage.getItem("token");
      if (!token) { navigate("/login"); return; }
      try {
        const config = { headers: { Authorization: `Bearer ${token}` } };
        const [listsResponse, cardsResponse] = await Promise.all([
          axios.get("https://neocarehealth.onrender.com/lists/", config),
          axios.get("https://neocarehealth.onrender.com/cards/", config).catch(() => ({ data: [] })) 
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
          toast.error("No se pudo conectar con el servidor.");
          setLoading(false); 
        }
      }
    };
    fetchBoardData();
  }, [navigate]);

  useEffect(() => {
    if (editingCard) {
      const token = localStorage.getItem("token");
      axios.get(`https://neocarehealth.onrender.com/cards/${editingCard.id}/time`, { 
        headers: { Authorization: `Bearer ${token}` } 
      })
      .then(res => setTimeLogs(res.data))
      .catch(err => {
        console.error("Error al cargar registros:", err);
        toast.error("No se pudieron cargar los registros de tiempo.");
      });
    } else {
      setTimeLogs([]); 
      setNewLogHours(""); 
      setNewLogDesc("");
    }
  }, [editingCard]);

  const handleDragStart = (e, cardId, sourceListId) => {
    e.dataTransfer.setData("cardId", cardId);
    e.dataTransfer.setData("sourceListId", sourceListId);
    setTimeout(() => { e.target.style.opacity = "0.5"; }, 0);
  };

  const handleDragEnd = (e) => {
    e.target.style.opacity = "1";
    setDragOverListId(null);
  };

  const handleDragOver = (e, listId) => {
    e.preventDefault();
    if (dragOverListId !== listId) setDragOverListId(listId);
  };

  const handleDragLeave = () => {
    setDragOverListId(null);
  };

  // NUEVA LÓGICA DE SOLTADO (DRAG & DROP) PARA CALCULAR LA POSICIÓN EXACTA
  const handleDrop = async (e, targetListId) => {
    e.preventDefault();
    setDragOverListId(null);
    
    const cardId = parseInt(e.dataTransfer.getData("cardId"), 10);
    const sourceListId = parseInt(e.dataTransfer.getData("sourceListId"), 10);
    
    // Obtenemos todas las tarjetas de la lista de destino excluyendo la que estamos moviendo
    const targetCards = cards
      .filter(c => c.list_id === targetListId && c.id !== cardId)
      .sort((a, b) => (a.position || 0) - (b.position || 0));

    // Capturamos todos los divs de las tarjetas en la columna de destino
    const cardElements = Array.from(e.currentTarget.querySelectorAll(".card-element"));
    
    // Por defecto, asumimos que va al final
    let dropIndex = targetCards.length;

    // Detectamos la posición del ratón para saber delante de qué tarjeta se ha soltado
    for (let i = 0; i < cardElements.length; i++) {
      const rect = cardElements[i].getBoundingClientRect();
      if (e.clientY < rect.top + rect.height / 2) {
        const hoveredCardId = parseInt(cardElements[i].getAttribute("data-card-id"), 10);
        if (hoveredCardId !== cardId) {
           const foundIndex = targetCards.findIndex(c => c.id === hoveredCardId);
           if(foundIndex !== -1) {
               dropIndex = foundIndex;
               break;
           }
        }
      }
    }

    // Cálculo matemático del número decimal (posición)
    let newPos;
    if (targetCards.length === 0) {
      newPos = 1.0;
    } else if (dropIndex === 0) {
      newPos = (targetCards[0].position || 0) - 1.0;
    } else if (dropIndex >= targetCards.length) {
      newPos = (targetCards[targetCards.length - 1].position || 0) + 1.0;
    } else {
      const prevCard = targetCards[dropIndex - 1];
      const nextCard = targetCards[dropIndex];
      newPos = ((prevCard.position || 0) + (nextCard.position || 0)) / 2.0;
    }
    
    // Actualizamos la interfaz instantáneamente (Optimistic UI)
    const originalCards = [...cards];
    setCards(cards.map(c => c.id === cardId ? { ...c, list_id: targetListId, position: newPos } : c));
    
    // Guardamos el cambio en la base de datos de Render/Neon
    try {
      const token = localStorage.getItem("token");
      await axios.put(`https://neocarehealth.onrender.com/cards/${cardId}`, 
        { list_id: targetListId, position: newPos }, 
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if(sourceListId !== targetListId) {
        toast.success("Tarjeta movida correctamente");
      }
    } catch (err) { 
      console.error("Error al mover", err);
      setCards(originalCards); 
      toast.error("Error al mover la tarjeta");
    }
  };

  const handleCreateList = async (e) => {
    e.preventDefault();
    if (!newListName.trim()) return;
    
    const createPromise = axios.post("https://neocarehealth.onrender.com/lists/", 
      { title: newListName, position: lists.length }, 
      { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } }
    );

    toast.promise(createPromise, {
      loading: "Creando lista...",
      success: (res) => {
        setLists([...lists, res.data]);
        setNewListName("");
        setRefreshTrigger(prev => prev + 1);
        return "Lista creada";
      },
      error: "Error al crear la lista",
    });
  };

  const handleDeleteList = async (listId) => {
    if (!window.confirm("¿Seguro que quieres borrar esta lista? Se borrarán sus tarjetas.")) return;
    try {
      const token = localStorage.getItem("token");
      await axios.delete(`https://neocarehealth.onrender.com/lists/${listId}`, { 
        headers: { Authorization: `Bearer ${token}` } 
      });
      setLists(lists.filter(l => l.id !== listId));
      setRefreshTrigger(prev => prev + 1);
      toast.success("Lista eliminada");
    } catch (err) {
      console.error("Error al borrar lista", err);
      toast.error("No tienes permisos o hubo un error al borrar");
    }
  };

  const handleCreateCard = async (e, listId) => {
    e.preventDefault();
    const text = newCardTexts[listId];
    if (!text || !text.trim()) return;
    
    const maxPositionInList = cards
      .filter(c => c.list_id === listId)
      .reduce((max, c) => (c.position > max ? c.position : max), 0);

    try {
      const token = localStorage.getItem("token");
      const res = await axios.post("https://neocarehealth.onrender.com/cards/", 
        { 
          title: text, 
          list_id: listId, 
          position: maxPositionInList + 1.0, 
          description: "", 
          due_date: null, 
          priority: "Normal", 
          tags: "", 
          is_archived: false 
        }, 
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setCards([...cards, res.data]);
      setNewCardTexts({ ...newCardTexts, [listId]: "" });
      setRefreshTrigger(prev => prev + 1);
      toast.success("Tarjeta añadida");
    } catch (err) {
      console.error("Error al crear tarjeta", err);
      toast.error("Error al crear la tarjeta");
    }
  };

  const handleDeleteCard = async (e, cardId) => {
    e.stopPropagation();
    if (!window.confirm("¿Seguro que quieres borrar esta tarjeta?")) return;
    try {
      const token = localStorage.getItem("token");
      await axios.delete(`https://neocarehealth.onrender.com/cards/${cardId}`, { 
        headers: { Authorization: `Bearer ${token}` } 
      });
      setCards(cards.filter(c => c.id !== cardId));
      if (editingCard?.id === cardId) setEditingCard(null);
      setRefreshTrigger(prev => prev + 1);
      toast.success("Tarjeta eliminada");
    } catch (err) {
      console.error("Error al borrar tarjeta", err);
      toast.error("No tienes permisos para borrar esta tarjeta");
    }
  };

  const handleSaveCardDetails = async () => {
    const savePromise = axios.put(`https://neocarehealth.onrender.com/cards/${editingCard.id}`, 
      { 
        title: editingCard.title, description: editingCard.description, 
        due_date: editingCard.due_date ? new Date(editingCard.due_date).toISOString() : null, 
        priority: editingCard.priority || "Normal", tags: editingCard.tags || "" 
      }, 
      { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } }
    );

    toast.promise(savePromise, {
      loading: "Guardando...",
      success: (res) => {
        setCards(cards.map(c => c.id === editingCard.id ? res.data : c));
        setEditingCard(null);
        setRefreshTrigger(prev => prev + 1);
        return "Cambios guardados";
      },
      error: "Error al guardar la tarjeta",
    });
  };

  const handleLogTime = async () => {
    if (!newLogHours || isNaN(newLogHours) || newLogHours <= 0) {
      toast.error("Por favor, introduce horas válidas");
      return;
    }
    try {
      const token = localStorage.getItem("token");
      const res = await axios.post(`https://neocarehealth.onrender.com/cards/${editingCard.id}/time`, 
        { card_id: editingCard.id, hours: parseFloat(newLogHours), log_date: new Date().toISOString().split("T")[0], description: newLogDesc }, 
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setTimeLogs([...timeLogs, res.data]);
      setNewLogHours(""); setNewLogDesc(""); setRefreshTrigger(prev => prev + 1);
      toast.success("Tiempo registrado");
    } catch (err) { 
      console.error("Error al registrar tiempo", err);
      toast.error("Error al registrar el tiempo");
    }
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

  if (loading) return <div className="min-h-screen flex items-center justify-center text-xl font-bold text-blue-800 bg-blue-50 animate-pulse">Cargando tablero...</div>;
  if (error) return <div className="min-h-screen flex items-center justify-center p-10 text-red-500 bg-red-50 font-bold">{error}</div>;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-600 to-blue-800 flex flex-col font-sans">
      <Toaster position="bottom-right" toastOptions={{ duration: 3000, style: { background: "#334155", color: "#fff" } }} />

      <header className="bg-white/10 backdrop-blur-md text-white p-4 shadow-sm flex flex-col sm:flex-row justify-between items-center gap-4 z-10 border-b border-white/20">
        <h1 className="text-2xl font-extrabold tracking-tight">NeoCare Health</h1>
        <div className="flex items-center gap-4">
          <span className={`text-xs font-bold px-3 py-1.5 rounded-full uppercase tracking-wider shadow-sm ${userRole === "admin" ? "bg-red-500/90 text-white" : "bg-green-500/90 text-white"}`}>
            {userRole === "admin" ? "Administrador" : "Médico"}
          </span>
          <button onClick={() => { localStorage.removeItem("token"); localStorage.removeItem("role"); navigate("/login"); }} className="bg-white/20 hover:bg-white/30 px-4 py-2 rounded-lg font-semibold transition-all shadow-sm backdrop-blur-sm text-sm">
            Cerrar Sesión
          </button>
        </div>
      </header>

      <div className="bg-black/10 px-4 sm:px-6 py-3 flex flex-col sm:flex-row gap-4 items-center shadow-inner">
        <input type="text" placeholder="Buscar por título o etiqueta..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full sm:w-64 px-4 py-2 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-400 bg-white/95 transition-all shadow-inner"/>
        <select value={filterPriority} onChange={(e) => setFilterPriority(e.target.value)} className="w-full sm:w-auto px-4 py-2 rounded-lg text-sm outline-none cursor-pointer focus:ring-2 focus:ring-blue-400 bg-white/95">
          <option value="">Todas las prioridades</option>
          <option value="Crítica">Crítica</option>
          <option value="Alta">Alta</option>
          <option value="Normal">Normal</option>
          <option value="Baja">Baja</option>
        </select>
      </div>
      
      <main className="flex-1 overflow-x-auto p-4 sm:p-6 flex flex-col custom-scrollbar">
        <div className="flex items-start gap-4 sm:gap-6 mb-12">
          {lists.map(list => (
            <div 
              key={list.id} 
              className={`rounded-xl shadow-md w-72 sm:w-80 flex-shrink-0 p-3 flex flex-col max-h-[80vh] transition-colors duration-300 ${dragOverListId === list.id ? "bg-blue-100 ring-2 ring-blue-400" : "bg-slate-100"}`}
              onDragOver={(e) => handleDragOver(e, list.id)} 
              onDragLeave={handleDragLeave}
              onDrop={(e) => handleDrop(e, list.id)}
            >
              <div className="flex justify-between items-center px-2 pb-2 mb-2 border-b border-slate-300">
                <h2 className="font-bold text-slate-700">{list.title}</h2>
                {userRole === "admin" && (
                  <button onClick={() => handleDeleteList(list.id)} className="text-slate-400 hover:text-red-500 hover:bg-red-50 w-6 h-6 rounded flex items-center justify-center font-bold transition-colors">✕</button>
                )}
              </div>
              
              <div className="flex-1 overflow-y-auto space-y-3 p-1 custom-scrollbar min-h-[50px]">
                {/* AQUÍ ESTÁ EL ORDENAMIENTO POR POSICIÓN Y LA CLASE CARD-ELEMENT */}
                {filteredCards
                  .filter(c => c.list_id === list.id)
                  .sort((a, b) => (a.position || 0) - (b.position || 0))
                  .map(card => (
                  <div 
                    key={card.id} 
                    data-card-id={card.id}
                    draggable 
                    onDragStart={(e) => handleDragStart(e, card.id, list.id)} 
                    onDragEnd={handleDragEnd}
                    onClick={() => setEditingCard(card)} 
                    className={`card-element bg-white p-3.5 rounded-lg shadow-sm cursor-grab active:cursor-grabbing hover:shadow-md transition-all transform hover:-translate-y-1 ${getPriorityColor(card.priority)} border border-slate-200`}
                  >
                    <div className="flex justify-between items-start mb-2">
                      <p className="text-sm font-semibold text-slate-800 break-words leading-tight">{card.title}</p>
                      {userRole === "admin" && (
                        <button onClick={(e) => handleDeleteCard(e, card.id)} className="text-slate-300 hover:text-red-500 ml-2 transition-colors">✕</button>
                      )}
                    </div>
                    
                    {card.tags && (
                      <div className="mb-2"><span className="text-[10px] uppercase font-bold bg-blue-100 text-blue-800 px-2 py-0.5 rounded-md inline-block">{card.tags}</span></div>
                    )}
                    
                    {card.due_date && (
                      <div className={`text-xs mt-2 flex items-center gap-1 ${isOverdue(card.due_date) ? "text-red-600 font-bold bg-red-50 px-1.5 py-0.5 rounded-md inline-flex" : "text-slate-500"}`}>
                        🗓 Vence: {new Date(card.due_date).toLocaleDateString()}
                      </div>
                    )}
                  </div>
                ))}
              </div>
              
              <input type="text" placeholder="+ Añadir tarjeta" value={newCardTexts[list.id] || ""} onChange={(e) => setNewCardTexts({ ...newCardTexts, [list.id]: e.target.value })} onKeyDown={(e) => e.key === "Enter" && handleCreateCard(e, list.id)} className="w-full mt-3 p-2.5 rounded-lg text-sm border border-slate-300 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all bg-white"/>
            </div>
          ))}
          
          {userRole === "admin" && (
            <form onSubmit={handleCreateList} className="bg-black/20 hover:bg-black/30 transition-colors backdrop-blur-sm rounded-xl w-72 sm:w-80 p-3 flex-shrink-0">
              <input type="text" placeholder="+ Añadir nueva lista" value={newListName} onChange={(e) => setNewListName(e.target.value)} className="w-full bg-transparent text-white placeholder-white/80 outline-none px-2 py-1.5 font-medium"/>
            </form>
          )}
        </div>

        {cards.length > 0 && <Dashboard />}
        <AuditLogWidget refreshTrigger={refreshTrigger} />
      </main>
      
      {editingCard && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 z-50 transition-opacity">
           <div className="bg-white p-4 sm:p-8 rounded-2xl w-full max-w-2xl max-h-[95vh] overflow-y-auto shadow-2xl animate-fade-in-up">
             <div className="flex justify-between items-start mb-6">
               <input className="text-2xl font-extrabold text-slate-800 w-full outline-none border-b-2 border-transparent focus:border-blue-500 pb-1 bg-transparent transition-colors" value={editingCard.title} onChange={e => setEditingCard({...editingCard, title: e.target.value})}/>
               <button onClick={() => setEditingCard(null)} className="text-slate-400 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-full w-8 h-8 flex items-center justify-center text-xl font-bold ml-4 transition-colors">✕</button>
             </div>
             
             <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8 mb-8">
                <div>
                  <label className="block text-sm font-bold text-slate-600 mb-2 uppercase tracking-wide">Descripción</label>
                  <textarea className="w-full border border-slate-300 rounded-lg p-3 h-32 outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none transition-shadow bg-slate-50 focus:bg-white" placeholder="Añade una descripción detallada..." value={editingCard.description || ""} onChange={e => setEditingCard({...editingCard, description: e.target.value})} />
                </div>
                <div className="space-y-5">
                  <div>
                    <label className="block text-sm font-bold text-slate-600 mb-2 uppercase tracking-wide">Prioridad</label>
                    <select className="w-full border border-slate-300 rounded-lg p-2.5 outline-none focus:ring-2 focus:ring-blue-500 transition-shadow bg-slate-50 focus:bg-white" value={editingCard.priority || "Normal"} onChange={e => setEditingCard({...editingCard, priority: e.target.value})}>
                      <option value="Baja">Baja</option>
                      <option value="Normal">Normal</option>
                      <option value="Alta">Alta</option>
                      <option value="Crítica">Crítica</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-slate-600 mb-2 uppercase tracking-wide">Vencimiento</label>
                    <input type="date" className="w-full border border-slate-300 rounded-lg p-2.5 outline-none focus:ring-2 focus:ring-blue-500 transition-shadow bg-slate-50 focus:bg-white text-slate-700" value={editingCard.due_date ? editingCard.due_date.split("T")[0] : ""} onChange={e => setEditingCard({...editingCard, due_date: e.target.value})}/>
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-slate-600 mb-2 uppercase tracking-wide">Etiquetas</label>
                    <input type="text" className="w-full border border-slate-300 rounded-lg p-2.5 outline-none focus:ring-2 focus:ring-blue-500 transition-shadow bg-slate-50 focus:bg-white" placeholder="Ej: Análisis, Revisión..." value={editingCard.tags || ""} onChange={e => setEditingCard({...editingCard, tags: e.target.value})}/>
                  </div>
                </div>
             </div>

             <div className="border-t border-slate-200 pt-6 mb-8 bg-slate-50 -mx-4 sm:-mx-8 px-4 sm:px-8 pb-6">
                <h3 className="font-extrabold text-slate-800 mb-4">Registro de Tiempo</h3>
                <div className="flex flex-col sm:flex-row gap-3 mb-4">
                  <input type="number" placeholder="Horas" value={newLogHours} onChange={e => setNewLogHours(e.target.value)} className="border border-slate-300 p-2.5 rounded-lg w-full sm:w-24 outline-none focus:ring-2 focus:ring-blue-500 bg-white" min="0.5" step="0.5"/>
                  <input type="text" placeholder="¿Qué has hecho?" value={newLogDesc} onChange={e => setNewLogDesc(e.target.value)} className="border border-slate-300 p-2.5 rounded-lg flex-1 outline-none focus:ring-2 focus:ring-blue-500 bg-white"/>
                  <button onClick={handleLogTime} className="bg-slate-800 text-white px-6 py-2.5 rounded-lg hover:bg-slate-700 font-bold transition-all shadow-sm whitespace-nowrap">Añadir Tiempo</button>
                </div>
                <div className="bg-white p-4 rounded-lg border border-slate-200 max-h-40 overflow-y-auto custom-scrollbar shadow-inner">
                  {timeLogs.length === 0 ? <p className="text-sm text-slate-500 text-center italic">No hay registros de tiempo todavía.</p> : (
                    <ul className="space-y-3">
                      {timeLogs.map((log, index) => (
                        <li key={index} className="text-sm flex justify-between items-center border-b border-slate-100 pb-2 last:border-0 last:pb-0">
                          <span className="text-slate-700">{log.description || "Sin descripción"}</span>
                          <span className="font-extrabold text-blue-600 bg-blue-50 px-2 py-1 rounded-md">{log.hours}h</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
             </div>

             <div className="flex flex-col sm:flex-row justify-end gap-3 pt-2">
               <button onClick={() => setEditingCard(null)} className="px-6 py-3 bg-slate-100 text-slate-700 font-bold rounded-lg hover:bg-slate-200 transition-colors w-full sm:w-auto">Cancelar</button>
               <button onClick={handleSaveCardDetails} className="px-6 py-3 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 transition-all shadow-md hover:shadow-lg w-full sm:w-auto">Guardar Cambios</button>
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