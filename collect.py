"""Collect public pharma job notices and extract facts per position into leads.json."""
import json
import re
import sys
import time
import xml.etree.ElementTree as ET
from datetime import date, datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from html import unescape
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import urlsplit
from urllib.request import Request, urlopen

SOURCES = {
    "pharmawisdom.co.in": ["/feed/", "/feed/?paged=2", "/feed/?paged=3"],
    "pharmawalks.in": ["/feed/", "/feed/?paged=2", "/feed/?paged=3"],
    "www.pharmatutor.org": ["/rss.xml"],
    "pharmacareerupdates.com": ["/feed/"],
    "www.biotecnika.org": ["/feed/"],
}
CONTENT = "{http://purl.org/rss/1.0/modules/content/}encoded"
I = re.I

# Public job map: https://career-ops.org/docs/introduction/guides/use-the-career-ops-map-in-your-ai-agent
MAP_NAME = "career-ops job map"
MAP_URL = "https://mcp.career-ops.org/mcp"
MAP_LIMIT = 10
MAP_WORDS = ["pharmacovigilance", "drug safety", "patient safety", "regulatory affairs", "clinical data", "analytical"]
MAP_EMPLOYERS = ["Reddy's", "Aurobindo", "Hetero", "Divi's", "Laurus", "Gland", "Biocon", "Syngene", "Aragen", "Eurofins"]
MAP_ROLES = {"Quality Assurance", "Analytical R&D", "Regulatory Affairs", "Pharmacovigilance", "Clinical Data Management"}
MAP_FIRST = re.compile(r"\b(?:associate|trainee|junior|jr|officer|executive|analyst|graduate)\b", I)
MAP_SKIP = re.compile(
    r"\b(?:senior|sr|manager|mgr|lead|leader|head|principal|prin|director|dir|chief|president|vp|expert|ii|iii|iv|"
    r"engineer|software|developer|programmer|architect|consultant|digital|digitalization|automation|sales|marketing|"
    r"business|intern|internship|night|trust)\b", I)
PHARMA_EMPLOYER = re.compile(
    r"pharma|reddy|aurobindo|hetero|\bdivi|laurus|\bmsn\b|gland|natco|granules|biological|cipla|lupin|zydus|torrent|"
    r"biocon|syngene|aragen|sai life|piramal|eurofins|thermo|iqvia|\bicon\b|parexel|syneos|fortrea|novartis|sandoz|"
    r"cadila|amgen|sanofi|pfizer|astrazeneca|\bgsk\b|glaxo|lilly|bristol|novo nordisk|viatris|\bteva\b|baxter|bayer|"
    r"roche|merck|\bmsd\b|abbvie|takeda|boehringer|accenture|cognizant|indegene|medtronic|danaher|fresenius|perceptive|"
    r"labcorp|clario|biotech|life ?sciences?|laborator|clinical|therapeutic", I)
IT_EMPLOYER = re.compile(r"accenture|cognizant", I)

