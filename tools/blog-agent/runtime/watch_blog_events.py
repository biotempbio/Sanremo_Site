#!/usr/bin/env python3
"""Replay confirmed public Sanremo blog publications to the local workspace."""
import argparse
from datetime import datetime
import json
import os
from pathlib import Path
import re
import stat
import unicodedata
import sys
from time import sleep


ROOT = Path('/home/deploy/sanremo-blog-agent')
EVENT_ID = re.compile(r'\d{8}T\d{6}Z-blog-[0-9a-f]{12}\Z', re.ASCII)
COMMIT = re.compile(r'[0-9a-f]{40}\Z')
TIMESTAMP = re.compile(r'\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z\Z', re.ASCII)
FIELDS = {
    'schema_version', 'type', 'event_id', 'article_id', 'title', 'url', 'commit',
    'published_at_utc', 'articles_published', 'next_release_utc', 'queued_articles',
    'queue_scope', 'publication_checked',
}
LIMIT_BYTES = 16_384
ARTICLES = {
    '01-water': ('vodopodgotovka-dlya-professionalnoy-kofemashiny', ('Водоподготовка для профессиональной кофемашины',), 1),
    '02-d8-cleaning': ('ezhednevnaya-chistka-sanremo-d8', ('Ежедневная чистка Sanremo D8 и D8 PRO',), 2),
    'espresso-grind': (
        'nastroyka-pomola-dlya-espresso',
        ('Как настроить помол для эспрессо на рожковой кофемашине', 'Как настроить помол для эспрессо'), 0,
    ),
    'espresso-pressure': (
        'davlenie-v-professionalnoy-kofemashine',
        ('Как читать давление на профессиональной кофемашине', 'Давление в профессиональной кофемашине'), 0,
    ),
    'espresso-power-planning': (
        'elektropitanie-kofemashiny-dlya-kofejni',
        ('Как подготовить электропитание для кофемашины в кофейне', 'Электропитание профессиональной кофемашины'), 0,
    ),
}


def valid_timestamp(value):
    if not isinstance(value, str) or not TIMESTAMP.fullmatch(value):
        return False
    try:
        datetime.fromisoformat(value[:-1] + '+00:00')
        return True
    except ValueError:
        return False


def unique_fields(pairs):
    value = dict(pairs)
    if len(value) != len(pairs):
        raise ValueError('duplicate_field')
    return value


def valid_event(event, event_id):
    if not isinstance(event, dict) or set(event) != FIELDS:
        return False
    article_id = event['article_id']
    scope=event.get('queue_scope')
    continuous=scope=='sanremo_semantics_continuous_v1'
    if not isinstance(article_id, str):
        return False
    known=ARTICLES.get(article_id)
    if known is None and continuous:known=next((value for value in ARTICLES.values() if value[0]==article_id),None)
    if known is not None:slug,titles,initial_order=known
    elif continuous and len(article_id)<=120 and re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*',article_id):
        slug,titles,initial_order=article_id,None,0
    else:return False
    stamp, commit = event['published_at_utc'], event['commit']
    if not valid_timestamp(stamp) or not isinstance(commit, str) or not COMMIT.fullmatch(commit):
        return False
    count, queued = event['articles_published'], event['queued_articles']
    next_release = event['next_release_utc']
    if continuous:
        title=event['title']
        title_ok=title in titles if titles else isinstance(title,str) and title==title.strip() and 1<=len(title)<=200 and re.fullmatch(r'''[A-Za-zА-Яа-яЁё0-9][A-Za-zА-Яа-яЁё0-9 ,.:!?«»„“”’'()№+%–—-]*''',title)
        counts_ok=type(count) is int and 1<=count<=9007199254740991 and type(queued) is int and 0<=queued<=9007199254740991
        order_ok=(count==initial_order) if initial_order else count>=2
    else:
        title_ok=titles is not None and event['title'] in titles
        counts_ok=type(count) is int and type(queued) is int and 1<=count<=5 and 0<=queued<=4 and count+queued==(2 if scope=='approved_first_two' else 5)
        order_ok=(count==initial_order if initial_order else scope=='sanremo_semantics_20261206' and count>=3)
    return (
        type(event['schema_version']) is int and event['schema_version'] == 1
        and event['type'] == 'sanremo_blog_published' and event['publication_checked'] is True
        and event['event_id'] == event_id == stamp.replace('-', '').replace(':', '') + '-blog-' + commit[:12]
        and title_ok and event['url'] == f'https://sanremomachines.ru/guide/{slug}/'
        and scope in ('approved_first_two', 'sanremo_semantics_20261206','sanremo_semantics_continuous_v1')
        and counts_ok and order_ok
        and (next_release is None if queued == 0 else valid_timestamp(next_release))
    )


