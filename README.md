# 🛡️ JobShield
 
**AI-powered protection against job scams and fake recruiters**
 
JobShield helps job seekers check a suspicious offer before they pay money or share personal documents. Submit a message, email, offer letter or screenshot to get a trust report with a risk score and next steps.
 
**Live demo:** (https://jobshield-hl6y.onrender.com/)
*(Hosted on a free instance, so the first visit can take about a minute.)*
 
## The problem
 
Fake job offers use real company names, urgent deadlines and "registration fees" to cheat students and job seekers. It is often hard to tell an impersonator from a genuine employer.
 
## Features
 
### For job seekers
- **Trust reports** from text or screenshots, analyzed with Google Gemini
- **Quick lookup** of a phone number, email domain, UPI ID or company
- **UPI payment checker** and **pressure and urgency detector**
- **Evidence locker** and complaint draft for cybercrime reporting
- **Post-scam recovery guide** and resume vault
 
### For employers and colleges
- Employer profiles with DNS TXT domain verification
- Campus placement dashboard to review job opportunities
- Disputes and appeals
 
### Community and admin
- Community scam reports
- Admin dashboard with moderation and audit logs
 
### Access and language
- Interface options for 28 languages
- Light, dark and custom themes
- SMS/USSD and WhatsApp bot **simulators** showing how the service could reach more people
 
## How it checks an offer
 
| Check | What it looks at |
|---|---|
| AI analysis | Scam patterns in the message or image |
| Domain age | RDAP registration data |
| Careers page | Whether the role appears on the given page |
| DNS records | Proof that an employer controls a domain |
| Company record | A small, hand-verified list of companies |
 
## Tech stack
 
- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS 4
- **Backend:** Node.js, Express
- **Database and sign-in:** Firebase (Firestore, Google Authentication)
- **AI:** Google Gemini API
 
## Run locally
 
You need Node.js 22 or later, a Gemini API key and a Firebase project.
 
```bash
git clone https://github.com/SandhyaMadhusuthanan/JobShield.git
cd JobShield
npm install
cp .env.example .env
```
 
Set these in `.env`:
 
| Variable | Purpose |
|---|---|
| `GEMINI_API_KEY` | Gemini API access |
| `ADMIN_EMAILS` | Comma-separated admin Google accounts |
 
Put your Firebase web app settings in `firebase-applet-config.json`, then start the app:
 
```bash
npm run dev
```
 
Open http://localhost:3000.
 
## Deploy on Render
 
| Setting | Value |
|---|---|
| Build command | `bun install && bun run build` |
| Start command | `NODE_ENV=production bun run start` |
 
Add the environment variables above, then add your `.onrender.com` domain under **Firebase → Authentication → Settings → Authorized domains**.
 
## Project structure
 
```
src/
  components/   UI screens and tools
  context/      Auth, language and theme
  server/       AI analysis and verification checks
  services/     Firestore access
server.ts       Express API and app server
firestore.rules Database security rules
```
 
## Disclaimer
 
JobShield gives risk guidance, not proof that an offer is genuine or fraudulent. Always confirm openings through the company's official website. In India, report cyber fraud on **1930** or at [cybercrime.gov.in](https://cybercrime.gov.in).
 
## Author
 
**Sandhya Madhusuthanan** · [GitHub](https://github.com/SandhyaMadhusuthanan)
 
