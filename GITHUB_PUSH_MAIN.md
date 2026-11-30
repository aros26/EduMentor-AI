# Push EduMentor-AI Pro to GitHub main

The ZIP is a clean source package and does not contain local `.env` secrets, SQLite user data, or `node_modules`.

## Recommended safe workflow (preserves the existing GitHub history)

Open PowerShell and run:

```powershell
cd $HOME\Downloads
git clone https://github.com/aros26/EduMentor-AI.git EduMentor-AI-GitHub
```

Extract `EduMentor-AI-Pro.zip` to a separate folder. Copy the contents of the extracted `EduMentor-AI-Pro` folder into `EduMentor-AI-GitHub`, replacing files when asked. Do not copy any `.env` file or local database.

Then:

```powershell
cd $HOME\Downloads\EduMentor-AI-GitHub
git status
git add .
git commit -m "Upgrade EduMentor AI digital student success hub"
git push origin main
```

If Git says there is no upstream, use `git push -u origin main`. If the push is rejected because the remote has newer commits, do not force-push; run `git pull --rebase origin main`, resolve any conflicts, then push again.

## Run the app

Backend:
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
# Put your real Gemini key in backend/.env
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Frontend (new PowerShell terminal):
```powershell
cd frontend
npm install
npm run dev
```

Open the Vite local URL printed in the terminal. API documentation: http://127.0.0.1:8000/docs
