#!/usr/bin/env python3
"""One-off SEO checks. This program never installs or enables a schedule."""
import argparse
import datetime as dt
import fcntl
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile

HERE=Path(__file__).resolve().parent
DOMAIN='sanremomachines.ru'
GOOGLE_API_ENABLED=False  # Owner explicitly declined Google Cloud setup on 2026-12-06.
SAFE_STATES={'ok','needs_credentials','not_enabled','unavailable','incomplete','sampled','error'}
SCHEDULE_ROOT=Path('/home/deploy/sanremo-seo-agents')

def atomic(path,data):
    path=Path(path);path.parent.mkdir(parents=True,exist_ok=True,mode=0o700)
    fd,tmp=tempfile.mkstemp(prefix='.tmp-',dir=path.parent)
    try:
        with os.fdopen(fd,'w') as f:f.write(data)
        os.chmod(tmp,0o600);os.replace(tmp,path)
    finally:
        if os.path.exists(tmp):os.unlink(tmp)

def status_only(positions):
    # Never accept metrics, reasons, configuration or raw payloads for publication.
    out={}
    for source in ['yandex_webmaster','google_search_console','yandex_metrika']:
        state=positions.get('sources',{}).get(source,{}).get('state','unavailable')
        if source=='google_search_console' and not GOOGLE_API_ENABLED:state='not_enabled'
        out[source]=state if state in SAFE_STATES else 'error'
    return out

def schedule_matches(crontab,root):
    if root!=SCHEDULE_ROOT:
        return False
    runner=str(root/'current'/'run_agent.py')
    expected=[
        [minute,'5','*','*','4','/usr/bin/python3',runner,'--root',str(root),'--agent',agent,
         '--publish','>>',str(root/'private'/f'cron-{agent}.log'),'2>&1']
        for minute,agent in [('0','tech'),('45','positions')]
    ]
    active=[]
    for line in crontab.splitlines():
        fields=line.split()
        if not fields or fields[0].startswith('#'):
            continue
        command=fields[1:] if fields[0].startswith('@') else fields[5:]
        if command and (command[0]==runner or (Path(command[0]).name=='python3' and runner in command[1:])):
            active.append(fields)
    return sorted(active)==sorted(expected)

def read_schedule_state(root):
    if root!=SCHEDULE_ROOT:
        return False
    try:
        result=subprocess.run(['/usr/bin/crontab','-l'],capture_output=True,encoding='utf-8',errors='replace',timeout=5)
    except (OSError,subprocess.SubprocessError):
        return False
    return result.returncode==0 and schedule_matches(result.stdout,root)

def make_summary(tech,positions,baseline,run_id,*,schedule_enabled=False):
    accepted=sum(r['status']=='готово и проверено на живом сайте' for r in baseline['rows'])
    findings=tech.get('findings',[]) if tech else []
    counts={severity:sum(f.get('severity')==severity for f in findings) for severity in ['high','medium','info']}
    return {
      'schema_version':1,'domain':DOMAIN,'run_id':run_id,
      'generated_at':dt.datetime.now(dt.timezone.utc).isoformat(),
      'technical':{'available':bool(tech),'finding_counts':counts,'report':'technical.json' if tech else None},
      'analytics_sources':status_only(positions) if positions else {},
      'baseline':{'accepted':accepted,'total':16,'accepted_at':'2026-12-06',
        'remaining':[r['number'] for r in baseline['rows'] if r['status']!='готово и проверено на живом сайте'],
        'rows':[{'number':r['number'],'item':r['item'],'last_acceptance_status':r['status'],
                 'last_acceptance_date':'2026-12-06',
                 'current_check':'public_partial' if tech and r['number'] in {1,2,3,4,5,6,7,8,16} else 'external_confirmation_required'} for r in baseline['rows']],
        'note':'Последняя приёмка, не автоматическое подтверждение всех пунктов на этой неделе.'},
      'schedule_enabled':schedule_enabled,'publication_performed':False,
      'proposals':['Google Cloud исключён по решению владельца; автоматический импорт Search Console выключен.']+(['Вебмастер: авторизация выполнена, но чтение данных сайта возвращает 403 ACCESS_FORBIDDEN. Права не расширялись; статистика недоступна.'] if positions and positions.get('sources',{}).get('yandex_webmaster',{}).get('reason')=='webmaster_current_read_access_forbidden' else [])+(['Яндекс Вебмастер: доступ подтверждён, но статистика сайта ещё не подготовлена (NOT_LOADED). Это отсутствие данных, не нулевые показатели.'] if positions and positions.get('sources',{}).get('yandex_webmaster',{}).get('reason')=='webmaster_host_data_unavailable' else [])+(['На двух старых адресах отсутствует noindex. Исправление подготовлено ранее; публикация остаётся отдельным решением.']
                    if any(f.get('code')=='legacy_noindex_missing' for f in findings) else [])+
                   ['Рассмотреть остальные технические находки, если они есть. Исправления сайта требуют отдельного согласования.'],
      'limitations':['Полный браузерный замер скорости на сервере недоступен без системных изменений.',
                      'Подробные данные кабинетов хранятся только на сервере.',
                      'Товарный допуск и внешние подтверждения не обновляются по одному публичному обходу.']
    }

