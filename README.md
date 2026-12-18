# Rupee
Open Terminal at the repository root and use Python 3.12.

    python3 -m venv .venv
    source .venv/bin/activate
    python -m pip install -r requirements.txt
    python server.py

Visit http://127.0.0.1:8000 and use Add expense. Click a transaction to edit or delete it. Search and month selection affect both totals and the category chart. Ctrl+C stops the server. To restart, activate the environment and run python server.py again.

Optional one-time migration before starting the server (replace the path):

    python server.py /path/to/expenses.csv

Use the original name,amount,category header. Imported rows are undated until edited. The import does not sync later CSV changes. Back up ledger.db while the app is stopped. This single-user local app has no authentication. Keep it on localhost.

## Development
React, Tailwind, Vite and Axios source is included. With Node 24, run npm ci and npm run dev in another terminal while Python runs. Run npm run build to update dist. See http://127.0.0.1:8000/docs for FastAPI endpoints. Amounts are submitted as decimal strings and stored as integer paise.

## Main menu
Overview shows your spending, category breakdown and five recent expenses. Expenses lets you search, add, edit and delete entries. Reports previews the rows included in Download CSV and Download PDF. The period is shared across screens. Search is shared between Expenses and Reports. Select All time and clear search for a complete report.

CSV columns are name, amount (INR), category and date. Formula-like text has a protective apostrophe. The legacy importer only accepts the original three-column format. For backups, keep ledger.db.

Upgrading from the previous version? Stop the old server and copy ledger.db to the new tracker folder before launching. Install the updated requirements for PDF support.
