// Security Insights — additional curated articles (15).
// Merged into ARTICLES by ./articles.mjs.

const INSIGHTS = "/assets/insights";

export const EXTRA_ARTICLES = [
  {
    slug: "sbi-data-breach-siriusim",
    title: "SBI breach: hackers steal lakhs of bank records, FIR filed after dark-web discovery",
    subtitle:
      "An alleged intrusion at SBI's Global IT Centre in Belapur exposed customer PII and loan records; police were alerted only after the data surfaced online.",
    excerpt:
      "Hackers calling themselves 'Siriusim' allegedly stole 3.75 lakh bank records from an SBI server in October; the FIR came a month later, after the data appeared on the dark web.",
    category: "Data Breaches",
    kind: "news",
    publishedAt: "2026-11-14",
    readMinutes: 6,
    author: "LOOKSY News Desk",
    image: {
      src: `${INSIGHTS}/sbi-breach.jpg`,
      alt: "A State Bank of India branch building",
      caption: "An SBI branch in India. The alleged breach targeted SBI's Global IT Centre in CBD-Belapur, not branch systems.",
      credit: "Kuldeepburjbhalaike, CC BY-SA 4.0 via Wikimedia Commons",
    },
    tags: ["SBI", "India", "data breach", "PII", "dark web", "FIR"],
    body: [
      {
        type: "p",
        text: "Nearly a month after cybercriminals allegedly breached a centralised server at the State Bank of India's Global IT Centre in CBD-Belapur, Maharashtra, an FIR has been registered at the CBD-Belapur police station. According to the Times of India report carried by the Economic Times, the intrusion occurred between October 10 and 15, 2026, but the bank's complaint was lodged only on November 12 — after staff discovered the stolen data had been uploaded to the dark web.",
      },
      { type: "h2", text: "What was allegedly taken" },
      {
        type: "p",
        text: "The bank's complaint describes a group calling itself 'Siriusim' gaining unauthorised access to the server. Investigators say the attackers took around 32 CSV files containing roughly 3.75 lakh records, plus JSON files and 2,721 PDFs carrying personally identifiable information. The material reportedly included customers' personal details, loan application records, account-opening forms, contact information and residential addresses.",
      },
      {
        type: "p",
        text: "Some of the information was later published on the dark web. SBI told police it had removed the data from that venue and found no evidence of misuse, but the delay between the suspected October breach and the November complaint has raised questions about detection timelines.",
      },
      { type: "h2", text: "Why the timeline matters" },
      {
        type: "p",
        text: "The roughly four-week gap between the alleged intrusion and the FIR is the most consequential detail in the story. Data stolen in October can be packaged, priced and sold many times over before a complaint is even filed, and removal from a single dark-web listing does not undo earlier copies. Cybersecurity and privacy lawyer Prashant Mali cautioned that even if a bank believes the data was removed and not misused, there is a possibility it was already sold to the highest bidder.",
      },
      {
        type: "callout",
        title: "If your data was in the breach",
        text: "Treat unsolicited 'bank' calls, KYC-update messages and loan offers as suspect regardless of what the bank says about the data's status. Verify any contact through the official app or the number on your card, and remember that legitimate banks do not ask for OTPs, PINs or passwords by phone or message.",
      },
      { type: "h2", text: "What happens next" },
      {
        type: "p",
        text: "The CBD-Belapur police station has registered the FIR and opened an investigation into the alleged 'Siriusim' intrusion. For customers, the practical exposure is classic post-breach risk: the stolen records combine identity details, contact information and financial history — exactly the ingredients used in convincing loan and KYC scams. SBI has not disclosed how many customers were affected beyond the record counts in its complaint.",
      },
    ],
    references: [
      {
        label: "Economic Times: SBI data breach — FIR filed a month after hackers steal 3.75 lakh records",
        url: "https://economictimes.indiatimes.com/industry/banking/finance/banking/sbi-data-breach-375-lakh-records-stolen-by-hackers-fir-filed-after-a-month/articleshow/135833021.cms",
      },
      {
        label: "Times of India (via ET): details of the alleged 'Siriusim' intrusion",
        url: "https://economictimes.indiatimes.com/industry/banking/finance/banking/sbi-data-breach-375-lakh-records-stolen-by-hackers-fir-filed-after-a-month/articleshow/135833021.cms",
      },
      {
        label: "RBI — guidelines on cyber security in banking",
        url: "https://www.rbi.org.in/Scripts/BS_ViewMasDirections.aspx?id=12123",
      },
    ],
  },
  {
    slug: "microsoft-365-outage-phishing",
    title: "Phishers weaponise Microsoft 365 outage with 'your emails will be deleted' lures",
    subtitle:
      "A high-volume campaign impersonated Microsoft service-health alerts during the November outage, telling targets their held mail would vanish in 24 hours.",
    excerpt:
      "Within days of a major Microsoft 365 disruption, attackers were sending fake service-health emails claiming inboxes would be purged — a timely reminder that outages create phishing opportunities.",
    category: "Phishing & Scams",
    kind: "news",
    publishedAt: "2026-11-16",
    readMinutes: 5,
    author: "LOOKSY News Desk",
    image: {
      src: `${INSIGHTS}/m365-outage-phish.svg`,
      alt: "Illustration of an email warning about held messages beside a Microsoft-style sign-in page",
    },
    tags: ["phishing", "Microsoft 365", "outage", "credential theft", "email security"],
    body: [
      {
        type: "p",
        text: "On November 13, 2026 — while organisations were still coping with a major Microsoft 365 service disruption — threat actors launched a coordinated, high-volume phishing campaign across multiple industry sectors. Microsoft Threat Intelligence observed the emails impersonating legitimate Microsoft 365 service-health notifications, complete with outage-themed subjects and display names.",
      },
      { type: "h2", text: "How the lure works" },
      {
        type: "p",
        text: "The messages claimed that emails had been held during the service disruption and would be deleted within 24 hours unless the recipient took action. Security firm Cofense, which identified samples within a day of the outage beginning, noted the mechanics: a 'Restore Messages' button redirected victims to a convincing Microsoft 365 credential-phishing page. When victims entered their password, the page claimed the credentials were incorrect; on a second attempt it redirected them to the real Microsoft site — a trick designed to hide the phishing detour.",
      },
      {
        type: "p",
        text: "Microsoft's analysis found the actors used sender domains themed to look legitimate, randomized outage subjects, and recipient-specific tracking links — details that make simple pattern-matching harder and the message feel personally relevant. Microsoft assesses the activity was credential phishing, though it says the evidence does not confirm that credentials were actually captured or used.",
      },
      { type: "h2", text: "Why outage-themed phishing works" },
      {
        type: "p",
        text: "Major service outages create a rare phishing advantage: the pretext is already in the news. When people expect email problems, a message about stuck or soon-to-be-deleted mail matches what they already believe is happening, so they lower their guard. It is the same playbook attackers have used for years around elections, disasters and product launches — only faster, because the fake email can be drafted while the outage is still unfolding.",
      },
      {
        type: "callout",
        title: "During an outage, remember",
        text: "Microsoft and other providers do not resolve service incidents by emailing you a link to 'restore' your mailbox. Verify outage status on the vendor's official status page, and never enter credentials from an email link — go to the service directly instead.",
      },
      { type: "h2", text: "Defences that held" },
      {
        type: "p",
        text: "Microsoft says Defender for Office 365 blocked and quarantined the phishing emails and Defender blocks the malicious destination domains. For organisations, the episode is a reminder that outage windows deserve extra email scrutiny — and that phishing-resistant sign-in (such as passkeys) blunts credential-theft campaigns regardless of how convincing the lure is.",
      },
    ],
    references: [
      {
        label: "Microsoft Security Blog: High-volume phishing campaign uses Microsoft 365 outage lures",
        url: "https://www.microsoft.com/en-us/security/blog/2026/11/16/high-volume-phishing-campaign-uses-microsoft-365-outage-lures-target-multiple-industry-sectors-2/",
      },
      {
        label: "Cofense: Flash alert — weaponizing the November 2026 Microsoft outage",
        url: "https://www.cofense.com/blog/flash-alert-weaponizing-the-november-2026-microsoft-outage",
      },
      {
        label: "Microsoft Security Blog: Email threat landscape, Q3 2026",
        url: "https://www.microsoft.com/en-us/security/blog/2026/11/05/email-threat-landscape-q3-2026-trends-and-insights/",
      },
    ],
  },
  {
    slug: "goodguys-expert-interview-phishing",
    title: "'GoodGuys' campaign offers fake paid interviews to steal corporate Google and Okta logins",
    subtitle:
      "A phishing operation impersonating Google, Nvidia, Accenture and other brands lures employees with paid 'expert interview' invitations.",
    excerpt:
      "Offers of up to $600 for a 45-minute interview are the bait in a campaign that harvests work Google and Okta credentials — and pointedly rejects personal email addresses.",
    category: "Phishing & Scams",
    kind: "news",
    publishedAt: "2026-11-26",
    readMinutes: 5,
    author: "LOOKSY News Desk",
    image: {
      src: `${INSIGHTS}/interview-lure-phish.svg`,
      alt: "Illustration of a video-call invitation window with a payment offer and a credential prompt",
    },
    tags: ["phishing", "BEC", "Google", "Okta", "social engineering"],
    body: [
      {
        type: "p",
        text: "Cybersecurity firm Push Security has been tracking a phishing campaign it calls 'GoodGuys' since October 13, 2026. The operation impersonates major brands — Google, Nvidia, Accenture, SpaceX, American Express, Coca-Cola, Spotify and others — and invites recipients to paid 'expert interviews' and webinars. BleepingComputer reported on the campaign on November 26.",
      },
      { type: "h2", text: "The bait: money for an hour of your time" },
      {
        type: "p",
        text: "The lures offer recipients up to $600 for a 45-minute interview or feedback study — a sum calibrated to be attractive without being absurd. Emails are delivered through legitimate platforms including HireVue, SendGrid, Mandrill and Cvent, which helps them clear spam filters and appear credible. Each brand gets its own themed domain, such as nvidia.feedback-study.com or google.webinar-cloud.com, hosting a pixel-faithful copy of the company's branding.",
      },
      {
        type: "p",
        text: "After a CAPTCHA challenge, the fake page invites the 'expert' to sign in with their Google account to validate the invitation — handing the attackers corporate credentials. The phishing kit specifically targets work accounts: it rejects email addresses from Gmail, Yahoo and Outlook, filtering for the corporate identities that actually matter.",
      },
      { type: "h2", text: "Why this campaign is well-built" },
      {
        type: "p",
        text: "Three details make GoodGuys more dangerous than ordinary credential phishing. First, the payment framing flips the usual suspicion script — instead of 'you owe us', it is 'we will pay you', which bypasses the urgency-and-fear reflex that trains people to look for scams. Second, abusing real recruiting and webinar platforms means the email infrastructure is genuinely legitimate. Third, the explicit rejection of consumer email accounts shows the operators are optimising for enterprise single sign-on access, where one Google or Okta login can unlock a whole organisation's SaaS stack.",
      },
      {
        type: "callout",
        title: "Red flags in paid-interview lures",
        text: "Legitimate research and recruiting invitations come from verifiable company domains, do not require signing into your work account on an unfamiliar site, and rarely offer cash for a short interview. Verify through the company's official careers or research page — never through the link in the invitation.",
      },
      { type: "h2", text: "What defenders should take from it" },
      {
        type: "p",
        text: "For security teams, the campaign is a live demonstration of why phishing-resistant authentication matters: passkeys and FIDO2 cannot be phished by a convincing login page, period. For individuals, it reinforces a simple rule — being paid to attend something does not make the 'sign in to continue' step safe. The credential prompt is the scam, regardless of how legitimate the invitation looks.",
      },
    ],
    references: [
      {
        label: "BleepingComputer: Fake paid expert interviews impersonate brands to steal Google logins",
        url: "https://www.bleepingcomputer.com/news/apple/fake-paid-expert-interviews-impersonate-brands-to-steal-google-logins/",
      },
      {
        label: "Push Security — research on the 'GoodGuys' campaign",
        url: "https://www.pushsecurity.com/",
      },
      {
        label: "CISA: phishing guidance and awareness resources",
        url: "https://www.cisa.gov/topics/cyber-threats/phishing",
      },
    ],
  },
  {
    slug: "n-able-4everable2shell",
    title: "N-able N-central zero-days exploited within hours of disclosure, hitting MSP servers",
    subtitle:
      "Attackers chained two N-central flaws to gain root access and install Monero miners — including on systems already running the emergency patch.",
    excerpt:
      "The '4EverAble2Shell' zero-day was weaponised the same day its proof-of-concept appeared, compromising at least 21 managed-service-provider servers — 19 of them patched.",
    category: "Cybersecurity News & Vulnerabilities",
    kind: "news",
    publishedAt: "2026-11-16",
    updatedAt: "2026-11-17",
    readMinutes: 7,
    author: "LOOKSY News Desk",
    image: {
      src: `${INSIGHTS}/n-able-server-room.jpg`,
      alt: "Rows of servers inside a data centre",
      caption: "Managed-service-provider infrastructure like N-central gives attackers a foothold into many customer networks at once.",
      credit: "JoelvdLoo, CC BY-SA 4.0 via Wikimedia Commons",
    },
    tags: ["N-able", "N-central", "zero-day", "MSP", "CVE-2026-90436", "patching"],
    body: [
      {
        type: "p",
        text: "Within hours of a proof-of-concept exploit being published on November 12, 2026, attackers were compromising N-able N-central servers — the remote monitoring and management platform used by managed service providers to oversee customer devices at scale. Security researcher Sean Bales had disclosed two chained flaws, dubbed '4EverAble2Shell' and 'Agent2Shell', just days after N-able shipped an emergency update for earlier zero-days in the same product.",
      },
      { type: "h2", text: "How the exploit chain works" },
      {
        type: "p",
        text: "4EverAble2Shell requires no authentication but does require the platform's Legacy API to be enabled — a setting that is off by default but persists in environments where old integrations were never cleaned up. The attack combines CVE-2026-90436, an Apache Axis vulnerability bundled with N-central, with a separate privilege-escalation weakness, yielding root-level command execution on the server. Agent2Shell extends the chain to Windows systems managed through the platform.",
      },
      {
        type: "p",
        text: "Threat researchers at Huntback watched exploitation begin the same morning the PoC went public. By early afternoon, a public mining pool listed 21 rigs named after infected host IPs — all serving N-central login pages, meaning real production servers rather than sandboxes. Nineteen of the 21 reported running N-central 2026.4 Hotfix 2, the very release issued on November 10 to fix the earlier Able2Shell flaws. The installed payload was the XMRig Monero miner, configured to consume roughly half of each server's CPU cores.",
      },
      { type: "h2", text: "Why MSP tooling is a force multiplier" },
      {
        type: "p",
        text: "N-central sits in a uniquely dangerous position: it is the management plane for thousands of downstream customer devices. A compromised N-central server does not just give attackers one box — it can give them a trusted channel into every endpoint the MSP manages, plus the credentials and monitoring data flowing through it. Huntback's guidance was blunt: treat any hit as a full compromise of the server, because proving otherwise is not realistically possible.",
      },
      {
        type: "callout",
        title: "If you run or use an MSP",
        text: "Confirm whether N-central's Legacy API is disabled, install N-central 2026.4 Hotfix 3 (released November 16, fixing 17 further CVEs and permanently removing the Legacy API), and upgrade all agents and probes — N-able warns that outdated agents 'are susceptible to impersonation'. Ask your MSP directly whether your environment was affected.",
      },
      { type: "h2", text: "The patching lesson" },
      {
        type: "p",
        text: "The episode compresses the modern patching dilemma into one week: a zero-day disclosed, an emergency patch shipped, a second zero-day exploited within hours, and a third patch needed days later. For defenders, the durable takeaways are unglamorous — remove unused legacy features, segment management planes from production networks, and assume that 'patched' is a point in time, not a state.",
      },
    ],
    references: [
      {
        label: "BleepingComputer: New N-able '4EverAble2Shell' zero-day exploited hours after PoC released",
        url: "https://www.bleepingcomputer.com/news/security/new-n-able-4everable2shell-zero-day-exploited-hours-after-poc-released/",
      },
      {
        label: "Huntback: 4EverAble2Shell exploited — Monero miners on live N-central",
        url: "https://huntback.io/blog/ncentral-4everable2shell-miners-on-live-servers",
      },
      {
        label: "CISA Known Exploited Vulnerabilities catalog",
        url: "https://www.cisa.gov/known-exploited-vulnerabilities-catalog",
      },
    ],
  },
  {
    slug: "moengage-zebpay-breach",
    title: "MoEngage breach exposes ZebPay user data through compromised vendor credentials",
    subtitle:
      "A cyberattack on SaaS provider MoEngage — using stolen third-party credentials — put some crypto-exchange customer data at risk, while wallets stayed untouched.",
    excerpt:
      "ZebPay's notice to users is a textbook third-party breach: the attacked company was a vendor, the stolen data belonged to someone else's customers, and 'our systems were not affected' was technically true.",
    category: "Data Breaches",
    kind: "news",
    publishedAt: "2026-11-23",
    readMinutes: 5,
    author: "LOOKSY News Desk",
    image: {
      src: `${INSIGHTS}/vendor-breach-chain.svg`,
      alt: "Illustration of a breach spreading from a vendor's cloud infrastructure to a downstream customer",
    },
    tags: ["MoEngage", "ZebPay", "third-party risk", "SaaS", "India", "crypto"],
    body: [
      {
        type: "p",
        text: "Indian SaaS company MoEngage suffered a cyberattack in November 2026 that gave attackers unauthorised access to parts of its cloud infrastructure using stolen credentials belonging to one of its own vendors. Crypto exchange ZebPay notified users on November 21 that some customer information held by MoEngage — which provides user communication and engagement services — may have been exposed. MediaNama first reported the incident on November 23.",
      },
      { type: "h2", text: "A breach inside someone else's breach" },
      {
        type: "p",
        text: "The attack did not start at MoEngage. According to the notice MoEngage sent its customers, the intrusion originated at a third-party service provider whose credentials were compromised; those credentials were then used to reach into MoEngage's cloud environment. MoEngage has not identified the vendor or disclosed how many users were affected, and it says the incident did not disrupt its services — though some customers reportedly could not access the platform for nearly a week before access was restored around November 19.",
      },
      {
        type: "p",
        text: "For ZebPay users, the notice was carefully worded: the platform, servers, databases, wallets and trading systems were not accessed, and there has been no unauthorised account activity. What was potentially exposed is the kind of data a messaging-and-engagement vendor legitimately holds — profile and engagement information about users — not funds or keys.",
      },
      { type: "h2", text: "The supply-chain lesson, again" },
      {
        type: "p",
        text: "This is the recurring shape of modern breaches: you do not have to be breached yourself to be breached. Every vendor with access to your customer data — analytics, messaging, support tooling — is an extension of your attack surface, and their own suppliers extend it further. The MoEngage incident is two hops from the initial credential theft, which is exactly why 'we were not directly attacked' is no longer a meaningful comfort.",
      },
      {
        type: "callout",
        title: "Questions worth asking any vendor",
        text: "Which of your vendors can access customer data, and what for? How is that access authenticated and monitored? What is their incident-notification commitment in hours, not days? And if they are breached, how will you know before your customers do?",
      },
      { type: "h2", text: "What users should do" },
      {
        type: "p",
        text: "If you use a service that notifies you of a vendor breach, the usual discipline applies: expect phishing that impersonates the affected company or its vendor, watch for 'verify your account' messages referencing the incident, and never enter credentials or seed phrases from a link. For crypto holders specifically, exposure of engagement-platform data is a privacy problem and a phishing-enablement problem — not a wallet problem — but that distinction only holds if the phishing attempts fail.",
      },
    ],
    references: [
      {
        label: "MediaNama: MoEngage breach hits ZebPay users, exposing vendor risks",
        url: "https://www.medianama.com/2026/11/223-moengage-cyberattack-zebpay-third-party-security/",
      },
      {
        label: "ZebPay user notice (via MediaNama report)",
        url: "https://www.medianama.com/2026/11/223-moengage-cyberattack-zebpay-third-party-security/",
      },
      {
        label: "CISA: understanding and managing cybersecurity risks across the supply chain",
        url: "https://www.cisa.gov/resources-tools/resources/understanding-and-managing-cybersecurity-risks-internet-things",
      },
    ],
  },
  {
    slug: "upi-payment-fraud-patterns",
    title: "UPI fraud patterns: the collect requests, fake refunds and 'KYC update' calls",
    subtitle:
      " India's most-used payment rail is also its most-phished — learn the recurring scripts before they reach your UPI app.",
    excerpt:
      "UPI fraud rarely breaks the app itself; it tricks you into authorising the payment. These are the scripts, red flags and habits that stop the majority of it.",
    category: "Phishing & Scams",
    kind: "guide",
    publishedAt: "2026-11-18",
    readMinutes: 7,
    author: "LOOKSY Guides",
    image: {
      src: `${INSIGHTS}/upi-fraud-guide.svg`,
      alt: "Illustration of a UPI payment screen with a warning shield and rupee symbol",
    },
    tags: ["UPI", "India", "payment fraud", "OTP", "KYC scam", "NPCI"],
    body: [
      {
        type: "p",
        text: "UPI processes billions of transactions a month in India, which makes it the country's favourite target for payment fraud — not because the rails are insecure, but because the system is designed to move money the instant a user authorises it. Almost every UPI scam ends the same way: the victim approves a payment or shares an OTP, and the money is gone before anyone can react. The good news is that the scripts are remarkably consistent.",
      },
      { type: "h2", text: "The collect-request trick" },
      {
        type: "p",
        text: "Scammers send a UPI 'collect request' — a payment demand that appears in your app as if a real person is asking for money. The request is often disguised as a refund, a prize, a pending payment you 'forgot', or money a family member supposedly sent by mistake. If you tap 'Approve' or enter your UPI PIN, you have sent money to the scammer. Legitimate organisations almost never initiate collect requests for refunds or winnings — refunds arrive as credits, not demands.",
      },
      { type: "h2", text: "Fake customer-care and 'KYC update' calls" },
      {
        type: "p",
        text: "A caller claims to be from your bank, NPCI, a telecom company or even the police, saying your account will be frozen unless you 'verify' it. The script escalates to asking for the OTP sent to your phone, your UPI PIN, or a 'test transaction' of a small amount. Banks and NPCI never ask for OTPs or PINs on calls, and no genuine agency conducts KYC over a phone call. If the caller creates urgency — 'act within 30 minutes' — that urgency is the tell.",
      },
      {
        type: "ul",
        items: [
          "Never share your UPI PIN, bank OTP, CVV or card details — not with anyone, ever. No legitimate service needs them.",
          "Check the payee name on every payment screen. Scammers use VPA handles and merchant names designed to look familiar.",
          "Be suspicious of collect requests you did not initiate, especially ones promising money back.",
          "Do not scan QR codes sent by strangers, and check that a QR sticker at a shop has not been covered or replaced.",
          "Enable UPI transaction alerts and review them; report fraud immediately via the 1930 national helpline or your bank's official channel.",
        ],
      },
      {
        type: "callout",
        title: "The 1930 rule",
        text: "India's national cyber-fraud helpline 1930 exists precisely for this. If money leaves your account through a scam, time is the only real recovery window — call 1930 and your bank immediately, and ask them to freeze the beneficiary account.",
      },
      { type: "h2", text: "Why the scams keep working" },
      {
        type: "p",
        text: "UPI fraud persists because it exploits trust and speed rather than technical flaws. A convincing caller ID, a familiar brand name, a collect request that looks exactly like a real one — each piece is plausible on its own. The defence is procedural, not technical: slow down on any money-moving action that you did not initiate yourself, and treat every 'urgent' financial request as hostile until verified through a channel you chose independently.",
      },
    ],
    references: [
      { label: "NPCI — UPI safety tips", url: "https://www.npci.org.in/what-we-do/upi/product-overview" },
      { label: "RBI — cyber fraud awareness", url: "https://www.rbi.org.in/Scripts/CyberFraudWarning.aspx" },
      { label: "Department of Telecommunications — Chakshu portal for reporting fraud", url: "https://www.dot.gov.in/" },
      { label: "National Cyber Crime Reporting Portal", url: "https://cybercrime.gov.in/" },
    ],
  },
  {
    slug: "qr-code-payment-safety",
    title: "QR code payment safety: verify before you scan and pay",
    subtitle:
      "QR payments are fast and convenient — and a favourite target for sticker swaps and tampered codes. A 30-second check is all it takes.",
    excerpt:
      "From petrol pumps to restaurant tables, QR fraud works by swapping the code between the legitimate merchant and you. Here is how to check a code before money moves.",
    category: "QR Code Scams",
    kind: "guide",
    publishedAt: "2026-11-20",
    readMinutes: 6,
    author: "LOOKSY Guides",
    image: {
      src: `${INSIGHTS}/qr-payment-guide.svg`,
      alt: "Illustration of a QR code being scanned by a phone with a verification checklist",
    },
    tags: ["QR code", "UPI", "payment safety", "India", "merchant fraud"],
    body: [
      {
        type: "p",
        text: "QR-code payments have become the default way India pays at shops, petrol pumps, restaurants and street vendors — and fraudsters have noticed. The attack is disarmingly simple: a legitimate merchant's QR sticker is covered with a fake one, or a scammer's code is printed over the real one. You scan, see a payment screen, and approve — sending money to a stranger instead of the shopkeeper.",
      },
      { type: "h2", text: "How QR payment fraud works" },
      {
        type: "p",
        text: "Two variants dominate. In sticker-swap fraud, the attacker physically replaces or overlays the merchant's QR code with their own, often at busy locations where the swap goes unnoticed for hours or days. In remote fraud, a scammer sends you a QR code by message or email — supposedly for a refund, a delivery fee, or a 'verification' — and your scan authorises a payment or opens a malicious page. A third, subtler variant involves dynamic QR codes at self-checkout or petrol pumps where the displayed amount can be manipulated.",
      },
      { type: "h2", text: "The 30-second verification habit" },
      {
        type: "ul",
        items: [
          "Before scanning, look at the QR sticker itself: is it printed on cheap paper, taped over, or placed oddly? Original merchant QRs are usually part of a proper standee.",
          "After scanning, read the payee name that your UPI app displays — it should match the shop or company you are paying, not a random individual's name.",
          "Check the amount field. If the code pre-fills an amount, verify it is what you expect before approving.",
          "Never scan a QR code sent to you by message, email or a stranger — legitimate refunds and payments do not work this way.",
          "At petrol pumps and busy markets, prefer paying the attendant directly or use the pump's own displayed QR rather than a loose sticker.",
        ],
      },
      {
        type: "callout",
        title: "What your app shows matters",
        text: "The merchant name on the UPI payment screen is your last checkpoint. If it does not match who you think you are paying — even slightly — cancel and pay the attendant or use another method. A wrong payee name is the single clearest sign of a swapped code.",
      },
      { type: "h2", text: "For merchants and organisations" },
      {
        type: "p",
        text: "If you display a QR code for customers, use tamper-evident stands, check it regularly, and consider dynamic QR codes that expire or rotate. Report suspected swaps to your bank and NPCI immediately — early reports are what get fake codes pulled before more customers pay them.",
      },
    ],
    references: [
      { label: "NPCI — UPI product overview and safety", url: "https://www.npci.org.in/what-we-do/upi/product-overview" },
      { label: "RBI — payment system awareness", url: "https://www.rbi.org.in/Scripts/CyberFraudWarning.aspx" },
      { label: "National Cyber Crime Reporting Portal", url: "https://cybercrime.gov.in/" },
    ],
  },
  {
    slug: "malware-types-how-they-spread",
    title: "Malware types explained: viruses, trojans, ransomware and the rest",
    subtitle:
      "Not all malware is ransomware. Understanding the common types — and how each spreads — is the first step to avoiding them.",
    excerpt:
      "Viruses, worms, trojans, spyware, ransomware, RATs — the names get thrown around loosely. Here is what each actually does and how it reaches your device.",
    category: "Malware & Ransomware",
    kind: "guide",
    publishedAt: "2026-11-21",
    readMinutes: 8,
    author: "LOOKSY Guides",
    image: {
      src: `${INSIGHTS}/malware-types-guide.svg`,
      alt: "Illustration of different malware types radiating from a central infected device icon",
    },
    tags: ["malware", "ransomware", "trojan", "spyware", "cybersecurity basics"],
    body: [
      {
        type: "p",
        text: "'Malware' is an umbrella term for any software designed to harm, spy on or extort you. The subtypes matter because they behave differently, spread differently, and require different defences. Here is a practical map of the most common ones you are likely to encounter.",
      },
      { type: "h2", text: "The main types" },
      {
        type: "ul",
        items: [
          "Virus — attaches itself to legitimate files or programs and spreads when you run them. Needs a host file and human action to propagate.",
          "Worm — self-replicating and spreads across networks without needing a host file or user action. Often exploits unpatched vulnerabilities.",
          "Trojan — disguises itself as legitimate software. Does not replicate itself, but opens a door: spying, stealing data or downloading worse malware.",
          "Ransomware — encrypts your files and demands payment for the key. Modern variants also steal data first, threatening to leak it if you refuse.",
          "Spyware — silently records what you do: keystrokes, passwords, browsing, camera or microphone. Often bundled with 'free' software.",
          "RAT (remote access trojan) — gives an attacker full remote control of your device, as if they were sitting in front of it.",
          "Adware — floods you with ads, sometimes hijacking your browser. More annoying than dangerous, but a common gateway for worse infections.",
        ],
      },
      { type: "h2", text: "How malware actually reaches you" },
      {
        type: "p",
        text: "Despite the variety, delivery methods cluster into a few reliable channels: malicious email attachments and links, cracked or pirated software, infected USB drives, compromised websites and malicious ads (malvertising), and unpatched software vulnerabilities. The trojan is the most common disguise — it arrives looking like a game, a crack, a 'free' utility or an invoice, and the damage starts only when you run it.",
      },
      {
        type: "callout",
        title: "The infection signs worth knowing",
        text: "Sudden slowdowns, unexpected pop-ups, new toolbars or browser changes, files you did not create, programs you did not install, and spikes in data usage are the classic early warnings. Ransomware announces itself loudly — the real danger is the quiet spyware and RATs that run for months unnoticed.",
      },
      { type: "h2", text: "The defences that cover most of it" },
      {
        type: "p",
        text: "You do not need to memorise every strain. The practical defences — updated software, reputable antivirus, no pirated software, skepticism toward email attachments, and regular backups — block the overwhelming majority of commodity malware. The sophisticated targeted attacks that get through are a different problem, which is why backups matter even when prevention fails.",
      },
    ],
    references: [
      { label: "CISA — malware prevention tips", url: "https://www.cisa.gov/stopransomware" },
      { label: "NIST — malware glossary and guidance", url: "https://csrc.nist.gov/glossary/term/malware" },
      { label: "MITRE ATT&CK — common malware techniques", url: "https://attack.mitre.org/" },
    ],
  },
  {
    slug: "ransomware-prevention-small-business",
    title: "Ransomware prevention for small businesses: the unglamorous controls that work",
    subtitle:
      "You do not need an enterprise security team to avoid most ransomware — you need backups, patching and one less trusted account than feels comfortable.",
    excerpt:
      "Small businesses are ransomware's favourite targets because they are soft and their downtime is expensive. These are the controls that actually move the odds.",
    category: "Malware & Ransomware",
    kind: "guide",
    publishedAt: "2026-11-23",
    readMinutes: 8,
    author: "LOOKSY Guides",
    image: {
      src: `${INSIGHTS}/ransomware-prevention-guide.svg`,
      alt: "Illustration of a small business server protected by layered shields and a backup drive",
    },
    tags: ["ransomware", "small business", "backups", "patching", "incident response"],
    body: [
      {
        type: "p",
        text: "Ransomware groups have systematically shifted toward small and mid-sized businesses: fewer defences, less IT staff, and a business that cannot afford days of downtime. The attackers know a ₹50-lakh demand against a two-week revenue hole is negotiable. The good news is that the controls that stop most ransomware are not exotic — they are boring, cheap and mostly procedural.",
      },
      { type: "h2", text: "1. Backups that actually restore" },
      {
        type: "p",
        text: "Follow the 3-2-1 rule: three copies of important data, on two different types of storage, with one kept offline or offsite. The critical word is offline — modern ransomware hunts for network-attached and cloud-synced backups and encrypts them too. An external drive that is disconnected except during backup, or an immutable cloud backup with versioning, survives the attack. Then test restores quarterly; an untested backup is a hope, not a plan.",
      },
      { type: "h2", text: "2. Patch the things attackers actually use" },
      {
        type: "p",
        text: "You cannot patch everything, so patch in order of exploitability: internet-facing systems first (VPNs, email gateways, remote-access tools), then the software your staff use daily (browsers, Office, PDF readers), then operating systems. Enable automatic updates where you can. Most ransomware enters through a known vulnerability that had a patch available for weeks or months.",
      },
      { type: "h2", text: "3. Shrink what an attacker can reach" },
      {
        type: "ul",
        items: [
          "Use standard user accounts for daily work; keep admin rights for a separate account used only when needed.",
          "Turn on multi-factor authentication everywhere it is offered — especially email, remote access and cloud storage, which are ransomware's favourite entry points.",
          "Segment critical systems: accounting and file servers should not be reachable from every workstation.",
          "Disable macros in Office documents by default, and block executable attachments in email where possible.",
        ],
      },
      {
        type: "callout",
        title: "Have a one-page incident plan before you need it",
        text: "Who do you call? How do you disconnect affected machines without destroying evidence? Where are the backups and who knows the restore process? An hour of planning now prevents a day of improvisation during an attack.",
      },
      { type: "h2", text: "4. The human layer" },
      {
        type: "p",
        text: "Most ransomware still arrives through a person — a phishing email, a malicious attachment, a fake 'invoice' that installs the payload. Ten minutes of staff training on recognising phishing, plus a rule that IT verifies unusual payment or software requests through a second channel, closes the largest gap. Ransomware is not unbeatable; it is just very good at finding the one unpatched, unbacked-up, untrained link in your business.",
      },
    ],
    references: [
      { label: "CISA — Stop Ransomware guide", url: "https://www.cisa.gov/stopransomware" },
      { label: "NIST — Small Business Cybersecurity guidance", url: "https://www.nist.gov/itl/smallbusiness" },
      { label: "INC43 / I4C — India cyber safety resources", url: "https://i4c.org.in/" },
    ],
  },
  {
    slug: "supply-chain-attacks-explained",
    title: "Supply-chain attacks explained: when the software you trust becomes the threat",
    subtitle:
      "The breach may not target you at all — it targets the vendor whose code, update or access you already rely on.",
    excerpt:
      "SolarWinds, the MOVEit wave, the MoEngage-ZebPay notice — supply-chain compromise is now the default breach pattern. Here is how it works and what reduces your exposure.",
    category: "Data Breaches",
    kind: "guide",
    publishedAt: "2026-11-24",
    readMinutes: 7,
    author: "LOOKSY Guides",
    image: {
      src: `${INSIGHTS}/supply-chain-guide.svg`,
      alt: "Illustration of a chain of connected vendor nodes with one compromised link highlighted",
    },
    tags: ["supply chain", "third-party risk", "vendor security", "data breach"],
    body: [
      {
        type: "p",
        text: "A supply-chain attack does not break into your network — it compromises a supplier, software vendor or service provider you already trust, and lets the attacker ride that trust into your systems or data. The victim often never interacted with the attacker at all. This is why breaches increasingly arrive with a notification that begins 'we were not directly attacked' — and why that sentence should not be comforting.",
      },
      { type: "h2", text: "The three main shapes" },
      {
        type: "ul",
        items: [
          "Software supply chain — attackers tamper with code, updates or packages before they reach you (the SolarWinds model: a poisoned update delivered to 18,000 organisations).",
          "Service/vendor access — a provider with credentials or connectivity into your environment is breached, and the attacker inherits that access (the MoEngage pattern).",
          "Hardware/component — compromised firmware or components enter your devices before you ever power them on.",
        ],
      },
      { type: "h2", text: "Why it is so effective" },
      {
        type: "p",
        text: "Your defences are built for attackers coming at you. A supply-chain attack arrives through the front door you deliberately left open — the trusted update channel, the vendor's VPN, the API integration, the support account. By the time it reaches you, it may carry valid credentials, signed updates or legitimate access patterns, which makes it nearly invisible to perimeter tools.",
      },
      {
        type: "callout",
        title: "The questions that reduce exposure",
        text: "For every vendor with access to your data or systems: what exactly can they reach, how is that access authenticated, and how quickly would they tell you if breached? Fewer vendors with narrower access beats more vendors with broad access — every integration is a relationship you are now trusting with your security.",
      },
      { type: "h2", text: "What you can actually do" },
      {
        type: "ul",
        items: [
          "Inventory your vendors: who touches customer data, systems or credentials? You cannot assess what you have not listed.",
          "Apply least privilege to vendor access — read-only where possible, scoped to what the service actually needs.",
          "Demand incident-notification commitments in contracts, ideally within hours.",
          "Segment systems so a compromised vendor credential cannot reach your whole network.",
          "Keep your own patching current — many supply-chain incidents are followed by second-wave attacks exploiting the same entry point.",
        ],
      },
      {
        type: "p",
        text: "You cannot eliminate supply-chain risk; modern business runs on it. What you can do is shrink the blast radius — fewer vendors, narrower access, faster notification — so that when a supplier is breached, the damage stops at their perimeter instead of spreading through yours.",
      },
    ],
    references: [
      { label: "CISA — software supply chain security guidance", url: "https://www.cisa.gov/resources-tools/resources/software-supply-chain-security" },
      { label: "NIST — supply chain risk management", url: "https://www.nist.gov/itl/supply-chain-risk-management" },
      { label: "ENISA — threat landscape reports", url: "https://www.enisa.europa.eu/topics/threat-risk-management/threats-and-trends" },
    ],
  },
  {
    slug: "dpdp-act-your-data-rights",
    title: "India's DPDP Act: what it means for your personal data and your rights",
    subtitle:
      "The Digital Personal Data Protection Act gives Indians new rights over their data — and puts real penalties on companies that misuse it.",
    excerpt:
      "Consent, access, correction, erasure, grievance redressal — the DPDP Act is India's first comprehensive personal-data law. Here is what it actually gives you.",
    category: "Privacy & Identity Theft",
    kind: "guide",
    publishedAt: "2026-11-25",
    readMinutes: 7,
    author: "LOOKSY Guides",
    image: {
      src: `${INSIGHTS}/dpdp-guide.svg`,
      alt: "Illustration of a data shield with consent checkboxes and user rights icons",
    },
    tags: ["DPDP", "India", "data privacy", "personal data", "rights"],
    body: [
      {
        type: "p",
        text: "India's Digital Personal Data Protection Act, 2023 (DPDP Act) is the country's first comprehensive law governing how organisations collect, use and share personal data. It applies to any entity processing digital personal data of people in India — which in practice means nearly every app, website, bank and company you interact with. The Act's rules were notified in late 2025 and are being phased in, so the practical machinery is still being built — but the rights it creates already frame what you should expect.",
      },
      { type: "h2", text: "Your core rights under DPDP" },
      {
        type: "ul",
        items: [
          "Consent — organisations must get clear, informed consent before processing your data, and you can withdraw it. Pre-ticked boxes and bundled consent do not count.",
          "Notice — before collecting data, they must tell you what they collect, why, and how to exercise your rights.",
          "Access — you can ask what personal data an organisation holds about you and how it is being used.",
          "Correction and erasure — you can request inaccurate data be fixed and, in defined circumstances, deleted.",
          "Grievance redressal — every data fiduciary must have a way to raise and resolve complaints about your data.",
          "Nomination — you can nominate someone to exercise your rights if you die or become incapacitated.",
        ],
      },
      { type: "h2", text: "What it does not do" },
      {
        type: "p",
        text: "DPDP is not GDPR. It does not give you an absolute 'right to be forgotten' in all cases — erasure applies in defined circumstances, and organisations can retain data where the law requires it (tax records, legal claims, security). It also carves out broad exemptions for the state in areas like sovereignty and security, which remain contested. And 'significant' data fiduciaries face additional obligations — but whether your bank or your favourite app falls in that category depends on thresholds still being defined.",
      },
      {
        type: "callout",
        title: "How to actually use it",
        text: "Start by looking for the consent and privacy-notice flows you already scroll past — under DPDP they must be clearer and more granular. When an app asks for data it does not obviously need (a torch app wanting your contacts), that is now a question you can legitimately ask. And if an organisation ignores a reasonable access or grievance request, that is the kind of thing the Data Protection Board is meant to handle.",
      },
      { type: "h2", text: "Why it matters even before enforcement" },
      {
        type: "p",
        text: "DPDP matters less for what it has already enforced than for what it has normalised: the idea that your data is yours, that consent should be meaningful, and that misuse carries penalties up to ₹250 crore for significant breaches. For individuals, the practical shift is small but real — you can now ask questions about your data that previously had no clear legal footing, and organisations are slowly being forced to answer them.",
      },
    ],
    references: [
      { label: "MeitY — Digital Personal Data Protection Act, 2023", url: "https://www.meity.gov.in/writereaddata/files/DPDP-Act-2023.pdf" },
      { label: "PRS Legislative Research — DPDP Act explainer", url: "https://prsindia.org/billtrack/digital-personal-data-protection-act-2023" },
      { label: "Data Protection Board of India (once operational)", url: "https://www.meity.gov.in/" },
    ],
  },
  {
    slug: "read-a-security-advisory",
    title: "How to read a security advisory: CVEs, CVSS scores and what 'actively exploited' really means",
    subtitle:
      "Security advisories are dense on purpose. Here is how to extract the three facts that actually matter for your systems.",
    excerpt:
      "CVE-2026-12345, CVSS 9.8, 'exploited in the wild' — the jargon is precise once you know what each part is telling you. A practical decoder.",
    category: "Cybersecurity News & Vulnerabilities",
    kind: "guide",
    publishedAt: "2026-11-26",
    readMinutes: 7,
    author: "LOOKSY Guides",
    image: {
      src: `${INSIGHTS}/advisory-guide.svg`,
      alt: "Illustration of a security advisory document with highlighted CVE, CVSS and patch fields",
    },
    tags: ["CVE", "CVSS", "advisory", "vulnerability management", "patching"],
    body: [
      {
        type: "p",
        text: "Security advisories — from CERT-In, CISA, vendors and researchers — are written for defenders, not headlines. They are dense because precision matters: a vulnerability that sounds catastrophic in a news report may be irrelevant to your stack, while a 'moderate' CVSS score can be urgent if attackers are already using it. Learning to read them properly is a skill that pays off every patch cycle.",
      },
      { type: "h2", text: "The three facts that matter most" },
      {
        type: "ul",
        items: [
          "Is it exploited in the wild? — the single most important question. A vulnerability being actively exploited beats any CVSS score for urgency. Check CISA's Known Exploited Vulnerabilities (KEV) catalog and CERT-In's advisories.",
          "Does it affect you? — the affected-products list is the filter. A critical flaw in software you do not run is noise; a moderate flaw in your internet-facing VPN is a Tuesday emergency.",
          "Is there a patch? — and is it a real fix or a mitigation? 'Mitigation available' often means the fix is incomplete or requires configuration changes.",
        ],
      },
      { type: "h2", text: "Decoding the jargon" },
      {
        type: "p",
        text: "CVE (Common Vulnerabilities and Exposures) is just a unique identifier — CVE-2026-90436 tells you nothing about severity, only that the flaw is catalogued. CVSS (Common Vulnerability Scoring System) rates severity from 0–10, but it measures the vulnerability's inherent risk, not your specific exposure — a 9.8 in an isolated lab system you never expose is less urgent than a 6.5 on your public-facing email gateway. 'Zero-day' means exploited before a patch exists; 'n-day' means a patch exists but is unpatched in the wild. KEV listing means CISA has confirmed active exploitation — treat those as your patching priority list.",
      },
      {
        type: "callout",
        title: "A practical triage order",
        text: "For each advisory: (1) KEV or 'exploited in the wild'? Patch now. (2) Affects a product you run and is internet-facing? Patch this week. (3) Affects you but requires user interaction or internal access? Schedule it. (4) Does not affect your stack? File it and move on. Most teams fail by treating all CVEs as equally urgent — or equally ignorable.",
      },
      { type: "h2", text: "Where to get reliable advisories" },
      {
        type: "p",
        text: "For India-relevant threats, CERT-In's advisories (CIAD series) are the authoritative source. CISA's KEV catalog and Known Exploited Vulnerabilities list are the global standard for 'is this being used right now'. Vendor PSIRT pages give the technical detail. The mistake is reading only the CVE headline — the affected versions, exploit preconditions and patch availability in the body are where the actual risk lives.",
      },
    ],
    references: [
      { label: "CISA — Known Exploited Vulnerabilities catalog", url: "https://www.cisa.gov/known-exploited-vulnerabilities-catalog" },
      { label: "CERT-In — advisories", url: "https://www.cert-in.org.in/s2cMainServlet?pageid=PUBADVLIST02&year=2026" },
      { label: "FIRST — CVSS specification", url: "https://www.first.org/cvss/" },
      { label: "NIST — vulnerability disclosure guidance", url: "https://csrc.nist.gov/projects/vulnerability-disclosure" },
    ],
  },
  {
    slug: "public-wifi-safety",
    title: "Public Wi-Fi safety: what is actually risky and what is just paranoia",
    subtitle:
      "Airport, café and hotel Wi-Fi is not automatically hostile — but a few habits keep it that way. Here is the honest risk picture.",
    excerpt:
      "The 'never use public Wi-Fi' rule is half-right. The real risks are specific and avoidable — rogue hotspots, unencrypted traffic and captive-portal tricks.",
    category: "Online Safety Guides",
    kind: "guide",
    publishedAt: "2026-11-27",
    readMinutes: 6,
    author: "LOOKSY Guides",
    image: {
      src: `${INSIGHTS}/public-wifi-guide.svg`,
      alt: "Illustration of a laptop connecting to a public Wi-Fi hotspot with a shield and padlock",
    },
    tags: ["public Wi-Fi", "VPN", "privacy", "HTTPS", "travel safety"],
    body: [
      {
        type: "p",
        text: "Public Wi-Fi gets a bad reputation it only partly deserves. The coffee-shop network is not usually run by attackers — but the risks that do exist are real, specific and mostly avoidable. The honest picture: your traffic on an open network can be seen by others on it, you can be tricked into joining a fake hotspot, and 'free Wi-Fi' portals are a classic phishing surface. None of this requires paranoia — just a few habits.",
      },
      { type: "h2", text: "The three real risks" },
      {
        "type": "ul",
        "items": [
          "Eavesdropping — on an unencrypted (open) network, other devices can see the traffic you send. HTTPS encryption protects the content of most modern browsing, but metadata and any non-HTTPS traffic remain visible.",
          "Rogue hotspots — an attacker sets up a hotspot with a legitimate-sounding name ('Airport_Free_WiFi', 'Cafe_Guest') and waits for devices to auto-join. Once connected, they can intercept traffic or serve fake login pages.",
          "Captive-portal phishing — the 'click here to accept terms' page is a favourite place for fake login forms that harvest credentials or push malware.",
        ],
      },
      { type: "h2", text: "The habits that cover it" },
      {
        type: "ul",
        items: [
          "Prefer HTTPS everywhere — modern browsers flag non-HTTPS sites, and HTTPS encrypts your content even on hostile networks. Look for the padlock.",
          "Forget the network after use so your device does not auto-reconnect, and disable auto-join for open networks you do not recognise.",
          "Verify the real network name with staff before connecting — 'Starbucks_WiFi_Free' next to the genuine 'Starbucks_Guest' is a classic trap.",
          "Use a VPN if you regularly handle sensitive work or banking on public Wi-Fi; it encrypts everything, not just HTTPS traffic.",
          "Avoid entering passwords or payment details on captive portals — type the URL directly rather than clicking links in the portal page.",
          "Keep your device's firewall on and software updated — rogue hotspots often pair with unpatched vulnerabilities.",
        ],
      },
      {
        type: "callout",
        title: "The simplest rule",
        text: "If a site or service offers no HTTPS, do not use it on public Wi-Fi. If your device warns the certificate is invalid, stop — that is the network trying something. And if you are doing anything genuinely sensitive — banking, work VPN, password changes — wait for a trusted network or use your phone's hotspot instead.",
      },
      { type: "h2", text: "What you do not need to worry about" },
      {
        type: "p",
        text: "You do not need a 'public Wi-Fi VPN' for checking email or reading news — HTTPS already protects the content. You do not need to avoid all public Wi-Fi — the risk is contextual. And you do not need to assume every hotspot is hostile — the goal is to remove the specific opportunities attackers rely on, not to treat every connection as an emergency.",
      },
    ],
    references: [
      { label: "CISA — public Wi-Fi safety tips", url: "https://www.cisa.gov/resources-tools/resources/public-wi-fi-safety-tips" },
      { label: "EFF — HTTPS everywhere guidance", url: "https://www.eff.org/https-everywhere" },
      { label: "NIST — wireless network security", url: "https://csrc.nist.gov/glossary/term/wireless_network" },
    ],
  },
  {
    slug: "two-factor-authentication-explained",
    title: "Two-factor authentication explained: SMS, apps and the passkeys that end phishing",
    subtitle:
      "2FA is not one thing — the method matters more than the checkbox. Here is the hierarchy and how to set it up right.",
    excerpt:
      "Any 2FA beats none, an authenticator app beats SMS, and passkeys beat everything. Here is why the difference is bigger than most people realise.",
    category: "Online Safety Guides",
    kind: "guide",
    publishedAt: "2026-11-28",
    readMinutes: 7,
    author: "LOOKSY Guides",
    image: {
      src: `${INSIGHTS}/two-factor-guide.svg`,
      alt: "Illustration of a login protected by two verification factors: a password and a phone prompt",
    },
    tags: ["2FA", "MFA", "passkeys", "security", "authentication"],
    body: [
      {
        type: "p",
        text: "Two-factor authentication (2FA) is the single highest-impact security upgrade most people can make. It adds a second proof — something you have or something you are — on top of your password, so a stolen password alone is no longer enough. But 'enable 2FA' is incomplete advice, because not all second factors are equal. The method you choose determines whether a phished password is merely inconvenient or a full account takeover.",
      },
      { type: "h2", text: "The hierarchy of second factors" },
      {
        type: "ul",
        items: [
          "SMS codes — better than nothing, but vulnerable to SIM-swap attacks, interception and phishing proxies that relay the code in real time.",
          "Authenticator apps (TOTP) — generate time-based codes on your device. Not phishable in the same way as SMS, but a convincing fake login page can still capture the code as you type it.",
          "Push approvals — a prompt on your device asking 'is this you?'. Convenient, but fatigue attacks can trick you into approving, and some push systems can be relayed.",
          "Security keys / passkeys (FIDO2/WebAuthn) — cryptographic credentials bound to the real site. Phishing-resistant by design: the key simply will not authenticate on a fake domain. This is the gold standard.",
        ],
      },
      { type: "h2", text: "Why 'phishing-resistant' is the dividing line" },
      {
        type: "p",
        text: "Every code-based 2FA method shares a weakness: if an attacker can get you to type your password and the second factor into a fake site, they capture both. The attack is called an adversary-in-the-middle (AiTM) proxy — a real-time relay that sits between you and the genuine site, forwarding everything so the login succeeds on the attacker's machine. SMS and TOTP codes both fall to this. Passkeys do not, because the cryptographic challenge is bound to the legitimate domain — the fake site cannot complete it, no matter how convincing it looks.",
      },
      {
        type: "callout",
        title: "Setup priority",
        text: "Where a service offers passkeys or security keys, use them — they are the only method that defeats AiTM phishing outright. Where only TOTP apps are offered, use an authenticator app rather than SMS. Where only SMS exists, enable it anyway — imperfect 2FA still blocks the vast majority of credential-stuffing attacks that rely on password alone.",
      },
      { type: "h2", text: "The habits that make 2FA actually work" },
      {
        type: "ul",
        items: [
          "Save your recovery codes in a password manager or printed somewhere safe — not in your email.",
          "Never approve a 2FA prompt you did not just trigger yourself; unexpected prompts mean someone else has your password.",
          "Use a different second factor per service where possible, so one compromised device does not unlock everything.",
          "On shared or work devices, prefer passkeys or hardware keys over codes stored on the device itself.",
        ],
      },
    ],
    references: [
      { label: "CISA — phishing-resistant MFA guidance", url: "https://www.cisa.gov/resources-tools/resources/phishing-resistant-mfa" },
      { label: "FIDO Alliance — passkey standards", url: "https://fidoalliance.org/passkeys/" },
      { label: "NIST SP 800-63B — digital identity authentication", url: "https://pages.nist.gov/800-63-3/sp800-63b.html" },
    ],
  },
  {
    slug: "smartphone-security-checklist",
    title: "Smartphone security checklist: the settings that actually protect your phone",
    subtitle:
      "Your phone holds your bank, your identity and your messages. A 20-minute settings pass covers most of the real risks.",
    excerpt:
      "Lock screen, updates, app permissions, backups, Find My Device — the smartphone security basics that most people skip and attackers count on.",
    category: "Online Safety Guides",
    kind: "guide",
    publishedAt: "2026-11-29",
    readMinutes: 6,
    author: "LOOKSY Guides",
    image: {
      src: `${INSIGHTS}/smartphone-guide.svg`,
      alt: "Illustration of a smartphone protected by a lock shield with security checklist items",
    },
    tags: ["smartphone security", "mobile safety", "Android", "iPhone", "privacy"],
    body: [
      {
        type: "p",
        text: "Your smartphone is the most personal and most targeted device you own — it holds your banking apps, your identity documents, your private messages and, increasingly, your passkeys. The good news: the settings that matter are few and take about twenty minutes to configure. This is the checklist, in order of impact.",
      },
      { type: "h2", text: "The essentials" },
      {
        type: "ul",
        items: [
          "Strong lock screen — a PIN or biometric plus a non-obvious passcode. Avoid simple patterns; they are shoulder-surfed constantly.",
          "Automatic updates ON — for both the OS and apps. Most mobile malware exploits patched vulnerabilities; updates are the fix.",
          "Find My Device / Find My iPhone enabled — so a lost or stolen phone can be located, locked and wiped remotely.",
          "Encrypted backups — enable iCloud or Google backup so a lost phone does not mean lost data. Verify backups actually run.",
          "App permissions reviewed — remove camera, microphone, location and contacts access from apps that have no business needing it.",
        ],
      },
      { type: "h2", text: "The habits that matter daily" },
      {
        type: "ul",
        items: [
          "Do not sideload apps from outside the official stores — APK files from websites and messaging apps are the top malware vector on Android.",
          "Review app installers and 'battery saver' apps carefully — many are adware or worse disguised as utilities.",
          "Use app-specific locks or hidden folders for banking and sensitive apps if your threat model warrants it.",
          "Be cautious with QR codes and links in messages — the same phishing rules apply on mobile as on desktop.",
          "Log out of shared or public devices, and avoid saving passwords in the browser if you can use a password manager instead.",
        ],
      },
      {
        type: "callout",
        title: "The two-minute monthly check",
        text: "Once a month: review which apps have your location, microphone and contacts; uninstall anything unused; confirm your OS is on the latest version; and check that Find My Device is still enabled. Twenty minutes of setup plus two minutes a month covers the overwhelming majority of mobile risk.",
      },
      { type: "h2", text: "What about rooted or jailbroken phones?" },
      {
        type: "p",
        text: "Rooting (Android) or jailbreaking (iPhone) removes manufacturer security layers and is the single biggest risk increase you can make to a phone. Banking apps may refuse to run, security patches become your responsibility, and malware that the OS would normally block gets through. For most people the convenience is not worth it — if you do it, understand that you have taken ownership of the device's security entirely.",
      },
    ],
    references: [
      { label: "CISA — mobile device security tips", url: "https://www.cisa.gov/resources-tools/resources/securing-mobile-devices" },
      { label: "Android — security checklist", url: "https://www.android.com/safety/" },
      { label: "Apple — iPhone security guide", url: "https://support.apple.com/guide/iphone/welcome/ios" },
      { label: "STQC / CERT-In — Indian mobile security advisories", url: "https://www.cert-in.org.in/" },
    ],
  },
];
