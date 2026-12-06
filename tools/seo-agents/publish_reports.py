#!/usr/bin/env python3
"""Publish strictly selected public files to seo/reports. Never touch main."""
import argparse
import json
from pathlib import Path

REPO='biotempbio/Sanremo_Site'
BRANCH='seo/reports'
PREFIX='reports/seo/sanremo/'
ALLOWED={'summary.md','summary.json','technical.json'}

def load_env(path):
    if path.is_symlink() or path.stat().st_mode&0o077:raise ValueError('unsafe_env')
    values={}
    for line in path.read_text().splitlines():
        if not line or line.startswith('#'):continue
        k,sep,v=line.partition('=')
        if sep:values[k]=json.loads(v)
    return values

def selected_files(root,secrets):
    result={}
    public=root/'public'
    for group in [public/'latest']+sorted((public/'runs').glob('*')):
        if group.is_symlink():raise ValueError('unsafe_public_path')
        for f in sorted(group.iterdir()):
            if f.name not in ALLOWED or f.is_symlink():continue
            data=f.read_text()
            if len(data.encode())>8_000_000:raise ValueError('report_too_large')
            if any(isinstance(v,str) and len(v)>7 and v in data for v in secrets.values()):raise ValueError('secret_detected')
            rel=f.relative_to(public).as_posix()
            # Public data are reconstructed by run_agent; analytics output is never a source.
            if f.name=='summary.json':
                obj=json.loads(data)
                if obj.get('domain')!='sanremomachines.ru' or obj.get('schema_version')!=1:raise ValueError('invalid_summary')
                if set(obj)-{'schema_version','domain','run_id','generated_at','technical','analytics_sources','baseline','schedule_enabled','publication_performed','proposals','limitations'}:raise ValueError('unexpected_public_fields')
            result[PREFIX+rel]=data
    if not result:raise ValueError('no_public_reports')
    return result

def publish(root):
    import os,shlex,subprocess,tempfile
    if os.geteuid()==0 or root.name!='sanremo-seo-agents' or root.parent!=Path.home():
        raise ValueError('unexpected_root')
    env=load_env(root/'.env') if (root/'.env').exists() else {}
    files=selected_files(root,env)
    key=Path.home()/'.ssh'/'sanremo_seo_reports_ed25519'
    known=root/'github_known_hosts'
    if not key.is_file() or key.is_symlink() or key.stat().st_mode&0o077 or not known.is_file():
        return {'state':'needs_deploy_key'}
    repo=root/'reports.git'
    if repo.is_symlink():raise ValueError('unsafe_repository')
    ssh='ssh -i '+shlex.quote(str(key))+' -o IdentitiesOnly=yes -o StrictHostKeyChecking=yes -o UserKnownHostsFile='+shlex.quote(str(known))
    process_env={**os.environ,'GIT_SSH_COMMAND':ssh,'GIT_TERMINAL_PROMPT':'0',
       'GIT_AUTHOR_NAME':'Sanremo SEO checks','GIT_AUTHOR_EMAIL':'sanremo-seo@users.noreply.github.com',
       'GIT_COMMITTER_NAME':'Sanremo SEO checks','GIT_COMMITTER_EMAIL':'sanremo-seo@users.noreply.github.com'}
    def git(*args,input=None):
        result=subprocess.run(['git',*args],input=input,capture_output=True,env=process_env,timeout=60)
        if result.returncode:raise RuntimeError('git_operation_failed')
        return result.stdout.decode().strip()
    if not repo.exists():git('init','--bare',str(repo))
    prefix=('--git-dir='+str(repo),)
    remote='git@github.com:'+REPO+'.git'
    # Keep report ancestry: depth=1 breaks the next fast-forward ref update.
    git(*prefix,'fetch',remote,'refs/heads/'+BRANCH+':refs/remotes/origin/'+BRANCH)
    old=git(*prefix,'rev-parse','refs/remotes/origin/'+BRANCH)
    old_tree=git(*prefix,'rev-parse',old+'^{tree}')
    fd,index=tempfile.mkstemp(prefix='.report-index-',dir=root/'private');os.close(fd);os.unlink(index)
    process_env['GIT_INDEX_FILE']=index
    try:
        git(*prefix,'read-tree',old_tree)
        for path,body in files.items():
            if not path.startswith(PREFIX) or '..' in Path(path).parts:raise ValueError('unsafe_report_path')
            blob=git(*prefix,'hash-object','-w','--stdin',input=body.encode())
            git(*prefix,'update-index','--add','--cacheinfo','100644,'+blob+','+path)
        tree=git(*prefix,'write-tree')
        if tree==old_tree:return {'state':'published','commit':old,'branch':BRANCH,'files':len(files),'unchanged':True}
        created=git(*prefix,'commit-tree',tree,'-p',old,input=b'Sanremo: weekly technical SEO reports\n')
        # Fixed destination, no force and no main. A concurrent update rejects the push.
        git(*prefix,'push','--porcelain',remote,created+':refs/heads/'+BRANCH)
        return {'state':'published','commit':created,'branch':BRANCH,'files':len(files)}
    finally:
        for path in [Path(index),Path(index+'.lock')]:
            if path.exists():path.unlink()

def main():
    ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('--root',type=Path,required=True);args=ap.parse_args()
    try:
        result=publish(args.root.expanduser().resolve());print(json.dumps(result));return 0 if result['state']=='published' else 2
    except Exception:
        print(json.dumps({'state':'publication_failed','details':'Errors and credential details are not logged.'}));return 3

if __name__=='__main__':raise SystemExit(main())