DEPARTMENTS = [(name, re.compile(pattern, I)) for name, pattern in [
    ("Quality Assurance", r"\b(?:ipqa|aqa|qa|q\.a|qms)\b|quality assurance"),
    ("Analytical R&D", r"\bar\s?&\s?d\b|\bard\b|\badl\b|analytical (?:r\s?&\s?d|research|development|method)|method validation"),
    ("Regulatory Affairs", r"regulatory (?:affairs?|operations?|submissions?)|\bdra\b|\bra\b"),
    ("Pharmacovigilance", r"pharmacovigilance|drug safety|\bpv\b|safety reporting"),
    ("Clinical Data Management", r"clinical data (?:manage|associate|coordinat)|\bcdm\b"),
    ("Quality Control", r"\b(?:qc|q\.c)\b|quality control"),
    ("Production", r"production|manufactur|packing|packaging|granulation|\boperators?\b"),
    ("R&D", r"\br\s?&\s?d\b|\bf\s?&\s?d\b|\bpd\b|process development|formulation development"),
    ("Microbiology", r"microbiolog|\bmicro\b"),
    ("Clinical Research", r"clinical (?:research|trials?)"),
    ("Medical Writing", r"medical writ|scientific writ"),
    ("Engineering", r"engineering|maintenance|electrical"),
    ("Stores", r"warehouse|\bstores?\b"),
    ("Office", r"\baccounts?\b|\bhr\b|\badmin|purchase|data entry|system work|\bipr\b|marketing|\bsales\b"),
]]
CITIES = {
    "Hyderabad": r"hyderabad|secunderabad|telangana|jeedimetla|pas[ha]*m[yi]lar[ao]m|cherlapall?[iy]|charlapall?[iy]|"
                 r"chou?t[ou]*pp?[au]l|gandi\s?mai?saa?mma|kazipall?[iy]|bollaram|jinnaram|\buppal\b|th?urakapp?all?[iy]|"
                 r"suraram|bonthapall?[iy]|sanath ?nagar|gachibowli|kukatpall?[iy]|\bkphb\b|patancheru|mallampet|medchal|"
                 r"dundigal|nacharam|balanagar|genome valley|shamirpet",
    "Visakhapatnam": r"visakhapatnam|vizag|parawada|atch?[yu]*tapuram|anakapalli",
    "Bengaluru": r"bengaluru|bangalore|bommasandra|jigani|peenya|electronic city|whitefield",
}
ELSEWHERE = re.compile(
    r"baddi|nalagarh|himachal|indore|pithampur|madhya pradesh|gujarat|ahmedabad|vadodara|bharuch|ankleshwar|sanand|"
    r"navsari|vapi|surat|mumbai|pune|nagpur|tarapur|maharashtra|goa\b|sikkim|chennai|tamil|delhi|noida|gurugram|gurgaon|"
    r"haryana|punjab|ludhiana|mohali|kolkata|bengal|uttarakhand|roorkee|haridwar|dehradun|sri city|tirupati|nellore|"
    r"rajasthan|jaipur|kerala|kochi|mysuru|mysore|bhubaneswar|odisha|lucknow|karnal|cuttack|rishikesh|patna", I)
YEARS = re.compile(
    r"\b(\d{1,2})(?:\.\d+)?\s*(?:(?:to|[-\u2013\u2014])\s*(\d{1,2})(?:\.\d+)?)?\s*\)?\s*\+?\s*(?:years?|yrs?|y\b)", I)
FRESHER = re.compile(r"\bfreshers?\b", I)
NO_FRESHERS = re.compile(r"\bfreshers?\s+(?:are\s+|is\s+|can\s*)?not\b|\b(?:no|not for)\s+freshers?\b", I)
WOMEN = re.compile(r"\bfemales?\b|\bwomen\b", I)
MEN_ONLY = re.compile(r"\bonly males?\b|\bmales? (?:candidates? )?only\b|\bmales? candidates?\b|\bperson males?\b", I)
MAN_MARK = re.compile(r"\((?:only )?m(?:ales?)?\)", I)
PHARM = re.compile(r"\b[bm]\.?\s?pharm|\bpharmacy\b|\bany (?:degree|graduate)|life sciences?", I)
OTHER_DEGREE = re.compile(r"\b[bm]\.?\s?sc\b|\biti\b|\bdiploma\b|\bb\.?\s?tech\b|\bb\.?\s?com\b|\bmba\b|\bph\.?d\b", I)
DEGREES = re.compile(
    r"\b(?:[bm]\.?\s?pharm(?:acy)?|[bm]\.?\s?sc|pharm\.?\s?d|b\.?\s?tech|b\.?\s?com|mba|iti|diploma|ph\.?d|any degree)\b", I)
NOISE = re.compile(
    r"visit our|mock test|explore|latest .*jobs|also read|prepare for|interview questions|what.?s ?(?:app|channel|groups)|"
    r"telegram|follow us|resume|\bcv\b|skills?\b|published on|greetings|\bjobs?\s*$|\?", I)
