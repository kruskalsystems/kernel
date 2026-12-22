"""Generate attribution for the wasm dependency tree from cargo tree output."""
from pathlib import Path
import sys
registry=Path.home()/'.cargo/registry/src'
notices={}
inventory=[]
for line in Path(sys.argv[1]).read_text().splitlines():
 name,version,license=line.split(' ',2)
 if name.startswith('tenzro-'): license='Apache-2.0'
 inventory.append(' '.join([name,version,license]))
 if name.startswith('tenzro-'): continue
 folder=next(registry.glob('*/'+name+'-'+version[1:]))
 matches=[p for p in folder.iterdir() if p.is_file() and (p.name.lower().startswith(('notice','copying')) or (p.name.lower().startswith('license') and ('Apache' not in license or 'unicode' in p.name.lower() or 'apache' not in p.name.lower())))]
 if not matches and 'Apache' not in license:print('Missing',name)
 for p in matches:notices.setdefault('\n'.join(line.rstrip() for line in p.read_text().strip().splitlines()),[]).append(name+' '+version)
print(len(inventory),'dependencies')
Path(sys.argv[2]).write_text('Tenzro light client dependencies. Apache-2.0 text in LICENSE.\n\n'+'\n'.join(inventory)+'\n\n'+'\n\n'.join(', '.join(v)+'\n'+k for k,v in notices.items())+'\n')
