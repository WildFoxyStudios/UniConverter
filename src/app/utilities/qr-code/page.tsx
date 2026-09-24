'use client';

import React, { useState, useEffect, useRef } from 'react';
import QRCode from 'qrcode';
import jsQR from 'jsqr';
import {
  QrCode as QrIcon,
  Camera,
  Upload,
  Download,
  Copy,
  ExternalLink,
  Wifi,
  User,
  Globe,
  Check,
  Sparkles,
  Layers,
  StopCircle,
  Mail,
  MapPin,
  MessageSquare,
  Coins,
} from 'lucide-react';
import { ToolHeader } from '@/components/shared/ToolHeader';
import { useI18n } from '@/lib/i18n/context';

type QRMode = 'text' | 'wifi' | 'vcard' | 'email' | 'geo' | 'sms' | 'crypto';

export default function QrCodePage() {
  const { lang } = useI18n();
  const [activeTab, setActiveTab] = useState<'generate' | 'scan'>('generate');

  // Generator states
  const [qrMode, setQrMode] = useState<QRMode>('text');
  const [textValue, setTextValue] = useState<string>('https://uniconverter.wildfoxy.studio');
  const [wifiSsid, setWifiSsid] = useState<string>('');
  const [wifiPass, setWifiPass] = useState<string>('');
  const [wifiType, setWifiType] = useState<string>('WPA');
  const [vcardName, setVcardName] = useState<string>('');
  const [vcardPhone, setVcardPhone] = useState<string>('');
  const [vcardEmail, setVcardEmail] = useState<string>('');

  // Additional pro modes
  const [emailTo, setEmailTo] = useState<string>('');
  const [emailSubject, setEmailSubject] = useState<string>('');
  const [emailBody, setEmailBody] = useState<string>('');
  const [geoLat, setGeoLat] = useState<string>('40.7128');
  const [geoLng, setGeoLng] = useState<string>('-74.0060');
  const [smsPhone, setSmsPhone] = useState<string>('');
  const [smsMsg, setSmsMsg] = useState<string>('');
  const [cryptoCoin, setCryptoCoin] = useState<'bitcoin' | 'ethereum'>('bitcoin');
  const [cryptoAddress, setCryptoAddress] = useState<string>('');
  const [cryptoAmount, setCryptoAmount] = useState<string>('');

  const [fgColor, setFgColor] = useState<string>('#4f46e5');
  const [bgColor, setBgColor] = useState<string>('#ffffff');
  const [errorLevel, setErrorLevel] = useState<'L' | 'M' | 'Q' | 'H'>('M');
  const [margin, setMargin] = useState<number>(2);
  const [logoImage, setLogoImage] = useState<string | null>(null);
  const [logoSize, setLogoSize] = useState<number>(64);

  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Scanner states
  const [scanResult, setScanResult] = useState<string | null>(null);
  const [isScanningCam, setIsScanningCam] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const animationFrameRef = useRef<number | null>(null);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setLogoImage(reader.result);
        setErrorLevel('H');
      }
    };
    reader.readAsDataURL(file);
  };

  // Compute final QR text payload
  const getPayload = (): string => {
    if (qrMode === 'wifi') {
      return `WIFI:S:${wifiSsid};T:${wifiType};P:${wifiPass};;`;
    }
    if (qrMode === 'vcard') {
      return `BEGIN:VCARD\nVERSION:3.0\nFN:${vcardName}\nTEL:${vcardPhone}\nEMAIL:${vcardEmail}\nEND:VCARD`;
    }
    if (qrMode === 'email') {
      const q: string[] = [];
      if (emailSubject) q.push(`subject=${encodeURIComponent(emailSubject)}`);
      if (emailBody) q.push(`body=${encodeURIComponent(emailBody)}`);
      return `mailto:${emailTo}${q.length ? '?' + q.join('&') : ''}`;
    }
    if (qrMode === 'geo') {
      return `https://www.google.com/maps?q=${geoLat},${geoLng}`;
    }
    if (qrMode === 'sms') {
      return `smsto:${smsPhone}:${smsMsg}`;
    }
    if (qrMode === 'crypto') {
      return `${cryptoCoin}:${cryptoAddress}${cryptoAmount ? `?amount=${cryptoAmount}` : ''}`;
    }
    return textValue;
  };

  // Render QR Code onto canvas
  useEffect(() => {
    if (activeTab !== 'generate' || !canvasRef.current) return;
    const payload = getPayload();
    if (!payload.trim()) return;

    const effectiveErrorLevel = logoImage ? 'H' : errorLevel;

    QRCode.toCanvas(
      canvasRef.current,
      payload,
      {
        width: 320,
        margin,
        color: {
          dark: fgColor,
          light: bgColor,
        },
        errorCorrectionLevel: effectiveErrorLevel,
      },
      (error) => {
        if (error) {
          console.error('QR Render error:', error);
          return;
        }

        if (logoImage && canvasRef.current) {
          const canvas = canvasRef.current;
          const ctx = canvas.getContext('2d');
          if (!ctx) return;

          const img = new Image();
          img.onload = () => {
            const size = Math.min(84, Math.max(40, logoSize));
            const x = (canvas.width - size) / 2;
            const y = (canvas.height - size) / 2;
            const pad = 6;

            // Rounded badge background
            ctx.fillStyle = bgColor;
            ctx.beginPath();
            ctx.roundRect(x - pad, y - pad, size + pad * 2, size + pad * 2, 12);
            ctx.fill();
            ctx.strokeStyle = fgColor;
            ctx.lineWidth = 1.5;
            ctx.stroke();

            // Clip and draw logo image
            ctx.save();
            ctx.beginPath();
            ctx.roundRect(x, y, size, size, 8);
            ctx.clip();
            ctx.drawImage(img, x, y, size, size);
            ctx.restore();
          };
          img.src = logoImage;
        }
      }
    );
  }, [activeTab, qrMode, textValue, wifiSsid, wifiPass, wifiType, vcardName, vcardPhone, vcardEmail, fgColor, bgColor, errorLevel, margin, logoImage, logoSize]);

  // Download QR as PNG
  const downloadPng = () => {
    if (!canvasRef.current) return;
    const url = canvasRef.current.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `uniconverter_qr_${Date.now()}.png`;
    a.click();
  };

  // Download QR as SVG
  const downloadSvg = async () => {
    const payload = getPayload();
    try {
      const svgString = await QRCode.toString(payload, {
        type: 'svg',
        margin,
        color: {
          dark: fgColor,
          light: bgColor,
        },
        errorCorrectionLevel: errorLevel,
      });
      const blob = new Blob([svgString], { type: 'image/svg+xml' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `uniconverter_qr_${Date.now()}.svg`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error(err);
    }
  };

  // Scan from uploaded image file
  const handleScanFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(img, 0, 0);
      const imgData = ctx.getImageData(0, 0, img.width, img.height);
      const code = jsQR(imgData.data, img.width, img.height);
      if (code) {
        setScanResult(code.data);
      } else {
        alert(lang === 'es' ? 'No se detectó ningún código QR en la imagen.' : 'No QR code detected in the image.');
      }
    };
    img.src = URL.createObjectURL(file);
  };

  // Start webcam scanner
  const startCameraScanner = async () => {
    setIsScanningCam(true);
    setScanResult(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
        requestAnimationFrame(tickCamScan);
      }
    } catch (err) {
      console.error(err);
      alert(lang === 'es' ? 'Permiso de cámara denegado o no disponible.' : 'Camera access denied or unavailable.');
      setIsScanningCam(false);
    }
  };

  const stopCameraScanner = () => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach((track) => track.stop());
      videoRef.current.srcObject = null;
    }
    setIsScanningCam(false);
  };

  const tickCamScan = () => {
    if (!videoRef.current || videoRef.current.readyState !== videoRef.current.HAVE_ENOUGH_DATA) {
      animationFrameRef.current = requestAnimationFrame(tickCamScan);
      return;
    }

    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const code = jsQR(imgData.data, canvas.width, canvas.height);

    if (code) {
      setScanResult(code.data);
      stopCameraScanner();
      return;
    }

    animationFrameRef.current = requestAnimationFrame(tickCamScan);
  };

  useEffect(() => {
    return () => {
      stopCameraScanner();
    };
  }, []);

  const handleCopy = () => {
    if (!scanResult) return;
    navigator.clipboard.writeText(scanResult);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const isUrl = (str: string) => {
    try {
      new URL(str);
      return true;
    } catch {
      return false;
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <ToolHeader
        title={lang === 'es' ? 'Generador y Lector de Códigos QR' : 'QR Code Generator & Scanner'}
        description={
          lang === 'es'
            ? 'Crea códigos QR personalizados para enlaces, WiFi o contactos con colores y descarga en PNG/SVG, o escanea con tu cámara.'
            : 'Generate styled QR codes for URLs, WiFi, or contacts with custom colors in PNG/SVG, or scan via webcam.'
        }
        category="utilities"
        categoryName={lang === 'es' ? 'Utilidades' : 'Utilities'}
        currentToolId="qr-code"
      />

      {/* Tabs */}
      <div className="flex items-center justify-center gap-3 mb-8">
        <button
          onClick={() => {
            stopCameraScanner();
            setActiveTab('generate');
          }}
          className={`flex items-center gap-2 px-6 py-2.5 rounded-2xl text-sm font-bold transition-all cursor-pointer ${
            activeTab === 'generate'
              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/25 scale-105'
              : 'bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-800'
          }`}
        >
          <QrIcon className="w-4 h-4" />
          <span>{lang === 'es' ? 'Crear Código QR' : 'Generate QR'}</span>
        </button>

        <button
          onClick={() => setActiveTab('scan')}
          className={`flex items-center gap-2 px-6 py-2.5 rounded-2xl text-sm font-bold transition-all cursor-pointer ${
            activeTab === 'scan'
              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/25 scale-105'
              : 'bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-800'
          }`}
        >
          <Camera className="w-4 h-4" />
          <span>{lang === 'es' ? 'Escanear QR' : 'Scan QR'}</span>
        </button>
      </div>

      {activeTab === 'generate' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start animate-in fade-in duration-200">
          {/* Form Options */}
          <div className="lg:col-span-7 space-y-6 bg-zinc-900/60 border border-zinc-800 p-6 rounded-3xl backdrop-blur-xl">
            {/* Mode switch */}
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-7 gap-1.5 p-1.5 bg-zinc-950 rounded-2xl border border-zinc-800">
              <button
                onClick={() => setQrMode('text')}
                className={`flex items-center justify-center gap-1 py-2 px-1 rounded-xl text-[11px] font-semibold transition cursor-pointer ${
                  qrMode === 'text' ? 'bg-indigo-600 text-white' : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Globe className="w-3.5 h-3.5" />
                <span>URL</span>
              </button>
              <button
                onClick={() => setQrMode('wifi')}
                className={`flex items-center justify-center gap-1 py-2 px-1 rounded-xl text-[11px] font-semibold transition cursor-pointer ${
                  qrMode === 'wifi' ? 'bg-indigo-600 text-white' : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Wifi className="w-3.5 h-3.5" />
                <span>Wi-Fi</span>
              </button>
              <button
                onClick={() => setQrMode('vcard')}
                className={`flex items-center justify-center gap-1 py-2 px-1 rounded-xl text-[11px] font-semibold transition cursor-pointer ${
                  qrMode === 'vcard' ? 'bg-indigo-600 text-white' : 'text-zinc-400 hover:text-white'
                }`}
              >
                <User className="w-3.5 h-3.5" />
                <span>vCard</span>
              </button>
              <button
                onClick={() => setQrMode('email')}
                className={`flex items-center justify-center gap-1 py-2 px-1 rounded-xl text-[11px] font-semibold transition cursor-pointer ${
                  qrMode === 'email' ? 'bg-indigo-600 text-white' : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Email</span>
              </button>
              <button
                onClick={() => setQrMode('geo')}
                className={`flex items-center justify-center gap-1 py-2 px-1 rounded-xl text-[11px] font-semibold transition cursor-pointer ${
                  qrMode === 'geo' ? 'bg-indigo-600 text-white' : 'text-zinc-400 hover:text-white'
                }`}
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>GPS</span>
              </button>
              <button
                onClick={() => setQrMode('sms')}
                className={`flex items-center justify-center gap-1 py-2 px-1 rounded-xl text-[11px] font-semibold transition cursor-pointer ${
                  qrMode === 'sms' ? 'bg-indigo-600 text-white' : 'text-zinc-400 hover:text-white'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>SMS</span>
              </button>
              <button
                onClick={() => setQrMode('crypto')}
                className={`flex items-center justify-center gap-1 py-2 px-1 rounded-xl text-[11px] font-semibold transition cursor-pointer col-span-3 sm:col-span-1 ${
                  qrMode === 'crypto' ? 'bg-indigo-600 text-white' : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Coins className="w-3.5 h-3.5" />
                <span>Crypto</span>
              </button>
            </div>

            {/* Inputs based on mode */}
            {qrMode === 'text' && (
              <div>
                <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2 block">
                  {lang === 'es' ? 'Enlace o Texto a Codificar' : 'Link or Text to Encode'}
                </label>
                <textarea
                  rows={3}
                  value={textValue}
                  onChange={(e) => setTextValue(e.target.value)}
                  placeholder="https://example.com"
                  className="w-full px-4 py-3 bg-zinc-950 border border-zinc-800 rounded-xl text-white text-sm focus:border-indigo-500 focus:outline-none transition resize-none font-mono"
                />
              </div>
            )}

            {qrMode === 'wifi' && (
              <div className="space-y-3">
                <div>
                  <label className="text-xs font-semibold text-zinc-400 mb-1 block">
                    {lang === 'es' ? 'Nombre de Red (SSID)' : 'Network Name (SSID)'}
                  </label>
                  <input
                    type="text"
                    value={wifiSsid}
                    onChange={(e) => setWifiSsid(e.target.value)}
                    placeholder="MiCasa_WiFi"
                    className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-white text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-zinc-400 mb-1 block">
                    {lang === 'es' ? 'Contraseña' : 'Password'}
                  </label>
                  <input
                    type="text"
                    value={wifiPass}
                    onChange={(e) => setWifiPass(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-white text-sm focus:border-indigo-500 focus:outline-none font-mono"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-zinc-400 mb-1 block">
                    {lang === 'es' ? 'Seguridad' : 'Security'}
                  </label>
                  <select
                    value={wifiType}
                    onChange={(e) => setWifiType(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-white text-sm focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="WPA">WPA / WPA2 / WPA3</option>
                    <option value="WEP">WEP</option>
                    <option value="nopass">Sin Contraseña (Open)</option>
                  </select>
                </div>
              </div>
            )}

            {qrMode === 'vcard' && (
              <div className="space-y-3">
                <div>
                  <label className="text-xs font-semibold text-zinc-400 mb-1 block">
                    {lang === 'es' ? 'Nombre Completo' : 'Full Name'}
                  </label>
                  <input
                    type="text"
                    value={vcardName}
                    onChange={(e) => setVcardName(e.target.value)}
                    placeholder="Sandy Echevarria"
                    className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-white text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-zinc-400 mb-1 block">
                      {lang === 'es' ? 'Teléfono' : 'Phone'}
                    </label>
                    <input
                      type="tel"
                      value={vcardPhone}
                      onChange={(e) => setVcardPhone(e.target.value)}
                      placeholder="+1 234 567 890"
                      className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-white text-sm focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-zinc-400 mb-1 block">
                      Email
                    </label>
                    <input
                      type="email"
                      value={vcardEmail}
                      onChange={(e) => setVcardEmail(e.target.value)}
                      placeholder="contact@wildfoxy.studio"
                      className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-white text-sm focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            )}

            {qrMode === 'email' && (
              <div className="space-y-3">
                <div>
                  <label className="text-xs font-semibold text-zinc-400 mb-1 block">
                    {lang === 'es' ? 'Destinatario (Email)' : 'Recipient Email'}
                  </label>
                  <input
                    type="email"
                    value={emailTo}
                    onChange={(e) => setEmailTo(e.target.value)}
                    placeholder="hello@example.com"
                    className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-white text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-zinc-400 mb-1 block">
                    {lang === 'es' ? 'Asunto' : 'Subject'}
                  </label>
                  <input
                    type="text"
                    value={emailSubject}
                    onChange={(e) => setEmailSubject(e.target.value)}
                    placeholder="Consulta / Contacto"
                    className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-white text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-zinc-400 mb-1 block">
                    {lang === 'es' ? 'Cuerpo del Mensaje' : 'Message Body'}
                  </label>
                  <textarea
                    rows={2}
                    value={emailBody}
                    onChange={(e) => setEmailBody(e.target.value)}
                    placeholder="Escribe tu mensaje..."
                    className="w-full px-3.5 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-white text-xs focus:border-indigo-500 focus:outline-none resize-none"
                  />
                </div>
              </div>
            )}

            {qrMode === 'geo' && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-zinc-400 mb-1 block">
                      {lang === 'es' ? 'Latitud' : 'Latitude'}
                    </label>
                    <input
                      type="text"
                      value={geoLat}
                      onChange={(e) => setGeoLat(e.target.value)}
                      placeholder="40.7128"
                      className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-white text-sm font-mono focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-zinc-400 mb-1 block">
                      {lang === 'es' ? 'Longitud' : 'Longitude'}
                    </label>
                    <input
                      type="text"
                      value={geoLng}
                      onChange={(e) => setGeoLng(e.target.value)}
                      placeholder="-74.0060"
                      className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-white text-sm font-mono focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                </div>
                <p className="text-[11px] text-zinc-500">
                  {lang === 'es'
                    ? 'Genera un enlace compatible con Google Maps, Apple Maps y GPS móviles.'
                    : 'Generates a link compatible with Google Maps, Apple Maps, and mobile GPS.'}
                </p>
              </div>
            )}

            {qrMode === 'sms' && (
              <div className="space-y-3">
                <div>
                  <label className="text-xs font-semibold text-zinc-400 mb-1 block">
                    {lang === 'es' ? 'Número de Teléfono' : 'Phone Number'}
                  </label>
                  <input
                    type="tel"
                    value={smsPhone}
                    onChange={(e) => setSmsPhone(e.target.value)}
                    placeholder="+34600112233"
                    className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-white text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-zinc-400 mb-1 block">
                    {lang === 'es' ? 'Mensaje SMS' : 'SMS Message'}
                  </label>
                  <textarea
                    rows={2}
                    value={smsMsg}
                    onChange={(e) => setSmsMsg(e.target.value)}
                    placeholder="Hola, me gustaría más información..."
                    className="w-full px-3.5 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-white text-xs focus:border-indigo-500 focus:outline-none resize-none"
                  />
                </div>
              </div>
            )}

            {qrMode === 'crypto' && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-zinc-400 mb-1 block">
                      Criptomoneda
                    </label>
                    <select
                      value={cryptoCoin}
                      onChange={(e) => setCryptoCoin(e.target.value as 'bitcoin' | 'ethereum')}
                      className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-white text-sm focus:border-indigo-500 focus:outline-none"
                    >
                      <option value="bitcoin">Bitcoin (BTC)</option>
                      <option value="ethereum">Ethereum (ETH)</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-zinc-400 mb-1 block">
                      {lang === 'es' ? 'Monto (Opcional)' : 'Amount (Optional)'}
                    </label>
                    <input
                      type="text"
                      value={cryptoAmount}
                      onChange={(e) => setCryptoAmount(e.target.value)}
                      placeholder="0.05"
                      className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-white text-sm font-mono focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-semibold text-zinc-400 mb-1 block">
                    {lang === 'es' ? 'Dirección de Billetera (Wallet)' : 'Wallet Address'}
                  </label>
                  <input
                    type="text"
                    value={cryptoAddress}
                    onChange={(e) => setCryptoAddress(e.target.value)}
                    placeholder="bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh"
                    className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-white text-xs font-mono focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>
            )}

            {/* Custom Styling Controls */}
            <div className="pt-4 border-t border-zinc-800 grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-zinc-400 mb-1.5 block">
                  {lang === 'es' ? 'Color de Puntos (QR)' : 'Foreground Color'}
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={fgColor}
                    onChange={(e) => setFgColor(e.target.value)}
                    className="w-9 h-9 rounded-xl border border-zinc-700 bg-transparent cursor-pointer"
                  />
                  <span className="text-xs font-mono text-zinc-300">{fgColor}</span>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-zinc-400 mb-1.5 block">
                  {lang === 'es' ? 'Color de Fondo' : 'Background Color'}
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={bgColor}
                    onChange={(e) => setBgColor(e.target.value)}
                    className="w-9 h-9 rounded-xl border border-zinc-700 bg-transparent cursor-pointer"
                  />
                  <span className="text-xs font-mono text-zinc-300">{bgColor}</span>
                </div>
              </div>
            </div>

            {/* Center Logo Upload Control */}
            <div className="pt-4 border-t border-zinc-800 space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-zinc-300 flex items-center gap-1.5">
                  <span>{lang === 'es' ? 'Logotipo o Icono Central' : 'Center Brand Logo'}</span>
                  <span className="text-[10px] text-indigo-400 font-mono font-bold bg-indigo-500/10 px-1.5 py-0.5 rounded border border-indigo-500/20">PRO</span>
                </label>
                {logoImage && (
                  <button
                    onClick={() => setLogoImage(null)}
                    className="text-xs text-rose-400 hover:text-rose-300 cursor-pointer"
                  >
                    {lang === 'es' ? 'Quitar Logo' : 'Remove Logo'}
                  </button>
                )}
              </div>

              {!logoImage ? (
                <label className="flex flex-col items-center justify-center p-4 border border-dashed border-zinc-750 hover:border-indigo-500/60 rounded-2xl bg-zinc-950/60 hover:bg-zinc-900/40 transition-colors cursor-pointer group">
                  <div className="w-8 h-8 rounded-xl bg-zinc-900 flex items-center justify-center text-zinc-400 group-hover:text-indigo-400 mb-1.5">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-medium text-zinc-300 group-hover:text-white">
                    {lang === 'es' ? 'Seleccionar imagen o logo (PNG, JPG, SVG)' : 'Select image or logo (PNG, JPG, SVG)'}
                  </span>
                  <span className="text-[10px] text-zinc-500 mt-0.5">
                    {lang === 'es' ? 'Se incrustará en el centro manteniendo lectura perfecta' : 'Will be centered with high error correction'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleLogoUpload}
                    className="hidden"
                  />
                </label>
              ) : (
                <div className="flex items-center gap-4 p-3 bg-zinc-950/80 rounded-2xl border border-zinc-800">
                  <img src={logoImage} alt="Logo preview" className="w-12 h-12 object-contain rounded-xl bg-white p-1 border border-zinc-700 shrink-0" />
                  <div className="flex-1 space-y-1">
                    <div className="flex justify-between text-xs text-zinc-400">
                      <span>{lang === 'es' ? 'Tamaño del logo:' : 'Logo size:'}</span>
                      <span className="font-mono text-indigo-400 font-bold">{logoSize}px</span>
                    </div>
                    <input
                      type="range"
                      min={40}
                      max={84}
                      value={logoSize}
                      onChange={(e) => setLogoSize(parseInt(e.target.value))}
                      className="w-full h-1.5 bg-zinc-800 rounded-lg cursor-pointer accent-indigo-500"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Canvas Preview & Export */}
          <div className="lg:col-span-5 flex flex-col items-center justify-center p-6 bg-zinc-900/60 border border-zinc-800 rounded-3xl backdrop-blur-xl">
            <div className="p-4 bg-white rounded-2xl shadow-2xl mb-6">
              <canvas ref={canvasRef} className="rounded-lg shadow-sm" />
            </div>

            <div className="grid grid-cols-2 gap-3 w-full">
              <button
                onClick={downloadPng}
                className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-lg shadow-indigo-600/25 transition cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>PNG (Alta Res)</span>
              </button>

              <button
                onClick={downloadSvg}
                className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-zinc-800 hover:bg-zinc-750 text-white font-bold text-xs border border-zinc-700 transition cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>SVG (Vector)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'scan' && (
        <div className="max-w-2xl mx-auto space-y-6 animate-in fade-in duration-200">
          <div className="p-8 bg-zinc-900/60 border border-zinc-800 rounded-3xl backdrop-blur-xl flex flex-col items-center">
            {/* Camera feed or Video preview */}
            {isScanningCam ? (
              <div className="relative w-full aspect-video bg-black rounded-2xl overflow-hidden mb-6 border-2 border-indigo-500 shadow-2xl flex items-center justify-center">
                <video ref={videoRef} className="w-full h-full object-cover" />
                <div className="absolute inset-0 border-2 border-indigo-400/50 m-8 rounded-xl pointer-events-none animate-pulse" />
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center p-8 text-center mb-6">
                <QrIcon className="w-16 h-16 text-indigo-400 mb-3" />
                <h3 className="text-base font-bold text-white mb-1">
                  {lang === 'es' ? 'Escanea con tu cámara o sube un archivo' : 'Scan with camera or upload image file'}
                </h3>
                <p className="text-xs text-zinc-400 max-w-sm">
                  {lang === 'es'
                    ? 'Apunta tu cámara web a cualquier código QR para leerlo de forma instantánea y privada en tu navegador.'
                    : 'Point your camera at any QR code to scan it instantly and privately in your browser.'}
                </p>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-center gap-3">
              {isScanningCam ? (
                <button
                  onClick={stopCameraScanner}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition cursor-pointer"
                >
                  <StopCircle className="w-4 h-4" />
                  <span>{lang === 'es' ? 'Detener Cámara' : 'Stop Camera'}</span>
                </button>
              ) : (
                <button
                  onClick={startCameraScanner}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-lg shadow-indigo-600/25 transition cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                  <span>{lang === 'es' ? 'Escanear con Cámara' : 'Scan with Webcam'}</span>
                </button>
              )}

              <label className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-750 text-zinc-200 text-xs font-bold border border-zinc-700 transition cursor-pointer">
                <Upload className="w-4 h-4" />
                <span>{lang === 'es' ? 'Subir Imagen QR' : 'Upload QR Image'}</span>
                <input type="file" accept="image/*" onChange={handleScanFile} className="hidden" />
              </label>
            </div>
          </div>

          {/* Scan result display */}
          {scanResult && (
            <div className="p-6 bg-zinc-900 border border-emerald-500/40 rounded-3xl shadow-2xl animate-in slide-in-from-bottom-2 duration-200">
              <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold uppercase tracking-wider mb-2">
                <Check className="w-4 h-4" />
                <span>{lang === 'es' ? 'Código QR Detectado' : 'QR Code Decoded'}</span>
              </div>
              <div className="p-4 bg-zinc-950 rounded-xl border border-zinc-800 font-mono text-sm text-zinc-200 break-all select-all mb-4">
                {scanResult}
              </div>

              <div className="flex items-center gap-3">
                <button
                  onClick={handleCopy}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-750 text-white text-xs font-semibold transition cursor-pointer"
                >
                  {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  <span>{copied ? (lang === 'es' ? '¡Copiado!' : 'Copied!') : (lang === 'es' ? 'Copiar Contenido' : 'Copy Text')}</span>
                </button>

                {isUrl(scanResult) && (
                  <a
                    href={scanResult}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-md transition"
                  >
                    <ExternalLink className="w-4 h-4" />
                    <span>{lang === 'es' ? 'Abrir Enlace' : 'Open Link'}</span>
                  </a>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