SENIOR = re.compile(r"\b(?:senior|sr|manager|head|lead|principal|director)\b", I)
JUNIOR = re.compile(r"\b(?:junior|jr|trainee|freshers?|entry)\b", I)
SKIP = re.compile(r"resume builder|mock test|admissions?\b|fellowship|\bph\.?d\b.*(?:position|admission)", I)
LABEL = r"^\W*(?:\d+\W+)?(?:%s)\b[^\w(]*(.*)$"
STOP = re.compile(r"^\W*(?:contact|e-?mail|phone|call|time|date|interview|documents?|note|how to apply|salary|location|"
                  r"job location|interested|join)\b", I)
MONTHS = {m: i for i, m in enumerate("jan feb mar apr may jun jul aug sep oct nov dec".split(), 1)}
MONTH = r"(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*"
ORD = r"(?:st|nd|rd|th)?"
DAY_FIRST = re.compile(
    rf"\b(\d{{1,2}}){ORD}(?:\s*(?:to|and|[-\u2013\u2014&,])\s*(\d{{1,2}}){ORD})?\s+{MONTH}[\s.,'\u2019]*(20\d\d)?", I)
MONTH_FIRST = re.compile(rf"\b{MONTH}\s+(\d{{1,2}})(?!\d){ORD}(?:\s*(?:to|and|[-\u2013\u2014&])\s*(\d{{1,2}}){ORD})?,?\s*(20\d\d)?", I)
TIME = re.compile(
    r"\b\d{1,2}(?:[:.]\d{2})?\s*(?:am|pm)?\s*(?:to|[-\u2013\u2014])\s*\d{1,2}(?:[:.]\d{2})?\s*(?:am|pm)\b", I)


def to_lines(markup):
    """Keep one table row per line so a role stays beside its experience and degree."""
    markup = re.sub(r"<(script|style)\b.*?</\1>", " ", markup, flags=I | re.S)
    text = re.sub(r"</t[dh]>\s*<t[dh][^>]*>", " | ", markup, flags=I)
    text = re.sub(r"<(?:br|/p|/li|/h\d|/tr|/div)[^>]*>", "\n", text, flags=I)
    text = unescape(re.sub(r"<[^>]+>", " ", text))
    return [line for line in (" ".join(raw.split()) for raw in text.split("\n")) if line]


def labelled(lines, names):
    """Value beside a label such as 'Venue:', or the following line when the label stands alone."""
    pattern = re.compile(LABEL % names, I)
    for i, line in enumerate(lines):
        match = pattern.match(line)
        if match and len(line) < 330:
            value = re.sub(r"^job location\W+", "", match[1].strip(" /:|-\u2013"), flags=I)
            if re.match(r"(?:and|or|of|is)\b", value):
                continue
            if value:
                return value
            if i + 1 < len(lines) and not STOP.match(lines[i + 1]):
                return lines[i + 1]
    return ""


def cities_in(text):
    return [city for city, pattern in CITIES.items() if re.search(pattern, text, I)]


def experience(text):
    """Return (minimum years, wording). None means the notice does not say."""
    # Starting values of 15 or more are ages or company history, not required experience.
    found = [m for m in YEARS.finditer(text) if int(m[1]) < 15]
    wording = " / ".join(dict.fromkeys(m[0].replace(")", " ").strip() for m in found))
    if FRESHER.search(text) and not NO_FRESHERS.search(text):
        return 0, "Freshers" + (f" / {wording}" if wording else "")
    if found:
        return min(int(m[1]) for m in found), wording
    return (1, "Freshers not accepted") if NO_FRESHERS.search(text) else (None, "")


def departments(text):
    names = [name for name, pattern in DEPARTMENTS if pattern.search(text)]
    if "Analytical R&D" in names and "R&D" in names and len(re.findall(r"r\s?&\s?d", text, I)) < 2:
        names.remove("R&D")
    return names


