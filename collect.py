"""Refresh the public headline snapshot with `python collect.py` before previewing."""
import json
import re
import sys
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from html import unescape
from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import urlopen

SOURCES = ("pharmawisdom.co.in", "pharmawalks.in", "www.rasayanika.com")
YEARS = re.compile(r"\b(\d{1,2})(?:\.\d+)?(?:\s*(?:to|[-–])\s*\d{1,2})?\s*\+?\s*(?:years?|yrs?)\b", re.I)
NO_FRESHERS = re.compile(r"\bfreshers?\s+(?:are\s+|is\s+|can\s*)?not\b|\b(?:no|not for)\s+freshers?\b", re.I)


def plain(text):
    return " ".join(unescape(re.sub(r"<[^>]+>", " ", text)).split())


def needs_experience(text):
    """True only when years are stated, none start at zero and freshers are not invited."""
    text = plain(text)
    if NO_FRESHERS.search(text):
        return True
    if re.search(r"\bfreshers?\b", text, re.I):
        return False
    # Minimums of 15+ are age limits such as "18-26 years", not experience.
    minimums = [int(m[1]) for m in YEARS.finditer(text) if int(m[1]) < 15]
    return bool(minimums) and min(minimums) > 0


def signals(text):
    """Extract mentions only: one notice can describe several different positions."""
    text = plain(text)
    flags = []
    for pattern, label in [
        (r"\bfreshers?\b|\b0\s*(?:to|[-–])\s*\d+\s*(?:years?|yrs?)", "Fresher mention"),
        (r"\b(?:night|rotating|rotational|rotatory)\s+shifts?", "Check shift rotation"),
        (r"\b(?:fixed day|general|day)\s+shifts?", "Day shift mentioned"),
        (r"\b(?:contractual|third.party payroll|apprenticeship|internship)\b", "Check employment type"),
        (r"\b(?:male(?: candidates?)? only|only male)\b", "Eligibility restriction"),
        (r"\b(?:qa|quality assurance)\b", "Quality Assurance"),
        (r"\b(?:analytical development|analytical r&d|ar&d|adl)\b", "Analytical R&D"),
        (r"\bregulatory affairs\b", "Regulatory Affairs"),
        (r"\b(?:pharmacovigilance|drug safety)\b", "Pharmacovigilance"),
        (r"\bclinical data management\b", "Clinical Data Management"),
        (r"\bhyderabad\b", "Hyderabad"),
        (r"\b(?:vizag|visakhapatnam)\b", "Visakhapatnam"),
        (r"\b(?:bengaluru|bangalore)\b", "Bengaluru"),
    ]:
        if re.search(pattern, text, re.I):
            flags.append(label)
    ranges = [m[0] for m in YEARS.finditer(text)]
    flags.extend(list(dict.fromkeys(ranges))[:3])
    return flags


def parse(payload, host):
    for item in ET.fromstring(payload).findall("./channel/item"):
        title = unescape(item.findtext("title", "")).strip()
        url = item.findtext("link", "").strip()
        link = urlsplit(url)
        if not title or link.scheme != "https" or link.netloc != host:
            continue
        try:
            date = parsedate_to_datetime(item.findtext("pubDate", ""))
        except ValueError as error:
            print(host, "Skipping invalid date:", error, file=sys.stderr)
            continue
        body = item.findtext("{http://purl.org/rss/1.0/modules/content/}encoded") or item.findtext("description", "")
        yield dict(title=title, url=url, source=host, published=date.timestamp(),
                   signals=signals(title+" "+body), experienced=needs_experience(title+" "+body))


def main():
    posts = {}
    failed = []
    for host in SOURCES:
        try:
            with urlopen(f"https://{host}/feed/", timeout=15) as feed:
                rows = list(parse(feed.read(2_000_000), host))
            if not rows:
                raise ValueError("No valid headlines")
            posts.update((row["url"], row) for row in rows)
            print(host, len(rows))
        except (OSError, ET.ParseError, ValueError, OverflowError) as error:
            print(host, error, file=sys.stderr)
            failed.append(host)
    if not posts:
        sys.exit("No sources available. Previous snapshot not replaced.")
    snapshot = dict(checked=datetime.now(timezone.utc).isoformat(), failed=failed,
                    posts=sorted(posts.values(), key=lambda row: -row["published"]))
    Path(__file__).with_name("leads.json").write_text(json.dumps(snapshot), encoding="utf-8")


if __name__ == "__main__":
    main()
