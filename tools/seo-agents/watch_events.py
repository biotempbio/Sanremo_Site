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

def main():
    ap=argparse.ArgumentParser();ap.add_argument('--after',default='');ap.add_argument('--once',action='store_true');args=ap.parse_args()
    if args.after and not EVENT_ID.fullmatch(args.after):raise SystemExit('invalid_cursor')
    root=Path.home()/'sanremo-seo-agents'
    if os.geteuid()==0 or Path.home().name!='deploy' or root.is_symlink():raise SystemExit('unexpected_user_or_root')
    after=args.after
    while True:
        for path in pending(root,after):
            if path.stat().st_size>MAX_EVENT_BYTES:raise SystemExit('event_too_large')
            event=json.loads(path.read_text())
            if event.get('event_id')!=path.stem or event.get('summary',{}).get('domain')!='sanremomachines.ru':raise SystemExit('invalid_event')
            print(json.dumps(event,ensure_ascii=False,separators=(',',':')),flush=True);after=path.stem
        if args.once:return
        time.sleep(2)

if __name__=='__main__':main()