def degree_fit(text):
    if PHARM.search(text):
        return True
    return False if OTHER_DEGREE.search(text) else None


def is_heading(line):
    if NOISE.search(line) or not departments(line):
        return False
    if len(line) <= 70:
        return not STOP.match(line)
    years = any(int(m[1]) < 15 for m in YEARS.finditer(line)) or FRESHER.search(line)
    return bool(years and len(line) <= 330 and departments(line[:50]))


def split_blocks(lines):
    """Consultancy posts list several unnamed companies; each keeps its own location and rules."""
    starts = [i for i, line in enumerate(lines) if re.match(r"^\d+\s*[\]).]\s*imm?ed", line, I)]
    if len(starts) < 2:
        return [lines]
    return [lines[a:b] for a, b in zip(starts, starts[1:] + [len(lines)])]


def positions_in(block):
    men_only = any(MEN_ONLY.search(line) and not WOMEN.search(line) for line in block)
    place = labelled(block, r"job location|work location|location|place of posting")
    found = []
    for i, line in enumerate(block):
        if not is_heading(line):
            continue
        detail = [line]
        for following in block[i + 1:i + 9]:
            if is_heading(following):
                break
            if len(following) < 170 and not NOISE.search(following):
                detail.append(following)
        own_minimum, own_words = experience(line)
        if own_minimum is None:
            rest = [d for d in detail[1:] if re.search(r"exp|fresher|years?|yrs?", d, I)]
            own_minimum, own_words = experience(" ".join(rest[:2]))
        degree_text = line if DEGREES.search(line) else " ".join(d for d in detail[1:] if DEGREES.search(d))
        label = re.sub(r"^\W*(?:\d+\W+)?(?:departments?|positions?|designation|role|job title|post)?\W*", "", line, flags=I)
        for name in departments(line[:120]):
            found.append(dict(
                role=name, label=label[:100], min=own_minimum, exp=own_words,
                degrees=list(dict.fromkeys(DEGREES.findall(degree_text)))[:6], pharm=degree_fit(degree_text),
                men=bool(men_only or (MAN_MARK.search(line) and not WOMEN.search(line))),
                place=place[:140], cities=cities_in(place)))
    stated = {p["role"] for p in found if p["exp"]}
    return [p for p in found if p["exp"] or p["role"] not in stated]


def unique(rows):
    seen = {}
    for row in rows:
        seen.setdefault((row["role"], row["exp"], row["place"], row["men"]), row)
    return list(seen.values())


def find_dates(text, published, earlier=2):
    """Return (first, last) ISO dates mentioned, resolving a missing year from the publication date."""
    days = []
    for match in list(DAY_FIRST.finditer(text)) + list(MONTH_FIRST.finditer(text)):
        if match.re is DAY_FIRST:
            first, second, month, year = match.groups()
        else:
            month, first, second, year = match.groups()
        month = MONTHS[month.lower()]
        year = int(year) if year else published.year + (month < published.month - 6)
        for day in filter(None, (first, second)):
            try:
                value = date(year, month, int(day))
            except ValueError:
                continue
            if published - timedelta(days=earlier) <= value <= published + timedelta(days=120):
                days.append(value)
    return (min(days).isoformat(), max(days).isoformat()) if days else ("", "")


def employer(title, lines):
    name = employer_text(title, lines)
    cuts = [m.start() for _, pattern in DEPARTMENTS for m in [pattern.search(name)] if m and m.start() > 3]
    cuts += [m.start() for p in CITIES.values() for m in [re.search(p, name, I)] if m]
    cuts += [m.start() for m in [ELSEWHERE.search(name)] if m]
    return name[:min(cuts)].strip(" ,-\u2013") if cuts else name


