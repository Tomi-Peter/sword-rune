#!/usr/bin/env python3
"""Offline independent QA runner for PR #42 (Stage 5) — zero external network.

Runs the unmodified frozen Stage 5 verifier (c33a739e...) with the derived 8-viewport
QA40 locks over all 40 (viewport x screen) pairs in approved-deviation and strict-baseline
modes, plus the baseline self-check and the frozen PR #41 Stage 4 regression (12 pairs).

Network isolation:
  * the Chromium wrapper (lib/chrome-offline) passes --host-resolver-rules so any hostname
    other than 127.0.0.1 is unresolvable for the browser process;
  * lib/sitecustomize.py blocks and logs any non-loopback Python DNS lookup / connect.
finalize_offline_run.py requires a clean network-guard log for an overall PASS.

usage: run_offline_checks.py [--modes approved,strict,baseline,pr41] [--groups 1,2,3,4] [--out DIR]
"""
import argparse, functools, http.server, json, os, re, shutil, socketserver, subprocess, sys
import tempfile, threading, time

PKG = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LIB = os.path.join(PKG, 'lib')
VERIFIER = os.path.join(PKG, 'verifier', 'verify_design_lock_stage5.py')
PR41_VERIFIER = os.path.join(PKG, 'pr41', 'verify_design_lock_stage4_frozen.py')
PR41_LOCK = os.path.join(PKG, 'pr41', 'design-lock.stage4.json')
BASELINE = os.path.join(PKG, 'baseline')
CANDIDATE = os.path.join(PKG, 'candidate')
PR41_CANDIDATE = os.path.join(PKG, 'pr41', 'candidate-stage4-8e45aefb')
CHROME_WRAPPER = os.path.join(LIB, 'chrome-offline')


def find_real_chrome():
    for env in ('OFFLINE_REAL_CHROME', 'CHROME', 'CHROMIUM_PATH'):
        v = os.environ.get(env)
        if v and os.path.isfile(v):
            return v
    import glob
    pats = [
        os.path.expanduser('~/.cache/ms-playwright/chromium_headless_shell-*/chrome-headless-shell-linux64/chrome-headless-shell'),
        os.path.expanduser('~/.cache/ms-playwright/chromium-*/chrome-linux/chrome'),
        '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome',
    ]
    for pat in pats:
        hits = sorted(glob.glob(pat))
        if hits:
            return hits[0]
    return None


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


# Offline-only font shim. The frozen candidate index.html is byte-identical except for ONE external
# <link rel=stylesheet href=https://cdn.jsdelivr.net/...pretendard...> tag: because this package runs
# with zero external network, the local gate server answers that stylesheet with the bundled
# Pretendard v1.3.9 variable font (verifier/assets/PretendardVariable.woff2, the same file the
# verifier serves to the approved baseline). Without the shim the browser falls back to a wider
# system font and geometry diffs appear (e.g. party person_tag width 32px -> 36px) that are a
# network artifact, not a design diff.
OFFLINE_FONT_CSS = (b"@font-face{font-family:'Pretendard Variable';font-style:normal;font-weight:45 920;"
                    b"font-display:block;src:url('./PretendardVariable.woff2') format('woff2');}")


def make_handler(cand_dir):
    font_path = os.path.join(PKG, 'verifier', 'assets', 'PretendardVariable.woff2')

    class GateHandler(Quiet):
        def do_GET(self):
            path = self.path.split('?', 1)[0]
            if path == '/qa/index.html':
                html = open(os.path.join(cand_dir, 'index.html'), encoding='utf-8').read()
                html2, n = re.subn(r'<link[^>]+cdn\.jsdelivr\.net[^>]*>',
                                  '<link rel="stylesheet" href="./offline-fonts/pretendard.css">', html, count=1)
                if n != 1:
                    raise RuntimeError('offline font shim: external font link not found in candidate index.html')
                data = html2.encode('utf-8')
                self.send_response(200)
                self.send_header('Content-Type', 'text/html; charset=utf-8')
                self.send_header('Content-Length', str(len(data)))
                self.end_headers()
                self.wfile.write(data)
                return
            if path == '/qa/offline-fonts/pretendard.css':
                data = OFFLINE_FONT_CSS
                self.send_response(200)
                self.send_header('Content-Type', 'text/css; charset=utf-8')
                self.send_header('Content-Length', str(len(data)))
                self.end_headers()
                self.wfile.write(data)
                return
            if path == '/qa/offline-fonts/PretendardVariable.woff2':
                data = open(font_path, 'rb').read()
                self.send_response(200)
                self.send_header('Content-Type', 'font/woff2')
                self.send_header('Content-Length', str(len(data)))
                self.end_headers()
                self.wfile.write(data)
                return
            return super().do_GET()

    return GateHandler


def serve_candidate_dir_as_qa(cand_dir):
    """Serve <cand_dir> at http://127.0.0.1:<port>/qa/index.html — the build enables its QA handle
    only when the path contains a /qa/ segment (same as phase1/qa/<pkg>/ in the repository).
    Only the external font <link> is answered locally (offline font shim); every other file is
    served byte-identical from <cand_dir>."""
    tmp = tempfile.mkdtemp(prefix='qa40-serve-')
    os.symlink(cand_dir, os.path.join(tmp, 'qa'))
    srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(make_handler(cand_dir), directory=tmp))
    srv.daemon_threads = True
    port = srv.server_address[1]
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, tmp, port


