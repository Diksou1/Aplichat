import fs from 'fs';
const s = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js', 'utf8');
console.log({
  vUniq: s.includes('vUniq='),
  vF: s.includes('[vF,vSF]'),
  vApply: s.includes('vApply='),
  Marca: s.includes('children:"Marca"'),
  Género: s.includes('children:"Género"'),
  Edad: s.includes('children:"Edad"'),
  Color: s.includes('children:"Color"'),
  buscarMarca: s.includes('Buscar marca, color'),
  chipsOnClick: s.includes('vSP(He),vSM(!0)'),
  drawerMarcas: s.includes('Sin marcas'),
  submitBrand: s.includes('brand:(f.brand||"").trim()'),
});
