from reports import report
from fastapi.responses import Response
from contextlib import closing
from pathlib import Path
import csv, sqlite3, re, sys
from datetime import date
from decimal import Decimal
from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, ConfigDict, Field

root = Path(__file__).resolve().parent
app = FastAPI()
db = root / 'ledger.db'
with closing(sqlite3.connect(db)) as con:
    con.execute('CREATE TABLE IF NOT EXISTS expenses(id INTEGER PRIMARY KEY AUTOINCREMENT,name TEXT,paise INTEGER,category TEXT,day TEXT)')
    con.execute('CREATE TABLE IF NOT EXISTS imports(source TEXT PRIMARY KEY)')

class Expense(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    name: str = Field(min_length=1,max_length=160)
    category: str = Field(min_length=1,max_length=80)
    amount: str = Field(pattern=r'^[0-9]{1,10}(\.[0-9]{1,2})?$')
    day: date | None = None

    def values(self):
        n = int(Decimal(self.amount)*100)
        if n <= 0:
            raise HTTPException(422,'Enter an amount above zero')
        return self.name,n,self.category,self.day.isoformat() if self.day else None

@app.get('/api/expenses')
def listing():
    with closing(sqlite3.connect(db)) as c:
        c.row_factory = sqlite3.Row
        return [dict(r) for r in c.execute('SELECT * FROM expenses ORDER BY day DESC,id DESC')]

insert = 'INSERT INTO expenses(name,paise,category,day) VALUES (?,?,?,?)'

@app.post('/api/expenses')
def add(item: Expense):
    with closing(sqlite3.connect(db)) as c, c:
        return c.execute(insert,item.values()).lastrowid

@app.put('/api/expenses/{key}')
def update(key:int,item:Expense):
    with closing(sqlite3.connect(db)) as c, c:
        if not c.execute('UPDATE expenses SET name=?,paise=?,category=?,day=? WHERE id=?',(*item.values(),key)).rowcount:
            raise HTTPException(404)

@app.delete('/api/expenses/{key}')
def delete(key:int):
    with closing(sqlite3.connect(db)) as c, c:
        c.execute('DELETE FROM expenses WHERE id=?',(key,))

@app.post('/api/reports/pdf')
def download(ids:list[int]):
    selected=set(ids)
    rows=[r for r in listing() if r['id'] in selected]
    if not rows or len(rows)!=len(selected):
        raise HTTPException(409,'Refresh the transaction list')
    return Response(report(rows),media_type='application/pdf')

app.mount('/',StaticFiles(directory=root/'dist',html=True,check_dir=False))

if __name__ == '__main__':
    if len(sys.argv)==2:
        with open(sys.argv[1],encoding='utf-8-sig',newline='') as f, closing(sqlite3.connect(db)) as c, c:
            rows=csv.reader(f,strict=True)
            if next(rows,None)!=['name','amount','category']:
                sys.exit('Expected name,amount,category')
            if not c.execute("INSERT OR IGNORE INTO imports VALUES ('legacy')").rowcount:
                sys.exit('Legacy CSV already imported')
            for row in rows:
                if row:
                    name,amount,category=row
                    c.execute(insert,Expense(name=name,amount=amount,category=category).values())
            print('Imported',c.total_changes-1,'expenses')
    else:
        import uvicorn
        uvicorn.run(app,host='127.0.0.1',port=8000)
