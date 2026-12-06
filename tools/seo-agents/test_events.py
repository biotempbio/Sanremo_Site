"""Synthetic durable public-delivery tests. No network, secrets or cabinet data."""
import json
from pathlib import Path
import tempfile
import unittest
from run_agent import emit_event
from watch_events import pending,EVENT_ID

class EventTests(unittest.TestCase):
 def test_offline_catchup_and_cursor_replay_exclude_private_data(self):
  with tempfile.TemporaryDirectory() as work:
   root=Path(work);d=root/'public/latest';d.mkdir(parents=True)
   tech={'metadata':{'tool':'technical_seo_audit'},'findings':[]}
   (d/'technical.json').write_text(json.dumps(tech))
   private=root/'private';private.mkdir();(private/'positions.json').write_text('PRIVATE_CABINET_DATA')
   summary={'domain':'sanremomachines.ru','technical':{'available':True}}
   a=emit_event(root,summary,'tech','completed',True)
   b=emit_event(root,summary,'positions','failed',False)
   self.assertTrue(EVENT_ID.fullmatch(a));self.assertLess(a,b)
   self.assertEqual([p.stem for p in pending(root,'')],[a,b])
   self.assertEqual([p.stem for p in pending(root,a)],[b])
   e=json.loads(pending(root,a)[0].read_text())
   self.assertEqual(e['technical'],tech);self.assertEqual(e['outcome'],'failed')
   self.assertFalse(e['report_published']);self.assertNotIn('PRIVATE_CABINET_DATA',json.dumps(e))
 def test_failed_technical_check_does_not_send_old_technical_payload(self):
  with tempfile.TemporaryDirectory() as work:
   root=Path(work);d=root/'public/latest';d.mkdir(parents=True);(d/'technical.json').write_text('{"old":true}')
   i=emit_event(root,{'domain':'sanremomachines.ru','technical':{'available':False}},'tech','failed',False)
   self.assertIsNone(json.loads((root/'events'/(i+'.json')).read_text())['technical'])
 def test_schedule_artifact_cannot_enable_jobs(self):
  text=(Path(__file__).parent/'cron.disabled').read_text()
  self.assertTrue(all(not l.strip() or l.startswith('#') for l in text.splitlines()))
  plan=json.loads((Path(__file__).parent/'schedule-plan.json').read_text())
  self.assertFalse(plan['schedule_enabled']);self.assertEqual([x['moscow_time'] for x in plan['proposed']],['05:00','05:45'])

if __name__=='__main__':unittest.main()
