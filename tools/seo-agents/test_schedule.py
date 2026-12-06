"""Verify schedule reporting with synthetic crontab data only."""
from contextlib import redirect_stderr, redirect_stdout
from io import StringIO
import json
from pathlib import Path
import subprocess
import tempfile
import unittest
from unittest.mock import patch

from run_agent import make_public, read_schedule_state, schedule_matches, SCHEDULE_ROOT


class ScheduleTests(unittest.TestCase):
    def setUp(self):
        self.plan = Path(__file__).with_name('cron.disabled').read_text(encoding='utf-8')
        self.jobs = [
            line.removeprefix('# ')
            for line in self.plan.splitlines()
            if line.startswith('# ') and '/current/run_agent.py' in line
        ]
        self.assertEqual(len(self.jobs), 2)

    def test_exactly_two_active_jobs_allow_unrelated_entries_and_comments(self):
        crontab = '\n'.join([
            'SHELL=/bin/sh',
            '20 2 * * * /usr/bin/true',
            '10 3 * * * /usr/bin/python3 /path/to/another/run_agent.py',
            '# ' + self.jobs[0],
            *reversed(self.jobs),
        ])
        self.assertTrue(schedule_matches(crontab, SCHEDULE_ROOT))

    def test_incomplete_duplicate_or_changed_plan_is_unconfirmed(self):
        cases = {
            'empty': '',
            'prepared_only': self.plan,
            'only_one_active': self.jobs[0] + '\n# ' + self.jobs[1],
            'duplicate': '\n'.join([*self.jobs, self.jobs[0]]),
            'wrong_day': '\n'.join([self.jobs[0], self.jobs[1].replace('45 5 * * 4', '45 5 * * 5')]),
            'without_publish': '\n'.join([self.jobs[0], self.jobs[1].replace(' --publish', '')]),
            'extra_run': '\n'.join([*self.jobs, '@reboot ' + self.jobs[0].split(' ', 5)[5]]),
        }
        for name, crontab in cases.items():
            with self.subTest(name=name):
                self.assertFalse(schedule_matches(crontab, SCHEDULE_ROOT))
        self.assertFalse(schedule_matches('\n'.join(self.jobs), Path('/synthetic/sanremo-seo-agents')))

    def test_reads_fixed_command_and_discards_crontab_output(self):
        command = ['/usr/bin/crontab', '-l']
        success = subprocess.CompletedProcess(command, 0, '\n'.join(self.jobs), 'SYNTHETIC_STDERR')
        denied = subprocess.CompletedProcess(command, 1, 'SYNTHETIC_STDOUT', 'SYNTHETIC_STDERR')
        timeout = subprocess.TimeoutExpired(command, 5, output='SYNTHETIC_STDOUT', stderr='SYNTHETIC_STDERR')
        with (
            patch('run_agent.subprocess.run', side_effect=[success, denied, timeout, OSError('SYNTHETIC_ERROR')]) as run,
            redirect_stdout(StringIO()) as out,
            redirect_stderr(StringIO()) as err,
        ):
            self.assertTrue(read_schedule_state(SCHEDULE_ROOT))
            for _ in range(3):
                self.assertFalse(read_schedule_state(SCHEDULE_ROOT))
            self.assertFalse(read_schedule_state(Path('/synthetic/sanremo-seo-agents')))
        self.assertEqual(run.call_count, 4)
        for call in run.call_args_list:
            self.assertEqual(call.args, (command,))
            self.assertTrue(call.kwargs['capture_output'])
        self.assertEqual((out.getvalue(), err.getvalue()), ('', ''))

    def test_public_json_and_markdown_use_same_boolean(self):
        baseline = {'rows': [{'number':1,'item':'Синтетический пункт','status':'не сделано'}]}
        with tempfile.TemporaryDirectory() as work:
            root = Path(work)
            for enabled, text in [(True, 'Расписание включено.'), (False, 'Расписание не подтверждено.')]:
                with self.subTest(enabled=enabled), patch('run_agent.read_schedule_state', return_value=enabled) as read:
                    summary = make_public(root, baseline, str(enabled))
                    read.assert_called_once_with(root)
                    latest = root/'public'/'latest'
                    self.assertIs(summary['schedule_enabled'], enabled)
                    self.assertIs(json.loads((latest/'summary.json').read_text())['schedule_enabled'], enabled)
                    self.assertIn(text, (latest/'summary.md').read_text())


if __name__ == '__main__':
    unittest.main()
