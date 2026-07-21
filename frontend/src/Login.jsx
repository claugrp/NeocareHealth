import { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { GoogleOAuthProvider, GoogleLogin } from "@react-oauth/google";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault(); 
    setError("");

    try {
      const params = new URLSearchParams();
      params.append("username", email);
      params.append("password", password);

      const response = await axios.post("https://neocarehealth.onrender.com/login", params);

      // Guardamos el token y el rol
      localStorage.setItem("token", response.data.access_token);
      localStorage.setItem("role", response.data.role);
      
      navigate("/board");
      
    } catch (err) {
      setError("Credenciales incorrectas. Verifica tu correo y contraseña.");
    }
  };

  // NUEVA FUNCIÓN: Maneja la respuesta exitosa de Google
  const handleGoogleSuccess = async (credentialResponse) => {
    try {
      // 1. Enviamos el token de Google a nuestro backend
      const response = await axios.post("https://neocarehealth.onrender.com/google", {
        token: credentialResponse.credential
      });

      // 2. Guardamos nuestro JWT local y el rol (exactamente igual que el login normal)
      localStorage.setItem("token", response.data.access_token);
      localStorage.setItem("role", response.data.role);
      
      // 3. Redirigimos al tablero
      navigate("/board");
    } catch (err) {
      console.error(err);
      setError("Error al autenticar con Google. Verifica tu configuración en el backend.");
    }
  };

  return (
    // IMPORTANTE: Pon tu Client ID real aquí abajo
    <GoogleOAuthProvider clientId="98713987545-a78mivrv12ddnho5ct32gcujc24vjs1m.apps.googleusercontent.com">
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-xl p-8 space-y-6 border border-slate-100">
          
          {/* Cabecera */}
          <div className="text-center">
            <h1 className="text-3xl font-extrabold text-slate-900">NeoCare Health</h1>
            <p className="text-slate-500 mt-2">Inicia sesión para continuar</p>
          </div>

          {/* Formulario Tradicional */}
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Correo Electrónico</label>
              <input 
                type="email" 
                required
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                placeholder="tu@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Contraseña</label>
              <input 
                type="password" 
                required
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            {/* Mensaje de Error */}
            {error && (
              <div className="text-red-500 text-sm font-medium text-center bg-red-50 p-2 rounded-lg">
                {error}
              </div>
            )}

            <button 
              type="submit" 
              className="w-full bg-blue-600 text-white font-semibold py-2.5 rounded-lg hover:bg-blue-700 transition-colors shadow-sm"
            >
              Entrar al Tablero
            </button>
          </form>

          {/* Separador Visual */}
          <div className="relative flex items-center py-2">
            <div className="flex-grow border-t border-slate-200"></div>
            <span className="flex-shrink-0 mx-4 text-slate-400 text-sm">O continúa con</span>
            <div className="flex-grow border-t border-slate-200"></div>
          </div>

          {/* Botón de Google REAL */}
          <div className="flex justify-center">
            <GoogleLogin
              onSuccess={handleGoogleSuccess}
              onError={() => setError("Fallo al conectar con Google")}
              useOneTap
            />
          </div>

        </div>
      </div>
    </GoogleOAuthProvider>
  );
}