def pending(directory, cursor):
    for candidate in sorted(directory.iterdir()):
        if candidate.suffix == '.json' and candidate.stem > cursor and EVENT_ID.fullmatch(candidate.stem):
            yield candidate


def read_public_event(candidate):
    try:
        fd = os.open(candidate, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK)
        with os.fdopen(fd, 'rb') as stream:
            info = os.fstat(stream.fileno())
            if not stat.S_ISREG(info.st_mode) or info.st_uid != os.geteuid() or info.st_mode & 0o077:
                return None
            payload = stream.read(LIMIT_BYTES + 1)
        if len(payload) > LIMIT_BYTES:
            return None
        event = json.loads(payload, object_pairs_hook=unique_fields)
        return event if valid_event(event, candidate.stem) else None
    except (OSError, ValueError, RecursionError):
        return None


STATUS_FIELDS={'schema_version','type','status_id','updated_at_utc','planned_per_week','effective_per_week','mode','reason','next_run_utc','articles_published','queued_articles','strong_topics_available','phase_end','monthly_budget_rub'}


def read_schedule_status():
    try:
        candidate=ROOT/'private/blog-status.json'
        fd=os.open(candidate,os.O_RDONLY|os.O_NOFOLLOW|os.O_NONBLOCK)
        with os.fdopen(fd,'rb') as stream:
            info=os.fstat(stream.fileno())
            if not stat.S_ISREG(info.st_mode) or info.st_uid!=os.geteuid() or info.st_mode&0o077:return None
            raw=stream.read(128*1024+1)
        if len(raw)>128*1024:return None
        value=json.loads(raw,object_pairs_hook=unique_fields)
        if not isinstance(value,dict):return None
        version=value.get('schema_version')
        fields=STATUS_FIELDS|{'reserve_topics','queue_preview'} if version==2 else STATUS_FIELDS
        if set(value)!=fields:return None
        planned=value['planned_per_week'];rate=value['effective_per_week'];mode=value['mode'];reason=value['reason']
        if (type(value['schema_version']) is not int or value['schema_version'] not in (1,2) or value['type']!='sanremo_blog_schedule_status'
            or not isinstance(value['status_id'],str) or not re.fullmatch('[a-f0-9]{64}',value['status_id'])
            or not valid_timestamp(value['updated_at_utc']) or type(planned) is not int or planned not in (2,3)
            or type(rate) is not int or not 0<=rate<=planned or value['monthly_budget_rub']!=30 or value['phase_end']!='2027-02-07'):return None
        if any(type(value[key]) is not int or not 0<=value[key]<=9007199254740991 for key in ('articles_published','queued_articles','strong_topics_available')):return None
        if not ((mode=='normal' and rate==planned and reason=='planned')
                or (mode=='reduced' and rate==2 and rate<planned and reason=='strong_topics_low')
                or (mode=='weekly' and rate==1 and reason=='strong_topics_low')
                or (mode=='paused' and rate==0 and reason=='no_strong_topics')):return None
        if (value['next_run_utc'] is None)!=(rate==0):return None
        if rate and not valid_timestamp(value['next_run_utc']):return None
        if version==2:
            if type(value['reserve_topics']) is not int or not 0<=value['reserve_topics']<=9007199254740991:return None
            preview=value['queue_preview']
            if type(preview) is not list or len(preview)>min(5,value['queued_articles']):return None
            if bool(preview)!=(rate>0):return None
            seen=set();previous=None
            for row in preview:
                if type(row) is not dict or set(row)!={'article_id','scheduled_at_utc','title','query','targets'}:return None
                identifier=row['article_id'];stamp=row['scheduled_at_utc']
                if type(identifier) is not str or len(identifier)>120 or not re.fullmatch('[a-z0-9]+(?:-[a-z0-9]+)*',identifier) or identifier in seen:return None
                if not valid_timestamp(stamp) or previous is not None and stamp<=previous:return None
                if previous is None and stamp!=value['next_run_utc']:return None
                seen.add(identifier);previous=stamp
                for key,limit in (('title',200),('query',2000)):
                    text=row[key]
                    if type(text) is not str or not 0<len(text)<=limit or text.strip()!=text or any(ch in '<>' or unicodedata.category(ch) in ('Cc','Cf','Cs','Zl','Zp') for ch in text):return None
                targets=row['targets']
                if type(targets) is not list or not 1<=len(targets)<=8:return None
                for target in targets:
                    if type(target) is not str or len(target)>500 or '..' in target or not re.fullmatch(r'/(?:[A-Za-z0-9._~-]+/)*[A-Za-z0-9._~-]*',target):return None
                    if any(part=='.' for part in target.split('/')):return None
        return value
    except (OSError,ValueError,TypeError,KeyError,RecursionError):return None


