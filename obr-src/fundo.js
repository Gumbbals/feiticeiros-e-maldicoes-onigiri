import { O, K, KF, KOP, CANAL, aplica, souOAplicador, sincBarras } from './comum.js';
O.onReady(async () => {
  O.broadcast.onMessage(CANAL, async ev => { try { if (await souOAplicador()) await aplica(ev.data || {}); } catch (e) { console.warn('F&M', e); } });
  let t = null; const agenda = () => { clearTimeout(t); t = setTimeout(() => sincBarras().catch(e => console.warn('F&M barra', e)), 250); };
  O.scene.items.onChange(agenda); O.room.onMetadataChange(agenda); agenda();
  O.contextMenu.create({ id: K + '/menu', icons: [{ icon: '/obr/icone.svg', label: 'Ficha F&M', filter: { every: [{ key: 'layer', value: 'CHARACTER' }], max: 1 } }], onClick: () => O.action.open() });
});
