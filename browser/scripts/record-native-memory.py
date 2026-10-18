"""Record the pinned A1 native memory/compatibility regressions in a fresh directory."""
import argparse
import datetime
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import tarfile

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument('output', type=Path)
parser.add_argument('--filter', help='Run one filter; zero selected tests is a failure')
args = parser.parse_args()
out = args.output.resolve()
if out.exists():
    raise SystemExit('Use a fresh output directory; historical evidence must not be overwritten')
spec = json.loads((root/'engine/source.json').read_text())
source = root/'engine-work/source'
sha = lambda b: hashlib.sha256(b).hexdigest()
archive = root/'engine-work/upstream.tar.gz'
assert sha(archive.read_bytes()) == spec['archiveSha256']
assert sha((root/'engine/multitab.patch').read_bytes()) == spec['patchSha256']
tree = hashlib.sha256()
with tarfile.open(archive) as tar:
    names = sorted(m.name.split('/', 1)[1] for m in tar.getmembers() if m.isfile())
for name in names:
    tree.update((name+'\0'+sha((source/name).read_bytes())+'\n').encode())
assert len(names) == spec['sourceFileCount'] and tree.hexdigest() == spec['sourceTreeSha256'], 'Unpinned native working source'
filters = [
    ('node', 'Node:'), ('webapi-node', 'WebApi: Node'), ('registry', 'NodeRegistry:'),
    ('cdp', 'cdp'), ('session', 'Session:'), ('frame', 'Frame:'), ('storage', 'WebApi: Storage'),
    ('fetch', 'WebApi: fetch'), ('cache', 'WebApi: Cache'), ('cdata', 'WebApi: CData'),
    ('range', 'WebApi: Range'), ('staticrange', 'WebApi: StaticRange'),
    ('observer', 'WebApi: MutationObserver'), ('xpath', 'WebApi: XPath'),
    ('evaluator', 'Evaluator:'), ('document', 'WebApi: Document'), ('walker', 'TreeWalker:'),
    ('childnodes', 'WebApi: RadioNodeList'), ('sanitizer', 'WebApi: Sanitizer'),
    ('headers', 'WebApi: Headers'), ('request', 'WebApi: Request'), ('response', 'Response:'),
    ('webapi-response', 'WebApi: Response'), ('xhr', 'WebApi: XHR'), ('identity', 'Local:'), ('env', 'Env:')]
if args.filter is not None:
    filters = [('selected', args.filter)]
tools = root/'engine-work/tools'
env = os.environ.copy()
env.update(PATH=str(tools/'zig-aarch64-macos-0.17.0')+os.pathsep+str(tools/'cargo/bin')+os.pathsep+env['PATH'],
           CARGO_HOME=str(tools/'cargo'), RUSTUP_HOME=str(tools/'rustup'))
out.mkdir(parents=True)
rows = []
for name, selected in filters:
    command = ['make', 'test', 'F='+selected, 'ZIGFLAGS=-Dversion='+spec['version']]
    log = out/('native-'+name+'.txt')
    with log.open('w') as stream:
        run = subprocess.run(command, cwd=source, env=env, stdout=stream, stderr=subprocess.STDOUT)
    text = re.sub(r'\x1b\[[0-9;]*[A-Za-z]', '', log.read_text())
    match = re.search(r'(\d+) of (\d+) tests? passed', text)
    passed, total = map(int, match.groups()) if match else (None, None)
    valid = run.returncode == 0 and total is not None and total > 0 and passed == total
    rows.append(dict(name=name, filter=selected, command=command, exitCode=run.returncode,
                     passed=passed, total=total, accepted=valid, logFile=log.name, logSha256=sha(log.read_bytes())))
    print(name, 'PASS' if valid else 'FAIL', passed, '/', total, flush=True)
    if not valid:
        break
valid = len(rows) == len(filters) and all(row['accepted'] for row in rows)
manifest = dict(status='PASS' if valid else 'FAIL', recordedAt=datetime.datetime.now(datetime.timezone.utc).isoformat(),
                source=spec, buildMode='Debug', toolSha256=sha(Path(__file__).read_bytes()), groups=rows,
                passed=sum(row['passed'] or 0 for row in rows), total=sum(row['total'] or 0 for row in rows))
(out/'manifest.json').write_text(json.dumps(manifest, indent=2)+'\n')
raise SystemExit(0 if valid else 1)
