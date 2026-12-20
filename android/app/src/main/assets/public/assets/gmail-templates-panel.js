/**
 * Plantillas Gmail — selección visual de diseños (sin HTML).
 * Evento: open_gmail_templates
 */
(function () {
  if (window.__apliGmailTemplatesV4) return;
  window.__apliGmailTemplatesV4 = true;

  var API =
    'https://iconos-crm-backend-678007643078.southamerica-east1.run.app/api';
  var ROOT_ID = 'apli-gmail-templates-root';
  var STYLE_ID = 'apli-gmail-templates-style';

  var SAMPLE = {
    '{nombre}': 'Pierre Acuña',
    '{empresa}': 'Tu Empresa',
    '{monto}': 'S/ 250.00',
    '{deuda_total}': 'S/ 250.00',
    '{fecha_vencimiento}': '15/09/2026',
    '{nro_documento}': 'F001-00482',
    '{dias_atraso}': '5',
  };

  var DESIGNS = [
    {
      id: 'cobro-azul',
      name: 'Cobro claro',
      purpose: 'cobro',
      blurb: 'Tabla de montos, tono amable',
      subject: 'Recordatorio de pago — {nro_documento}',
      bodyHtml:
        '<div style="font-family:Segoe UI,Arial,sans-serif;max-width:560px;margin:0 auto;color:#202124;line-height:1.55"><div style="border-top:4px solid #1a73e8;padding:20px 0 8px"><div style="font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#5f6368">{empresa}</div><h1 style="margin:8px 0 0;font-size:22px;font-weight:600">Recordatorio de pago</h1></div><p style="margin:20px 0 12px">Hola <strong>{nombre}</strong>,</p><p style="margin:0 0 16px">Te recordamos un pendiente por <strong>{monto}</strong> con vencimiento el <strong>{fecha_vencimiento}</strong>.</p><table style="width:100%;border-collapse:collapse;margin:0 0 20px;background:#f8f9fa"><tr><td style="padding:10px 14px;border-bottom:1px solid #e8eaed;color:#5f6368;width:40%">Documento</td><td style="padding:10px 14px;border-bottom:1px solid #e8eaed;font-weight:600">{nro_documento}</td></tr><tr><td style="padding:10px 14px;border-bottom:1px solid #e8eaed;color:#5f6368">Monto</td><td style="padding:10px 14px;border-bottom:1px solid #e8eaed;font-weight:600">{monto}</td></tr><tr><td style="padding:10px 14px;color:#5f6368">Vence</td><td style="padding:10px 14px;font-weight:600">{fecha_vencimiento}</td></tr></table><p style="margin:24px 0 0;font-size:13px;color:#5f6368">Saludos,<br/><strong style="color:#202124">{empresa}</strong></p></div>',
    },
    {
      id: 'cobro-urgencia',
      name: 'Cobro urgente',
      purpose: 'cobro',
      blurb: 'Destaca el importe pendiente',
      subject: 'Aviso: pago vencido {nro_documento}',
      bodyHtml:
        '<div style="font-family:Georgia,serif;max-width:560px;margin:0 auto;color:#1b1b1b;line-height:1.6"><p style="margin:0 0 4px;font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#666">Cobranza · {empresa}</p><h1 style="margin:0 0 20px;font-size:26px;font-weight:400">Tu pago está pendiente</h1><p>Estimado/a {nombre},</p><p>Registramos <strong>{dias_atraso} día(s)</strong> de atraso sobre <strong>{nro_documento}</strong> por <strong>{deuda_total}</strong>.</p><div style="margin:20px 0;padding:16px 18px;border-left:3px solid #b3261e;background:#fce8e6"><div style="font-size:12px;text-transform:uppercase;letter-spacing:.06em;color:#8c1d18">Importe pendiente</div><div style="font-size:28px;margin-top:4px">{deuda_total}</div></div><p style="margin:28px 0 0;font-size:14px">Atentamente,<br/>{empresa}</p></div>',
    },
    {
      id: 'cobro-minimal',
      name: 'Cobro minimal',
      purpose: 'cobro',
      blurb: 'Corto y directo',
      subject: '{empresa}: pendiente {monto}',
      bodyHtml:
        '<div style="font-family:Segoe UI,Arial,sans-serif;max-width:520px;margin:0 auto;color:#202124;line-height:1.5"><p style="margin:0 0 16px;font-size:13px;color:#5f6368">{empresa}</p><p style="margin:0 0 12px;font-size:18px;font-weight:600">Hola {nombre}</p><p style="margin:0 0 16px">Tienes un saldo de <strong>{deuda_total}</strong> (doc. {nro_documento}) con vencimiento <strong>{fecha_vencimiento}</strong>.</p><p style="margin:0;font-size:13px;color:#5f6368">Gracias por tu atención.</p></div>',
    },
    {
      id: 'cobro-formal',
      name: 'Aviso formal',
      purpose: 'cobro',
      blurb: 'Tono legal / corporativo',
      subject: 'Comunicación formal de cobranza — {nro_documento}',
      bodyHtml:
        '<div style="font-family:Times New Roman,serif;max-width:560px;margin:0 auto;color:#111;line-height:1.6;border:1px solid #222;padding:28px"><div style="text-align:center;border-bottom:2px solid #111;padding-bottom:12px;margin-bottom:18px"><div style="font-size:11px;letter-spacing:.2em;text-transform:uppercase">Comunicación oficial</div><div style="font-size:18px;margin-top:6px;font-weight:700">{empresa}</div></div><p>Señor(a) <strong>{nombre}</strong>:</p><p>Por medio de la presente se le notifica la existencia de una obligación pendiente de pago:</p><p style="margin:16px 0;padding:12px;border:1px solid #ccc"><strong>Documento:</strong> {nro_documento}<br/><strong>Importe:</strong> {deuda_total}<br/><strong>Vencimiento:</strong> {fecha_vencimiento}<br/><strong>Días de atraso:</strong> {dias_atraso}</p><p>Se solicita regularizar la situación a la mayor brevedad.</p><p style="margin-top:28px">Atentamente,<br/><strong>{empresa}</strong></p></div>',
    },
    {
      id: 'cobro-ultima',
      name: 'Último aviso',
      purpose: 'cobro',
      blurb: 'Alta urgencia, último llamado',
      subject: 'ÚLTIMO AVISO — {nro_documento} ({deuda_total})',
      bodyHtml:
        '<div style="font-family:Segoe UI,Arial,sans-serif;max-width:560px;margin:0 auto;color:#202124"><div style="background:#b3261e;color:#fff;padding:18px 22px"><div style="font-size:11px;letter-spacing:.16em;text-transform:uppercase;opacity:.9">Acción requerida</div><h1 style="margin:6px 0 0;font-size:22px;font-weight:700">Último aviso de pago</h1></div><div style="padding:22px;border:1px solid #f9dedc;border-top:0"><p style="margin:0 0 12px">Hola <strong>{nombre}</strong>,</p><p style="margin:0 0 14px">Tu documento <strong>{nro_documento}</strong> lleva <strong>{dias_atraso} día(s)</strong> de atraso. El saldo es <strong>{deuda_total}</strong>.</p><div style="text-align:center;margin:22px 0;padding:14px;background:#202124;color:#fff;font-weight:700;letter-spacing:.04em">REGULARIZAR HOY</div><p style="margin:0;font-size:13px;color:#5f6368">Si ya pagaste, ignora este mensaje. — {empresa}</p></div></div>',
    },
    {
      id: 'cobro-cta',
      name: 'Cobro con botón',
      purpose: 'cobro',
      blurb: 'Incluye llamada a pagar',
      subject: 'Paga {monto} — {nro_documento}',
      bodyHtml:
        '<div style="font-family:Segoe UI,Arial,sans-serif;max-width:560px;margin:0 auto;color:#202124;line-height:1.55"><p style="margin:0 0 4px;font-size:12px;color:#5f6368">{empresa}</p><h1 style="margin:0 0 14px;font-size:22px;font-weight:600">Hola {nombre}</h1><p style="margin:0 0 16px">Tienes un pago pendiente de <strong>{monto}</strong> que vence el <strong>{fecha_vencimiento}</strong>.</p><table style="width:100%;background:#f1f3f4;margin:0 0 20px"><tr><td style="padding:14px"><div style="font-size:12px;color:#5f6368">Documento {nro_documento}</div><div style="font-size:26px;font-weight:700;margin-top:4px">{deuda_total}</div></td></tr></table><div style="text-align:center;margin:8px 0 20px"><span style="display:inline-block;background:#0b57d0;color:#fff;padding:12px 28px;font-weight:600;font-size:14px">Pagar ahora</span></div><p style="margin:0;font-size:12px;color:#5f6368">Al conectar el ERP, este aviso saldrá solo cuando haya deuda.</p></div>',
    },
    {
      id: 'cobro-suave',
      name: 'Recordatorio suave',
      purpose: 'cobro',
      blurb: 'Verde calmado, amigable',
      subject: 'Un recordatorio amable de {empresa}',
      bodyHtml:
        '<div style="font-family:Segoe UI,Arial,sans-serif;max-width:540px;margin:0 auto;background:#f0f7f4;padding:28px 24px;color:#1b4332;line-height:1.55"><div style="font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#2d6a4f;margin-bottom:8px">{empresa}</div><h1 style="margin:0 0 14px;font-size:22px;font-weight:600;color:#081c15">Solo un recordatorio</h1><p style="margin:0 0 12px">Hola {nombre},</p><p style="margin:0 0 16px">Detectamos un saldo de <strong>{monto}</strong> (doc. {nro_documento}) con fecha <strong>{fecha_vencimiento}</strong>.</p><p style="margin:0;font-size:13px;color:#2d6a4f">Cuando puedas, te agradecemos regularizarlo. ¡Gracias!</p></div>',
    },
    {
      id: 'cobro-factura',
      name: 'Estilo factura',
      purpose: 'cobro',
      blurb: 'Resumen tipo comprobante',
      subject: 'Resumen de deuda {nro_documento}',
      bodyHtml:
        '<div style="font-family:Segoe UI,Arial,sans-serif;max-width:560px;margin:0 auto;color:#202124"><div style="display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2px solid #202124;padding-bottom:12px;margin-bottom:18px"><div><div style="font-size:11px;color:#5f6368;text-transform:uppercase">De</div><div style="font-weight:700;font-size:16px">{empresa}</div></div><div style="text-align:right"><div style="font-size:11px;color:#5f6368;text-transform:uppercase">Para</div><div style="font-weight:600">{nombre}</div></div></div><table style="width:100%;border-collapse:collapse;font-size:13px"><tr style="background:#f8f9fa"><td style="padding:10px;border:1px solid #dadce0">Documento</td><td style="padding:10px;border:1px solid #dadce0;text-align:right">{nro_documento}</td></tr><tr><td style="padding:10px;border:1px solid #dadce0">Vencimiento</td><td style="padding:10px;border:1px solid #dadce0;text-align:right">{fecha_vencimiento}</td></tr><tr><td style="padding:10px;border:1px solid #dadce0">Días atraso</td><td style="padding:10px;border:1px solid #dadce0;text-align:right">{dias_atraso}</td></tr><tr style="background:#e8f0fe"><td style="padding:12px;border:1px solid #dadce0;font-weight:700">Total</td><td style="padding:12px;border:1px solid #dadce0;text-align:right;font-weight:700;font-size:16px">{deuda_total}</td></tr></table><p style="margin:18px 0 0;font-size:12px;color:#5f6368">Generado para cobranza automática vía ERP.</p></div>',
    },
    {
      id: 'cobro-oscuro',
      name: 'Cobro oscuro',
      purpose: 'cobro',
      blurb: 'Fondo oscuro premium',
      subject: '{empresa} · saldo {deuda_total}',
      bodyHtml:
        '<div style="font-family:Segoe UI,Arial,sans-serif;max-width:560px;margin:0 auto;background:#111827;color:#f9fafb;padding:28px 24px;line-height:1.55"><div style="font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#9ca3af">{empresa}</div><h1 style="margin:10px 0 16px;font-size:24px;font-weight:600">Hola {nombre}</h1><p style="margin:0 0 18px;color:#d1d5db">Tu cuenta muestra un saldo pendiente de:</p><div style="font-size:32px;font-weight:700;margin:0 0 8px">{deuda_total}</div><div style="font-size:13px;color:#9ca3af;margin:0 0 20px">Doc. {nro_documento} · Vence {fecha_vencimiento} · {dias_atraso} día(s)</div><p style="margin:0;font-size:13px;color:#9ca3af">Gracias por mantenerte al día.</p></div>',
    },
    {
      id: 'cobro-pasos',
      name: 'Cobro en pasos',
      purpose: 'cobro',
      blurb: 'Guía simple de qué hacer',
      subject: 'Cómo regularizar {nro_documento}',
      bodyHtml:
        '<div style="font-family:Segoe UI,Arial,sans-serif;max-width:560px;margin:0 auto;color:#202124;line-height:1.5"><h1 style="font-size:20px;margin:0 0 8px">Hola {nombre}</h1><p style="margin:0 0 18px;color:#5f6368">Saldo <strong style="color:#202124">{deuda_total}</strong> · {nro_documento}</p><div style="margin:0 0 10px;padding:12px;border-left:4px solid #0b57d0;background:#f8f9fa"><strong>1.</strong> Revisa el vencimiento ({fecha_vencimiento})</div><div style="margin:0 0 10px;padding:12px;border-left:4px solid #0b57d0;background:#f8f9fa"><strong>2.</strong> Realiza el pago de {monto}</div><div style="margin:0 0 18px;padding:12px;border-left:4px solid #0b57d0;background:#f8f9fa"><strong>3.</strong> Conserva tu constancia</div><p style="margin:0;font-size:13px;color:#5f6368">— {empresa}</p></div>',
    },
    {
      id: 'campana-banner',
      name: 'Campaña banner',
      purpose: 'campana',
      blurb: 'Cabecera azul promocional',
      subject: '{empresa}: una novedad para ti, {nombre}',
      bodyHtml:
        '<div style="font-family:Segoe UI,Arial,sans-serif;max-width:560px;margin:0 auto;color:#202124"><div style="background:#0b57d0;color:#fff;padding:28px 24px"><div style="font-size:12px;opacity:.85;letter-spacing:.1em;text-transform:uppercase">Campaña</div><h1 style="margin:8px 0 0;font-size:24px;font-weight:600">Hola {nombre}</h1></div><div style="padding:24px;border:1px solid #e8eaed;border-top:0"><p style="margin:0 0 14px;line-height:1.55">Queremos compartir contigo una novedad de <strong>{empresa}</strong>.</p><p style="margin:0;line-height:1.55;color:#5f6368">El diseño ya está listo para enviar.</p></div></div>',
    },
    {
      id: 'campana-suave',
      name: 'Campaña suave',
      purpose: 'campana',
      blurb: 'Estilo editorial claro',
      subject: 'Para {nombre}, de parte de {empresa}',
      bodyHtml:
        '<div style="font-family:Georgia,serif;max-width:540px;margin:0 auto;color:#1b1b1b;line-height:1.65"><p style="font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#888;margin:0 0 12px">{empresa}</p><h1 style="font-weight:400;font-size:28px;margin:0 0 18px">Una invitación para ti</h1><p style="margin:0 0 14px">Hola {nombre},</p><p style="margin:0 0 14px">Preparamos algo especial y quisimos avisarte primero.</p><p style="margin:24px 0 0;font-size:14px;color:#666">Con cariño,<br/>{empresa}</p></div>',
    },
    {
      id: 'campana-oferta',
      name: 'Oferta destacada',
      purpose: 'campana',
      blurb: 'Bloque de oferta grande',
      subject: 'Oferta exclusiva para {nombre}',
      bodyHtml:
        '<div style="font-family:Segoe UI,Arial,sans-serif;max-width:560px;margin:0 auto;color:#202124"><div style="background:linear-gradient(135deg,#0b57d0,#174ea6);color:#fff;padding:32px 24px;text-align:center"><div style="font-size:12px;letter-spacing:.12em;text-transform:uppercase;opacity:.85">{empresa}</div><h1 style="margin:10px 0;font-size:28px">Oferta para ti</h1><p style="margin:0;opacity:.9">Hola {nombre}, no te la pierdas.</p></div><div style="padding:24px;text-align:center;border:1px solid #e8eaed;border-top:0"><p style="margin:0 0 16px;color:#5f6368">Guarda este diseño y personaliza el asunto de tu campaña.</p><span style="display:inline-block;background:#202124;color:#fff;padding:12px 24px;font-weight:600">Ver más</span></div></div>',
    },
    {
      id: 'campana-lanzamiento',
      name: 'Lanzamiento',
      purpose: 'campana',
      blurb: 'Anuncio de novedad / producto',
      subject: '{empresa} presenta algo nuevo para {nombre}',
      bodyHtml:
        '<div style="font-family:Segoe UI,Arial,sans-serif;max-width:560px;margin:0 auto;color:#202124"><div style="padding:8px 0;border-top:3px solid #202124"></div><p style="margin:0 0 6px;font-size:11px;letter-spacing:.18em;text-transform:uppercase;color:#5f6368">Nuevo · {empresa}</p><h1 style="margin:0 0 16px;font-size:28px;font-weight:700;line-height:1.2">Acaba de llegar</h1><p style="margin:0 0 14px;line-height:1.55">Hola <strong>{nombre}</strong>,</p><p style="margin:0 0 22px;line-height:1.55;color:#444">Tenemos una novedad lista para ti. Sé de los primeros en conocerla.</p><div style="text-align:left;margin:0 0 20px"><span style="display:inline-block;background:#202124;color:#fff;padding:12px 22px;font-weight:600;font-size:14px">Descubrir ahora</span></div><p style="margin:0;font-size:12px;color:#5f6368">Equipo {empresa}</p></div>',
    },
    {
      id: 'campana-descuento',
      name: 'Descuento grande',
      purpose: 'campana',
      blurb: 'Precio tachado + ahorro visual',
      subject: '{nombre}, tu descuento de {empresa} te espera',
      bodyHtml:
        '<div style="font-family:Segoe UI,Arial,sans-serif;max-width:560px;margin:0 auto;color:#202124;text-align:center"><div style="background:#fff3e0;padding:28px 24px;border:1px solid #ffe0b2"><div style="font-size:12px;letter-spacing:.1em;text-transform:uppercase;color:#e65100">{empresa}</div><div style="font-size:48px;font-weight:800;margin:12px 0 4px;color:#e65100;line-height:1">%</div><h1 style="margin:0 0 10px;font-size:22px">Oferta por tiempo limitado</h1><p style="margin:0;color:#5f6368">Hola {nombre}, activa tu beneficio antes de que expire.</p></div><div style="padding:22px;border:1px solid #e8eaed;border-top:0"><p style="margin:0 0 16px;line-height:1.55">Personaliza el asunto y guarda. Ideal para promos del ERP o marketing.</p><span style="display:inline-block;background:#e65100;color:#fff;padding:12px 26px;font-weight:700">Aprovechar oferta</span></div></div>',
    },
    {
      id: 'campana-evento',
      name: 'Invitación evento',
      purpose: 'campana',
      blurb: 'Fecha destacada tipo invite',
      subject: '{nombre}, te invitamos — {empresa}',
      bodyHtml:
        '<div style="font-family:Georgia,serif;max-width:520px;margin:0 auto;color:#1b1b1b;border:1px solid #dadce0;padding:28px 26px"><div style="text-align:center;margin-bottom:20px"><div style="font-size:11px;letter-spacing:.2em;text-transform:uppercase;color:#888">{empresa}</div><h1 style="margin:10px 0 0;font-size:26px;font-weight:400">Estás invitado</h1></div><p style="margin:0 0 14px;line-height:1.6">Hola {nombre},</p><p style="margin:0 0 18px;line-height:1.6">Nos encantaría contar contigo en nuestro próximo evento.</p><div style="background:#f8f9fa;padding:16px 18px;margin:0 0 20px;text-align:center"><div style="font-size:12px;color:#5f6368;text-transform:uppercase;letter-spacing:.08em">Fecha</div><div style="font-size:20px;margin-top:4px">{fecha_vencimiento}</div></div><p style="margin:0;font-size:14px;text-align:center;color:#666">Confirma tu asistencia · {empresa}</p></div>',
    },
    {
      id: 'campana-urgencia',
      name: 'Solo por hoy',
      purpose: 'campana',
      blurb: 'Urgencia comercial corta',
      subject: 'Hoy termina: {empresa} para {nombre}',
      bodyHtml:
        '<div style="font-family:Segoe UI,Arial,sans-serif;max-width:560px;margin:0 auto;color:#202124"><div style="background:#202124;color:#fff;padding:16px 22px;font-size:13px;letter-spacing:.06em;text-transform:uppercase;text-align:center">Termina pronto</div><div style="padding:26px 24px;border:1px solid #e8eaed;border-top:0"><h1 style="margin:0 0 12px;font-size:24px;font-weight:700">Hola {nombre}</h1><p style="margin:0 0 16px;line-height:1.55;color:#444">Esta campaña de <strong>{empresa}</strong> está por cerrar. No dejes pasar la oportunidad.</p><div style="text-align:center;margin:20px 0"><span style="display:inline-block;background:#b3261e;color:#fff;padding:12px 28px;font-weight:700">Ver antes de que expire</span></div><p style="margin:0;font-size:12px;color:#5f6368;text-align:center">Si ya participaste, ignora este aviso.</p></div></div>',
    },
    {
      id: 'campana-beneficios',
      name: 'Lista de beneficios',
      purpose: 'campana',
      blurb: 'Tres puntos claros + CTA',
      subject: '{empresa}: beneficios para {nombre}',
      bodyHtml:
        '<div style="font-family:Segoe UI,Arial,sans-serif;max-width:560px;margin:0 auto;color:#202124"><p style="margin:0 0 4px;font-size:12px;color:#5f6368">{empresa}</p><h1 style="margin:0 0 8px;font-size:22px;font-weight:600">Hecho para ti, {nombre}</h1><p style="margin:0 0 18px;color:#5f6368;line-height:1.5">Por qué vale la pena mirar esto ahora:</p><div style="margin:0 0 10px;padding:12px 14px;background:#e8f0fe;border-left:4px solid #0b57d0"><strong>1.</strong> Atención prioritaria</div><div style="margin:0 0 10px;padding:12px 14px;background:#f8f9fa;border-left:4px solid #0b57d0"><strong>2.</strong> Condiciones especiales</div><div style="margin:0 0 20px;padding:12px 14px;background:#f8f9fa;border-left:4px solid #0b57d0"><strong>3.</strong> Soporte de {empresa}</div><span style="display:inline-block;background:#0b57d0;color:#fff;padding:11px 22px;font-weight:600;font-size:14px">Quiero saber más</span></div>',
    },
    {
      id: 'campana-split',
      name: 'Dos columnas',
      purpose: 'campana',
      blurb: 'Texto + bloque lateral',
      subject: 'Novedad {empresa} · {nombre}',
      bodyHtml:
        '<div style="font-family:Segoe UI,Arial,sans-serif;max-width:560px;margin:0 auto;color:#202124"><table style="width:100%;border-collapse:collapse"><tr><td style="width:58%;vertical-align:top;padding:22px 18px 22px 0"><div style="font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:#5f6368;margin-bottom:8px">{empresa}</div><h1 style="margin:0 0 12px;font-size:22px;font-weight:600">Hola {nombre}</h1><p style="margin:0 0 16px;line-height:1.55;color:#444">Una campaña pensada para destacar tu mensaje principal sin distracciones.</p><span style="display:inline-block;background:#202124;color:#fff;padding:10px 18px;font-size:13px;font-weight:600">Ver detalles</span></td><td style="width:42%;vertical-align:top;background:#0b57d0;color:#fff;padding:28px 18px;text-align:center"><div style="font-size:12px;opacity:.85;text-transform:uppercase;letter-spacing:.08em">Destacado</div><div style="font-size:26px;font-weight:700;margin-top:10px;line-height:1.2">Tu promo aquí</div></td></tr></table></div>',
    },
    {
      id: 'campana-oscuro',
      name: 'Campaña oscura',
      purpose: 'campana',
      blurb: 'Look premium en negro',
      subject: '{empresa} · exclusivo para {nombre}',
      bodyHtml:
        '<div style="font-family:Segoe UI,Arial,sans-serif;max-width:560px;margin:0 auto;background:#0f172a;color:#f8fafc;padding:32px 26px;line-height:1.55"><div style="font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:#94a3b8">{empresa}</div><h1 style="margin:12px 0 14px;font-size:26px;font-weight:600">Hola {nombre}</h1><p style="margin:0 0 20px;color:#cbd5e1">Una pieza de campaña con presencia. Ideal para lanzamientos o clientes VIP.</p><div style="text-align:left"><span style="display:inline-block;background:#f8fafc;color:#0f172a;padding:12px 22px;font-weight:700;font-size:14px">Explorar</span></div></div>',
    },
    {
      id: 'campana-reengagement',
      name: 'Te extrañamos',
      purpose: 'campana',
      blurb: 'Reactivación de clientes',
      subject: '{nombre}, volvemos a saludarte — {empresa}',
      bodyHtml:
        '<div style="font-family:Segoe UI,Arial,sans-serif;max-width:540px;margin:0 auto;color:#202124;padding:8px 0"><div style="background:#f0f7f4;padding:28px 24px;border-radius:0"><p style="margin:0 0 6px;font-size:12px;color:#2d6a4f;letter-spacing:.08em;text-transform:uppercase">{empresa}</p><h1 style="margin:0 0 14px;font-size:24px;font-weight:600;color:#081c15">¿Seguimos en contacto?</h1><p style="margin:0 0 14px;line-height:1.55">Hola {nombre}, hace tiempo que no nos vemos y quisimos escribirte.</p><p style="margin:0 0 20px;line-height:1.55;color:#2d6a4f">Hay algo nuevo esperándote cuando quieras volver.</p><span style="display:inline-block;background:#2d6a4f;color:#fff;padding:11px 22px;font-weight:600">Volver a mirar</span></div></div>',
    },
    {
      id: 'general-neutro',
      name: 'Aviso general',
      purpose: 'general',
      blurb: 'Comunicado formal simple',
      subject: 'Mensaje de {empresa}',
      bodyHtml:
        '<div style="font-family:Segoe UI,Arial,sans-serif;max-width:560px;margin:0 auto;color:#202124;line-height:1.55"><h1 style="font-size:20px;margin:0 0 16px;font-weight:600">Hola {nombre}</h1><p style="margin:0 0 14px">Te escribimos desde <strong>{empresa}</strong> con información importante.</p><p style="margin:0;color:#5f6368;font-size:13px">Diseño para avisos generales.</p></div>',
    },
    {
      id: 'general-tarjeta',
      name: 'Tarjeta limpia',
      purpose: 'general',
      blurb: 'Bloque centrado con borde',
      subject: '{empresa} · aviso para {nombre}',
      bodyHtml:
        '<div style="font-family:Segoe UI,Arial,sans-serif;max-width:480px;margin:0 auto;border:1px solid #e8eaed;padding:28px 24px;color:#202124"><div style="font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:#5f6368;margin-bottom:10px">{empresa}</div><p style="margin:0 0 12px;font-size:17px;font-weight:600">Hola {nombre}</p><p style="margin:0;line-height:1.55;color:#444">Gracias por tu preferencia. Aquí va nuestro mensaje.</p></div>',
    },
    {
      id: 'general-newsletter',
      name: 'Boletín',
      purpose: 'general',
      blurb: 'Cabecera + cuerpo tipo newsletter',
      subject: 'Novedades de {empresa}',
      bodyHtml:
        '<div style="font-family:Segoe UI,Arial,sans-serif;max-width:560px;margin:0 auto;color:#202124"><div style="background:#f8f9fa;padding:20px 24px;border-bottom:1px solid #e8eaed"><div style="font-weight:700">{empresa}</div><div style="font-size:12px;color:#5f6368;margin-top:2px">Boletín para {nombre}</div></div><div style="padding:24px"><h1 style="margin:0 0 12px;font-size:20px">Lo nuevo esta semana</h1><p style="margin:0;line-height:1.55;color:#444">Usa este diseño para comunicados generales o actualizaciones.</p></div></div>',
    },
  ];

  var state = {
    tab: 'lista',
    templates: [],
    editingId: null,
    name: '',
    purpose: 'cobro',
    designId: 'cobro-azul',
    subject: '',
    busy: false,
    error: '',
  };

  function isEmail() {
    try {
      var k = (
        new URLSearchParams(location.search).get('integrationSelectedKey') ||
        localStorage.getItem('activeIntegrationKey') ||
        ''
      ).toLowerCase();
      return k === 'email' || k === 'gmail';
    } catch (e) {
      return false;
    }
  }

  function authHeaders() {
    var h = { 'Content-Type': 'application/json' };
    try {
      var auth = JSON.parse(localStorage.getItem('crm_auth') || 'null');
      if (auth && auth.token) h.Authorization = 'Bearer ' + auth.token;
      if (auth && auth.company && auth.company.id) h['x-company-id'] = String(auth.company.id);
    } catch (e) {}
    h['x-slot-id'] = localStorage.getItem('activeSlotId') || 'slot-1';
    return h;
  }

  function esc(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function applySample(html) {
    var out = String(html || '');
    Object.keys(SAMPLE).forEach(function (k) {
      out = out.split(k).join(SAMPLE[k]);
    });
    return out;
  }

  function designsFor(purpose) {
    return DESIGNS.filter(function (d) {
      return d.purpose === purpose;
    });
  }

  function selectedDesign() {
    var list = designsFor(state.purpose);
    return (
      DESIGNS.filter(function (d) {
        return d.id === state.designId;
      })[0] ||
      list[0] ||
      DESIGNS[0]
    );
  }

  function designName(id) {
    var d = DESIGNS.filter(function (x) {
      return x.id === id;
    })[0];
    return d ? d.name : '—';
  }

  function ensureStyle() {
    if (document.getElementById(STYLE_ID)) return;
    var s = document.createElement('style');
    s.id = STYLE_ID;
    s.textContent =
      '#' +
      ROOT_ID +
      '{position:fixed;inset:0;z-index:200;display:flex;flex-direction:column;background:#f3f3f3;color:#1b1b1b;font-family:Segoe UI,system-ui,sans-serif}' +
      '#' +
      ROOT_ID +
      ',#' +
      ROOT_ID +
      ' *{box-sizing:border-box;border-radius:0!important}' +
      '#' +
      ROOT_ID +
      ' .gt-scroll{overflow:auto;scrollbar-width:thin}' +
      '#' +
      ROOT_ID +
      ' input,#' +
      ROOT_ID +
      ' button{font:inherit}';
    document.head.appendChild(s);
  }

  function unmount() {
    var root = document.getElementById(ROOT_ID);
    if (root && root.parentNode) root.parentNode.removeChild(root);
  }

  function loadTemplates() {
    return fetch(API + '/gmail/templates', { headers: authHeaders() })
      .then(function (r) {
        return r.ok ? r.json() : { templates: [] };
      })
      .then(function (data) {
        state.templates = data.templates || [];
      })
      .catch(function () {
        state.templates = [];
      });
  }

  function resetForm() {
    state.editingId = null;
    state.name = '';
    state.purpose = 'cobro';
    state.designId = 'cobro-azul';
    state.subject = DESIGNS[0].subject;
    state.error = '';
  }

  function render() {
    var root = document.getElementById(ROOT_ID);
    if (!root) return;
    var design = selectedDesign();

    if (state.tab === 'lista') {
      var list =
        state.templates.length === 0
          ? '<div style="margin:12px;border:1px solid #e1dfdd;background:#fff;padding:28px;text-align:center;font-size:13px;color:#605e5c">Aún no hay plantillas. Crea una y elige un diseño visual.</div>'
          : '<div style="margin:12px;border:1px solid #e1dfdd;background:#fff">' +
            state.templates
              .map(function (t) {
                return (
                  '<div style="display:grid;grid-template-columns:1fr 90px 140px 1fr 40px;gap:8px;align-items:center;padding:10px 12px;border-bottom:1px solid #edebe9;font-size:13px">' +
                  '<button type="button" data-act="edit" data-id="' +
                  esc(t.id) +
                  '" style="text-align:left;background:none;border:0;color:#0b57d0;font-weight:600;cursor:pointer;padding:0">' +
                  esc(t.name) +
                  '</button><span style="font-size:11px;text-transform:uppercase;color:#605e5c">' +
                  esc(t.purpose) +
                  '</span><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' +
                  esc(designName(t.designId)) +
                  '</span><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#444">' +
                  esc(t.subject) +
                  '</span><button type="button" data-act="del" data-id="' +
                  esc(t.id) +
                  '" style="border:0;background:none;cursor:pointer;color:#a4262c">✕</button></div>'
                );
              })
              .join('') +
            '</div>';

      root.innerHTML =
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 16px;background:#fff;border-bottom:1px solid #e1dfdd">' +
        '<div><div style="font-size:15px;font-weight:600">Plantillas de mensajes · Gmail</div>' +
        '<div style="font-size:12px;color:#605e5c">Elige un diseño según el uso (cobro, campaña o general)</div></div>' +
        '<div style="display:flex;gap:8px"><button type="button" data-act="new" style="background:#0b57d0;color:#fff;border:0;padding:8px 14px;font-size:13px;font-weight:600;cursor:pointer">+ Nueva</button>' +
        '<button type="button" data-act="close" style="border:1px solid #c8c6c4;background:#fff;padding:8px 12px;cursor:pointer">Cerrar</button></div></div>' +
        '<div class="gt-scroll" style="flex:1">' +
        list +
        '</div>';
    } else {
      var purposeBtns = [
        ['cobro', 'Cobro / deuda'],
        ['campana', 'Campaña'],
        ['general', 'General'],
      ]
        .map(function (p) {
          var on = state.purpose === p[0];
          return (
            '<button type="button" data-act="purpose" data-p="' +
            p[0] +
            '" style="padding:6px 12px;font-size:12px;border:1px solid ' +
            (on ? '#0b57d0' : '#c8c6c4') +
            ';background:' +
            (on ? '#e8f0fe' : '#fff') +
            ';color:' +
            (on ? '#0b57d0' : '#444') +
            ';cursor:pointer">' +
            p[1] +
            '</button>'
          );
        })
        .join('');

      var cards = designsFor(state.purpose)
        .map(function (d) {
          var on = state.designId === d.id;
          return (
            '<button type="button" data-act="design" data-id="' +
            esc(d.id) +
            '" style="text-align:left;border:1px solid ' +
            (on ? '#0b57d0' : '#e1dfdd') +
            ';' +
            (on ? 'outline:1px solid #0b57d0;' : '') +
            'background:#faf9f8;padding:0;cursor:pointer;overflow:hidden">' +
            '<div style="height:110px;overflow:hidden;background:#e8eaed;position:relative">' +
            '<div style="transform:scale(0.42);transform-origin:top left;width:238%;padding:12px;background:#fff">' +
            applySample(d.bodyHtml) +
            '</div>' +
            (on
              ? '<div style="position:absolute;top:8px;right:8px;width:22px;height:22px;background:#0b57d0;color:#fff;display:flex;align-items:center;justify-content:center;font-size:12px">✓</div>'
              : '') +
            '</div><div style="padding:10px;border-top:1px solid #e1dfdd"><div style="font-size:13px;font-weight:600">' +
            esc(d.name) +
            '</div><div style="font-size:11px;color:#605e5c;margin-top:2px">' +
            esc(d.blurb) +
            '</div></div></button>'
          );
        })
        .join('');

      root.innerHTML =
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 16px;background:#fff;border-bottom:1px solid #e1dfdd">' +
        '<div style="font-size:15px;font-weight:600">' +
        (state.editingId ? 'Editar plantilla' : 'Nueva plantilla') +
        '</div><div style="display:flex;gap:8px"><button type="button" data-act="back" style="border:1px solid #c8c6c4;background:#fff;padding:8px 12px;cursor:pointer">Volver</button>' +
        '<button type="button" data-act="close" style="border:1px solid #c8c6c4;background:#fff;padding:8px 12px;cursor:pointer">Cerrar</button></div></div>' +
        '<div style="flex:1;min-height:0;display:grid;grid-template-columns:1fr 1fr">' +
        '<div class="gt-scroll" style="padding:16px;background:#fff;border-right:1px solid #e1dfdd">' +
        '<label style="display:block;margin-bottom:14px"><span style="font-size:11px;font-weight:700;text-transform:uppercase;color:#605e5c">Nombre interno</span>' +
        '<input id="gt-name" value="' +
        esc(state.name) +
        '" style="display:block;width:100%;margin-top:4px;border:1px solid #c8c6c4;padding:8px 10px;font-size:13px"/></label>' +
        '<div style="margin-bottom:14px"><span style="font-size:11px;font-weight:700;text-transform:uppercase;color:#605e5c">¿Para qué es?</span><div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px">' +
        purposeBtns +
        '</div></div>' +
        '<div style="margin-bottom:14px"><span style="font-size:11px;font-weight:700;text-transform:uppercase;color:#605e5c">Elige el diseño</span>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:8px">' +
        cards +
        '</div></div>' +
        '<label style="display:block;margin-bottom:12px"><span style="font-size:11px;font-weight:700;text-transform:uppercase;color:#605e5c">Asunto del correo</span>' +
        '<input id="gt-subject" value="' +
        esc(state.subject) +
        '" style="display:block;width:100%;margin-top:4px;border:1px solid #c8c6c4;padding:8px 10px;font-size:13px"/>' +
        '<div style="margin-top:6px;font-size:11px;color:#605e5c">Variables: {nombre} {empresa} {monto} {deuda_total} {fecha_vencimiento} {nro_documento} {dias_atraso}</div></label>' +
        (state.error
          ? '<div style="color:#a4262c;font-size:12px;margin-bottom:8px">' + esc(state.error) + '</div>'
          : '') +
        '<button type="button" data-act="save" ' +
        (state.busy ? 'disabled' : '') +
        ' style="background:#0b57d0;color:#fff;border:0;padding:10px 16px;font-size:13px;font-weight:600;cursor:pointer">' +
        (state.busy ? 'Guardando…' : 'Guardar plantilla') +
        '</button>' +
        '<p style="margin:12px 0 0;font-size:11px;color:#605e5c">Sin HTML: solo eliges el diseño. El ERP rellenará las variables al enviar.</p>' +
        '</div>' +
        '<div class="gt-scroll" style="padding:16px;background:#e8eaed">' +
        '<div style="font-size:11px;font-weight:700;text-transform:uppercase;color:#605e5c;margin-bottom:8px">Vista previa</div>' +
        '<div style="background:#fff;border:1px solid #dadce0;max-width:640px;margin:0 auto">' +
        '<div style="padding:12px 16px;border-bottom:1px solid #e8eaed;font-size:13px"><span style="color:#5f6368">Asunto: </span><strong data-gt-preview-subject>' +
        esc(applySample(state.subject || design.subject || '(sin asunto)')) +
        '</strong></div><div style="padding:16px" data-gt-preview-body>' +
        applySample(design.bodyHtml) +
        '</div></div></div></div>';

      var nameEl = document.getElementById('gt-name');
      var subEl = document.getElementById('gt-subject');
      if (nameEl)
        nameEl.oninput = function () {
          state.name = nameEl.value;
        };
      if (subEl)
        subEl.oninput = function () {
          state.subject = subEl.value;
          var prev = root.querySelector('[data-gt-preview-subject]');
          if (prev) prev.textContent = applySample(state.subject || '(sin asunto)');
        };
    }

    root.onclick = function (ev) {
      var t = ev.target;
      if (!t || !t.getAttribute) return;
      var btn = t.closest ? t.closest('[data-act]') : null;
      if (btn) t = btn;
      var act = t.getAttribute && t.getAttribute('data-act');
      if (!act) return;

      if (act === 'close') return unmount();
      if (act === 'new') {
        resetForm();
        state.tab = 'editar';
        return render();
      }
      if (act === 'back') {
        state.tab = 'lista';
        resetForm();
        return render();
      }
      if (act === 'purpose') {
        state.purpose = t.getAttribute('data-p') || 'cobro';
        var first = designsFor(state.purpose)[0];
        if (first) {
          state.designId = first.id;
          if (!String(state.subject || '').trim()) state.subject = first.subject;
        }
        return render();
      }
      if (act === 'design') {
        var id = t.getAttribute('data-id');
        var d = DESIGNS.filter(function (x) {
          return x.id === id;
        })[0];
        if (!d) return;
        state.designId = d.id;
        state.purpose = d.purpose;
        if (!String(state.name || '').trim()) state.name = d.name;
        if (!String(state.subject || '').trim()) state.subject = d.subject;
        return render();
      }
      if (act === 'edit') {
        var tid = t.getAttribute('data-id');
        var found = state.templates.filter(function (x) {
          return x.id === tid;
        })[0];
        if (!found) return;
        state.editingId = found.id;
        state.name = found.name;
        state.purpose = found.purpose || 'cobro';
        state.subject = found.subject;
        var match =
          DESIGNS.filter(function (x) {
            return x.id === found.designId;
          })[0] ||
          DESIGNS.filter(function (x) {
            return x.bodyHtml === found.bodyHtml;
          })[0] ||
          designsFor(state.purpose)[0];
        state.designId = match ? match.id : 'cobro-azul';
        state.tab = 'editar';
        return render();
      }
      if (act === 'del') {
        var delId = t.getAttribute('data-id');
        if (!delId || !window.confirm('¿Eliminar esta plantilla?')) return;
        fetch(API + '/gmail/templates/' + encodeURIComponent(delId), {
          method: 'DELETE',
          headers: authHeaders(),
        })
          .then(loadTemplates)
          .then(render);
        return;
      }
      if (act === 'save') {
        var nEl = document.getElementById('gt-name');
        var sEl = document.getElementById('gt-subject');
        if (nEl) state.name = nEl.value;
        if (sEl) state.subject = sEl.value;
        var des = selectedDesign();
        if (!String(state.name || '').trim()) {
          state.error = 'Pon un nombre a la plantilla.';
          return render();
        }
        state.busy = true;
        state.error = '';
        render();
        fetch(API + '/gmail/templates', {
          method: 'POST',
          headers: authHeaders(),
          body: JSON.stringify({
            id: state.editingId || undefined,
            name: state.name.trim(),
            purpose: state.purpose,
            subject: (state.subject.trim() || des.subject).trim(),
            bodyHtml: des.bodyHtml,
            designId: des.id,
          }),
        })
          .then(function (r) {
            return r.json().then(function (d) {
              return { ok: r.ok, d: d };
            });
          })
          .then(function (res) {
            state.busy = false;
            if (!res.ok) throw new Error((res.d && res.d.error) || 'Error');
            state.tab = 'lista';
            resetForm();
            return loadTemplates();
          })
          .then(render)
          .catch(function (e) {
            state.busy = false;
            state.error = (e && e.message) || 'Error al guardar';
            render();
          });
      }
    };
  }

  function mount() {
    if (!isEmail()) return;
    ensureStyle();
    var old = document.getElementById(ROOT_ID);
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var root = document.createElement('div');
    root.id = ROOT_ID;
    document.body.appendChild(root);
    state.tab = 'lista';
    resetForm();
    loadTemplates().then(render);
  }

  window.addEventListener('open_gmail_templates', mount);
  document.body &&
    document.body.addEventListener(
      'click',
      function (ev) {
        var t = ev.target;
        if (!t || !t.closest || !isEmail()) return;
        var btn = t.closest('button');
        if (!btn) return;
        var txt = String(btn.textContent || '').replace(/\s+/g, ' ').trim();
        if (txt.indexOf('Plantillas de mensajes') === -1) return;
        setTimeout(function () {
          if (!document.getElementById(ROOT_ID)) mount();
        }, 80);
      },
      true
    );
})();
