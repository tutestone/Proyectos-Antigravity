'use client';

import React, { useState, useEffect } from 'react';
import { CheckCircle } from 'lucide-react';
import dashboardStyles from '../dashboard.module.css';
import styles from './config.module.css';

export default function ConfiguracionPage() {
  const [activeTab, setActiveTab] = useState<'test' | 'prod'>('test');
  
  // Test Credentials State
  const [testPublicKey, setTestPublicKey] = useState('');
  const [testAccessToken, setTestAccessToken] = useState('');
  
  // Prod Credentials State
  const [prodPublicKey, setProdPublicKey] = useState('');
  const [prodAccessToken, setProdAccessToken] = useState('');

  const [saved, setSaved] = useState(false);

  // Cargar credenciales desde las variables de entorno para mostrar las actuales
  useEffect(() => {
    // Solo como demo visual para el cliente (las de env están en el servidor y public,
    // pero podemos leer NEXT_PUBLIC_MP_PUBLIC_KEY en el frontend)
    setTestPublicKey(process.env.NEXT_PUBLIC_MP_PUBLIC_KEY || '');
  }, []);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    // Aquí iría la lógica para guardar estas credenciales en la base de datos (Supabase)
    // asociado al usuario/negocio activo.
    
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className={styles.container}>
      <div className={dashboardStyles.pageHeader}>
        <h1 className={dashboardStyles.pageTitle}>Configuración de Plataforma</h1>
      </div>

      <div className={styles.tabs}>
        <button 
          className={`${styles.tab} ${activeTab === 'test' ? styles.activeTab : ''}`}
          onClick={() => setActiveTab('test')}
        >
          Credenciales de Prueba (Test)
        </button>
        <button 
          className={`${styles.tab} ${activeTab === 'prod' ? styles.activeTab : ''}`}
          onClick={() => setActiveTab('prod')}
        >
          Credenciales de Producción
        </button>
      </div>

      <div className={styles.card}>
        <h2 className={styles.cardTitle}>
          {activeTab === 'test' ? 'Entorno de Pruebas' : 'Entorno Real (Producción)'}
        </h2>
        <p className={styles.cardSubtitle}>
          {activeTab === 'test' 
            ? 'Usá estas credenciales para realizar pagos de prueba sin dinero real. Podés generar tarjetas de prueba desde tu panel de MercadoPago.'
            : '¡Cuidado! Estas credenciales procesarán pagos reales con dinero verdadero.'}
        </p>

        <form onSubmit={handleSave}>
          <div className={styles.formGroup}>
            <label htmlFor="publicKey">Public Key</label>
            <input 
              id="publicKey"
              type="text" 
              placeholder={activeTab === 'test' ? "TEST-..." : "APP_USR-..."}
              value={activeTab === 'test' ? testPublicKey : prodPublicKey}
              onChange={(e) => activeTab === 'test' ? setTestPublicKey(e.target.value) : setProdPublicKey(e.target.value)}
              required
            />
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="accessToken">Access Token</label>
            <input 
              id="accessToken"
              type="password" 
              placeholder={activeTab === 'test' ? "TEST-..." : "APP_USR-..."}
              value={activeTab === 'test' ? testAccessToken : prodAccessToken}
              onChange={(e) => activeTab === 'test' ? setTestAccessToken(e.target.value) : setProdAccessToken(e.target.value)}
              required
            />
          </div>

          <button type="submit" className={`btn-primary ${styles.saveBtn}`}>
            Guardar Credenciales
          </button>

          {saved && (
            <div className={styles.successMsg}>
              <CheckCircle size={20} />
              Configuración guardada correctamente.
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
