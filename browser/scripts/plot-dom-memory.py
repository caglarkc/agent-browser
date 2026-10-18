"""Offline evidence figure, not a browser UI. Requires matplotlib."""
import json
import sys
from pathlib import Path
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
root, baseline = map(Path, sys.argv[1:3])
load = lambda p: json.loads(p.read_text())
new = load(root/'network-1800/default-continuous-samples.json')
old = load(baseline/'default-continuous-samples.json')
protocol = load(root/'protocol.json')
revision = protocol.get('expectedEngineVersion', '1.1.0-agent-a1-memory3+44e378d').split('-a1-')[-1].split('+')[0]
heap_path = root/'heap-analysis.json'
columns = 3 if heap_path.exists() else 2
fig, axes = plt.subplots(1, columns, figsize=(6*columns, 4), layout='constrained')
for samples, label, color in [(old, 'memory1, 600 seconds', '#b94736'), (new, revision+', 1800 seconds', '#116b8a')]:
    times = [(s['monotonicMs']-samples[0]['monotonicMs'])/1000 for s in samples]
    axes[0].plot(times, [s['workers']['footprintBytes']/2**20 for s in samples], label=label, color=color, lw=1.5)
    axes[1].plot(times[1:], [s['workers']['cpuOneCorePercent'] for s in samples[1:]], label=label, color=color, lw=.65, alpha=.7)
if heap_path.exists():
    pairs = load(heap_path)['pairs']
    for key, label in [('usedMiB', 'V8 used'), ('totalMiB', 'V8 capacity'), ('embedderMiB', 'CppHeap used')]:
        axes[2].plot([p['seconds'] for p in pairs], [p[key] for p in pairs], label=label, lw=1)
    axes[2].set_title('Read-only heap telemetry ('+revision+')', fontsize=11)
    axes[2].set_xlabel('Elapsed seconds')
    axes[2].set_ylabel('MiB; capacity is not physical RAM')
    axes[2].set_ylim(bottom=0)
    axes[2].grid(alpha=.2)
    axes[2].legend(fontsize=8)
for ax, title, ylabel in zip(axes[:2], ['Native physical footprint', 'Native CPU (100% = one core)'], ['MiB', 'Percent']):
    ax.set_title(title, fontsize=11)
    ax.set_xlabel('Elapsed seconds')
    ax.set_ylabel(ylabel)
    ax.set_ylim(bottom=0)
    ax.grid(alpha=.2)
    ax.legend(fontsize=8)
fig.suptitle('Same network workload: 10 native tabs, 64 KiB / 250 ms / tab, no reload', fontsize=12)
for ext in ['png', 'svg']:
    fig.savefig(root/('dom-memory-comparison.'+ext), dpi=150, metadata={'Creator':'matplotlib '+matplotlib.__version__} if ext=='svg' else None)
print('matplotlib',matplotlib.__version__)
