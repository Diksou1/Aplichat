/**
 * Patch Kanban Gmail: cobros / recordatorios / promociones (solo canal email).
 */
import fs from 'fs';

const path = 'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js';
let j = fs.readFileSync(path, 'utf8');

const OLD_COLS = `$C={principal:[{id:"new",label:"NUEVOS CHATS",color:"#00ff00"},{id:"new_order",label:"NUEVO PEDIDO",color:"#3498db"},{id:"finished_order",label:"PEDIDO FINALIZADO",color:"#A6A6A6"},{id:"closed",label:"CERRADO",color:"#ff0000"}],alertas:[{id:"new",label:"NUEVOS CHATS",color:"#00ff00"},{id:"moderate",label:"MODERADA",color:"#f1c40f"},{id:"urgent",label:"URGENTE",color:"#e67e22"},{id:"critical",label:"CRITICO",color:"#e74c3c"}],pagos:[{id:"new",label:"NUEVOS CHATS",color:"#00ff00"},{id:"pending_payment",label:"PAGO PENDIENTE",color:"#FF7D00"},{id:"paid",label:"PAGADO",color:"#2ECC71"},{id:"debtor",label:"DEUDOR",color:"#9B59B6"}],clientes:[{id:"new",label:"NUEVOS CHATS",color:"#00ff00"},{id:"new_client",label:"NUEVOS CLIENTES",color:"#3498db"},{id:"client",label:"CLIENTES",color:"#1abc9c"},{id:"old_client",label:"ANTIGUOS CLIENTES",color:"#95a5a6"}],ofertas:[{id:"new",label:"NUEVOS CHATS",color:"#00ff00"},{id:"low_qty",label:"CANTIDAD BAJA",color:"#f39c12"},{id:"med_qty",label:"CANTIDAD MODERADA",color:"#d35400"},{id:"high_qty",label:"CANTIDAD ALTA",color:"#c0392b"}]}`;

const NEW_COLS = `$C={principal:[{id:"new",label:"NUEVOS CHATS",color:"#00ff00"},{id:"new_order",label:"NUEVO PEDIDO",color:"#3498db"},{id:"finished_order",label:"PEDIDO FINALIZADO",color:"#A6A6A6"},{id:"closed",label:"CERRADO",color:"#ff0000"}],alertas:[{id:"new",label:"NUEVOS CHATS",color:"#00ff00"},{id:"moderate",label:"MODERADA",color:"#f1c40f"},{id:"urgent",label:"URGENTE",color:"#e67e22"},{id:"critical",label:"CRITICO",color:"#e74c3c"}],pagos:[{id:"new",label:"NUEVOS CHATS",color:"#00ff00"},{id:"pending_payment",label:"PAGO PENDIENTE",color:"#FF7D00"},{id:"paid",label:"PAGADO",color:"#2ECC71"},{id:"debtor",label:"DEUDOR",color:"#9B59B6"}],clientes:[{id:"new",label:"NUEVOS CHATS",color:"#00ff00"},{id:"new_client",label:"NUEVOS CLIENTES",color:"#3498db"},{id:"client",label:"CLIENTES",color:"#1abc9c"},{id:"old_client",label:"ANTIGUOS CLIENTES",color:"#95a5a6"}],ofertas:[{id:"new",label:"NUEVOS CHATS",color:"#00ff00"},{id:"low_qty",label:"CANTIDAD BAJA",color:"#f39c12"},{id:"med_qty",label:"CANTIDAD MODERADA",color:"#d35400"},{id:"high_qty",label:"CANTIDAD ALTA",color:"#c0392b"}],__email_cobros:[{id:"new",label:"BANDEJA",color:"#1a73e8"},{id:"new_order",label:"POR COBRAR",color:"#e37400"},{id:"finished_order",label:"COBRADO",color:"#0d904f"},{id:"closed",label:"CERRADO",color:"#5f6368"}],__email_recordatorios:[{id:"new",label:"BANDEJA",color:"#1a73e8"},{id:"moderate",label:"PROGRAMADO",color:"#f9ab00"},{id:"urgent",label:"URGENTE",color:"#e37400"},{id:"critical",label:"VENCIDO",color:"#d93025"}],__email_promociones:[{id:"new",label:"BANDEJA",color:"#1a73e8"},{id:"low_qty",label:"BORRADOR",color:"#80868b"},{id:"med_qty",label:"EN CAMPAÑA",color:"#0d904f"},{id:"high_qty",label:"SEGUIMIENTO",color:"#1a73e8"}]}`;

