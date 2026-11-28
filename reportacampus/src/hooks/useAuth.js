// useAuth — login, registro, sesión y cierre de sesión con Supabase Auth.
// Lo instancio UNA sola vez en App.jsx y lo comparto con AuthContext.
// Si no hay llaves, uso el respaldo local para poder probar la app.
import { useCallback, useEffect, useState } from 'react';
import { haySupabase, supabase } from '../lib/supabase';
import { escribir, guardarValor, hashTexto, leer, leerValor, nuevoId } from '../lib/local';

const esEmailValido = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());

const validar = ({ email, password }) => {
  if (!esEmailValido(email)) throw new Error('Escribe un correo válido.');
  if (!password || password.length < 6) throw new Error('La contraseña debe tener al menos 6 caracteres.');
};

const traducirError = (mensaje = '') => {
  if (mensaje === 'Invalid login credentials') return 'Correo o contraseña incorrectos.';
  if (mensaje.includes('Email not confirmed')) return 'Primero confirma tu correo (revisa tu bandeja de entrada).';
  if (mensaje.includes('already registered')) return 'Ese correo ya está registrado.';
  return mensaje || 'Ocurrió un error, intenta otra vez.';
};

export const useAuth = () => {
  const [usuario, setUsuario] = useState(null); // { id, email }
  const [cargando, setCargando] = useState(true);

  // Sesión inicial + escucha de cambios (así al reabrir la app sigo logueado)
  useEffect(() => {
    if (haySupabase) {
      let activo = true;
      supabase.auth.getSession().then(({ data }) => {
        if (!activo) return;
        const u = data.session?.user;
        setUsuario(u ? { id: u.id, email: u.email } : null);
        setCargando(false);
      });
      const { data: sub } = supabase.auth.onAuthStateChange((_evento, session) => {
        const u = session?.user;
        setUsuario(u ? { id: u.id, email: u.email } : null);
      });
      return () => {
        activo = false;
        sub.subscription.unsubscribe();
      };
    }
    const id = leerValor('_sesion');
    const u = id ? leer('_usuarios').find((x) => x.id === id) : null;
    setUsuario(u ? { id: u.id, email: u.email } : null);
    setCargando(false);
  }, []);

  const login = useCallback(async ({ email, password }) => {
    validar({ email, password });
    const correo = email.trim().toLowerCase();
    if (haySupabase) {
      const { error } = await supabase.auth.signInWithPassword({ email: correo, password });
      if (error) throw new Error(traducirError(error.message));
      return;
    }
    const hash = await hashTexto(password);
    const u = leer('_usuarios').find((x) => x.email === correo && x.hash === hash);
    if (!u) throw new Error('Correo o contraseña incorrectos.');
    guardarValor('_sesion', u.id);
    setUsuario({ id: u.id, email: u.email });
  }, []);

  // Devuelve { requiereConfirmacion } cuando Supabase exige confirmar el correo
  const registrar = useCallback(async ({ email, password }) => {
    validar({ email, password });
    const correo = email.trim().toLowerCase();
    if (haySupabase) {
      const { data, error } = await supabase.auth.signUp({ email: correo, password });
      if (error) throw new Error(traducirError(error.message));
      return { requiereConfirmacion: !data.session };
    }
    const usuarios = leer('_usuarios');
    if (usuarios.some((x) => x.email === correo)) throw new Error('Ese correo ya está registrado.');
    const nuevo = { id: nuevoId(), email: correo, hash: await hashTexto(password) };
    escribir('_usuarios', [...usuarios, nuevo]);
    guardarValor('_sesion', nuevo.id);
    setUsuario({ id: nuevo.id, email: correo });
    return { requiereConfirmacion: false };
  }, []);

  const logout = useCallback(async () => {
    if (haySupabase) await supabase.auth.signOut();
    guardarValor('_sesion', null);
    setUsuario(null);
  }, []);

  return { usuario, cargando, modo: haySupabase ? 'supabase' : 'local', login, registrar, logout };
};

export default useAuth;
