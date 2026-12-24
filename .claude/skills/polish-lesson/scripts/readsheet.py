# Print rows of the topic sheet (an .xlsx file) by topic number, without needing openpyxl.
#   python3 -I .claude/skills/polish-lesson/scripts/readsheet.py "<path to the .xlsx>" 158 159 160
# Columns: number | class | subject | topic | what the video shows
import sys, zipfile, re
import xml.etree.ElementTree as ET
ns = {'m': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
z = zipfile.ZipFile(sys.argv[1])
want = set(sys.argv[2:])
shared = []
if 'xl/sharedStrings.xml' in z.namelist():
    for si in ET.fromstring(z.read('xl/sharedStrings.xml')).findall('m:si', ns):
        shared.append(''.join(t.text or '' for t in si.iter('{%s}t' % ns['m'])))
for name in sorted(n for n in z.namelist() if re.match(r'xl/worksheets/sheet\d+\.xml', n)):
    for row in ET.fromstring(z.read(name)).iter('{%s}row' % ns['m']):
        vals = []
        for c in row.findall('m:c', ns):
            v = c.find('m:v', ns)
            if v is None: continue
            vals.append(shared[int(v.text)] if c.get('t') == 's' else v.text)
        if vals and vals[0].split('.')[0] in want:
            print(name[-10:], '|', ' | '.join(vals)[:520])