if (!j.includes(OLD_COLS)) {
  console.error('OLD_COLS not found');
  process.exit(1);
}
j = j.replace(OLD_COLS, NEW_COLS);

const OLD_IJ_START = `IJ=({users:e,onUpdateUser:t,onSetActiveTab:r})=>{var Se;const[a,l]=x.useState([{id:"principal",name:"Principal",color:"#00ff00"},{id:"alertas",name:"ALERTAS",color:"#ff4b4b"},{id:"pagos",name:"PAGOS",color:"#f3bc1d"},{id:"clientes",name:"Clientes",color:"#3498db"},{id:"ofertas",name:"Ofertas",color:"#9b59b6"}]),[o,u]=x.useState("principal"),f=$C[o]||$C.principal,`;

const NEW_IJ_START = `IJ=({users:e,onUpdateUser:t,onSetActiveTab:r})=>{var Se;const D0=typeof window<"u"?String(new URLSearchParams(window.location.search).get("integrationSelectedKey")||window.localStorage.getItem("activeIntegrationKey")||"").toLowerCase():"",isEmailKanban=D0==="email",emailGroups=[{id:"__email_cobros",name:"Cobros",color:"#1a73e8"},{id:"__email_recordatorios",name:"Recordatorios",color:"#e37400"},{id:"__email_promociones",name:"Promociones",color:"#0d904f"}],defaultGroups=[{id:"principal",name:"Principal",color:"#00ff00"},{id:"alertas",name:"ALERTAS",color:"#ff4b4b"},{id:"pagos",name:"PAGOS",color:"#f3bc1d"},{id:"clientes",name:"Clientes",color:"#3498db"},{id:"ofertas",name:"Ofertas",color:"#9b59b6"}],[a,l]=x.useState(isEmailKanban?emailGroups:defaultGroups),[o,u]=x.useState(isEmailKanban?"__email_cobros":"principal"),f=$C[o]||(isEmailKanban?$C.__email_cobros:$C.principal),`;

if (!j.includes(OLD_IJ_START)) {
  console.error('OLD_IJ_START not found');
  process.exit(1);
}
j = j.replace(OLD_IJ_START, NEW_IJ_START);

// Channel flags: add email class
const OLD_CLASS2 = 'M?"kanban-telegram":$?"kanban-instagram":O?"kanban-messenger":W?"kanban-whatsapp":""';
const NEW_CLASS2 = 'M?"kanban-telegram":$?"kanban-instagram":O?"kanban-messenger":W?"kanban-whatsapp":D==="email"?"kanban-email":""';
if (!j.includes(OLD_CLASS2)) {
  console.error('class branch not found');
  process.exit(1);
}
j = j.replace(OLD_CLASS2, NEW_CLASS2);

// Title + subtitle for email
const OLD_TITLE = 'children:`CRM Kanban · ${_}`}),n.jsx("p",{className:"text-xs text-white/70 tracking-tight",children:"Gestiona tus grupos de trabajo"})';
const NEW_TITLE = 'children:D==="email"?`Cobros · Gmail`:`CRM Kanban · ${_}`}),n.jsx("p",{className:"text-xs text-white/70 tracking-tight",children:D==="email"?"Recordatorios de cobro y campañas promocionales":"Gestiona tus grupos de trabajo"})';
if (!j.includes(OLD_TITLE)) {
  console.error('title not found');
  process.exit(1);
}
j = j.replace(OLD_TITLE, NEW_TITLE);

// Button label
const OLD_BTN = 'n.jsx(Dr,{className:"w-4 h-4"})," Nuevo Grupo"]';
const NEW_BTN = 'n.jsx(Dr,{className:"w-4 h-4"}),D==="email"?" Nueva lista":" Nuevo Grupo"]';
if (!j.includes(OLD_BTN)) {
  console.error('btn not found');
  const bi = j.indexOf(' Nuevo Grupo');
  console.log(j.slice(bi - 80, bi + 40));
  process.exit(1);
}
j = j.replace(OLD_BTN, NEW_BTN);

fs.writeFileSync(path, j);
console.log('patched OK');
