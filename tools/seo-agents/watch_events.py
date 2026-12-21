#!/usr/bin/env python3
"""Read only durable PUBLIC report events over the existing SSH connection."""
import argparse
import json
import os
from pathlib import Path
import re
import time

EVENT_ID=re.compile(r'^[0-9]{8}T[0-9]{12}Z-(?:tech|positions)$')
MAX_EVENT_BYTES=8_000_000

def pending(root,after):
    directory=root/'events'
    if not directory.exists():return []
    return sorted(p for p in directory.iterdir() if p.is_file() and not p.is_symlink() and p.suffix=='.json' and EVENT_ID.fullmatch(p.stem) and p.stem>after)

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
    ap=argparse.ArgumentParser();ap.add_argument('--after',default='');ap.add_argument('--once',action='store_true');args=ap.parse_args()
    if args.after and not EVENT_ID.fullmatch(args.after):raise SystemExit('invalid_cursor')
    root=Path.home()/'sanremo-seo-agents'
    if os.geteuid()==0 or Path.home().name!='deploy' or root.is_symlink():raise SystemExit('unexpected_user_or_root')
    _start_reader(root)
    after=args.after
    while True:
        _connected()
        for path in pending(root,after):
            if path.stat().st_size>MAX_EVENT_BYTES:raise SystemExit('event_too_large')
            event=json.loads(path.read_text())
            if event.get('event_id')!=path.stem or event.get('summary',{}).get('domain')!='sanremomachines.ru':raise SystemExit('invalid_event')
            _emit(json.dumps(event,ensure_ascii=False,separators=(',',':')),flush=True);after=path.stem
        if args.once:return
        _PIPE.poll(2000)

if __name__=='__main__':main()