def markdown(summary):
    b=summary['baseline']; t=summary['technical']
    text=[f'# Sanremo — недельная сводка', '',f'Дата: {summary["generated_at"]}.',
      f'Базовое SEO: {b["accepted"]} из {b["total"]} (последняя приёмка {b["accepted_at"]}).',
      'Остаются пункты: '+', '.join(map(str,b['remaining']))+'.','',
      '## Техническая проверка',
      'Отчёт подготовлен.' if t['available'] else 'Свежий технический отчёт отсутствует.',
      'Находки: '+', '.join(f'{label}: {t["finding_counts"].get(k,0)}' for k,label in [('high','важные'),('medium','замечания'),('info','к проверке')])+'.','',
      '## Доступ к статистике',
      'Подробные показатели не публикуются.']
    labels={'ok':'данные получены; подробности на сервере','needs_credentials':'нужны реквизиты доступа','not_enabled':'источник выключен','unavailable':'источник недоступен','incomplete':'период или выгрузка неполные','sampled':'данные с выборкой','error':'проверка не завершена'}
    names={'yandex_webmaster':'Яндекс Вебмастер','yandex_metrika':'Яндекс Метрика','google_search_console':'Google Search Console (исключён владельцем)'}
    for source,state in summary['analytics_sources'].items():text.append(f'- {names[source]}: {labels[state]}.')
    text+=['','## Что предлагается']+['- '+v for v in summary['proposals']]
    text+=['','## Ограничения']+['- '+v for v in summary['limitations']]
    schedule='Расписание включено.' if summary['schedule_enabled'] else 'Расписание не подтверждено.'
    text+=['',schedule+' Публикаций на сайт не было. Дополнительные расходы: 0 ₽.','']
    return '\n'.join(text)

def make_public(root,baseline,run_id):
    private=root/'private'
    def latest(name):
        marker=private/(name+'-latest.json')
        return json.loads(marker.read_text()) if marker.exists() else None
    tech=latest('technical');positions=latest('positions')
    result=make_summary(tech,positions,baseline,run_id,schedule_enabled=read_schedule_state(root))
    target=root/'public'/'latest'
    atomic(target/'summary.json',json.dumps(result,ensure_ascii=False,indent=2)+'\n')
    atomic(target/'summary.md',markdown(result))
    if tech:atomic(target/'technical.json',json.dumps(tech,ensure_ascii=False,indent=2)+'\n')
    stamp=run_id
    for path in target.iterdir():
        if path.name in {'summary.md','summary.json','technical.json'}:
            atomic(root/'public'/'runs'/stamp/path.name,path.read_text())
    return result

def emit_event(root,summary,agent,outcome,report_published):
    # Cabinet payloads are never an input. Only the already-public technical file.
    path=root/'public'/'latest'/'technical.json'
    technical=json.loads(path.read_text()) if summary['technical']['available'] and path.exists() else None
    event_id=dt.datetime.now(dt.timezone.utc).strftime('%Y%m%dT%H%M%S%fZ')+'-'+agent
    event={'schema_version':1,'event_id':event_id,'agent':agent,'outcome':outcome,
           'report_published':bool(report_published),'summary':summary,'technical':technical}
    atomic(root/'events'/(event_id+'.json'),json.dumps(event,ensure_ascii=False,separators=(',',':'))+'\n')
    return event_id

