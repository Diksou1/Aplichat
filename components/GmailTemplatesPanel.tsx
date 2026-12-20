import React, { useEffect, useMemo, useState } from 'react';
import { Check, FileText, Plus, Trash2, X } from 'lucide-react';
import { API_BASE_URL } from '../constants/api';

export type GmailTemplatePurpose = 'cobro' | 'campana' | 'general';

export interface GmailMessageTemplate {
  id: string;
  name: string;
  purpose: GmailTemplatePurpose;
  subject: string;
  bodyHtml: string;
  bodyText?: string;
  designId?: string;
  updatedAt: number;
  createdAt: number;
}

interface GmailTemplatesPanelProps {
  token?: string;
  slotId?: string;
  onClose: () => void;
}

const SAMPLE: Record<string, string> = {
  '{nombre}': 'Pierre Acuña',
  '{empresa}': 'Tu Empresa',
  '{monto}': 'S/ 250.00',
  '{deuda_total}': 'S/ 250.00',
  '{fecha_vencimiento}': '15/09/2026',
  '{nro_documento}': 'F001-00482',
  '{dias_atraso}': '5',
};

type Design = {
  id: string;
  name: string;
  purpose: GmailTemplatePurpose;
  blurb: string;
  subject: string;
  bodyHtml: string;
};

