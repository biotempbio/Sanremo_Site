"""Synthetic privacy and publication boundary checks, no live credentials/network."""
import json
from pathlib import Path
import tempfile
import unittest
from run_agent import make_summary,atomic
from publish_reports import selected_files
from pagespeed import extract

class ReportingTests(unittest.TestCase):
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
