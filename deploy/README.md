# Deployment Guide

Backend → EC2 (Ubuntu 24.04, t2.micro)
Frontend → S3 + CloudFront

---

## Prerequisites

- EC2 instance already launched with:
  - Ubuntu 24.04 LTS, t2.micro
  - Security group inbound rules:
    - SSH     port 22   (your IP or 0.0.0.0/0)
    - HTTP    port 80   (0.0.0.0/0)  ← Nginx handles this
  - Port 8001 does NOT need to be open publicly — Nginx proxies it internally
- Your .pem key file saved locally
- A GitHub repo containing this project (or you can SCP files directly)

---

## PART 1 — Deploy the Backend to EC2

### Step 1 — SSH into your instance

From the folder containing your .pem file (PowerShell on Windows):

```
ssh -i your-key.pem ubuntu@YOUR-EC2-PUBLIC-IP
```

Type "yes" => press Enter on the first connection prompt.

---

### Step 2 — Install dependencies on EC2

```bash
sudo apt update && sudo apt upgrade -y
sudo apt install python3-pip python3-venv git nginx -y
```

---

### Step 3 — Clone your repo

```bash
cd ~
git clone https://github.com/YOUR-USERNAME/quiz-app.git
cd quiz-app/backend
```

If you don't have a GitHub repo yet, use SCP from your local machine instead:
```
# Run this locally (not on EC2):
scp -i stephen-key.pem -r C:\dcrDev\quiz-app ubuntu@YOUR-EC2-IP:~/
```

---

### Step 4 — Create venv and install packages

```bash
cd ~/quiz-app/backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

---

### Step 5 — Create the production .env file

```bash
nano ~/quiz-app/backend/.env
```

Paste this (fill in your values):

```
SECRET_KEY=replace-this-with-a-long-random-string
CORS_ORIGIN=https://YOUR-CLOUDFRONT-DOMAIN.cloudfront.net
DATABASE_URL=sqlite:////home/ubuntu/quiz-app/backend/quiz_app.db
```

To generate a secure SECRET_KEY:
```bash
python3 -c "import secrets; print(secrets.token_hex(32))"
```

Save with Ctrl+O, Enter, Ctrl+X.

---

### Step 6 — Seed the database

```bash
cd ~/quiz-app/backend
source venv/bin/activate
python -m seed.seed
```

---

### Step 7 — Install the systemd service

```bash
sudo cp ~/quiz-app/deploy/fastapi.service /etc/systemd/system/quiz-app.service
sudo systemctl daemon-reload
sudo systemctl enable quiz-app
sudo systemctl start quiz-app
sudo systemctl status quiz-app    # should show "active (running)"
```

If it fails, check logs:
```bash
sudo journalctl -u quiz-app -f
```

---

### Step 8 — Configure Nginx

```bash
sudo cp ~/quiz-app/deploy/nginx.conf /etc/nginx/sites-available/quiz-app
sudo ln -s /etc/nginx/sites-available/quiz-app /etc/nginx/sites-enabled/quiz-app
sudo rm /etc/nginx/sites-enabled/default    # remove the placeholder site
sudo nginx -t                               # test config — should say "ok"
sudo systemctl restart nginx
sudo systemctl enable nginx
```

Test it:
```bash
curl http://localhost/health
# should return: {"status":"ok"}
```

Also test from your local machine:
```
# In browser or PowerShell:
curl http://YOUR-EC2-PUBLIC-IP/health
```

---

## PART 2 — Deploy the Frontend to S3 + CloudFront

### Step 9 — Build the frontend

Back on your local machine. First update the production env var:

Edit `frontend/.env.production`:
```
VITE_API_URL=http://YOUR-EC2-PUBLIC-IP
```

Note: this uses port 80 (Nginx) — no :8001 needed.

Then build:
```
cd quiz-app/frontend
npm run build
```

This creates a `dist/` folder.

---

### Step 10 — Create an S3 bucket

1. AWS Console → S3 → **Create bucket**
2. Name: `stephen-quiz-app` (must be globally unique)
3. Region: same as your EC2 instance
4. Uncheck **Block all public access** → confirm
5. Leave everything else default → **Create bucket**

---

### Step 11 — Enable Static Website Hosting

1. Bucket → **Properties** tab → **Static website hosting** → **Enable**
2. Index document: `index.html`
3. Error document: `index.html`
   _(This is critical — lets React Router handle all routes on direct/refresh)_
4. **Save changes**

Note the website endpoint URL — looks like:
`http://stephen-quiz-app.s3-website-us-east-1.amazonaws.com`