def employer_text(title, lines):
    named = labelled(lines, r"company(?: name)?|organi[sz]ation|employer")
    if named and len(named) < 70 and not re.search(r"consultan", named, I):
        return named
    generic = r"^(?:urgent|hiring|multiple|walk|fresher|opening|work|recruit|opportun|top|required|various|job|free)"
    head = re.split(r"\s+[\u2013\u2014|@-]\s+|\s+(?:(?:virtual\s+)?walk[- ]?in|recruitment|is\s|hiring|jobs?|freshers?|"
                    r"requires?|invit\w+|openings?|qa|qc)\b", title, maxsplit=1, flags=I)[0].strip()
    if 2 < len(head) < 60 and not re.match(generic, head, I):
        return head
    match = re.search(r"(?:\bat|@)\s+([A-Z][\w.&' -]{2,60})", title)
    return re.split(r"\s+[\u2013|-]\s+|\s+(?:on|for|in)\s", match[1])[0].strip() if match else ""


def documents(lines):
    for i, line in enumerate(lines):
        if re.search(r"documents? (?:required|to (?:carry|bring))|(?:carry|bring) (?:the )?(?:following|documents)", line, I):
            inline = line.split(":", 1)[1].strip() if ":" in line else ""
            if inline:
                return [part.strip(" .") for part in re.split(r",|\band\b", inline) if part.strip(" .")][:8]
            rows = []
            for following in lines[i + 1:i + 9]:
                if len(following) > 90 or STOP.match(following) or "@" in following:
                    break
                rows.append(following.strip(" *\u2013-\u2022."))
            return rows
    return []


def describe(title, markup, url, host, published):
    lines = to_lines(markup)
    text = title + "\n" + "\n".join(lines)
    day = datetime.fromtimestamp(published, timezone.utc).date()
    blocks = split_blocks(lines)
    rows = unique([p for block in blocks for p in positions_in(block)])
    whole_minimum, whole_words = experience(text)
    if not rows:
        rows = [dict(role=name, label=name, min=whole_minimum, exp=whole_words,
                     degrees=list(dict.fromkeys(DEGREES.findall(text)))[:6], pharm=degree_fit(text),
                     men=bool(MEN_ONLY.search(text) and not WOMEN.search(text)), place="", cities=[])
                for name in departments(title)]
    elif len({row["role"] for row in rows}) == 1:
        for row in rows:
            if not row["exp"]:
                row.update(min=whole_minimum, exp=whole_words)
            if row["pharm"] is None:
                row.update(pharm=degree_fit(text), degrees=list(dict.fromkeys(DEGREES.findall(text)))[:6])

    for row in rows:
        words = row["label"] if len(rows) > 1 and row["label"] != row["role"] else f"{title} {row['label']}"
        if row["min"] is None and SENIOR.search(words) and not JUNIOR.search(words):
            row.update(min=2, exp="Senior-level title")

    shared = labelled(lines, r"(?:educational )?qualifications?|eligibility|education") if len(blocks) == 1 else ""
    if DEGREES.search(shared) and len(shared) < 200:
        for row in rows:
            if row["pharm"] is None:
                row.update(pharm=degree_fit(shared), degrees=list(dict.fromkeys(DEGREES.findall(shared)))[:6])

    stated = [line for line in lines if re.match(r"^\W*(?:work |total )?experience\b", line, I) and experience(line)[1]]
    if len(blocks) == 1 and len(stated) == 1:
        for row in rows:
            if not row["exp"]:
                row["min"], row["exp"] = experience(stated[0])

    titled = bool(re.search(r"walk[\s-]?in|virtual interview", title, I))
    walk_in = titled or bool(re.search(r"walk[\s-]?in (?:interview|drive)", text, I))
    job_place = labelled(lines, r"job location|work location")
    venue = labelled(lines, r"(?:walk-?in )?(?:interview )?venue(?: details)?|address|interview location")
    general = job_place or venue or title
    if not (cities_in(general) or ELSEWHERE.search(general)):
        general = text
    for row in rows:
        source = row["place"] if row["cities"] or ELSEWHERE.search(row["place"]) else general
        row["cities"] = cities_in(source)
        outside = ELSEWHERE.search(source)
        row["away"] = outside[0].title() if outside and not row["cities"] else ""

    start = end = ""
    if walk_in:
        # A drive may have started well before it was reposted, so the title may look further back.
        start, end = find_dates(title, day, 15)
        if not start:
            dated = [l for l in lines if re.search(r"date|interview|walk", l, I) and not re.search("publish", l, I)]
            start, end = find_dates("\n".join(dated), day)
        walk_in = titled or bool(start)
    deadline = find_dates("\n".join(l for l in lines if re.search(r"last date|deadline|apply (?:by|before)", l, I)), day)[1]
    hours = TIME.search("\n".join(lines))
    phones = [re.sub(r"\D", "", m)[-10:] for m in re.findall(r"(?<!\d)(?:\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}(?!\d)", text)]
    return dict(
        title=title, url=url, source=host, published=published, company=employer(title, lines),
        kind="Walk-in" if walk_in else "Vacancy", start=start, end=end, deadline=deadline,
        time=hours[0] if hours else "", venue=venue[:260], jobPlace=job_place[:160],
        documents=documents(lines), positions=rows[:30],
        emails=list(dict.fromkeys(re.findall(r"[\w.+-]+@[\w-]+\.[\w.]*\w", text)))[:3],
        phones=list(dict.fromkeys(phones))[:3],
        shift=bool(re.search(r"\b(?:night|rotat\w+)\s+shifts?|shift rotation", text, I)),
        temporary="title" if re.search(r"apprentic|\bnaps\b|\bintern(?:ship)?\b", title, I) else
        "text" if re.search(r"apprentic|\bintern(?:ship)?\b|third.party payroll|contractual", text, I) else "",
        bond=bool(re.search(r"\b(?:service )?bond\b|service agreement", text, I)),
        agency=bool(re.search(r"consultanc(?:y|ies) jobs|pharma consultancy|training institute|training programs", text, I)))


