import React from 'react';import{createRoot}from 'react-dom/client';import App from './App';import './styles.css';
createRoot(document.getElementById('root')!).render(<React.StrictMode><App/></React.StrictMode>);
if('serviceWorker'in navigator&&import.meta.env.PROD)navigator.serviceWorker.register('/sw.js').catch(()=>{});
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();
 (window as unknown as{__installPrompt:Event}).__installPrompt=e;
 window.dispatchEvent(new Event('tradingo-installable'))});
