"""Build once, then run every browser test. Usage: python3 tests/e2e/run_all.py"""
import os, subprocess, sys
D = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(D))
subprocess.run(['npx', 'vite', 'build'], cwd=ROOT, check=True, stdout=subprocess.DEVNULL)
fails = []
for t in ['test_solo.py', 'test_regions.py', 'test_coop.py', 'test_shots.py']:
    r = subprocess.run([sys.executable, os.path.join(D, t)], cwd=ROOT, capture_output=True, text=True, timeout=900)
    print(('PASS ' if r.returncode == 0 else 'FAIL ') + t + '\n  ' + (r.stdout.strip().splitlines() or [''])[-1])
    if r.returncode: fails.append(t); print(r.stdout[-1500:], r.stderr[-1500:])
sys.exit(1 if fails else 0)
