# LOOKSY

**Digital Safety, Made Clear.**

LOOKSY is a privacy-first digital safety project designed to help people examine suspicious links, emails, and QR codes, understand potential threats, and find clear guidance during security incidents.

The project began as a visual design in Framer. The initial site was exported with [Uncage](https://github.com/Nightteye/uncage), then brought into a local development environment and developed further as a Next.js application.

## What LOOKSY includes

- **Home** — introduces LOOKSY and provides an entry point to the safety tools.
- **Threat Scanner** — brings together URL, email, and QR-code checks, alongside receipt analysis.
- **Security Insights** — a cybersecurity information area covering topics such as breaches, vulnerabilities, and scam alerts.
- **Emergency Guide** — practical, step-by-step guidance for responding to common digital safety incidents.

## Threat Scanner

| Tool | How it works |
| --- | --- |
| URL scanner | Uses the VirusTotal API to look up existing reports and submit URLs for analysis. Results depend on the external service and its availability. |
| Email checker | Applies local heuristics to inspect links, sender details, suspicious domains, urgency, and credential requests. It is an indicator tool, not a definitive verdict. |
| QR scanner | Decodes QR codes from uploaded images or a live camera feed. |
| Receipt analyser | Provides a focused interface for examining receipt-related information. |

## Design and development process

1. **Visual direction in Framer** — established the visual identity, page layouts, and interaction direction.
2. **Initial export** — exported the Framer site locally using Uncage.
3. **Local development** — moved beyond the static export and developed the project as a Next.js application.
4. **Feature implementation** — built out the scanner experiences, supporting interfaces, and supporting content.

The repository also retains `export-report.json`, which documents the original five-page export and its asset/reference checks. That report describes the export stage, not a guarantee about every current application route or feature.

## Tech stack

- Next.js 15
- React 19
- TypeScript
- Tailwind CSS 4
- Supabase JavaScript client
- OGL
- VirusTotal API (URL analysis)
- jsQR (QR decoding)

## Run locally

### Requirements

- Node.js (a current LTS release is recommended)
- npm

### Setup

```bash
git clone https://github.com/ShreyaParulekar/Looksy.git
cd Looksy
npm install
```

Create a `.env.local` file in the project root and add the environment variables required by the features you intend to run. Do not commit API keys or service-role secrets.

Then start the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Available scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Build the application |
| `npm run start` | Start the production server |
| `npm run build:carousel` | Bundle the emergency-guide carousel |
| `npm run build:insights` | Run the Security Insights build script |

## Privacy and limitations

- LOOKSY is designed without a user sign-in or account dashboard.
- Email checks are heuristic and can produce false positives or miss sophisticated threats. They should not be treated as proof that a message is safe or malicious.
- URL analysis relies on VirusTotal and is subject to its API limits, response times, and service availability.
- The project is a developing tool and should not replace security software, professional incident response, or independent verification.
- Avoid submitting private, confidential, or personally identifying content to external scanning services unless you understand their data-handling policies.

## Project status

LOOKSY is an evolving project. Features, integrations, and content may change as implementation and testing continue.
