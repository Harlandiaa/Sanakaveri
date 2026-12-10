// Mock AnkiConnect server on :8765 recording requests (tests only)
const http = require('http');
const notes = [];
const log = [];
http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', '*');
  if (req.method === 'OPTIONS') return res.end();
  if (req.url === '/__log') return res.end(JSON.stringify({ log, notes }));
  let body = '';
  req.on('data', (c) => body += c);
  req.on('end', () => {
    const { action, params } = JSON.parse(body);
    log.push(action);
    const r = (result) => res.end(JSON.stringify({ result, error: null }));
    switch (action) {
      case 'requestPermission': return r({ permission: 'granted', requireApikey: false, version: 6 });
      case 'version': return r(6);
      case 'deckNames': return r(['Default', 'Suomi']);
      case 'modelNames': return r(['Basic', 'Finnish Vocab']);
      case 'modelFieldNames': return r(params.modelName === 'Basic' ? ['Front', 'Back'] : ['Word', 'Meaning', 'Sentence', 'Audio', 'Compound']);
      case 'canAddNotes': return r(params.notes.map((n) => !notes.some((m) => Object.values(m.fields)[0] === Object.values(n.fields)[0])));
      case 'addNote': notes.push(params.note); return r(1000 + notes.length);
      case 'guiBrowse': return r([1]);
      default: res.end(JSON.stringify({ result: null, error: 'unsupported action ' + action }));
    }
  });
}).listen(8765, () => console.log('mock anki on 8765'));