# Guard only this SSH reader, never the whole deploy account.
import fcntl
import resource
import select
import signal
import time

_LOCK = None
_LEASE = 3600
_WRITE_TIMEOUT = 30
_MAX_AS = 128 * 1024 * 1024


def _start_reader(base):
    global _LOCK, _PARENT, _PIPE, _END
    if os.getuid() != 1000 or os.geteuid() != 1000:
        raise SystemExit(2)
    _PARENT = os.getppid()
    if _PARENT <= 1:
        raise SystemExit(0)
    # This directory survives a change of the 'current' release symlink.
    _LOCK = os.open(base, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW)
    try:
        fcntl.flock(_LOCK, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except BlockingIOError:
        raise SystemExit(75)
    for kind, cap in ((resource.RLIMIT_AS, _MAX_AS), (resource.RLIMIT_NPROC, 1)):
        _, hard = resource.getrlimit(kind)
        limit = cap if hard == resource.RLIM_INFINITY else min(cap, hard)
        resource.setrlimit(kind, (limit, limit))
    signal.signal(signal.SIGPIPE, signal.SIG_DFL)
    signal.signal(signal.SIGALRM, signal.SIG_DFL)
    signal.pthread_sigmask(signal.SIG_UNBLOCK, {signal.SIGPIPE, signal.SIGALRM})
    _PIPE = select.poll()
    _PIPE.register(1, select.POLLERR | select.POLLHUP | select.POLLNVAL)
    _END = time.monotonic() + _LEASE
    _arm(_LEASE)
    _connected()


def _arm(seconds):
    remaining = _END - time.monotonic()
    if remaining <= 0:
        os._exit(0)
    signal.setitimer(signal.ITIMER_REAL, min(seconds, remaining))


def _connected():
    if os.getppid() != _PARENT or _PIPE.poll(0):
        os._exit(0)


def _emit(*args, **kwargs):
    _connected()
    _arm(_WRITE_TIMEOUT)
    print(*args, **kwargs)
    _arm(_LEASE)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--after', default='')
    args = parser.parse_args()
    cursor = args.after
    if cursor and not EVENT_ID.fullmatch(cursor):
        return 2
    directory = ROOT / 'events'
    if ROOT.is_symlink() or directory.is_symlink() or not directory.is_dir():
        return 2
    _start_reader(ROOT)
    try:
        status_id=None
        while True:
            _connected()
            for candidate in pending(directory, cursor):
                event = read_public_event(candidate)
                if event is not None:
                    _emit(json.dumps(event, ensure_ascii=False, separators=(',', ':')), flush=True)
                    cursor = candidate.stem
            status=read_schedule_status()
            if status is not None and status['status_id']!=status_id:
                _emit(json.dumps(status,ensure_ascii=False,separators=(',',':')),flush=True)
                status_id=status['status_id']
            _PIPE.poll(5000)
    except (BrokenPipeError, KeyboardInterrupt):
        return 0
    except OSError:
        return 2


if __name__ == '__main__':
    sys.exit(main())
