import json, sys
parts=sys.argv[1:-1]; out=sys.argv[-1]
full=json.load(open('/workspace/.local/sr-stage5/gate/design-lock.stage5.json'))
vrs=[]; failed=[]; obs=[]
for p in parts:
    d=json.load(open(p))
    vrs+=d['viewport_results']; failed+=d.get('failed_checks',[])
    obs+= (d.get('functional_preservation_deviations',{}).get('observed') or [])
base=json.load(open(parts[0]))
base['viewport_results']=vrs
base['failed_checks']=failed
base['summary']={'viewport_screen_pairs':len(vrs),'passed_pairs':sum(1 for v in vrs if all(v['checks'].values())),'failed_checks':len(failed)}
base['verdict']='PASS' if not failed and len(vrs)==20 else ('FAIL' if failed else 'NOT_TESTED')
if 'functional_preservation_deviations' in base and isinstance(base['functional_preservation_deviations'],dict):
    base['functional_preservation_deviations']=dict(base['functional_preservation_deviations']); base['functional_preservation_deviations']['observed']=obs; base['functional_preservation_deviations']['observed_count']=len(obs)
base['merged_from']=parts
json.dump(base, open(out,'w'), ensure_ascii=False, indent=1)
print(out, base['verdict'], base['summary'])
