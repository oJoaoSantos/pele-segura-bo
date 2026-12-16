// Armazenamento local dos registos (IndexedDB).
//
// Pronto para um backend futuro: o resto da app só usa a interface abaixo.
// Um "RepositorioRemoto" pode implementar os mesmos métodos (ou envolver este
// e enviar ao servidor os registos com sincronizado === false).
//
// Interface Repositorio:
//   guardar(registo)          → Promise<void>
//   guardarVarios(registos)   → Promise<void>
//   listar({sala?, data?})    → Promise<Registo[]>
//   apagarTudo()              → Promise<void>
//   apagarSimulados()         → Promise<void>

const BD = 'pele-segura-bo';
const VERSAO = 1;
const LOJA = 'registos';

function abrir() {
  return new Promise((resolve, reject) => {
    const pedido = indexedDB.open(BD, VERSAO);
    pedido.onupgradeneeded = () => {
      const loja = pedido.result.createObjectStore(LOJA, { keyPath: 'id' });
      loja.createIndex('data', 'data');
      loja.createIndex('sala_data', ['sala', 'data']);
    };
    pedido.onsuccess = () => resolve(pedido.result);
    pedido.onerror = () => reject(pedido.error);
  });
}

function transacao(modo, trabalho) {
  return abrir().then((bd) => new Promise((resolve, reject) => {
    const tx = bd.transaction(LOJA, modo);
    const loja = tx.objectStore(LOJA);
    let resultado;
    Promise.resolve(trabalho(loja)).then((r) => { resultado = r; });
    tx.oncomplete = () => { bd.close(); resolve(resultado); };
    tx.onerror = () => { bd.close(); reject(tx.error); };
  }));
}

const pedidoP = (p) => new Promise((res, rej) => { p.onsuccess = () => res(p.result); p.onerror = () => rej(p.error); });

export class RepositorioLocal {
  guardar(registo) {
    return transacao('readwrite', (loja) => { loja.put({ ...registo, sincronizado: false }); });
  }
  guardarVarios(registos) {
    return transacao('readwrite', (loja) => { for (const r of registos) loja.put({ ...r, sincronizado: false }); });
  }
  async listar({ sala, data } = {}) {
    const todos = await transacao('readonly', (loja) => pedidoP(loja.getAll()));
    return (todos ?? [])
      .filter((r) => (!sala || r.sala === sala) && (!data || r.data === data))
      .sort((a, b) => (b.horaAplicacao ?? '').localeCompare(a.horaAplicacao ?? ''));
  }
  apagarTudo() {
    return transacao('readwrite', (loja) => { loja.clear(); });
  }
  async apagarSimulados() {
    const sim = (await this.listar()).filter((r) => r.simulado);
    return transacao('readwrite', (loja) => { for (const r of sim) loja.delete(r.id); });
  }
}

export const repositorio = new RepositorioLocal();
