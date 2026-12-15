// Personal case data stays in the user's browser. One atomic, versioned record per workspace.
const Locker = (() => {
  'use strict';
  const MAX = 36 * 1024 * 1024;
  const version = 'CCPS-1';
  const utf = new TextEncoder();
  const random = n => crypto.getRandomValues(new Uint8Array(n));
  const encode = bytes => {
    let text = '';
    for (let i = 0; i < bytes.length; i += 16384) text += String.fromCharCode(...bytes.subarray(i, i + 16384));
    return btoa(text);
  };
  const decode = str => Uint8Array.from(atob(str), c => c.charCodeAt(0));
  async function digest(bytes) {
    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
    return Array.from(hash, x => x.toString(16).padStart(2,'0')).join('');
  }
  async function keyFor(password, salt) {
    const secret = await crypto.subtle.importKey('raw', utf.encode(password), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name:'PBKDF2', salt, hash:'SHA-256', iterations:600000 },
      secret, { name:'AES-GCM', length:256 }, false, ['encrypt','decrypt']);
  }
  function check(valid) {
    if (!valid) throw Error('This backup has missing or invalid case data. Nothing was replaced.');
  }
  const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/;
  function dayOK(day) {
    return typeof day === 'string' && /^\d{4}-\d\d-\d\d$/.test(day) && day >= '1000-01-01' &&
      Number.isFinite(Date.parse(day)) && new Date(day).toISOString().slice(0,10) === day;
  }
  function validate(data) {
    check(data?.schema === 1 && Array.isArray(data.cases) && data.cases.length <= 500);
    const ids = new Set();
    function fields(record,names) {
      check(record && typeof record.id === 'string' && uuid.test(record.id) && !ids.has(record.id));
      ids.add(record.id);
      for (const name of names) check(typeof record[name] === 'string' &&
        record[name].length <= (name === 'notes' ? 60000 : 800));
      check(record.title.trim() && record.title.length <= 160);
    }
    for (const c of data.cases) {
      fields(c,['title','court','number','role','status','notes']);
      check(['Active','Closed','On hold'].includes(c.status) && Array.isArray(c.entries) && c.entries.length <= 10000);
      for (const e of c.entries) {
        fields(e,['title','kind','day','source','notes','time','file','hash','review']);
        check(['event','deadline','hearing','task','evidence','research','draft'].includes(e.kind));
        check(dayOK(e.day) && e.source.trim() && typeof e.done === 'boolean' && Number.isSafeInteger(e.updated));
        check(!e.time || /^([01]\d|2[0-3]):[0-5]\d$/.test(e.time));
        check(!e.review || (e.kind === 'research' && dayOK(e.review)));
        check(!e.hash || (e.kind === 'evidence' && /^[0-9a-f]{64}$/.test(e.hash)));
        check(typeof e.bytes === 'string' && (!e.bytes || (e.hash && e.bytes.length <= 12*1024*1024 && e.file)));
      }
    }
    return data;
  }
  async function seal(data,key,salt) {
    const plain = utf.encode(JSON.stringify(validate(data)));
    if (plain.length > MAX) throw Error('Workspace is full. Keep large evidence originals separately and save just their fingerprints.');
    const iv = random(12);
    const encrypted = await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:utf.encode(version)},key,plain);
    return {version, salt:encode(salt), iv:encode(iv), box:encode(new Uint8Array(encrypted))};
  }
  async function open(box,password) {
    check(box?.version === version && typeof box.box === 'string' && box.box.length <= MAX*1.34);
    const salt = decode(box.salt), iv = decode(box.iv);
    check(salt.length === 16 && iv.length === 12);
    const key = await keyFor(password,salt);
    let plain;
    try {
      plain = await crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:utf.encode(version)},key,decode(box.box));
    } catch {
      throw Error('Incorrect passphrase or damaged backup. No changes were made.');
    }
    const data = validate(JSON.parse(new TextDecoder().decode(plain)));
    for (const c of data.cases) for (const e of c.entries) {
      if (e.bytes) {
        const bytes=decode(e.bytes);
        check(bytes.length<=8*1024*1024 && e.bytes===encode(bytes) && await digest(bytes)===e.hash);
      }
    }
    return {data,key,salt};
  }
  async function create(password) {
    if (typeof password !== 'string' || password.trim().length < 12) throw Error('Use a passphrase of at least 12 characters.');
    const salt = random(16);
    return {data:{schema:1,cases:[]},key:await keyFor(password,salt),salt};
  }
  function storage(scope, box, previous) {
    return new Promise((resolve,reject) => {
      const fail = () => reject(Error('Browser storage unavailable or full. Keep this tab open and download your last saved backup.'));
      const op = indexedDB.open('case-command-pro-se',1);
      op.onupgradeneeded = () => op.result.createObjectStore('vaults');
      op.onerror = fail;
      op.onsuccess = () => {
        const db = op.result;
        const tx = db.transaction('vaults', box ? 'readwrite' : 'readonly');
        const store = tx.objectStore('vaults');
        const read = store.get(scope);
        read.onsuccess = () => {
          if (!box) return;
          if ((read.result?.iv ?? null) !== (previous?.iv ?? null)) {
            reject(Error('This workspace changed in another tab. Lock it and reopen before editing.'));
            tx.abort();
            return;
          }
          store.put(box,scope);
        };
        tx.oncomplete = () => {db.close(); resolve(box || read.result);};
        tx.onabort = () => {db.close(); fail();};
      };
    });
  }
  return {create,open,seal,storage,validate,encode,decode,digest,dayOK};
})();