def parse(payload, host):
    for item in ET.fromstring(payload.strip()).findall(".//item"):
        title = " ".join(unescape(item.findtext("title", "")).split())
        url = item.findtext("link", "").strip()
        link = urlsplit(url)
        if not title or link.scheme != "https" or link.netloc != host or "/pharma-news/" in link.path or SKIP.search(title):
            continue
        try:
            published = parsedate_to_datetime(item.findtext("pubDate", "")).timestamp()
        except (TypeError, ValueError) as error:
            print(host, "Skipping invalid date:", error, file=sys.stderr)
            continue
        yield describe(title, item.findtext(CONTENT) or item.findtext("description", ""), url, host, published)


def download(url):
    for attempt in range(2):
        try:
            with urlopen(url, timeout=20) as response:
                return response.read(4_000_000)
        except OSError:
            if attempt:
                raise
            time.sleep(4)


def map_card(card):
    """Turn a job map card into a post, or None when it is senior, unrelated or outside her cities."""
    title = " ".join(card["title"].split())
    employer_name = card["employer"]["name"]
    place = "; ".join(card.get("locations") or [])
    if MAP_SKIP.search(title) or not PHARMA_EMPLOYER.search(employer_name) or not cities_in(place):
        return None
    names = [name for name in departments(title) if name in MAP_ROLES]
    if not names and re.search(r"\banalytical\b", title, I):
        names = ["Analytical R&D"]
    if IT_EMPLOYER.search(employer_name):
        names = [name for name in names if name not in ("Quality Assurance", "Analytical R&D")]
    if not names or urlsplit(card["url"]).scheme != "https":
        return None
    seen = datetime.fromisoformat(card["first_seen_at"].replace("Z", "+00:00")).timestamp()
    # The map does not carry experience or degree; read_posting adds them where the employer's site can be read.
    return dict(
        title=title, url=card["url"], source=MAP_NAME, official=True, published=seen, company=employer_name,
        kind="Vacancy", start="", end="", deadline="", time="", venue="", jobPlace=place[:160], documents=[],
        positions=[dict(role=name, label=title[:100], min=None, exp="", degrees=[], pharm=None, men=False,
                        place=place[:140], cities=cities_in(place), away="") for name in names],
        emails=[], phones=[], shift=False, temporary="", bond=False, agency=False)


