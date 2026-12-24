"""Import one reviewed, immutable Public Accounts debt table."""
from pathlib import Path
import csv, hashlib, io, json, sys, urllib.request

BASE = Path(__file__).resolve().parents[1]
SOURCE = json.loads((BASE / 'debt-source.json').read_text())
# Names before and after the 2025 release. Never infer a field from its position.
FIELDS = [
    ('Fscl-yr_Ex-fin', 'FSCL_YR'), ('Approv-code_Code-approb_eng','CODE_EN_DESC'),
    ('Dept-name_Nom-min_eng','DEPT_EN_DESC'), ('Legislation_eng','PARL_ACT_EN_NM'),
    ('Vote-nbr-act_No-credit-loi','CY_VT_ACT_DESC'),
    ('Nbr-min-approv_Nbr-approb-min','MNSTRY_APPRVL_NO'), ('Amt-min-approv_Mnt-approb-min','MNSTRY_APPRVL_AMT'),
    ('Nbr-parl-approv_Nbr-approb-parl','TB_APPRVL_NO'), ('Amt-parl-approv_Mnt-approb-parl','TB_APPRVL_AMT'),
    ('Nbr-GIC-approv_Nbr-approb-GEC','GIC_PARL_ATHRTY_NO'), ('Amt-GIC-approv_Mnt-approb-GEC','GIC_PARL_ATH_AMT')
]

def parse(raw):
    reader=csv.reader(io.StringIO(raw.decode('utf-8-sig')), strict=True)
    header=next(reader)
    indexes=[]
    for names in FIELDS:
        index, = [i for i,h in enumerate(header) if h in names]
        indexes.append(index)
    rows=[]
    for n,line in enumerate(reader,2):
        if len(line)!=len(header): raise ValueError(f'Short row {n}')
        y,cat,dept,law,vote,*values = (line[i].strip() for i in indexes)
        start,end=map(int,y.split('/'))
        if end!=start+1 or not dept or not law or cat not in SOURCE['categories']:
            raise ValueError(f'Unknown record {n}')
        rows.append([start,cat[0],dept,law,vote,n,*map(int,values)])
    return rows

def build(raw):
    if hashlib.sha256(raw).hexdigest()!=SOURCE['sha256']:
        raise ValueError('Edition changed. Review before publishing.')
    rows=parse(raw)
    if len(rows)!=SOURCE['records']: raise ValueError('Invalid coverage')
    return {**SOURCE,'rows':rows}

if __name__=='__main__':
    raw=Path(sys.argv[1]).read_bytes() if len(sys.argv)>1 else urllib.request.urlopen(SOURCE['file'],timeout=45).read()
    data=build(raw)
    print(json.dumps(data,separators=(',',':'),ensure_ascii=False))
