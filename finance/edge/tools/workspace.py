from pathlib import Path
import re, shutil, subprocess
tools=Path(__file__).resolve().parent
assert subprocess.check_output(['git','-C','network','rev-parse','HEAD']).strip()==b'375bad56895bf8bc4c5a46d060e58310b3ad93be'
out=Path('light')
out.mkdir()
for name in ['.cargo','sdk/tenzro-light-wasm']+['crates/tenzro-'+c for c in ['light','crypto','finality','types','state-proof','native-ops']]:
 shutil.copytree(Path('network')/name,out/name)
shutil.copyfile('network/rust-toolchain.toml',out/'rust-toolchain.toml')
shutil.copyfile(tools/'Cargo.lock',out/'Cargo.lock')
s=Path('network/Cargo.toml').read_text()
s=re.sub(r'(?ms)^members = \[.*?^\]', 'members = ["sdk/tenzro-light-wasm","crates/*"]',s)
(out/'Cargo.toml').write_text(re.sub(r'(?ms)^\[patch.crates-io\].*?(?=^\[|\Z)','',s))
crate=out/'crates/tenzro-light'
shutil.copyfile(tools/'edge_fixture.rs',crate/'examples/edge_fixture.rs')
p=crate/'Cargo.toml'
s=re.sub(r'(?m)^(tenzro-cert-stark|reqwest|tokio) = .*','',p.read_text())
p.write_text(s.replace('default = ["compact"]','default = []').replace('compact = ["dep:tenzro-cert-stark"]','compact = []'))
