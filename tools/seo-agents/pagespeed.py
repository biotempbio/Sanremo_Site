#!/usr/bin/env python3
"""Six explicitly approved anonymous PageSpeed API probes; no billing/project key."""
import argparse
from datetime import datetime,timezone
import json
from pathlib import Path
import time
from urllib.parse import urlencode
from urllib.request import build_opener,Request,HTTPRedirectHandler,ProxyHandler
from urllib.error import HTTPError,URLError
from run_agent import atomic

URLS=['https://sanremomachines.ru/','https://sanremomachines.ru/products/','https://sanremomachines.ru/products/d8/d8/']
DEVICES=['mobile','desktop']
class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self,*a,**kw):return None

def extract(payload,url,device,started):
    lh=payload.get('lighthouseResult') or {}
    if not lh or lh.get('runtimeError'):
        return {'url':url,'device':device,'requested_at':started,'state':'unavailable','reason':'no_successful_lighthouse_result'}
    audits=lh.get('audits',{})
    metrics={}
    for key in ['first-contentful-paint','largest-contentful-paint','cumulative-layout-shift','total-blocking-time','speed-index']:
        value=audits.get(key,{}).get('numericValue')
        if isinstance(value,(int,float)):metrics[key]=value
    score=lh.get('categories',{}).get('performance',{}).get('score')
    return {'url':url,'device':device,'requested_at':started,'state':'ok',
      'tool':'Google PageSpeed Insights API / Lighthouse','lighthouse_version':lh.get('lighthouseVersion'),
      'measured_at':lh.get('fetchTime'),'settings':lh.get('configSettings'),
      'lab':{'performance_score':round(score*100) if isinstance(score,(int,float)) else None,'metrics':metrics},
      'real_users':{'page':payload.get('loadingExperience') or None,'origin':payload.get('originLoadingExperience') or None},
      'note':'Lighthouse is a laboratory measurement. Page/origin field data, when returned, are separate.'}

def main():
    ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('--output',type=Path,required=True);args=ap.parse_args()
    opener=build_opener(ProxyHandler({}),NoRedirect());rows=[];exhausted=False
    for url in URLS:
        for device in DEVICES:
            started=datetime.now(timezone.utc).isoformat()
            if exhausted:
                rows.append({'url':url,'device':device,'state':'not_run','reason':'anonymous_quota_exhausted'});continue
            endpoint='https://www.googleapis.com/pagespeedonline/v5/runPagespeed?'+urlencode({'url':url,'strategy':device,'category':'performance'})
            try:
                # Deliberately no API key, account cookie, OAuth token or cloud billing project.
                with opener.open(Request(endpoint,headers={'Accept':'application/json','User-Agent':'SanremoSEOChecks/1'}),timeout=120) as response:
                    raw=response.read(12_000_001)
                if len(raw)>12_000_000:raise ValueError('response_size_limit')
                rows.append(extract(json.loads(raw),url,device,started))
            except HTTPError as error:
                rows.append({'url':url,'device':device,'requested_at':started,'state':'unavailable','reason':'http_'+str(error.code)})
                if error.code==429:exhausted=True
                error.close()
            except (OSError,URLError,ValueError):
                rows.append({'url':url,'device':device,'requested_at':started,'state':'unavailable','reason':'transport_or_response_error'})
            time.sleep(1)
    report={'tool':'Google PageSpeed Insights API','authentication':'anonymous_without_api_key','billing_project':None,
      'documentation':'https://developers.google.com/speed/docs/insights/v5/get-started',
      'generated_at':datetime.now(timezone.utc).isoformat(),'status':'completed' if all(r['state']=='ok' for r in rows) else 'incomplete',
      'measurements':rows}
    atomic(args.output,json.dumps(report,ensure_ascii=False,indent=2)+'\n')
    print(json.dumps({'status':report['status'],'successful':sum(r['state']=='ok' for r in rows),'planned':6,'quota_exhausted':exhausted}))
    return 0
if __name__=='__main__':raise SystemExit(main())
