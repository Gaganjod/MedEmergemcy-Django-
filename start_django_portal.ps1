# Start Python Django Backend (:8000) and React/Next.js UI (:3000)
Write-Host "Starting Medical Emergency Portal (Django Backend + React UI)..." -ForegroundColor Cyan

Start-Process -FilePath "backend\.venv\Scripts\python.exe" -ArgumentList "backend\manage.py runserver 127.0.0.1:8000" -NoNewWindow
Write-Host "Django REST API running on http://127.0.0.1:8000 (Admin: http://127.0.0.1:8000/admin/)" -ForegroundColor Green

npm run dev