def search_map(arguments):
    body = json.dumps(dict(jsonrpc="2.0", id=1, method="tools/call",
                           params=dict(name="search_postings", arguments=arguments))).encode()
    request = Request(MAP_URL, body, {
        "Content-Type": "application/json", "Accept": "application/json, text/event-stream",
        "User-Agent": "JOE-job-helper/1.0 (+https://b85tn.github.io/joe/)"})
    with urlopen(request, timeout=30) as response:
        text = response.read(4_000_000).decode("utf-8")
    if not text.lstrip().startswith("{"):
        text = [line[5:] for line in text.splitlines() if line.startswith("data:")][-1]
    return json.loads(text)["result"]["structuredContent"]["results"]


def read_posting(post):
    """Fill in experience and degree from the employer's page. Returns False when the job is gone."""
    if urlsplit(post["url"]).netloc != "jobs.smartrecruiters.com":
        return True
    try:
        lines = to_lines(download(post["url"]).decode("utf-8", "replace"))
    except HTTPError as error:
        return error.code not in (404, 410)
    except OSError:
        return True
    text = "\n".join(lines)
    if re.search(r"(?:job|position) (?:has|is) (?:expired|no longer|been filled|closed)", text, I):
        return False
    minimum, wording = experience(text)
    for position in post["positions"]:
        position.update(min=minimum, exp=wording[:80], pharm=degree_fit(text),
                        degrees=list(dict.fromkeys(DEGREES.findall(text)))[:6])
    return True


def map_posts():
    searches = [dict(query=f"{words} {city}", countries=["IN"], limit=50)
                for words in MAP_WORDS for city in ("Hyderabad", "Bengaluru")]
    searches += [dict(query=city, employers=MAP_EMPLOYERS, limit=50) for city in CITIES]
    found = {}
    for arguments in searches:
        for card in search_map(arguments):
            post = map_card(card)
            if post and post["published"] > time.time() - 75 * 86400:
                found[post["url"]] = post
        time.sleep(1.5)
    ranked = sorted(found.values(), key=lambda p: (not MAP_FIRST.search(p["title"]), -p["published"]))
    chosen = []
    for post in ranked[:MAP_LIMIT]:
        if read_posting(post):
            chosen.append(post)
        time.sleep(1)
    return chosen


def main():
    posts, sources = {}, []
    oldest = time.time() - 45 * 86400
    for host, paths in SOURCES.items():
        rows, problem = {}, ""
        for path in paths:
            try:
                rows.update((row["url"], row) for row in parse(download(f"https://{host}{path}"), host))
            except (OSError, ET.ParseError) as error:
                problem = str(error)
                print(host, path, error, file=sys.stderr)
                break
            time.sleep(1)
        recent = {url: row for url, row in rows.items() if row["published"] > oldest}
        posts.update(recent)
        sources.append(dict(name=host, count=len(recent), ok=bool(rows)))
        print(host, len(recent), problem)
    try:
        company_jobs = map_posts()
    except (OSError, KeyError, IndexError, TypeError, ValueError) as error:
        company_jobs = []
        print(MAP_NAME, error, file=sys.stderr)
    posts.update((row["url"], row) for row in company_jobs)
    sources.append(dict(name=MAP_NAME, count=len(company_jobs), ok=bool(company_jobs)))
    print(MAP_NAME, len(company_jobs))
    if not posts:
        sys.exit("No sources available. Previous snapshot not replaced.")
    snapshot = dict(version=2, checked=datetime.now(timezone.utc).isoformat(), sources=sources,
                    posts=sorted(posts.values(), key=lambda row: -row["published"]))
    Path(__file__).with_name("leads.json").write_text(json.dumps(snapshot), encoding="utf-8")


if __name__ == "__main__":
    main()
