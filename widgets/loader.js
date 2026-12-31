// Bailey Widgets: paste this into Scriptable once. It fetches the latest widget code and runs it.
const fm = FileManager.local(), path = fm.joinPath(fm.documentsDirectory(), 'bw-code.js');
try{
  const r = new Request('https://baileywalsh-maker.github.io/jot/widgets/widgets.js'); r.timeoutInterval = 8;
  const code = await r.loadString();
  if(r.response.statusCode === 200 && code.startsWith('// BW_OK')) fm.writeString(path, code);
}catch(e){}
await importModule(path).run();