const DESIGNS: Design[] = [
  {
    id: 'cobro-azul',
    name: 'Cobro claro',
    purpose: 'cobro',
    blurb: 'Tabla de montos, tono amable',
    subject: 'Recordatorio de pago — {nro_documento}',
    bodyHtml: `<div style="font-family:Segoe UI,Arial,sans-serif;max-width:560px;margin:0 auto;color:#202124;line-height:1.55"><div style="border-top:4px solid #1a73e8;padding:20px 0 8px"><div style="font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#5f6368">{empresa}</div><h1 style="margin:8px 0 0;font-size:22px;font-weight:600">Recordatorio de pago</h1></div><p style="margin:20px 0 12px">Hola <strong>{nombre}</strong>,</p><p style="margin:0 0 16px">Te recordamos un pendiente por <strong>{monto}</strong> con vencimiento el <strong>{fecha_vencimiento}</strong>.</p><table style="width:100%;border-collapse:collapse;margin:0 0 20px;background:#f8f9fa"><tr><td style="padding:10px 14px;border-bottom:1px solid #e8eaed;color:#5f6368;width:40%">Documento</td><td style="padding:10px 14px;border-bottom:1px solid #e8eaed;font-weight:600">{nro_documento}</td></tr><tr><td style="padding:10px 14px;border-bottom:1px solid #e8eaed;color:#5f6368">Monto</td><td style="padding:10px 14px;border-bottom:1px solid #e8eaed;font-weight:600">{monto}</td></tr><tr><td style="padding:10px 14px;color:#5f6368">Vence</td><td style="padding:10px 14px;font-weight:600">{fecha_vencimiento}</td></tr></table><p style="margin:24px 0 0;font-size:13px;color:#5f6368">Saludos,<br/><strong style="color:#202124">{empresa}</strong></p></div>`,
  },
  {
    id: 'cobro-urgencia',
    name: 'Cobro urgente',
    purpose: 'cobro',
    blurb: 'Destaca el importe pendiente',
    subject: 'Aviso: pago vencido {nro_documento}',
    bodyHtml: `<div style="font-family:Georgia,serif;max-width:560px;margin:0 auto;color:#1b1b1b;line-height:1.6"><p style="margin:0 0 4px;font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#666">Cobranza · {empresa}</p><h1 style="margin:0 0 20px;font-size:26px;font-weight:400">Tu pago está pendiente</h1><p>Estimado/a {nombre},</p><p>Registramos <strong>{dias_atraso} día(s)</strong> de atraso sobre <strong>{nro_documento}</strong> por <strong>{deuda_total}</strong>.</p><div style="margin:20px 0;padding:16px 18px;border-left:3px solid #b3261e;background:#fce8e6"><div style="font-size:12px;text-transform:uppercase;letter-spacing:.06em;color:#8c1d18">Importe pendiente</div><div style="font-size:28px;margin-top:4px">{deuda_total}</div></div><p style="margin:28px 0 0;font-size:14px">Atentamente,<br/>{empresa}</p></div>`,
  },
  {
    id: 'cobro-minimal',
    name: 'Cobro minimal',
    purpose: 'cobro',
    blurb: 'Corto y directo',
    subject: '{empresa}: pendiente {monto}',
    bodyHtml: `<div style="font-family:Segoe UI,Arial,sans-serif;max-width:520px;margin:0 auto;color:#202124;line-height:1.5"><p style="margin:0 0 16px;font-size:13px;color:#5f6368">{empresa}</p><p style="margin:0 0 12px;font-size:18px;font-weight:600">Hola {nombre}</p><p style="margin:0 0 16px">Tienes un saldo de <strong>{deuda_total}</strong> (doc. {nro_documento}) con vencimiento <strong>{fecha_vencimiento}</strong>.</p><p style="margin:0;font-size:13px;color:#5f6368">Gracias por tu atención.</p></div>`,
  },
  {
    id: 'cobro-formal',
    name: 'Aviso formal',
    purpose: 'cobro',
    blurb: 'Tono legal / corporativo',
    subject: 'Comunicación formal de cobranza — {nro_documento}',
    bodyHtml: `<div style="font-family:Times New Roman,serif;max-width:560px;margin:0 auto;color:#111;line-height:1.6;border:1px solid #222;padding:28px"><div style="text-align:center;border-bottom:2px solid #111;padding-bottom:12px;margin-bottom:18px"><div style="font-size:11px;letter-spacing:.2em;text-transform:uppercase">Comunicación oficial</div><div style="font-size:18px;margin-top:6px;font-weight:700">{empresa}</div></div><p>Señor(a) <strong>{nombre}</strong>:</p><p>Por medio de la presente se le notifica la existencia de una obligación pendiente de pago:</p><p style="margin:16px 0;padding:12px;border:1px solid #ccc"><strong>Documento:</strong> {nro_documento}<br/><strong>Importe:</strong> {deuda_total}<br/><strong>Vencimiento:</strong> {fecha_vencimiento}<br/><strong>Días de atraso:</strong> {dias_atraso}</p><p>Se solicita regularizar la situación a la mayor brevedad.</p><p style="margin-top:28px">Atentamente,<br/><strong>{empresa}</strong></p></div>`,
  },
  {
    id: 'cobro-ultima',
    name: 'Último aviso',
    purpose: 'cobro',
    blurb: 'Alta urgencia, último llamado',
    subject: 'ÚLTIMO AVISO — {nro_documento} ({deuda_total})',
    bodyHtml: `<div style="font-family:Segoe UI,Arial,sans-serif;max-width:560px;margin:0 auto;color:#202124"><div style="background:#b3261e;color:#fff;padding:18px 22px"><div style="font-size:11px;letter-spacing:.16em;text-transform:uppercase;opacity:.9">Acción requerida</div><h1 style="margin:6px 0 0;font-size:22px;font-weight:700">Último aviso de pago</h1></div><div style="padding:22px;border:1px solid #f9dedc;border-top:0"><p style="margin:0 0 12px">Hola <strong>{nombre}</strong>,</p><p style="margin:0 0 14px">Tu documento <strong>{nro_documento}</strong> lleva <strong>{dias_atraso} día(s)</strong> de atraso. El saldo es <strong>{deuda_total}</strong>.</p><div style="text-align:center;margin:22px 0;padding:14px;background:#202124;color:#fff;font-weight:700;letter-spacing:.04em">REGULARIZAR HOY</div><p style="margin:0;font-size:13px;color:#5f6368">Si ya pagaste, ignora este mensaje. — {empresa}</p></div></div>`,
  },
  {
    id: 'cobro-cta',
    name: 'Cobro con botón',
    purpose: 'cobro',
    blurb: 'Incluye llamada a pagar',
    subject: 'Paga {monto} — {nro_documento}',
    bodyHtml: `<div style="font-family:Segoe UI,Arial,sans-serif;max-width:560px;margin:0 auto;color:#202124;line-height:1.55"><p style="margin:0 0 4px;font-size:12px;color:#5f6368">{empresa}</p><h1 style="margin:0 0 14px;font-size:22px;font-weight:600">Hola {nombre}</h1><p style="margin:0 0 16px">Tienes un pago pendiente de <strong>{monto}</strong> que vence el <strong>{fecha_vencimiento}</strong>.</p><table style="width:100%;background:#f1f3f4;margin:0 0 20px"><tr><td style="padding:14px"><div style="font-size:12px;color:#5f6368">Documento {nro_documento}</div><div style="font-size:26px;font-weight:700;margin-top:4px">{deuda_total}</div></td></tr></table><div style="text-align:center;margin:8px 0 20px"><span style="display:inline-block;background:#0b57d0;color:#fff;padding:12px 28px;font-weight:600;font-size:14px">Pagar ahora</span></div><p style="margin:0;font-size:12px;color:#5f6368">Al conectar el ERP, este aviso saldrá solo cuando haya deuda.</p></div>`,
  },
  {
    id: 'cobro-suave',
    name: 'Recordatorio suave',
    purpose: 'cobro',
    blurb: 'Verde calmado, amigable',
    subject: 'Un recordatorio amable de {empresa}',
    bodyHtml: `<div style="font-family:Segoe UI,Arial,sans-serif;max-width:540px;margin:0 auto;background:#f0f7f4;padding:28px 24px;color:#1b4332;line-height:1.55"><div style="font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#2d6a4f;margin-bottom:8px">{empresa}</div><h1 style="margin:0 0 14px;font-size:22px;font-weight:600;color:#081c15">Solo un recordatorio</h1><p style="margin:0 0 12px">Hola {nombre},</p><p style="margin:0 0 16px">Detectamos un saldo de <strong>{monto}</strong> (doc. {nro_documento}) con fecha <strong>{fecha_vencimiento}</strong>.</p><p style="margin:0;font-size:13px;color:#2d6a4f">Cuando puedas, te agradecemos regularizarlo. ¡Gracias!</p></div>`,
  },
  {
    id: 'cobro-factura',
    name: 'Estilo factura',
    purpose: 'cobro',
    blurb: 'Resumen tipo comprobante',
    subject: 'Resumen de deuda {nro_documento}',
    bodyHtml: `<div style="font-family:Segoe UI,Arial,sans-serif;max-width:560px;margin:0 auto;color:#202124"><div style="display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2px solid #202124;padding-bottom:12px;margin-bottom:18px"><div><div style="font-size:11px;color:#5f6368;text-transform:uppercase">De</div><div style="font-weight:700;font-size:16px">{empresa}</div></div><div style="text-align:right"><div style="font-size:11px;color:#5f6368;text-transform:uppercase">Para</div><div style="font-weight:600">{nombre}</div></div></div><table style="width:100%;border-collapse:collapse;font-size:13px"><tr style="background:#f8f9fa"><td style="padding:10px;border:1px solid #dadce0">Documento</td><td style="padding:10px;border:1px solid #dadce0;text-align:right">{nro_documento}</td></tr><tr><td style="padding:10px;border:1px solid #dadce0">Vencimiento</td><td style="padding:10px;border:1px solid #dadce0;text-align:right">{fecha_vencimiento}</td></tr><tr><td style="padding:10px;border:1px solid #dadce0">Días atraso</td><td style="padding:10px;border:1px solid #dadce0;text-align:right">{dias_atraso}</td></tr><tr style="background:#e8f0fe"><td style="padding:12px;border:1px solid #dadce0;font-weight:700">Total</td><td style="padding:12px;border:1px solid #dadce0;text-align:right;font-weight:700;font-size:16px">{deuda_total}</td></tr></table><p style="margin:18px 0 0;font-size:12px;color:#5f6368">Generado para cobranza automática vía ERP.</p></div>`,
  },
  {
    id: 'cobro-oscuro',
    name: 'Cobro oscuro',
    purpose: 'cobro',
    blurb: 'Fondo oscuro premium',
    subject: '{empresa} · saldo {deuda_total}',
    bodyHtml: `<div style="font-family:Segoe UI,Arial,sans-serif;max-width:560px;margin:0 auto;background:#111827;color:#f9fafb;padding:28px 24px;line-height:1.55"><div style="font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#9ca3af">{empresa}</div><h1 style="margin:10px 0 16px;font-size:24px;font-weight:600">Hola {nombre}</h1><p style="margin:0 0 18px;color:#d1d5db">Tu cuenta muestra un saldo pendiente de:</p><div style="font-size:32px;font-weight:700;margin:0 0 8px">{deuda_total}</div><div style="font-size:13px;color:#9ca3af;margin:0 0 20px">Doc. {nro_documento} · Vence {fecha_vencimiento} · {dias_atraso} día(s)</div><p style="margin:0;font-size:13px;color:#9ca3af">Gracias por mantenerte al día.</p></div>`,
  },
  {
    id: 'cobro-pasos',
    name: 'Cobro en pasos',
    purpose: 'cobro',
    blurb: 'Guía simple de qué hacer',
    subject: 'Cómo regularizar {nro_documento}',
    bodyHtml: `<div style="font-family:Segoe UI,Arial,sans-serif;max-width:560px;margin:0 auto;color:#202124;line-height:1.5"><h1 style="font-size:20px;margin:0 0 8px">Hola {nombre}</h1><p style="margin:0 0 18px;color:#5f6368">Saldo <strong style="color:#202124">{deuda_total}</strong> · {nro_documento}</p><div style="margin:0 0 10px;padding:12px;border-left:4px solid #0b57d0;background:#f8f9fa"><strong>1.</strong> Revisa el vencimiento ({fecha_vencimiento})</div><div style="margin:0 0 10px;padding:12px;border-left:4px solid #0b57d0;background:#f8f9fa"><strong>2.</strong> Realiza el pago de {monto}</div><div style="margin:0 0 18px;padding:12px;border-left:4px solid #0b57d0;background:#f8f9fa"><strong>3.</strong> Conserva tu constancia</div><p style="margin:0;font-size:13px;color:#5f6368">— {empresa}</p></div>`,
  },
  {
    id: 'campana-banner',
    name: 'Campaña banner',
    purpose: 'campana',
    blurb: 'Cabecera azul promocional',
    subject: '{empresa}: una novedad para ti, {nombre}',
    bodyHtml: `<div style="font-family:Segoe UI,Arial,sans-serif;max-width:560px;margin:0 auto;color:#202124"><div style="background:#0b57d0;color:#fff;padding:28px 24px"><div style="font-size:12px;opacity:.85;letter-spacing:.1em;text-transform:uppercase">Campaña</div><h1 style="margin:8px 0 0;font-size:24px;font-weight:600">Hola {nombre}</h1></div><div style="padding:24px;border:1px solid #e8eaed;border-top:0"><p style="margin:0 0 14px;line-height:1.55">Queremos compartir contigo una novedad de <strong>{empresa}</strong>.</p><p style="margin:0;line-height:1.55;color:#5f6368">Edita el asunto y guarda: el diseño ya está listo para enviar.</p></div></div>`,
  },
  {
    id: 'campana-suave',
    name: 'Campaña suave',
    purpose: 'campana',
    blurb: 'Estilo editorial claro',
    subject: 'Para {nombre}, de parte de {empresa}',
    bodyHtml: `<div style="font-family:Georgia,serif;max-width:540px;margin:0 auto;color:#1b1b1b;line-height:1.65"><p style="font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#888;margin:0 0 12px">{empresa}</p><h1 style="font-weight:400;font-size:28px;margin:0 0 18px">Una invitación para ti</h1><p style="margin:0 0 14px">Hola {nombre},</p><p style="margin:0 0 14px">Preparamos algo especial y quisimos avisarte primero.</p><p style="margin:24px 0 0;font-size:14px;color:#666">Con cariño,<br/>{empresa}</p></div>`,
  },
  {
    id: 'campana-oferta',
    name: 'Oferta destacada',
    purpose: 'campana',
    blurb: 'Bloque de oferta grande',
    subject: 'Oferta exclusiva para {nombre}',
    bodyHtml: `<div style="font-family:Segoe UI,Arial,sans-serif;max-width:560px;margin:0 auto;color:#202124"><div style="background:linear-gradient(135deg,#0b57d0,#174ea6);color:#fff;padding:32px 24px;text-align:center"><div style="font-size:12px;letter-spacing:.12em;text-transform:uppercase;opacity:.85">{empresa}</div><h1 style="margin:10px 0;font-size:28px">Oferta para ti</h1><p style="margin:0;opacity:.9">Hola {nombre}, no te la pierdas.</p></div><div style="padding:24px;text-align:center;border:1px solid #e8eaed;border-top:0"><p style="margin:0 0 16px;color:#5f6368">Guarda este diseño y personaliza el asunto de tu campaña.</p><span style="display:inline-block;background:#202124;color:#fff;padding:12px 24px;font-weight:600">Ver más</span></div></div>`,
  },
  {
    id: 'campana-lanzamiento',
    name: 'Lanzamiento',
    purpose: 'campana',
    blurb: 'Anuncio de novedad / producto',
    subject: '{empresa} presenta algo nuevo para {nombre}',
    bodyHtml: `<div style="font-family:Segoe UI,Arial,sans-serif;max-width:560px;margin:0 auto;color:#202124"><div style="padding:8px 0;border-top:3px solid #202124"></div><p style="margin:0 0 6px;font-size:11px;letter-spacing:.18em;text-transform:uppercase;color:#5f6368">Nuevo · {empresa}</p><h1 style="margin:0 0 16px;font-size:28px;font-weight:700;line-height:1.2">Acaba de llegar</h1><p style="margin:0 0 14px;line-height:1.55">Hola <strong>{nombre}</strong>,</p><p style="margin:0 0 22px;line-height:1.55;color:#444">Tenemos una novedad lista para ti. Sé de los primeros en conocerla.</p><div style="text-align:left;margin:0 0 20px"><span style="display:inline-block;background:#202124;color:#fff;padding:12px 22px;font-weight:600;font-size:14px">Descubrir ahora</span></div><p style="margin:0;font-size:12px;color:#5f6368">Equipo {empresa}</p></div>`,
  },
  {
    id: 'campana-descuento',
    name: 'Descuento grande',
    purpose: 'campana',
    blurb: 'Precio tachado + ahorro visual',
    subject: '{nombre}, tu descuento de {empresa} te espera',
    bodyHtml: `<div style="font-family:Segoe UI,Arial,sans-serif;max-width:560px;margin:0 auto;color:#202124;text-align:center"><div style="background:#fff3e0;padding:28px 24px;border:1px solid #ffe0b2"><div style="font-size:12px;letter-spacing:.1em;text-transform:uppercase;color:#e65100">{empresa}</div><div style="font-size:48px;font-weight:800;margin:12px 0 4px;color:#e65100;line-height:1">%</div><h1 style="margin:0 0 10px;font-size:22px">Oferta por tiempo limitado</h1><p style="margin:0;color:#5f6368">Hola {nombre}, activa tu beneficio antes de que expire.</p></div><div style="padding:22px;border:1px solid #e8eaed;border-top:0"><p style="margin:0 0 16px;line-height:1.55">Personaliza el asunto y guarda. Ideal para promos del ERP o marketing.</p><span style="display:inline-block;background:#e65100;color:#fff;padding:12px 26px;font-weight:700">Aprovechar oferta</span></div></div>`,
  },
  {
    id: 'campana-evento',
    name: 'Invitación evento',
    purpose: 'campana',
    blurb: 'Fecha destacada tipo invite',
    subject: '{nombre}, te invitamos — {empresa}',
    bodyHtml: `<div style="font-family:Georgia,serif;max-width:520px;margin:0 auto;color:#1b1b1b;border:1px solid #dadce0;padding:28px 26px"><div style="text-align:center;margin-bottom:20px"><div style="font-size:11px;letter-spacing:.2em;text-transform:uppercase;color:#888">{empresa}</div><h1 style="margin:10px 0 0;font-size:26px;font-weight:400">Estás invitado</h1></div><p style="margin:0 0 14px;line-height:1.6">Hola {nombre},</p><p style="margin:0 0 18px;line-height:1.6">Nos encantaría contar contigo en nuestro próximo evento.</p><div style="background:#f8f9fa;padding:16px 18px;margin:0 0 20px;text-align:center"><div style="font-size:12px;color:#5f6368;text-transform:uppercase;letter-spacing:.08em">Fecha</div><div style="font-size:20px;margin-top:4px">{fecha_vencimiento}</div></div><p style="margin:0;font-size:14px;text-align:center;color:#666">Confirma tu asistencia · {empresa}</p></div>`,
  },
  {
    id: 'campana-urgencia',
    name: 'Solo por hoy',
    purpose: 'campana',
    blurb: 'Urgencia comercial corta',
    subject: 'Hoy termina: {empresa} para {nombre}',
    bodyHtml: `<div style="font-family:Segoe UI,Arial,sans-serif;max-width:560px;margin:0 auto;color:#202124"><div style="background:#202124;color:#fff;padding:16px 22px;font-size:13px;letter-spacing:.06em;text-transform:uppercase;text-align:center">Termina pronto</div><div style="padding:26px 24px;border:1px solid #e8eaed;border-top:0"><h1 style="margin:0 0 12px;font-size:24px;font-weight:700">Hola {nombre}</h1><p style="margin:0 0 16px;line-height:1.55;color:#444">Esta campaña de <strong>{empresa}</strong> está por cerrar. No dejes pasar la oportunidad.</p><div style="text-align:center;margin:20px 0"><span style="display:inline-block;background:#b3261e;color:#fff;padding:12px 28px;font-weight:700">Ver antes de que expire</span></div><p style="margin:0;font-size:12px;color:#5f6368;text-align:center">Si ya participaste, ignora este aviso.</p></div></div>`,
  },
  {
    id: 'campana-beneficios',
    name: 'Lista de beneficios',
    purpose: 'campana',
    blurb: 'Tres puntos claros + CTA',
    subject: '{empresa}: beneficios para {nombre}',
    bodyHtml: `<div style="font-family:Segoe UI,Arial,sans-serif;max-width:560px;margin:0 auto;color:#202124"><p style="margin:0 0 4px;font-size:12px;color:#5f6368">{empresa}</p><h1 style="margin:0 0 8px;font-size:22px;font-weight:600">Hecho para ti, {nombre}</h1><p style="margin:0 0 18px;color:#5f6368;line-height:1.5">Por qué vale la pena mirar esto ahora:</p><div style="margin:0 0 10px;padding:12px 14px;background:#e8f0fe;border-left:4px solid #0b57d0"><strong>1.</strong> Atención prioritaria</div><div style="margin:0 0 10px;padding:12px 14px;background:#f8f9fa;border-left:4px solid #0b57d0"><strong>2.</strong> Condiciones especiales</div><div style="margin:0 0 20px;padding:12px 14px;background:#f8f9fa;border-left:4px solid #0b57d0"><strong>3.</strong> Soporte de {empresa}</div><span style="display:inline-block;background:#0b57d0;color:#fff;padding:11px 22px;font-weight:600;font-size:14px">Quiero saber más</span></div>`,
  },
  {
    id: 'campana-split',
    name: 'Dos columnas',
    purpose: 'campana',
    blurb: 'Texto + bloque lateral',
    subject: 'Novedad {empresa} · {nombre}',
    bodyHtml: `<div style="font-family:Segoe UI,Arial,sans-serif;max-width:560px;margin:0 auto;color:#202124"><table style="width:100%;border-collapse:collapse"><tr><td style="width:58%;vertical-align:top;padding:22px 18px 22px 0"><div style="font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:#5f6368;margin-bottom:8px">{empresa}</div><h1 style="margin:0 0 12px;font-size:22px;font-weight:600">Hola {nombre}</h1><p style="margin:0 0 16px;line-height:1.55;color:#444">Una campaña pensada para destacar tu mensaje principal sin distracciones.</p><span style="display:inline-block;background:#202124;color:#fff;padding:10px 18px;font-size:13px;font-weight:600">Ver detalles</span></td><td style="width:42%;vertical-align:top;background:#0b57d0;color:#fff;padding:28px 18px;text-align:center"><div style="font-size:12px;opacity:.85;text-transform:uppercase;letter-spacing:.08em">Destacado</div><div style="font-size:26px;font-weight:700;margin-top:10px;line-height:1.2">Tu promo aquí</div></td></tr></table></div>`,
  },
  {
    id: 'campana-oscuro',
    name: 'Campaña oscura',
    purpose: 'campana',
    blurb: 'Look premium en negro',
    subject: '{empresa} · exclusivo para {nombre}',
    bodyHtml: `<div style="font-family:Segoe UI,Arial,sans-serif;max-width:560px;margin:0 auto;background:#0f172a;color:#f8fafc;padding:32px 26px;line-height:1.55"><div style="font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:#94a3b8">{empresa}</div><h1 style="margin:12px 0 14px;font-size:26px;font-weight:600">Hola {nombre}</h1><p style="margin:0 0 20px;color:#cbd5e1">Una pieza de campaña con presencia. Ideal para lanzamientos o clientes VIP.</p><div style="text-align:left"><span style="display:inline-block;background:#f8fafc;color:#0f172a;padding:12px 22px;font-weight:700;font-size:14px">Explorar</span></div></div>`,
  },
  {
    id: 'campana-reengagement',
    name: 'Te extrañamos',
    purpose: 'campana',
    blurb: 'Reactivación de clientes',
    subject: '{nombre}, volvemos a saludarte — {empresa}',
    bodyHtml: `<div style="font-family:Segoe UI,Arial,sans-serif;max-width:540px;margin:0 auto;color:#202124;padding:8px 0"><div style="background:#f0f7f4;padding:28px 24px;border-radius:0"><p style="margin:0 0 6px;font-size:12px;color:#2d6a4f;letter-spacing:.08em;text-transform:uppercase">{empresa}</p><h1 style="margin:0 0 14px;font-size:24px;font-weight:600;color:#081c15">¿Seguimos en contacto?</h1><p style="margin:0 0 14px;line-height:1.55">Hola {nombre}, hace tiempo que no nos vemos y quisimos escribirte.</p><p style="margin:0 0 20px;line-height:1.55;color:#2d6a4f">Hay algo nuevo esperándote cuando quieras volver.</p><span style="display:inline-block;background:#2d6a4f;color:#fff;padding:11px 22px;font-weight:600">Volver a mirar</span></div></div>`,
  },
  {
    id: 'general-neutro',
    name: 'Aviso general',
    purpose: 'general',
    blurb: 'Comunicado formal simple',
    subject: 'Mensaje de {empresa}',
    bodyHtml: `<div style="font-family:Segoe UI,Arial,sans-serif;max-width:560px;margin:0 auto;color:#202124;line-height:1.55"><h1 style="font-size:20px;margin:0 0 16px;font-weight:600">Hola {nombre}</h1><p style="margin:0 0 14px">Te escribimos desde <strong>{empresa}</strong> con información importante.</p><p style="margin:0;color:#5f6368;font-size:13px">Este diseño sirve para avisos generales (no solo cobros).</p></div>`,
  },
  {
    id: 'general-tarjeta',
    name: 'Tarjeta limpia',
    purpose: 'general',
    blurb: 'Bloque centrado con borde',
    subject: '{empresa} · aviso para {nombre}',
    bodyHtml: `<div style="font-family:Segoe UI,Arial,sans-serif;max-width:480px;margin:0 auto;border:1px solid #e8eaed;padding:28px 24px;color:#202124"><div style="font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:#5f6368;margin-bottom:10px">{empresa}</div><p style="margin:0 0 12px;font-size:17px;font-weight:600">Hola {nombre}</p><p style="margin:0;line-height:1.55;color:#444">Gracias por tu preferencia. Aquí va nuestro mensaje.</p></div>`,
  },
  {
    id: 'general-newsletter',
    name: 'Boletín',
    purpose: 'general',
    blurb: 'Cabecera + cuerpo tipo newsletter',
    subject: 'Novedades de {empresa}',
    bodyHtml: `<div style="font-family:Segoe UI,Arial,sans-serif;max-width:560px;margin:0 auto;color:#202124"><div style="background:#f8f9fa;padding:20px 24px;border-bottom:1px solid #e8eaed"><div style="font-weight:700">{empresa}</div><div style="font-size:12px;color:#5f6368;margin-top:2px">Boletín para {nombre}</div></div><div style="padding:24px"><h1 style="margin:0 0 12px;font-size:20px">Lo nuevo esta semana</h1><p style="margin:0;line-height:1.55;color:#444">Usa este diseño para comunicados generales o actualizaciones.</p></div></div>`,
  },
];

