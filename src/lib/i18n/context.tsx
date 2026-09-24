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
    'hero.badge': 'Instant Processing • Zero Upload Time',
    'hero.title1': 'All your',
    'hero.title2': 'Video, Audio & PDF',
    'hero.title3': 'tools in one place.',
    'hero.subtitle':
      'Edit, trim, merge, convert, and process media files instantly with hardware acceleration and complete privacy. No server uploads, no queues, no file limits.',
    'hero.dropzoneTitle': 'Drop any video, audio, or document here',
    'hero.dropzoneSubtitle': 'We will automatically recommend the best tool for your file',
    'hero.shortcuts': 'Quick shortcuts:',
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
    'common.dropzoneClientInfo': 'Processed in your browser • No file size limit',
    'common.changeFile': 'Change File',
    'common.suggestedForFile': 'Suggested tools for this file:',
    'common.open': 'Open',
    'common.download': 'Download File',
    'common.share': 'Share',
    'common.copied': 'Copied!',
    'common.newFile': 'New File',
    'common.processingTitle': 'Processing File',
    'common.processingSub': 'Processing securely in your browser...',
    'common.cancel': 'Cancel',
    'common.privacyGuarantee': 'Your files never leave your computer.',
    'common.successTitle': 'Processing Complete!',
    'common.successBadge': 'Ready',
    'common.successDesc': 'Your file was generated successfully in your browser.',
    'common.chainHeader': 'Continue editing this file with:',
    'common.originalSize': 'Original',
    'common.finalSize': 'Final Size',
    'common.saved': 'Saved',
    'export.pdfDesc': 'PDF Document ready for reading & printing',
    'export.archiveDesc': 'Compressed ZIP archive ready',
    'export.name': 'File Name',
    'export.savings': 'Savings / Comparison',

    // Features / Value Props
    'feature.privacyTitle': 'Total Privacy (0 Bytes Sent to Server)',
    'feature.privacyDesc':
      'Your confidential documents, private voice recordings, and video clips never leave your device. All computation runs locally.',
    'feature.speedTitle': 'No File Limits or Waiting Queues',
    'feature.speedDesc':
      'Never wait to upload multi-gigabyte files. Processing starts instantly using your CPU and GPU hardware acceleration.',
    'feature.chainTitle': 'Chained Workflow Pipeline',
    'feature.chainDesc':
      'Finished trimming a video? Pass it directly to crop, change speed, or extract audio without re-downloading.',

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
    'hero.badge': 'Procesamiento Instantáneo • Cero Esperas',
    'hero.title1': 'Todas tus herramientas de',
    'hero.title2': 'Video, Audio y PDF',
    'hero.title3': 'en un solo lugar.',
    'hero.subtitle':
      'Edita, corta, une, convierte y procesa archivos multimedia al instante con aceleración por hardware y privacidad absoluta. Sin subir archivos, sin colas y sin límites.',
    'hero.dropzoneTitle': 'Arrastra cualquier video, audio o documento aquí',
    'hero.dropzoneSubtitle': 'Detectaremos automáticamente la mejor herramienta para tu archivo',
    'hero.shortcuts': 'Accesos directos:',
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
    'common.dropzoneClientInfo': 'Procesamiento en tu navegador • Sin límite de tamaño',
    'common.changeFile': 'Cambiar Archivo',
    'common.suggestedForFile': 'Herramientas sugeridas para este archivo:',
    'common.open': 'Abrir',
    'common.download': 'Descargar Archivo',
    'common.share': 'Compartir',
    'common.copied': '¡Copiado!',
    'common.newFile': 'Nuevo Archivo',
    'common.processingTitle': 'Procesando Archivo',
    'common.processingSub': 'Procesando de forma segura en tu navegador...',
    'common.cancel': 'Cancelar',
    'common.privacyGuarantee': 'Tus archivos nunca salen de tu ordenador.',
    'common.successTitle': '¡Procesamiento Completado!',
    'common.successBadge': 'Listo',
    'common.successDesc': 'Tu archivo ha sido generado con éxito en tu navegador.',
    'common.chainHeader': 'Continuar editando este archivo con:',
    'common.originalSize': 'Original',
    'common.finalSize': 'Tamaño Final',
    'common.saved': 'Ahorrado',
    'export.pdfDesc': 'Documento PDF listo para lectura e impresión',
    'export.archiveDesc': 'Archivo comprimido ZIP listo',
    'export.name': 'Nombre del Archivo',
    'export.savings': 'Ahorro / Comparación',

    // Features / Value Props
    'feature.privacyTitle': 'Privacidad Total (0 Bytes a Servidor)',
    'feature.privacyDesc':
      'Tus documentos confidenciales, grabaciones de voz y videos personales nunca se transfieren por la red. Todo el cómputo se realiza de forma aislada en tu navegador.',
    'feature.speedTitle': 'Sin Límite de Tamaño ni Colas',
    'feature.speedDesc':
      'No esperes horas subiendo archivos pesados de 2GB. El procesamiento empieza de inmediato aprovechando todos los núcleos de tu CPU y GPU.',
    'feature.chainTitle': 'Flujo de Trabajo Encadenado',
    'feature.chainDesc':
      '¿Terminaste de cortar un video? Pásalo directamente a recortar marco, cambiar velocidad o extraer el audio en MP3 sin tener que descargarlo y volverlo a subir.',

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