---

### Step 12 — Apply the bucket policy

1. Bucket → **Permissions** tab → **Bucket policy** → **Edit**
2. Open `deploy/s3-bucket-policy.json`, replace `YOUR-BUCKET-NAME` with your bucket name
3. Paste the policy → **Save changes**

---

### Step 13 — Upload the build

1. Open your local `frontend/dist/` folder in File Explorer
2. Select **all files and folders inside dist/** (not the dist folder itself)
3. Drag them into the S3 bucket console → **Upload**

Or use the AWS CLI if you have it:
```
aws s3 sync frontend/dist/ s3://stephen-quiz-app/ --delete
```

Test the S3 URL in a browser — you should see the login page.
(It will show "Not Secure" — that's expected; CloudFront adds HTTPS next.)

---

### Step 14 — Create a CloudFront Distribution

1. AWS Console → **CloudFront** → **Create distribution**
2. **Origin domain**: click the field and select your S3 bucket
3. When prompted "Use website endpoint" → click **Use website endpoint**
   _(Do NOT use the default S3 REST endpoint — routing won't work)_
4. **Viewer protocol policy**: Redirect HTTP to HTTPS
5. **Default root object**: `index.html`
6. Click **Create distribution**
7. Wait 5–10 minutes for status to change from **Deploying** → **Enabled**
8. Your HTTPS URL is under **General** → **Distribution domain name**:
   `https://d1234abcdef.cloudfront.net`

---

### Step 15 — Update CORS on EC2

Now that you have the CloudFront URL, update the backend .env:

```bash
ssh -i stephen-key.pem ubuntu@YOUR-EC2-PUBLIC-IP
nano ~/quiz-app/backend/.env
```

Change `CORS_ORIGIN` to your CloudFront URL:
```
CORS_ORIGIN=https://d1234abcdef.cloudfront.net
```

Restart the service:
```bash
sudo systemctl restart quiz-app
```

---

### Step 16 — Final test

Open `https://d1234abcdef.cloudfront.net` in your browser.

- Login with `stephen` / `pass1234`
- Take the AWS Fundamentals quiz
- Create a new quiz
- View your profile

If everything works — you're live. ✓

---

## Redeployment Cheatsheet

### Backend update (after pushing to GitHub):
```bash
ssh -i stephen-key.pem ubuntu@YOUR-EC2-IP
cd ~/quiz-app
git pull
sudo systemctl restart quiz-app
```

### Frontend update (after local code changes):
```bash
# Local machine:
cd quiz-app/frontend
npm run build
# Then re-upload contents of dist/ to S3
# Or with CLI:
aws s3 sync frontend/dist/ s3://stephen-quiz-app/ --delete
```

After uploading to S3, CloudFront may cache old files for up to 24h.
To force immediate refresh:
1. CloudFront console → your distribution → **Invalidations** tab
2. **Create invalidation** → path: `/*` → **Submit**

---

## Service Management Cheatsheet

```bash
sudo systemctl start quiz-app      # start
sudo systemctl stop quiz-app       # stop
sudo systemctl restart quiz-app    # restart (after code changes or .env edits)
sudo systemctl status quiz-app     # check running state
sudo journalctl -u quiz-app -f     # stream live logs
```

---

## Free Tier Reminder

- EC2 t2.micro: 750 hrs/month — one instance 24/7 ≈ 730 hrs. You're fine.
- S3: 5 GB storage, 20k GET/month, 2k PUT/month — a small app won't touch this.
- CloudFront: 1 TB transfer + 10M requests/month free for 12 months.
- **Stop your EC2 instance when not using it** to protect free tier hours.
- Set a Zero Spend Budget in AWS Billing so you're alerted the moment any charge occurs.