function authHeaders(token?: string, slotId?: string): HeadersInit {
  const h: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) h.Authorization = `Bearer ${token}`;
  if (slotId) h['x-slot-id'] = slotId;
  try {
    const raw = localStorage.getItem('crm_auth');
    const auth = raw ? JSON.parse(raw) : null;
    if (!h.Authorization && auth?.token) h.Authorization = `Bearer ${auth.token}`;
    if (auth?.company?.id) h['x-company-id'] = String(auth.company.id);
  } catch {
    /* ignore */
  }
  return h;
}

function applySample(html: string): string {
  let out = html;
  for (const [k, v] of Object.entries(SAMPLE)) out = out.split(k).join(v);
  return out;
}

function stripHtml(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export const GmailTemplatesPanel: React.FC<GmailTemplatesPanelProps> = ({
  token,
  slotId = 'slot-1',
  onClose,
}) => {
  const [templates, setTemplates] = useState<GmailMessageTemplate[]>([]);
  const [tab, setTab] = useState<'lista' | 'editar'>('lista');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [purpose, setPurpose] = useState<GmailTemplatePurpose>('cobro');
  const [designId, setDesignId] = useState<string>('cobro-azul');
  const [subject, setSubject] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const designsForPurpose = useMemo(
    () => DESIGNS.filter((d) => d.purpose === purpose),
    [purpose]
  );

  const selectedDesign = useMemo(
    () => DESIGNS.find((d) => d.id === designId) || designsForPurpose[0] || DESIGNS[0],
    [designId, designsForPurpose]
  );

  const bodyHtml = selectedDesign?.bodyHtml || '';
  const previewHtml = useMemo(() => applySample(bodyHtml), [bodyHtml]);
  const previewSubject = useMemo(
    () => applySample(subject || selectedDesign?.subject || '(sin asunto)'),
    [subject, selectedDesign]
  );

  const load = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/gmail/templates`, {
        headers: authHeaders(token, slotId),
      });
      if (!res.ok) return;
      const data = await res.json();
      setTemplates(Array.isArray(data.templates) ? data.templates : []);
    } catch {
      /* ignore */
    }
  };

  useEffect(() => {
    void load();
  }, [token, slotId]);

  useEffect(() => {
    if (!designsForPurpose.some((d) => d.id === designId) && designsForPurpose[0]) {
      setDesignId(designsForPurpose[0].id);
      if (!subject.trim()) setSubject(designsForPurpose[0].subject);
    }
  }, [purpose]);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setPurpose('cobro');
    setDesignId('cobro-azul');
    setSubject(DESIGNS.find((d) => d.id === 'cobro-azul')?.subject || '');
    setError('');
  };

  const openCreate = () => {
    resetForm();
    setTab('editar');
  };

  const pickDesign = (d: Design) => {
    setDesignId(d.id);
    setPurpose(d.purpose);
    setSubject((prev) => (prev.trim() ? prev : d.subject));
    if (!name.trim()) setName(d.name);
  };

  const openEdit = (t: GmailMessageTemplate) => {
    setEditingId(t.id);
    setName(t.name);
    setPurpose(t.purpose || 'cobro');
    const match =
      DESIGNS.find((d) => d.id === t.designId) ||
      DESIGNS.find((d) => d.bodyHtml === t.bodyHtml) ||
      DESIGNS.find((d) => d.purpose === (t.purpose || 'cobro'));
    setDesignId(match?.id || 'cobro-azul');
    setSubject(t.subject);
    setError('');
    setTab('editar');
  };

  const save = async () => {
    setError('');
    if (!name.trim()) {
      setError('Pon un nombre a la plantilla.');
      return;
    }
    if (!selectedDesign) {
      setError('Elige un diseño.');
      return;
    }
    const finalSubject = (subject.trim() || selectedDesign.subject).trim();
    setBusy(true);
    try {
      const res = await fetch(`${API_BASE_URL}/gmail/templates`, {
        method: 'POST',
        headers: authHeaders(token, slotId),
        body: JSON.stringify({
          id: editingId || undefined,
          name: name.trim(),
          purpose,
          subject: finalSubject,
          bodyHtml: selectedDesign.bodyHtml,
          bodyText: stripHtml(selectedDesign.bodyHtml),
          designId: selectedDesign.id,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'No se pudo guardar');
      await load();
      setTab('lista');
      resetForm();
    } catch (e: any) {
      setError(e?.message || 'Error al guardar');
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: string) => {
    if (!window.confirm('¿Eliminar esta plantilla?')) return;
    try {
      await fetch(`${API_BASE_URL}/gmail/templates/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: authHeaders(token, slotId),
      });
      await load();
    } catch {
      /* ignore */
    }
  };

  const designLabel = (id?: string) => DESIGNS.find((d) => d.id === id)?.name || 'Personalizado';

  return (
    <div className="absolute inset-0 z-[120] flex flex-col bg-[#f3f3f3] text-[#1b1b1b]">
      <div className="shrink-0 flex items-center justify-between gap-3 px-4 py-3 border-b border-[#e1dfdd] bg-white">
        <div className="min-w-0">
          <div className="text-[15px] font-semibold truncate">Plantillas de mensajes · Gmail</div>
          <div className="text-[12px] text-[#605e5c] truncate">
            Elige un diseño según el uso (cobro, campaña o general)
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {tab === 'lista' ? (
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-[13px] font-medium bg-[#0b57d0] text-white hover:bg-[#0842a0]"
            >
              <Plus className="w-4 h-4" /> Nueva
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setTab('lista');
                resetForm();
              }}
              className="px-3 py-2 text-[13px] border border-[#c8c6c4] bg-white hover:bg-[#f5f5f5]"
            >
              Volver
            </button>
          )}
          <button type="button" onClick={onClose} className="p-2 hover:bg-[#f1f3f4] text-[#444746]" aria-label="Cerrar">
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {tab === 'lista' ? (
        <div className="flex-1 overflow-y-auto p-4">
          {!templates.length ? (
            <div className="bg-white border border-[#e1dfdd] p-8 text-center text-[13px] text-[#605e5c]">
              Aún no hay plantillas. Crea una y selecciona un diseño visual.
            </div>
          ) : (
            <div className="bg-white border border-[#e1dfdd]">
              <div className="grid grid-cols-[1fr_90px_140px_1fr_56px] gap-2 px-3 py-2 bg-[#faf9f8] border-b border-[#edebe9] text-[10px] font-bold uppercase text-[#605e5c]">
                <span>Nombre</span>
                <span>Uso</span>
                <span>Diseño</span>
                <span>Asunto</span>
                <span />
              </div>
              {templates.map((t) => (
                <div
                  key={t.id}
                  className="grid grid-cols-[1fr_90px_140px_1fr_56px] gap-2 items-center px-3 py-2.5 border-b border-[#edebe9] text-[13px]"
                >
                  <button
                    type="button"
                    className="text-left font-medium text-[#0b57d0] hover:underline truncate"
                    onClick={() => openEdit(t)}
                  >
                    {t.name}
                  </button>
                  <span className="text-[11px] uppercase text-[#605e5c]">{t.purpose}</span>
                  <span className="truncate text-[#444746]">{designLabel(t.designId)}</span>
                  <span className="truncate text-[#444746]">{t.subject}</span>
                  <button
                    type="button"
                    title="Eliminar"
                    onClick={() => void remove(t.id)}
                    className="p-1.5 justify-self-end hover:bg-[#fde7e9] text-[#a4262c]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-2">
          <div className="overflow-y-auto border-r border-[#e1dfdd] bg-white p-4 space-y-4">
            <label className="block">
              <span className="text-[11px] font-bold uppercase text-[#605e5c]">Nombre interno</span>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full border border-[#c8c6c4] px-3 py-2 text-[13px] outline-none focus:border-[#0b57d0]"
                placeholder="Ej. Cobro amable"
              />
            </label>

            <div>
              <span className="text-[11px] font-bold uppercase text-[#605e5c]">¿Para qué es?</span>
              <div className="mt-1 flex flex-wrap gap-2">
                {(
                  [
                    ['cobro', 'Cobro / deuda'],
                    ['campana', 'Campaña'],
                    ['general', 'General'],
                  ] as const
                ).map(([k, label]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setPurpose(k)}
                    className={`px-3 py-1.5 text-[12px] border ${
                      purpose === k
                        ? 'border-[#0b57d0] bg-[#e8f0fe] text-[#0b57d0]'
                        : 'border-[#c8c6c4] bg-white text-[#444746]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="text-[11px] font-bold uppercase text-[#605e5c]">Elige el diseño</span>
              <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
                {designsForPurpose.map((d) => {
                  const active = designId === d.id;
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => pickDesign(d)}
                      className={`text-left border overflow-hidden bg-[#faf9f8] transition-colors ${
                        active ? 'border-[#0b57d0] ring-1 ring-[#0b57d0]' : 'border-[#e1dfdd] hover:border-[#0b57d0]/60'
                      }`}
                    >
                      <div className="h-[120px] overflow-hidden bg-[#e8eaed] pointer-events-none relative">
                        <div
                          className="origin-top-left scale-[0.42] w-[238%] p-3 bg-white"
                          dangerouslySetInnerHTML={{ __html: applySample(d.bodyHtml) }}
                        />
                        {active && (
                          <div className="absolute top-2 right-2 w-6 h-6 bg-[#0b57d0] text-white flex items-center justify-center">
                            <Check className="w-4 h-4" />
                          </div>
                        )}
                      </div>
                      <div className="p-2.5 border-t border-[#e1dfdd]">
                        <div className="text-[13px] font-semibold">{d.name}</div>
                        <div className="text-[11px] text-[#605e5c] mt-0.5">{d.blurb}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="block">
              <span className="text-[11px] font-bold uppercase text-[#605e5c]">Asunto del correo</span>
              <input
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="mt-1 w-full border border-[#c8c6c4] px-3 py-2 text-[13px] outline-none focus:border-[#0b57d0]"
                placeholder="Puedes usar {nombre}, {monto}, …"
              />
              <div className="mt-1.5 text-[11px] text-[#605e5c]">
                Variables: {'{nombre}'} {'{empresa}'} {'{monto}'} {'{deuda_total}'} {'{fecha_vencimiento}'}{' '}
                {'{nro_documento}'} {'{dias_atraso}'}
              </div>
            </label>

            {error ? <div className="text-[12px] text-[#a4262c]">{error}</div> : null}
            <button
              type="button"
              disabled={busy}
              onClick={() => void save()}
              className="px-4 py-2 text-[13px] font-medium bg-[#0b57d0] text-white hover:bg-[#0842a0] disabled:opacity-50"
            >
              {busy ? 'Guardando…' : 'Guardar plantilla'}
            </button>
            <p className="text-[11px] text-[#605e5c] leading-relaxed flex gap-2">
              <FileText className="w-4 h-4 shrink-0 mt-0.5" />
              El HTML queda oculto: solo eliges el diseño. El ERP rellenará las variables al enviar.
            </p>
          </div>

          <div className="overflow-y-auto bg-[#e8eaed] p-4">
            <div className="text-[11px] font-bold uppercase text-[#605e5c] mb-2">Vista previa</div>
            <div className="bg-white border border-[#dadce0] shadow-sm max-w-[640px] mx-auto">
              <div className="px-4 py-3 border-b border-[#e8eaed] text-[13px]">
                <span className="text-[#5f6368]">Asunto: </span>
                <span className="font-medium">{previewSubject}</span>
              </div>
              <div className="p-4" dangerouslySetInnerHTML={{ __html: previewHtml }} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GmailTemplatesPanel;