def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--root',type=Path,required=True)
    ap.add_argument('--agent',choices=['tech','positions'],required=True)
    ap.add_argument('--publish',action='store_true')
    args=ap.parse_args()
    os.umask(0o077)
    root=args.root.expanduser().resolve()
    if root.name!='sanremo-seo-agents' or root.parent!=Path.home():raise SystemExit('unexpected_root')
    if os.geteuid()==0:raise SystemExit('deploy_user_required')
    private=root/'private';private.mkdir(mode=0o700,parents=True,exist_ok=True);os.chmod(private,0o700)
    run_id=dt.datetime.now(dt.timezone.utc).strftime('%Y%m%dT%H%M%SZ')+'-'+args.agent
    outdir=private/'runs'/run_id;outdir.mkdir(parents=True,mode=0o700)
    lock=open(private/(args.agent+'.lock'),'a')
    try:fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
    except BlockingIOError:raise SystemExit('agent_already_running')
    baseline=json.loads((HERE/'baseline-16.json').read_text())
    if args.agent=='tech':
        output=outdir/'technical.json'
        command=[sys.executable,str(HERE/'tech_audit.py'),'--base-url','https://'+DOMAIN,'--output',str(output),'--baseline',str(HERE/'audit-baseline.json')]
        latest=private/'technical-latest.json'
    else:
        output=outdir/'positions.json'
        command=[sys.executable,str(HERE/'positions.py'),'--env',str(root/'.env'),'--output',str(output)]
        if not GOOGLE_API_ENABLED:command+=['--disable-google']
        prev=private/'positions-latest.json'
        if prev.exists():command+=['--previous',str(prev)]
        latest=prev
    outcome='completed'
    try:
        # Child output cannot disclose private data; still keep it on server only.
        result=subprocess.run(command,capture_output=True,text=True,timeout=900)
        if result.returncode!=0:outcome='failed'
        atomic(outdir/'execution.json',json.dumps({'returncode':result.returncode,'agent':args.agent,'run_id':run_id}))
        if output.exists():
            data=json.loads(output.read_text())
            atomic(latest,json.dumps(data,ensure_ascii=False,indent=2)+'\n')
        else:
            atomic(outdir/'failed.json',json.dumps({'agent':args.agent,'reason':'no_report','exit_code':result.returncode}))
            outcome='failed'
    except subprocess.TimeoutExpired:
        atomic(outdir/'failed.json',json.dumps({'agent':args.agent,'reason':'time_limit'}))
        outcome='failed'
    except (OSError,ValueError):
        atomic(outdir/'failed.json',json.dumps({'agent':args.agent,'reason':'execution_or_report_error'}))
        outcome='failed'
    finally:lock.close()
    publication_lock=open(private/'publication.lock','a')
    with publication_lock:
        fcntl.flock(publication_lock,fcntl.LOCK_EX)
        if outcome=='failed':
            failed_data={} if args.agent=='tech' else {'sources':{name:{'state':'error'} for name in ['yandex_webmaster','yandex_metrika']}}
            atomic(latest,json.dumps(failed_data)+'\n')
        summary=make_public(root,baseline,run_id)
        public_status={'agent':args.agent,'state':outcome,'run_id':run_id,'technical_available':summary['technical']['available'],'analytics_sources':summary['analytics_sources'],'schedule_enabled':summary['schedule_enabled']}
        published=False
        if args.publish:
            try:
                result=subprocess.run([sys.executable,str(HERE/'publish_reports.py'),'--root',str(root)],capture_output=True,text=True,timeout=180)
                published=result.returncode==0
            except (subprocess.TimeoutExpired,OSError):
                published=False
            public_status['github_published']=published
        public_status['event_id']=emit_event(root,summary,args.agent,outcome,published)
    print(json.dumps(public_status,ensure_ascii=False))
    return 0 if outcome=='completed' and (not args.publish or published) else 2

if __name__=='__main__':raise SystemExit(main())
