#!/usr/bin/env python3
"""Merge offline gate part results, compare with the expected signatures, check the network guard."""
import copy, json, os, sys

PKG = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VPS = [[320, 568], [360, 674], [360, 740], [390, 720], [390, 844], [412, 915], [430, 932], [844, 390]]
EXPECTED = {
    'approved': {'viewport_screen_pairs': 40, 'passed_pairs': 40, 'failed_pairs': 0, 'failed_checks': 0},
    'strict': {'viewport_screen_pairs': 40, 'passed_pairs': 21, 'failed_pairs': 19, 'failed_checks': 52},
    'baseline': {'viewport_screen_pairs': 40, 'passed_pairs': 40, 'failed_pairs': 0, 'failed_checks': 0},
    'pr41': {'viewport_screen_pairs': 12, 'passed_pairs': 12, 'failed_pairs': 0, 'failed_checks': 0},
}


def merge(parts, out):
    base = None
    vrs = []
    for p in parts:
        d = json.load(open(p))
        if base is None:
            base = copy.deepcopy(d)
        vrs += d['viewport_results']
    base['viewports'] = VPS
    base['viewport_results'] = sorted(vrs, key=lambda v: (v['viewport'], v['screen']))
    failed = [c for v in vrs for c in v.get('failed_checks', [])]
    base['failed_checks'] = failed
    base['summary'] = {'viewport_screen_pairs': len(vrs),
                       'passed_pairs': sum(1 for v in vrs if not v.get('failed_checks')),
                       'failed_pairs': sum(1 for v in vrs if v.get('failed_checks')),
                       'failed_checks': len(failed)}
    base['verdict'] = 'PASS' if not failed else 'FAIL'
    base['merged_from'] = [os.path.basename(p) for p in parts]
    base.pop('screenshots_local', None)
    json.dump(base, open(out, 'w'), ensure_ascii=False, indent=1)
    return base


def signature(report):
    sig = []
    for v in sorted(report['viewport_results'], key=lambda v: (v['viewport'], v['screen'])):
        sig.append({'viewport': '%dx%d' % tuple(v['viewport']), 'screen': v['screen'],
                    'failed_checks': sorted(v.get('failed_checks', [])),
                    'deviations': sorted(set(d['deviation_id'] for d in v.get('deviations_observed', []))),
                    'fit': (v.get('candidate_fit_improvement') or {}).get('accepted')})
    return sig


def main():
    outdir = sys.argv[1] if len(sys.argv) > 1 else os.path.join(PKG, 'out')
    guard_log = os.path.join(outdir, 'network-guard.log')
    guard_lines = [l for l in open(guard_log).read().splitlines() if l.strip()] if os.path.exists(guard_log) else []
    verdict = {'ok': True, 'modes': {}, 'network_external_attempts': guard_lines, 'out_dir': outdir}
    reports = {}
    for m in ('approved', 'strict', 'baseline'):
        parts = [os.path.join(outdir, '%s-vp%d.json' % (m, i)) for i in range(1, 5)]
        if all(os.path.isfile(p) for p in parts):
            reports[m] = merge(parts, os.path.join(outdir, 'qa40-%s.json' % m))
    pr41p = os.path.join(outdir, 'hold-pr41.json')
    if os.path.isfile(pr41p):
        d = json.load(open(pr41p))
        d['summary'].setdefault('failed_pairs', sum(1 for v in d.get('viewport_results', []) if v.get('failed_checks')))
        json.dump(d, open(os.path.join(outdir, 'pr41-result.json'), 'w'), ensure_ascii=False, indent=1)
        reports['pr41'] = d
    for m, rep in reports.items():
        s = dict(rep['summary'])
        s['failed_pairs'] = s.get('failed_pairs', sum(1 for v in rep.get('viewport_results', []) if v.get('failed_checks')))
        exp = EXPECTED[m]
        ok = all(s.get(k) == v for k, v in exp.items())
        sig_path = os.path.join(PKG, 'expected', 'signature-%s.json' % m)
        if m in ('approved', 'strict') and os.path.isfile(sig_path):
            ok = ok and signature(rep) == json.load(open(sig_path))
        verdict['modes'][m] = {'summary': s, 'expected': exp, 'matches_expected': ok, 'verdict': rep.get('verdict'),
                               'lock_sha256': rep.get('lock_sha256'), 'verifier_sha256': rep.get('verifier_sha256')}
        if not ok:
            verdict['ok'] = False
        print('%-8s verdict=%s summary=%s expected_match=%s' % (m, rep.get('verdict'), s, ok))
    missing = [m for m in EXPECTED if m not in reports]
    if missing:
        print('modes not run/present (ignored if you only ran a subset):', missing)
    if guard_lines:
        verdict['ok'] = False
        print('EXTERNAL NETWORK ATTEMPTS BLOCKED:', len(guard_lines), guard_lines[:5])
    else:
        print('network guard: 0 external attempts')
    json.dump(verdict, open(os.path.join(outdir, 'offline-run-summary.json'), 'w'), ensure_ascii=False, indent=1)
    print('OVERALL', 'PASS' if verdict['ok'] else 'FAIL')
    return 0 if verdict['ok'] else 1


if __name__ == '__main__':
    sys.exit(main())