def child_env(real_chrome):
    env = dict(os.environ)
    env['PYTHONPATH'] = LIB + (os.pathsep + env['PYTHONPATH'] if env.get('PYTHONPATH') else '')
    env['OFFLINE_REAL_CHROME'] = real_chrome
    return env


def run_verifier(lock, out, candidate_mode, strict, real_chrome, guard_log):
    srv = tmpdir = None
    try:
        if candidate_mode == 'candidate':
            srv, tmpdir, port = serve_candidate_dir_as_qa(CANDIDATE)
            cand_arg = 'http://127.0.0.1:%d/qa/index.html' % port
        else:
            cand_arg = 'baseline'
        env = child_env(real_chrome)
        env['OFFLINE_GUARD_LOG'] = guard_log
        cmd = [sys.executable, VERIFIER, '--lock', lock, '--candidate', cand_arg, '--baseline-dir', BASELINE,
               '--chromium', CHROME_WRAPPER, '--out', out]
        if strict:
            cmd.append('--strict-baseline')
        t0 = time.time()
        r = subprocess.run(cmd, capture_output=True, text=True, env=env, timeout=1500)
        dt = round(time.time() - t0, 1)
        open(out + '.log', 'w').write('EXIT %d (%.1fs)\nCMD %s\nSTDOUT:\n%s\nSTDERR:\n%s\n' % (r.returncode, dt, ' '.join(cmd), r.stdout, r.stderr))
        return r.returncode, dt
    finally:
        if srv is not None:
            srv.shutdown()
        if tmpdir:
            shutil.rmtree(tmpdir, ignore_errors=True)


def run_pr41(out, real_chrome, guard_log):
    srv, tmpdir, port = serve_candidate_dir_as_qa(PR41_CANDIDATE)
    try:
        env = child_env(real_chrome)
        env['OFFLINE_GUARD_LOG'] = guard_log
        cmd = [sys.executable, PR41_VERIFIER, '--lock', PR41_LOCK, '--candidate', 'http://127.0.0.1:%d/qa/index.html' % port,
               '--baseline-dir', BASELINE, '--chromium', CHROME_WRAPPER, '--out', out]
        t0 = time.time()
        r = subprocess.run(cmd, capture_output=True, text=True, env=env, timeout=1500)
        dt = round(time.time() - t0, 1)
        open(out + '.log', 'w').write('EXIT %d (%.1fs)\nCMD %s\nSTDOUT:\n%s\nSTDERR:\n%s\n' % (r.returncode, dt, ' '.join(cmd), r.stdout, r.stderr))
        return r.returncode, dt
    finally:
        srv.shutdown()
        shutil.rmtree(tmpdir, ignore_errors=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--modes', default='approved,strict,baseline,pr41')
    ap.add_argument('--groups', default='1,2,3,4')
    ap.add_argument('--out', default=os.path.join(PKG, 'out'))
    args = ap.parse_args()
    modes = [m.strip() for m in args.modes.split(',') if m.strip()]
    groups = [int(g) for g in args.groups.split(',') if g.strip()]
    os.makedirs(args.out, exist_ok=True)
    guard_log = os.path.join(args.out, 'network-guard.log')
    real_chrome = find_real_chrome()
    if not real_chrome:
        raise SystemExit('no Chromium found; set CHROME=/path/to/chrome-headless-shell')
    print('chrome:', real_chrome)
    print('python:', sys.version.split()[0], '| package:', PKG, '| modes:', modes, '| groups:', groups, flush=True)

    for m in modes:
        if m == 'pr41':
            out = os.path.join(args.out, 'hold-pr41.json')
            rc, dt = run_pr41(out, real_chrome, guard_log)
            print('[pr41] exit=%d (%.1fs)' % (rc, dt), flush=True)
            if rc != 0:
                raise SystemExit('pr41 regression exit %d (see %s.log)' % (rc, out))
            continue
        if m not in ('approved', 'strict', 'baseline'):
            raise SystemExit('unknown mode ' + m)
        for gi in groups:
            lock = os.path.join(PKG, 'lock', 'qa40-vp%d.json' % gi)
            out = os.path.join(args.out, '%s-vp%d.json' % (m, gi))
            mode_kind = 'baseline' if m == 'baseline' else 'candidate'
            rc, dt = run_verifier(lock, out, mode_kind, strict=(m == 'strict'), real_chrome=real_chrome, guard_log=guard_log)
            print('[%s] vp%d exit=%d (%.1fs)' % (m, gi, rc, dt), flush=True)
            if m == 'strict':
                if rc not in (0, 1):
                    raise SystemExit('%s vp%d unexpected exit %d (see %s.log)' % (m, gi, rc, out))
            elif rc != 0:
                raise SystemExit('%s vp%d exit %d (see %s.log)' % (m, gi, rc, out))
    return 0


if __name__ == '__main__':
    sys.exit(main())
