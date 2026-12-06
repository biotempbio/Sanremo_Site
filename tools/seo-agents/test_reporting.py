"""Synthetic privacy and publication boundary checks, no live credentials/network."""
import json
from pathlib import Path
import tempfile
import unittest
import subprocess
from unittest.mock import patch
from run_agent import make_summary,atomic
from publish_reports import selected_files,publish,REPO
from pagespeed import extract

class ReportingTests(unittest.TestCase):
    def test_two_successive_publications_preserve_remote_ancestry(self):
        # Real local Git repositories; remote transport is redirected to a fixture.
        with tempfile.TemporaryDirectory() as work:
            home=Path(work);root=home/'sanremo-seo-agents';root.mkdir()
            (root/'private').mkdir();(home/'.ssh').mkdir()
            key=home/'.ssh/sanremo_seo_reports_ed25519';key.write_text('fixture');key.chmod(0o600)
            (root/'github_known_hosts').write_text('fixture')
            remote=home/'remote.git';seed=home/'seed'
            actual=subprocess.run
            def git(*args,cwd=None):
                return actual(['git',*args],cwd=cwd,check=True,capture_output=True,text=True).stdout.strip()
            git('init','--bare',str(remote));git('init',str(seed))
            git('config','user.name','Fixture',cwd=seed);git('config','user.email','fixture@example.test',cwd=seed)
            (seed/'README.md').write_text('Fixture report branch')
            git('add','README.md',cwd=seed);git('commit','-m','Initial report branch',cwd=seed)
            git('push',str(remote),'HEAD:refs/heads/seo/reports',cwd=seed)
            def local_transport(cmd,*args,**kwargs):
                cmd=[str(remote) if x=='git@github.com:'+REPO+'.git' else x for x in cmd]
                return actual(cmd,*args,**kwargs)
            target=root/'public/latest';target.mkdir(parents=True)
            with patch('pathlib.Path.home',return_value=home),patch('subprocess.run',side_effect=local_transport):
                for run in ['first','second']:
                    atomic(target/'summary.json',json.dumps(make_summary(None,None,self.baseline(),run)))
                    result=publish(root)
                    self.assertEqual(result['state'],'published')
            self.assertEqual(git('--git-dir='+str(remote),'rev-parse','refs/heads/seo/reports'),result['commit'])
            self.assertEqual(git('--git-dir='+str(remote),'rev-list','--count','refs/heads/seo/reports'),'3')

    def baseline(self):
        return {'rows':[{'number':n,'item':f'Пункт {n}','status':'готово и проверено на живом сайте' if n not in [6,9,10,11] else 'не сделано'} for n in range(1,17)]}
    def test_public_summary_never_contains_cabinet_payloads_or_numbers(self):
        private={'sources':{name:{'state':'ok','data':{'secret-query':'DO_NOT_PUBLISH','visits':987654321},'config':{'token':'SENSITIVE_TOKEN'},'reason':'private_detail'} for name in ['yandex_webmaster','google_search_console','yandex_metrika']}}
        result=make_summary({'findings':[]},private,self.baseline(),'run')
        serialized=json.dumps(result)
        for value in ['DO_NOT_PUBLISH','987654321','SENSITIVE_TOKEN','private_detail']:
            self.assertNotIn(value,serialized)
        self.assertEqual(len(result['baseline']['rows']),16)
        self.assertEqual(result['baseline']['accepted'],12)
        self.assertEqual(result['baseline']['remaining'],[6,9,10,11])
        self.assertEqual(result['analytics_sources']['google_search_console'],'not_enabled')
    def test_publisher_ignores_private_files_and_refuses_secret_or_extra_summary_fields(self):
        with tempfile.TemporaryDirectory() as work:
            root=Path(work);d=root/'public'/'latest';d.mkdir(parents=True)
            summary=make_summary(None,None,self.baseline(),'run')
            atomic(d/'summary.json',json.dumps(summary))
            atomic(d/'positions.json','DO_NOT_PUBLISH')
            files=selected_files(root,{})
            self.assertTrue(all('positions' not in p for p in files))
            atomic(d/'technical.json','SYNTHETIC_SECRET_VALUE')
            with self.assertRaisesRegex(ValueError,'secret_detected'):
                selected_files(root,{'TOKEN':'SYNTHETIC_SECRET_VALUE'})
            (d/'technical.json').unlink();summary['raw_cabinet']={}
            atomic(d/'summary.json',json.dumps(summary))
            with self.assertRaisesRegex(ValueError,'unexpected_public_fields'):selected_files(root,{})
    def test_lab_zero_is_preserved_and_absent_field_data_are_not_invented(self):
        result=extract({'lighthouseResult':{'audits':{'cumulative-layout-shift':{'numericValue':0}},'categories':{'performance':{'score':0.84}},'lighthouseVersion':'synthetic','fetchTime':'synthetic'}},'https://example.test/','mobile','now')
        self.assertEqual(result['lab']['metrics']['cumulative-layout-shift'],0)
        self.assertEqual(result['lab']['performance_score'],84)
        self.assertIsNone(result['real_users']['page'])
        self.assertNotIn('largest-contentful-paint',result['lab']['metrics'])

if __name__=='__main__':unittest.main()
