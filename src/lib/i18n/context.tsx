'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';

export type Language = 'en' | 'es';

interface I18nContextType {
  lang: Language;
  setLang: (l: Language) => void;
  t: (key: string) => string;
}

export const translations: Record<Language, Record<string, string>> = {
  en: {
    // Header & Nav
    'nav.video': 'Video Tools',
    'nav.audio': 'Audio Tools',
    'nav.pdf': 'PDF Tools',
    'nav.converters': 'Converters',
    'nav.utilities': 'Utilities',
    'nav.search': 'Search tools...',
    'nav.screenRecord': 'Record Screen',
    'nav.offline': 'Private',

    // Hero
    'hero.badge': 'Local-first media workstation',
    'hero.title1': 'Edit video, audio and PDFs',
    'hero.title2': 'without uploading',
    'hero.title3': 'a single file.',
    'hero.subtitle':
      'Every tool runs inside your browser, on your own hardware. Nothing is sent to a server, so there is no account to create, no queue to wait in and no upload limit to hit.',
    'hero.dropzoneTitle': 'Drop a file to get started',
    'hero.dropzoneSubtitle': 'Video, audio, image or PDF. We suggest the right tools for it.',
    'hero.shortcuts': 'Common tasks',
    'hero.trimVideo': 'Trim Video',
    'hero.audioCutter': 'Audio Cutter',
    'hero.mergePdf': 'Merge PDF',
    'hero.screenRecorder': 'Screen Recorder',

    // Common UI
    'common.all': 'All (60+)',
    'common.popular': 'Popular',
    'common.new': 'New',
    'common.pro': 'Pro',
    'common.top': 'Top',
    'common.selectFile': 'Choose File',
    'common.dropzoneClientInfo': 'Processed on this device',
    'common.changeFile': 'Change File',
    'common.suggestedForFile': 'Suggested tools',
    'common.open': 'Open',
    'common.download': 'Download',
    'common.share': 'Copy link',
    'common.copied': 'Copied!',
    'common.newFile': 'New File',
    'common.processingTitle': 'Processing File',
    'common.processingSub': 'Processing securely in your browser...',
    'common.cancel': 'Cancel',
    'common.privacyGuarantee': 'Your files never leave your computer.',
    'common.successTitle': 'Your file is ready',
    'common.successBadge': 'Ready',
    'common.successDesc': 'Generated locally. Nothing left this device.',
    'common.chainHeader': 'Keep working on this file',
    'common.originalSize': 'Original',
    'common.finalSize': 'Final Size',
    'common.saved': 'Saved',
    'export.pdfDesc': 'PDF Document ready for reading & printing',
    'export.archiveDesc': 'Compressed ZIP archive ready',
    'export.name': 'File Name',
    'export.savings': 'Savings / Comparison',

    // Features / Value Props
    'feature.privacyTitle': 'Your files stay on your device',
    'feature.privacyDesc':
      'Documents, recordings and footage are read and written by your browser. There is no server-side copy to leak, retain or delete.',
    'feature.speedTitle': 'No upload, no queue',
    'feature.speedDesc':
      'Work starts the moment you drop a file. Large files are limited only by your machine, not by a plan or a server timeout.',
    'feature.chainTitle': 'Tools hand off to each other',
    'feature.chainDesc':
      'Trim a clip, then send the result straight to crop, speed or audio extraction without downloading it in between.',

    // Footer
    'footer.privacyBadge': 'Absolute Privacy Guaranteed',
    'footer.privacySub': 'All operations run locally in your browser. Your files never leave your device.',
    'footer.zeroUpload': 'Zero Upload',
    'footer.hardwareAccel': 'Hardware Accelerated',
    'footer.copyright': 'UniConverter • By Wildfoxy Studios | Created by Sandy Javier Echevarria Montenegro',
    'footer.love': 'Created by Sandy Javier Echevarria Montenegro • Wildfoxy Studios',
  },
  es: {
    // Header & Nav
    'nav.video': 'Herramientas de Video',
    'nav.audio': 'Herramientas de Audio',
    'nav.pdf': 'Herramientas de PDF',
    'nav.converters': 'Conversores',
    'nav.utilities': 'Utilidades',
    'nav.search': 'Buscar herramientas...',
    'nav.screenRecord': 'Grabar Pantalla',
    'nav.offline': 'Privado',

    // Hero
    'hero.badge': 'Estación multimedia local',
    'hero.title1': 'Edita video, audio y PDF',
    'hero.title2': 'sin subir',
    'hero.title3': 'ni un solo archivo.',
    'hero.subtitle':
      'Cada herramienta se ejecuta en tu navegador, con tu propio equipo. Nada se envía a un servidor: no hay cuenta que crear, colas que esperar ni límites de subida.',
    'hero.dropzoneTitle': 'Suelta un archivo para empezar',
    'hero.dropzoneSubtitle': 'Video, audio, imagen o PDF. Te sugerimos las herramientas adecuadas.',
    'hero.shortcuts': 'Tareas frecuentes',
    'hero.trimVideo': 'Cortar Video',
    'hero.audioCutter': 'Cortador de Audio',
    'hero.mergePdf': 'Unir PDF',
    'hero.screenRecorder': 'Grabar Pantalla',

    // Common UI
    'common.all': 'Todas (60+)',
    'common.popular': 'Popular',
    'common.new': 'Nuevo',
    'common.pro': 'Pro',
    'common.top': 'Top',
    'common.selectFile': 'Seleccionar Archivo',
    'common.dropzoneClientInfo': 'Se procesa en este dispositivo',
    'common.changeFile': 'Cambiar Archivo',
    'common.suggestedForFile': 'Herramientas sugeridas',
    'common.open': 'Abrir',
    'common.download': 'Descargar',
    'common.share': 'Copiar enlace',
    'common.copied': '¡Copiado!',
    'common.newFile': 'Nuevo Archivo',
    'common.processingTitle': 'Procesando Archivo',
    'common.processingSub': 'Procesando de forma segura en tu navegador...',
    'common.cancel': 'Cancelar',
    'common.privacyGuarantee': 'Tus archivos nunca salen de tu ordenador.',
    'common.successTitle': 'Tu archivo está listo',
    'common.successBadge': 'Listo',
    'common.successDesc': 'Generado localmente. Nada salió de este dispositivo.',
    'common.chainHeader': 'Seguir trabajando con este archivo',
    'common.originalSize': 'Original',
    'common.finalSize': 'Tamaño Final',
    'common.saved': 'Ahorrado',
    'export.pdfDesc': 'Documento PDF listo para lectura e impresión',
    'export.archiveDesc': 'Archivo comprimido ZIP listo',
    'export.name': 'Nombre del Archivo',
    'export.savings': 'Ahorro / Comparación',

    // Features / Value Props
    'feature.privacyTitle': 'Tus archivos no salen de tu equipo',
    'feature.privacyDesc':
      'Documentos, grabaciones y videos los lee y escribe tu navegador. No existe una copia en un servidor que pueda filtrarse, conservarse o borrarse.',
    'feature.speedTitle': 'Sin subidas ni colas',
    'feature.speedDesc':
      'El trabajo empieza en cuanto sueltas el archivo. El límite lo pone tu equipo, no un plan de pago ni el tiempo de espera de un servidor.',
    'feature.chainTitle': 'Las herramientas se pasan el archivo',
    'feature.chainDesc':
      'Corta un clip y envía el resultado directamente a recortar, cambiar velocidad o extraer audio, sin descargarlo entre medias.',

    // Footer
    'footer.privacyBadge': 'Privacidad Absoluta Garantizada',
    'footer.privacySub': 'Todo el procesamiento se ejecuta de forma local en tu navegador. Tus archivos nunca salen de tu dispositivo.',
    'footer.zeroUpload': 'Cero Subida',
    'footer.hardwareAccel': 'Aceleración por Hardware',
    'footer.copyright': 'UniConverter • Por Wildfoxy Studios | Creado por Sandy Javier Echevarria Montenegro',
    'footer.love': 'Desarrollado por Sandy Javier Echevarria Montenegro • Wildfoxy Studios',
  },
};

const I18nContext = createContext<I18nContextType>({
  lang: 'en', // DEFAULT IS ENGLISH as requested!
  setLang: () => {},
  t: (key: string) => key,
});

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Language>('en'); // DEFAULT ENGLISH

  useEffect(() => {
    const saved = localStorage.getItem('app_lang') as Language;
    if (saved === 'en' || saved === 'es') {
      setLangState(saved);
    }
  }, []);

  const setLang = (newLang: Language) => {
    setLangState(newLang);
    localStorage.setItem('app_lang', newLang);
  };

  const t = (key: string): string => {
    return translations[lang]?.[key] || translations['en']?.[key] || key;
  };

  return <I18nContext.Provider value={{ lang, setLang, t }}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  return useContext(I18nContext);
}
