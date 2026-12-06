// Security Insights — curated article data (single source of truth).
// Add new articles by appending to ARTICLES in articles.mjs or
// articles-extra.mjs; run `npm run build:insights`.

import { EXTRA_ARTICLES } from "./articles-extra.mjs";

const INSIGHTS = "/assets/insights";

const ARTICLES = [
  {
    slug: "cert-in-alerts-payout-fraud-ai-agentic-attacks",
    title: "CERT-In warns of payout fraud and AI-driven attacks on Indian organisations",
    subtitle:
      "A critical advisory describes attackers abusing legitimate payment workflows and automated AI intrusion tools against Indian entities.",
    excerpt:
      "CERT-In's November 20 advisory describes unauthorised transactions routed through trusted payment systems and a new wave of AI-orchestrated intrusions.",
    category: "Cybersecurity News & Vulnerabilities",
    kind: "news",
    publishedAt: "2026-11-20",
    readMinutes: 6,
    author: "LOOKSY News Desk",
    image: {
      src: `${INSIGHTS}/cert-in-payout-fraud.svg`,
      alt: "Illustration of an official advisory document with a warning symbol beside a rupee payment flow",
    },
    tags: ["CERT-In", "India", "AI", "payment fraud", "advisory"],
    body: [
      {
        type: "p",
        text: "On November 20, 2026, the Indian Computer Emergency Response Team (CERT-In) issued advisory CIAD-2026-0062, rated Critical, warning organisations about two connected threat trends: financially motivated abuse of business payment workflows, and the use of AI-driven agentic offensive frameworks in cyberattacks. The advisory is notable because it describes attackers stealing money through systems that are working exactly as designed.",
      },
      { type: "h2", text: "Fraud through trusted payment rails" },
      {
        type: "p",
        text: "CERT-In says it has received reports of unauthorised financial transactions that do not involve breaking into a bank at all. Instead, attackers target business records and approval processes so that payments are released through legitimate disbursement and payout systems. The victims are not limited to banks and financial firms — the advisory specifically notes technology service providers supporting government-linked payment processes and platforms handling vendor or partner payouts.",
      },
      {
        type: "p",
        text: "In the observed incidents, the intrusion appears to begin earlier in the chain: business applications and the records behind them are manipulated so that an authorised-looking payout instruction is generated. From the payment system's point of view, nothing is wrong. The transaction is valid, the account exists, and the approval trail looks clean. That is what makes this class of fraud difficult to detect with conventional transaction monitoring.",
      },
      { type: "h2", text: "AI agents as automated attackers" },
      {
        type: "p",
        text: "The second half of the advisory covers AI-driven agentic offensive frameworks — AOFs — which CERT-In has identified in cyberattacks across multiple sectors. The reported activity includes automated reconnaissance, credential attacks, and unauthorised access to systems and data, carried out at a speed and scale that previously required a team of human operators.",
      },
      {
        type: "p",
        text: "This builds on earlier CERT-In guidance. An October advisory on AI agents as attack vectors and an April advisory on frontier AI cyber risks both flagged the same trajectory: AI systems are lowering the cost of sophisticated intrusion work, from writing convincing phishing content to chaining multi-stage attacks. CIAD-2026-0062 marks the point where those capabilities are being observed in the wild against Indian targets.",
      },
      {
        type: "callout",
        title: "What CERT-In asks organisations to do",
        text: "Review the security of business applications, critical records, user identities and third-party interfaces. Ensure monitoring and incident-response plans account for misuse of trusted business processes — not just malware — and for automated intrusion activity that can move faster than manual review.",
      },
      { type: "h2", text: "Why this matters for Indian organisations" },
      {
        type: "p",
        text: "India's payments infrastructure is among the most digitised in the world, and government-linked disbursement programmes put enormous volumes of money through exactly the kind of business-payment workflows described in the advisory. Any organisation that approves payouts — salaries, vendor settlements, subsidies, refunds — now has a concrete threat model to defend against: the attacker may never touch the payment system itself, only the records that feed it.",
      },
      {
        type: "p",
        text: "For individuals, the practical takeaway is indirect but real. Fraud that moves through legitimate business channels is harder to reverse than a simple phishing theft, and recovery often depends on how quickly the tampering is noticed. The advisory is a reminder that verification discipline — checking that a payment request is genuinely authorised, through a channel you trust — remains the last line of defence.",
      },
    ],
    references: [
      {
        label: "CERT-In advisory CIAD-2026-0062 (advisories index)",
        url: "https://www.cert-in.org.in/s2cMainServlet?pageid=PUBADVLIST02&year=2026",
      },
      {
        label: "Economic Times: Cert-In warns of payout fraud through tampered company records and AI-driven attacks",
        url: "https://economictimes.indiatimes.com/tech/technology/cert-in-warns-of-payout-fraud-through-tampered-company-records-and-ai-driven-attacks-what-the-new-advisory-says/articleshow/136049691.cms",
      },
      {
        label: "Medianama: CERT-In Advisory Notes — CIAD-2026-0062",
        url: "https://www.medianama.com/wp-content/uploads/2026/11/CERT-In-Advisory-Notes.pdf",
      },
    ],
  },
  {
    slug: "keio-qilin-ransomware-breach",
    title: "Keio Group breach exposes data of 11 million after Qilin ransomware attack",
    subtitle:
      "Japan's Keio Corporation confirms a September ransomware incident linked to the Qilin group; passports, My Number details and employee records were among the data accessed.",
    excerpt:
      "Keio's November disclosure shows how ransomware at one company can cascade through dozens of subsidiaries, exposing passports, national ID data and employee records.",
    category: "Malware & Ransomware",
    kind: "news",
    publishedAt: "2026-11-24",
    updatedAt: "2026-11-25",
    readMinutes: 7,
    author: "LOOKSY News Desk",
    image: {
      src: `${INSIGHTS}/keio-qilin-ransomware-breach.jpg`,
      alt: "A Keio Line train at Naganuma Station, Japan",
      caption: "A Keio Line train at Naganuma Station. Keio Corporation disclosed the breach on November 24, 2026.",
      credit: "MaedaAkihiko, CC BY-SA 4.0 via Wikimedia Commons",
    },
    tags: ["ransomware", "Qilin", "Japan", "data breach", "incident disclosure"],
    body: [
      {
        type: "p",
        text: "Keio Corporation, one of Japan's largest private railway operators, has confirmed that a ransomware attack detected on September 26, 2026 exposed personal information across the wider Keio Group. In a notice and apology issued on November 24, the company said the incident affected itself and dozens of subsidiaries spanning travel, real estate, hotels and construction. The Japan Times reported on November 25 that data relating to more than 11 million people may have been leaked.",
      },
      { type: "h2", text: "What was exposed" },
      {
        type: "p",
        text: "The scale comes from the group's structure rather than a single database. Keio's investigation found that personal information of approximately 10.63 million customers, clients and workers was accessed. The categories are striking for their sensitivity:",
      },
      {
        type: "ul",
        items: [
          "Passport photos of more than 1.6 million foreign guests who stayed at Keio-affiliated hotels, including Keio Presso Inn and Keio Plaza properties, plus passport numbers for around 1,000 more travellers",
          "Personal ID documents of roughly 46,000 people submitted to real estate subsidiaries for transactions and leasing",
          "Details of more than 20,000 Keio co-branded credit cards",
          "Application information of approximately 360,000 people who applied for positions across the group",
          "Records of about 77,000 current and former employees and their dependents, including some residence certificate and My Number card details",
        ],
      },
      {
        type: "p",
        text: "Keio said its investigation also confirmed leakage of information belonging to over 12,000 employees, job applicants and tenants of Keio rental properties. Crucially, the company states that no financial damage or secondary harm — such as confirmed unauthorised use — has been identified so far, though it acknowledges the sensitivity of what was taken.",
      },
      { type: "h2", text: "Who is Qilin" },
      {
        type: "p",
        text: "The attack has been linked to the cybercrime group Qilin, which Keio and trackers say claimed the most ransomware victims of any group over the past year. The US Department of Health and Human Services' cybersecurity office assesses that Qilin likely has Russian origins. Ransomware.live, which monitors the group, has tracked its claimed victims across many countries and sectors.",
      },
      { type: "h2", text: "How the response unfolded" },
      {
        type: "ol",
        items: [
          "September 26: the attack on the Keio Group network was detected; containment measures including network disconnection were taken immediately.",
          "An initial report was submitted to Japan's Personal Information Protection Commission, followed by a task force and investigation supported by external experts.",
          "November 24: findings on the scope of the personal information leakage were submitted to the Commission as a supplementary report, alongside a public notice and apology.",
        ],
      },
      {
        type: "callout",
        title: "The lesson for distributed organisations",
        text: "Keio's breach shows how a single intrusion can cascade across a group of legally separate companies sharing systems and data. Segmentation, clear data inventories per subsidiary, and rehearsed incident-response plans are what determine whether one compromise stays contained — or becomes an 11-million-person disclosure.",
      },
      {
        type: "p",
        text: "For affected individuals, the exposed categories — passport scans, national ID data, employment records — are exactly the ingredients used in identity theft and targeted phishing. Anyone who has travelled on Keio-affiliated hotels, worked in the group, or used its services should treat unexpected messages referencing their details with suspicion and monitor financial accounts closely.",
      },
    ],
    references: [
      {
        label: "Keio Corporation: Notice and Apology Regarding Personal Information Leakage Caused by Ransomware Attack (PDF)",
        url: "https://www.keio.co.jp/pdf/nr20261124_newsrelease-en.pdf",
      },
      {
        label: "The Japan Times: Personal information of over 11 million possibly leaked in September Keio hack",
        url: "https://www.japantimes.co.jp/news/2026/11/25/japan/keio-personal-data-leakage/",
      },
      {
        label: "Ransomware.live — Qilin victim tracking",
        url: "https://www.ransomware.live/",
      },
    ],
  },
  {
    slug: "visa-mastercard-jpmorgan-supplier-leak",
    title: "Visa, Mastercard and JPMorgan customer data leaked after supplier ransomware attack",
    subtitle:
      "The n0n group says it stole marketing data on about 16,000 customers from a third-party provider; the companies say no payment data was affected.",
    excerpt:
      "A ransomware crew hit a shared supplier and published data on tens of thousands of customers of major payment and banking brands.",
    category: "Data Breaches",
    kind: "news",
    publishedAt: "2026-11-20",
    readMinutes: 6,
    author: "LOOKSY News Desk",
    image: {
      src: `${INSIGHTS}/supplier-breach-cards.svg`,
      alt: "Illustration of payment cards connected to a leaking database cylinder",
    },
    tags: ["data breach", "Visa", "Mastercard", "JPMorgan", "third-party risk", "ransomware"],
    body: [
      {
        type: "p",
        text: "Customer data linked to Visa, Mastercard and JPMorgan Chase was published on the dark web this week after the ransomware group n0n claimed to have stolen it from a third-party supplier. The companies confirmed that an attack took place but stressed that the intrusion targeted a vendor, not their own systems, and that no payment card data was involved.",
      },
      { type: "h2", text: "What happened" },
      {
        type: "p",
        text: "According to reporting by Euronews and AFP, the hacking group gave the affected companies 48 hours to respond before leaking the stolen marketing files. Cybersecurity firm SOCRadar told AFP that n0n posted documents purportedly supporting its claims; the firm noted it could not fully verify their authenticity. n0n is a newer group that emerged in September and claims to have compromised nearly 200 companies worldwide, with researchers assessing Russian origins.",
      },
      {
        type: "ul",
        items: [
          "JPMorgan Chase said attackers accessed certain marketing data held by its vendors — potentially including customer names and email addresses. The bank said its services were unaffected and stressed the incident was unrelated to a separate week of IT outages.",
          "Visa said it was aware of the claims, which related to an Asia-Pacific-based supplier, and that its own systems were not involved or impacted.",
          "Mastercard said the breach exposed a limited amount of email addresses belonging to a small subset of cardholders enrolled in a specific benefit programme.",
        ],
      },
      {
        type: "p",
        text: "SOCRadar's analysis indicated the leaked dataset centred on marketing information — email addresses, phone numbers and, for some records, JPMorgan Chase account identifiers — affecting roughly 16,000 people. The Verge reported that the exposed data appeared linked to JPMorgan's invitation-only Reserve programme.",
      },
      { type: "h2", text: "Why a supplier breach still matters" },
      {
        type: "p",
        text: "Even though no card numbers were stolen, marketing data is not harmless. Names, email addresses, phone numbers and programme membership are precisely the ingredients of convincing phishing: an attacker who knows you bank with a particular institution and belong to a specific programme can craft messages that look authentic. Fourth-party and fifth-party risk — the security of the suppliers your suppliers use — remains one of the least visible gaps in enterprise security.",
      },
      {
        type: "callout",
        title: "If your details were exposed",
        text: "Expect more phishing, not less. Be suspicious of any message referencing your bank or card programme, never click payment or 'verify account' links in unexpected emails, and enable multi-factor authentication on financial accounts. Legitimate institutions will never ask for passwords or OTPs by email or message.",
      },
      {
        type: "p",
        text: "The incident also illustrates how ransomware has evolved beyond encrypting data for a payout. Groups now routinely steal first and leak later, using publication as leverage — and increasingly hitting the dense web of vendors that large brands rely on, where a single compromise yields access to many customers at once.",
      },
    ],
    references: [
      {
        label: "Euronews (AFP): Hackers leak stolen data on 16,000 Visa, Mastercard and JPMorgan customers",
        url: "https://www.euronews.com/2026/11/20/hackers-leak-stolen-data-on-16000-visa-mastercard-and-jpmorgan-customers",
      },
      {
        label: "The Verge: JPMorgan Chase reveals data breach, but says it's unrelated to this week's banking outage",
        url: "https://www.theverge.com/tech/1037695/jpmorgan-chase-cyberattack",
      },
      {
        label: "Cybernews: Is your Burger King data at risk? Hackers say they have it (Inception ransomware coverage)",
        url: "https://cybernews.com/security/burger-king-owner-ransomware-claims/",
      },
    ],
  },
  {
    slug: "qr-code-phishing-salary-lure",
    title: "QR code phishing is still a top email threat — 'salary review' lures harvest Microsoft 365 sessions",
    subtitle:
      "Microsoft's Q3 2026 report shows QR phishing volume fell sharply, but a new campaign used personalised QR attachments to capture credentials past email defences.",
    excerpt:
      "QR codes in phishing emails dropped 67% in Q3 2026 — yet a targeted campaign showed exactly why the technique endures: the scan happens outside corporate email security.",
    category: "QR Code Scams",
    kind: "news",
    publishedAt: "2026-11-05",
    readMinutes: 6,
    author: "LOOKSY News Desk",
    image: {
      src: `${INSIGHTS}/qr-phishing-news.svg`,
      alt: "Illustration of a smartphone scanning a QR code that redirects to a credential harvesting page",
    },
    tags: ["quishing", "QR phishing", "Microsoft 365", "email security", "credential theft"],
    body: [
      {
        type: "p",
        text: "QR code phishing — 'quishing' — ended the third quarter of 2026 well below its early-year surge, but Microsoft is warning that the technique remains a serious threat. The company's email threat landscape report, published November 5, counted roughly 12.1 million QR code phishing attacks in Q3, down 67% from Q2 and 86% below the March peak. Volume fell; the underlying risk did not.",
      },
      { type: "h2", text: "The salary review campaign" },
      {
        type: "p",
        text: "On August 19, 2026, Microsoft Defender Research observed a phishing campaign targeting more than 10,000 users across over 4,800 organisations, concentrated in the legal sector. The lure was a personalised 'salary review' message carrying a QR code attachment. Victims who scanned it were routed to a credential-harvesting flow designed to capture Microsoft 365 sign-ins — including session tokens that can bypass multi-factor authentication.",
      },
      {
        type: "p",
        text: "The mechanics matter more than the volume. A QR code in an email attachment is an image: URL rewriting, sandbox detonation and link inspection largely cannot see where it leads. When the victim scans it, the journey continues on a personal phone or outside the managed corporate perimeter, where endpoint detection and email controls no longer apply. For security teams, the compromise path begins on an unmanaged device.",
      },
      { type: "h2", text: "How delivery methods shifted in Q3" },
      {
        type: "ul",
        items: [
          "PDF attachments remained the dominant QR phishing vector — 78% of attacks in July and August, falling to 61% in September as their overall volume dropped about 65%.",
          "DOC/DOCX attachments rose to 20% of attacks by September after Word-delivered QR volume fell 39% between July and September.",
          "QR codes embedded directly in email bodies tripled to 12% of attacks by September after nearly disappearing in Q2 — a reminder that the code itself is just the delivery mechanism.",
        ],
      },
      { type: "h2", text: "The wider pattern" },
      {
        type: "p",
        text: "QR phishing is part of a broader shift toward 'off-perimeter' attacks. Microsoft's report also tracked adversary-in-the-middle (AiTM) phishing kits and device-code phishing, which similarly move the victim to a flow that steals sessions rather than passwords. Unit 42 at Palo Alto Networks has separately tracked campaigns using QR shorteners, in-app deep links and direct malicious app downloads — averaging over 11,000 malicious QR detections per day in its telemetry. And in January 2026, the FBI warned that North Korea's Kimsuky group was using QR codes in spearphishing against US think tanks, academia and government-linked entities.",
      },
      {
        type: "callout",
        title: "What actually helps",
        text: "Email gateways cannot fully inspect QR destinations, so defence is procedural: never scan a QR code from an unexpected email or document, preview the destination URL in your camera app before continuing, and treat any 'verify your account' page reached via QR with extra suspicion. On the organisational side, monitor for impossible-travel and token-replay sign-ins, and enforce phishing-resistant MFA such as FIDO2 keys where possible.",
      },
    ],
    references: [
      {
        label: "Microsoft Security Blog: Email threat landscape — Q3 2026 trends and insights",
        url: "https://www.microsoft.com/en-us/security/blog/2026/11/05/email-threat-landscape-q3-2026-trends-and-insights/",
      },
      {
        label: "Palo Alto Networks Unit 42: Phishing on the Edge of the Web and Mobile Using QR Codes",
        url: "https://unit42.paloaltonetworks.com/qr-codes-as-attack-vector/",
      },
      {
        label: "FBI FLASH: North Korean Kimsuky Actors Leverage Malicious QR Codes in Spearphishing Campaigns (PDF)",
        url: "https://www.fbi.gov/file-repository/cyber-alerts/north-korean-kimsuky-actors-leverage-malicious-qr.pdf",
      },
    ],
  },
  {
    slug: "i4c-whatsapp-account-takeover-advisory",
    title: "I4C warns of WhatsApp account takeovers via fake 'account statement' files",
    subtitle:
      "India's cyber crime coordination centre reports a wave of WhatsApp hijacks spreading through malicious zip files impersonating banks and regulators.",
    excerpt:
      "A malicious zip labelled 'Statement of Account' or 'RBI.zip' installs a trojan that hijacks your WhatsApp Web session — then forwards itself to everyone in your contacts.",
    category: "Phishing & Scams",
    kind: "news",
    publishedAt: "2026-08-07",
    readMinutes: 6,
    author: "LOOKSY News Desk",
    image: {
      src: `${INSIGHTS}/whatsapp-takeover-news.svg`,
      alt: "Illustration of a chat message carrying a malicious zip file that hijacks a messaging session",
    },
    tags: ["WhatsApp", "I4C", "India", "account takeover", "malware", "social engineering"],
    body: [
      {
        type: "p",
        text: "India's Indian Cyber Crime Coordination Centre (I4C), under the Ministry of Home Affairs, has warned of a sharp rise in complaints about WhatsApp account takeovers targeting professionals and businesspersons. Incidents following an identical modus operandi have been reported from multiple states including Delhi, Gujarat, Maharashtra and Rajasthan, according to an I4C advisory issued through the Press Information Bureau on August 7, 2026.",
      },
      { type: "h2", text: "The modus operandi" },
      {
        type: "p",
        text: "Victims receive a compressed .zip file over WhatsApp, SMS or email with names designed to trigger trust and urgency — 'Statement of Account.zip' (often date-prefixed, such as '0714 Statement of Account.zip'), 'RBI.zip' or 'MCA.zip'. The accompanying message is crafted either as a routine account statement or as an urgent compliance notice appearing to come from the Reserve Bank of India or the Ministry of Corporate Affairs, demanding action within a very short timeframe.",
      },
      {
        type: "p",
        text: "Inside the archive is a malicious Windows executable (.exe) with a Dynamic Link Library (.dll). When extracted and opened on a Windows machine, it installs a trojan that compromises the device and hijacks the victim's active WhatsApp Web session. In some variants, emails impersonating the Income Tax Department carry the same lure.",
      },
      { type: "h2", text: "Why it spreads so fast" },
      {
        type: "p",
        text: "Once the session is hijacked, the attack becomes self-propagating. The compromised account automatically forwards the same malicious file to all the victim's contacts and groups — typically with a message asking the recipient to pass it to their 'company finance manager for verification' or to open it on a computer. Each new victim extends the chain deeper into professional and family networks, which is why the fraud reliably reaches people handling money.",
      },
      {
        type: "p",
        text: "I4C had flagged this threat earlier in a June 22, 2026 advisory titled 'Regulatory and Executive Impersonation for WhatsApp Account Takeover using Malicious Windows Executables and High Value Financial Fraud.' The August bulletin confirms the campaign is still active and being reported at scale through the National Cyber Crime Reporting Portal.",
      },
      {
        type: "callout",
        title: "Protect yourself and your organisation",
        text: "Never open zip files or executables received over chat claiming to be bank statements or regulator notices — verify by calling the sender on a known number. Enable WhatsApp two-step verification (Settings → Account → Two-step verification), periodically check Linked Devices, and remind staff that real banks and regulators do not distribute software through WhatsApp. Report incidents at cybercrime.gov.in or by dialling 1930.",
      },
      {
        type: "p",
        text: "The episode fits a wider pattern documented by Indian regulators: fraudsters increasingly impersonate authority — banks, tax departments, company leadership — because authority lowers suspicion. SEBI separately cautioned listed companies this year about 'Boss Scam' frauds using deepfake voice calls and similar lures. The common defence is the same: verification through a channel the attacker does not control.",
      },
    ],
    references: [
      {
        label: "Press Information Bureau: Advisory on WhatsApp account takeover through malicious files (August 7, 2026)",
        url: "https://www.pib.gov.in/PressReleasePage.aspx?PRID=2295889&lang=1&reg=1",
      },
      {
        label: "Indian Express: SEBI cautions companies against rising 'Boss Scam' targeting top executives",
        url: "https://indianexpress.com/article/business/sebi-boss-scam-advisory-deepfake-voice-cloning-whatsapp-hijack-corporate-cyber-fraud-10791465/",
      },
      {
        label: "National Cyber Crime Reporting Portal",
        url: "https://cybercrime.gov.in/",
      },
    ],
  },
  {
    slug: "spot-a-phishing-link",
    title: "How to spot a phishing link before you click",
    subtitle:
      "Phishing remains the most common way attackers reach individuals. A five-second inspection routine catches most of them.",
    excerpt:
      "Before you click, check the sender, hover the link and read the real destination. Most phishing fails on one of those three checks.",
    category: "Phishing & Scams",
    kind: "guide",
    publishedAt: "2026-10-28",
    readMinutes: 6,
    author: "LOOKSY Security Desk",
    image: {
      src: `${INSIGHTS}/phishing-link-guide.svg`,
      alt: "Illustration of a fishing hook pulling a URL link from an email envelope",
    },
    tags: ["phishing", "link safety", "email scams", "awareness"],
    body: [
      {
        type: "p",
        text: "Phishing is the most common way cybercriminals reach individuals and employees: a message designed to look trustworthy, carrying a link or attachment that leads to credential theft, malware or a payment scam. The good news is that most phishing fails a simple inspection. Attackers count on speed and habit — you checking nothing and clicking fast.",
      },
      { type: "h2", text: "The five-second checklist" },
      { type: "ol", items: [
        "Read the sender's actual address, not the display name. 'Support Team' can be anything@evil-domain.xyz.",
        "Hover over every link (or long-press on mobile) and read the real destination URL before tapping.",
        "Check the domain character by character: amaz0n.com, paypa1-secure.net and irctc-refund.top are not the real thing.",
        "Notice the emotional pressure: urgency, threats of account closure, 'act within 24 hours', prizes you did not enter.",
        "Ask whether you were expecting this message at all. Unexpected + urgent + link = stop.",
      ]},
      { type: "h2", text: "Red flags that should end the inspection" },
      { type: "ul", items: [
        "The domain is a lookalike: extra words, hyphens, unusual endings like .top, .xyz, .live or country variants you did not expect.",
        "The link text says one thing and the destination says another — 'View invoice' leading to a login page on an unknown domain.",
        "The message asks for passwords, OTPs, PINs, CVV numbers or 'verification' of payment details. Legitimate services never ask for these by email or message.",
        "Grammar that is subtly off, generic greetings ('Dear Customer'), or branding that is almost right — wrong logo shade, blurry header, outdated footer.",
        "A QR code in place of a link. QR codes hide their destination entirely until scanned; treat unexpected QR images as links you cannot inspect.",
      ]},
      { type: "h2", text: "When in doubt, navigate directly" },
      {
        type: "p",
        text: "The single most reliable defence is to not use the link at all. If a message claims to be from your bank, IRCTC, an e-commerce site or a government service, open a new browser tab, type the official address yourself, and log in there. If the claimed problem is real, it will be visible inside the genuine service.",
      },
      {
        type: "callout",
        title: "Two habits that stop most phishing",
        text: "Enable multi-factor authentication on email and financial accounts — it blunts credential theft even when a password is phished. And use a password manager: it will refuse to autofill your real credentials on a lookalike domain, which is an automatic phishing alarm.",
      },
      {
        type: "p",
        text: "If you have already clicked and entered details, change the affected password immediately, enable MFA, and watch for follow-up messages — attackers often phish twice. In India, report the incident at cybercrime.gov.in or by dialling 1930.",
      },
    ],
    references: [
      { label: "OWASP — Phishing", url: "https://owasp.org/www-community/Phishing" },
      { label: "FTC Consumer Advice — How to recognise and avoid phishing scams", url: "https://consumer.ftc.gov/articles/how-recognise-and-avoid-phishing-scams" },
      { label: "CISA — Phishing guidance for individuals and organisations", url: "https://www.cisa.gov/resources-tools/resources/phishing-guidance" },
    ],
  },
  {
    slug: "deepfake-voice-scams",
    title: "Deepfake voice scams: when a loved one's voice can't be trusted",
    subtitle:
      "AI voice cloning now powers 'family emergency' and executive impersonation fraud. A simple verification ritual defeats almost all of it.",
    excerpt:
      "Criminals clone voices from seconds of audio to fake emergencies and boss instructions. The defence is a verification step that cannot be faked.",
    category: "Phishing & Scams",
    kind: "guide",
    publishedAt: "2026-10-21",
    readMinutes: 7,
    author: "LOOKSY Security Desk",
    image: {
      src: `${INSIGHTS}/deepfake-voice-guide.svg`,
      alt: "Illustration of a soundwave splitting into a face silhouette to represent voice cloning",
    },
    tags: ["deepfake", "voice cloning", "AI scams", "impersonation", "social engineering"],
    body: [
      {
        type: "p",
        text: "Voice-cloning fraud has moved from a curiosity to a routine scam tool. With a few seconds of someone's voice — harvested from social media, a voicemail or a video call — attackers can generate convincing speech in that person's tone. The result is the 'family emergency' call: a panicked voice claiming a relative is in hospital, arrested or stranded, demanding immediate money. Indian police have logged cases across the country, including a November 2026 Kolkata case in which a businesswoman lost ₹1.2 lakh after callers mimicked an acquaintance's voice.",
      },
      { type: "h2", text: "The two dominant scripts" },
      { type: "ul", items: [
        "Family emergency: 'Mummy/Mummy, it's me — I've had an accident / I'm in police custody / I need bail money now.' The urgency is designed to stop you thinking. Payment is demanded via UPI or gift cards before you can verify anything.",
        "Executive impersonation ('Boss Scam'): a cloned CEO or manager voice — or a manipulated video call — instructs a finance employee to make an urgent payment. SEBI has formally cautioned Indian listed companies about this pattern, describing deepfake voice calls, fake WhatsApp groups and follow-up instructions warning staff not to disclose the transaction.",
      ]},
      { type: "h2", text: "Why the scam works" },
      {
        type: "p",
        text: "Voice is our strongest trust signal. We are wired to respond to a familiar voice instantly, and cloning has become cheap enough that fraudsters can generate audio in minutes — sometimes with the speaker's accent and emotional state convincingly reproduced. Add fabricated supporting evidence — fake UPI transfer receipts, doctored letters, a 'lawyer's' phone number — and the illusion becomes very hard to break in real time.",
      },
      { type: "h2", text: "The verification ritual that defeats it" },
      { type: "ol", items: [
        "Agree on a family safe word or question now — something only your real relative would know. It costs nothing and cannot be cloned from audio alone.",
        "Never act on an urgent money demand in the same call. Hang up and call the person back on a number you already have, not one provided by the caller.",
        "For workplace payment requests, require out-of-band verification: a callback to a known number, or confirmation through a second channel the requester did not initiate.",
        "Be suspicious of any 'keep this confidential' instruction attached to a payment demand — legitimate executives do not require secrecy for routine transfers.",
        "Treat voice notes and short voice clips you receive as raw material: assume anything you post publicly can be cloned.",
      ]},
      {
        type: "callout",
        title: "If money has already been sent",
        text: "Contact your bank's fraud line immediately — speed matters for UPI recall. File a report at cybercrime.gov.in or dial 1930, and preserve call recordings, numbers, UPI transaction IDs and screenshots. Also warn the contacts list the scammer may now target using your stolen context.",
      },
      {
        type: "p",
        text: "Deepfake fraud is ultimately a verification problem, not a technology problem. The tools will keep improving; the ritual of confirming through an independent channel stays effective because it attacks the scam's one unavoidable requirement — that you must never check.",
      },
    ],
    references: [
      { label: "Indian Express: SEBI cautions companies against rising 'Boss Scam' targeting top executives", url: "https://indianexpress.com/article/business/sebi-boss-scam-advisory-deepfake-voice-cloning-whatsapp-hijack-corporate-cyber-fraud-10791465/" },
      { label: "Times of India (Kolkata): Bizwoman falls prey to AI voice cloning scam", url: "https://timesofindia.indiatimes.com/city/kolkata/bizwoman-falls-prey-to-ai-voice-cloning-scam/articleshow/135583585.cms" },
      { label: "Business Today: Scammers posing as CEOs on the rise — how fraudsters' WhatsApp, email and Teams messages can steal money", url: "https://www.businesstoday.in/technology/news/story/scammers-posing-as-ceos-on-the-rise-how-fraudsters-whatsapp-email-and-teams-messages-can-steal-money-553612-2026-09-08" },
      { label: "National Cyber Crime Reporting Portal", url: "https://cybercrime.gov.in/" },
    ],
  },
  {
    slug: "qr-code-scams-explained",
    title: "QR code scams: the sticker, the swap and the fake menu",
    subtitle:
      "A QR scan happens in a second — before you can read the destination. Scammers exploit exactly that gap.",
    excerpt:
      "QR codes are everywhere and almost never inspected. Learn the four scam patterns and the two-second habit that defeats them.",
    category: "QR Code Scams",
    kind: "guide",
    publishedAt: "2026-10-14",
    readMinutes: 6,
    author: "LOOKSY Security Desk",
    image: {
      src: `${INSIGHTS}/qr-scams-guide.svg`,
      alt: "Illustration of a QR code with a magnifying glass revealing a hidden malicious URL",
    },
    tags: ["QR scams", "quishing", "UPI fraud", "physical security", "payments"],
    body: [
      {
        type: "p",
        text: "QR codes removed the last step of judgement from everyday transactions. You do not read a URL, check a domain or see a preview — you point a camera and the phone decides where to go. Scammers have noticed. Palo Alto Networks' Unit 42 tracks an average of over 11,000 malicious QR detections per day, and campaigns range from email 'quishing' to physical sticker swaps on parking meters and payment counters.",
      },
      { type: "h2", text: "The four scam patterns" },
      { type: "ul", items: [
        "Sticker swap: a fraudulent QR sticker is placed over a legitimate one — on a parking meter, shop counter, donation board or restaurant table. In one documented case in New Zealand, scammers vandalised parking meters with permanent marker and covered the real codes.",
        "Menu and merchant swap: the code on a printed menu, invoice or payment standee is replaced so your 'payment' goes to the scammer's UPI handle.",
        "Prize and KYC lure: a message or poster offers a reward, loan or 'mandatory KYC update' and asks you to scan to claim it — landing on a phishing page that harvests card or UPI details.",
        "Tampered print: a QR code is altered in a document or social post so a small change redirects it to a malicious site — a risk whenever you scan codes from PDFs or messaging apps rather than physical objects.",
      ]},
      { type: "h2", text: "The two-second habit" },
      { type: "ol", items: [
        "Scan with your camera's built-in scanner or a reputable app — not a QR scanner that floods you with ads.",
        "Before continuing, read the previewed URL. Look for the real brand domain, correct spelling, and HTTPS. A payment QR should lead to a known payment app or merchant page, not a random web form.",
        "For payments, confirm the payee name shown in your UPI app matches who you intend to pay — never approve a collect request or enter your UPI PIN for a scan you did not initiate.",
        "If a physical code looks pasted over, lifted, or inconsistent with its surroundings, do not scan it. Ask staff to show the official code inside the app instead.",
      ]},
      {
        type: "callout",
        title: "UPI-specific rule",
        text: "No legitimate organisation asks you to scan a QR code to 'receive a refund', 'verify KYC', or 'claim a prize'. Refunds are pushed to your account, never collected through a stranger's QR. When a scan leads to a payment request you did not expect, cancel and verify with the organisation directly.",
      },
      {
        type: "p",
        text: "QR codes are not going away — they are embedded in menus, tickets, government services and payment flows. The defence is unglamorous: treat every scan as a link you cannot yet see, preview the destination, and verify the payee before money moves.",
      },
    ],
    references: [
      { label: "Palo Alto Networks Unit 42: Phishing on the Edge of the Web and Mobile Using QR Codes", url: "https://unit42.paloaltonetworks.com/qr-codes-as-attack-vector/" },
      { label: "New Zealand National Cyber Security Centre: QR codes — think before you scan", url: "https://www.ncsc.govt.nz/insights-and-research/insights-reports/quarter-two-cyber-security-insights-2026/qr-codes-think-before-you-scan/" },
      { label: "National Payments Corporation of India — UPI security guidance", url: "https://www.npci.org.in/" },
    ],
  },
  {
    slug: "ransomware-first-hour-response",
    title: "Ransomware: what to do in the first hour after detection",
    subtitle:
      "The decisions made in the first 60 minutes determine whether an incident stays contained — or becomes a headline.",
    excerpt:
      "Isolate, preserve evidence, assess backups and call for help — in that order. Never pay, never improvise.",
    category: "Malware & Ransomware",
    kind: "guide",
    publishedAt: "2026-10-07",
    readMinutes: 7,
    author: "LOOKSY Security Desk",
    image: {
      src: `${INSIGHTS}/ransomware-response-guide.svg`,
      alt: "Illustration of a padlocked folder beside a shield and backup drive",
    },
    tags: ["ransomware", "incident response", "backups", "business continuity", "CERT-In"],
    body: [
      {
        type: "p",
        text: "Ransomware groups like Qilin — linked to the November 2026 Keio Group breach — typically dwell inside a network for days before detonation, stealing data first and encrypting later. When encryption or the ransom note finally appears, panic is the attacker's ally. A calm, rehearsed first hour is the difference between a contained incident and an organisation-wide disaster.",
      },
      { type: "h2", text: "The first hour, in order" },
      { type: "ol", items: [
        "Isolate, do not delete. Disconnect affected machines from the network — unplug Ethernet, disable Wi-Fi — but do not power them off or wipe anything. Memory and logs are evidence.",
        "Identify the scope. Determine which systems show encryption or ransom notes, and whether the note names the group and a deadline. Screenshot everything before touching it.",
        "Stop the spread. Disable compromised accounts, revoke active sessions and VPN tokens, and block known command-and-control indicators at the firewall.",
        "Check your backups — offline or immutable ones. Verify that backups are clean and restorable before rebuilding anything; many ransomware crews delete or encrypt backups first.",
        "Report. In India, report to CERT-In and file an incident on cybercrime.gov.in; many jurisdictions require notification within hours. Engage your cyber insurance and external IR retainer if you have one.",
      ]},
      { type: "h2", text: "What not to do" },
      { type: "ul", items: [
        "Do not pay the ransom on impulse. Payment funds the ecosystem, does not guarantee recovery, and may violate sanctions. Law enforcement — including India's — generally advises against it.",
        "Do not negotiate directly with the attackers yourself; use specialists or law enforcement channels.",
        "Do not 'clean' infected machines and return them to service before forensic imaging — you will destroy the evidence needed to find the entry point.",
        "Do not assume the encryption is the worst outcome. Modern crews exfiltrate data first; assume everything reachable was stolen and plan notification accordingly.",
      ]},
      { type: "h2", text: "The boring controls that prevent it" },
      {
        type: "p",
        text: "Nearly every ransomware incident exploits the same gaps: unpatched internet-facing systems, phishing-driven credential theft, and flat networks where one foothold reaches everything. The controls that matter are unglamorous — offline immutable backups tested quarterly, phishing-resistant MFA, least-privilege access, network segmentation, and patching the vulnerabilities attackers actually use (CISA's Known Exploited Vulnerabilities catalog is the priority list).",
      },
      {
        type: "callout",
        title: "For individuals and families",
        text: "The same first-hour logic applies to personal devices: disconnect from Wi-Fi and accounts, change passwords from a clean device, enable MFA, and preserve evidence before wiping. Ransomware that hits a home device is still a police matter — report it.",
      },
      {
        type: "p",
        text: "Rehearsal beats improvisation. Organisations that have run a tabletop ransomware exercise know who decides what in the first hour; everyone else is guessing while the clock runs.",
      },
    ],
    references: [
      { label: "CISA — StopRansomware Guide", url: "https://www.cisa.gov/stopransomware" },
      { label: "CERT-In — Incident reporting and advisories", url: "https://www.cert-in.org.in/" },
      { label: "No More Ransom Project — free decryption tools", url: "https://www.nomoreransom.org/" },
      { label: "The Japan Times: Keio ransomware breach report (case study)", url: "https://www.japantimes.co.jp/news/2026/11/25/japan/keio-personal-data-leakage/" },
    ],
  },
  {
    slug: "data-breach-personal-checklist",
    title: "Your data was breached — a personal response checklist",
    subtitle:
      "When a service you use is hacked, what you do in the next 48 hours matters more than what the company announces.",
    excerpt:
      "Assume your password is compromised, check what was actually taken, and fix reuse before the phishers call.",
    category: "Data Breaches",
    kind: "guide",
    publishedAt: "2026-09-30",
    readMinutes: 6,
    author: "LOOKSY Security Desk",
    image: {
      src: `${INSIGHTS}/breach-checklist-guide.svg`,
      alt: "Illustration of a notification envelope beside a checklist and shield",
    },
    tags: ["data breach", "identity theft", "passwords", "MFA", "privacy"],
    body: [
      {
        type: "p",
        text: "The Visa–Mastercard–JPMorgan supplier leak is a reminder that breaches now arrive through vendors you never chose. When a company you use announces a breach — or you discover one via a notification service — the useful question is not 'what do I feel' but 'what was taken, and where did I reuse it'.",
      },
      { type: "h2", text: "Step 1 — Find out what was actually taken" },
      {
        type: "p",
        text: "Read the notification carefully. The difference between 'email addresses exposed' and 'passwords and payment data exposed' changes your response completely. Breach-notification emails are often vague by design or legal caution; reputable reporting and the company's own FAQ fill in the gaps. If the notification is silent on passwords, assume the worst for anything stored.",
      },
      { type: "h2", text: "Step 2 — Fix password reuse first" },
      {
        type: "p",
        text: "Credential stuffing — attackers replaying breached username/password pairs across other sites — is why one breach becomes five. Work in this order:",
      },
      { type: "ol", items: [
        "Change the breached account's password immediately, from a device you trust.",
        "Change it everywhere else it was reused — email first, since it is the recovery path for everything else.",
        "Move to a password manager so every account gets a unique password and reuse becomes structurally impossible.",
        "Enable multi-factor authentication on email, banking and any account holding payment methods.",
      ]},
      { type: "h2", text: "Step 3 — Expect the follow-on phishing" },
      {
        type: "p",
        text: "Breached customer lists are sold to phishers within days. Expect messages that reference the breach itself — 'your data was leaked, verify your account' — or that impersonate the breached company with unsettlingly accurate personal details. The n0n leak's exposed fields (names, emails, phone numbers, programme membership) are exactly what makes a fake 'your Reserve programme needs verification' email convincing. Verify through official channels only; never through links in the message.",
      },
      { type: "h2", text: "Step 4 — Monitor and document" },
      { type: "ul", items: [
        "Check breach-notification services like Have I Been Pwned to see which of your addresses appear in which dumps.",
        "Watch bank and card statements for small unauthorised charges — they are often probes before larger fraud.",
        "Keep the breach notification, screenshots and relevant emails; they are evidence if you need to dispute fraud or claim compensation.",
        "In India, report identity-theft or financial fraud at cybercrime.gov.in or dial 1930.",
      ]},
      {
        type: "callout",
        title: "The uncomfortable truth",
        text: "You cannot prevent a company from being breached. You can prevent one breach from becoming a life disruption — and that is almost entirely a function of unique passwords, MFA, and refusing to trust a message just because it knows your name.",
      },
    ],
    references: [
      { label: "Have I Been Pwned — check whether your email appears in known breaches", url: "https://haveibeenpwned.com/" },
      { label: "FTC Consumer Advice — What to do if your personal information is compromised in a data breach", url: "https://consumer.ftc.gov/articles/what-do-if-your-personal-information-compromised-data-breach" },
      { label: "Euronews: Hackers leak stolen data on 16,000 Visa, Mastercard and JPMorgan customers", url: "https://www.euronews.com/2026/11/20/hackers-leak-stolen-data-on-16000-visa-mastercard-and-jpmorgan-customers" },
      { label: "National Cyber Crime Reporting Portal", url: "https://cybercrime.gov.in/" },
    ],
  },
  {
    slug: "sim-swap-fraud-protection",
    title: "SIM-swap fraud: how attackers steal your phone number — and your accounts",
    subtitle:
      "Your mobile number is the recovery key for your digital life. Losing it to a swap can mean losing everything.",
    excerpt:
      "Fraudsters convince your carrier to move your number to their SIM. Two carrier-level protections close most of the hole.",
    category: "Privacy & Identity Theft",
    kind: "guide",
    publishedAt: "2026-09-22",
    readMinutes: 6,
    author: "LOOKSY Security Desk",
    image: {
      src: `${INSIGHTS}/sim-swap-guide.svg`,
      alt: "Illustration of a SIM card chip with arrows indicating a number being transferred between devices",
    },
    tags: ["SIM swap", "identity theft", "mobile security", "2FA", "telco security"],
    body: [
      {
        type: "p",
        text: "SIM-swap fraud is identity theft with a phone bill. An attacker convinces your mobile carrier — through social engineering, a bribed agent, or a forged request — to transfer your number to a SIM they control. From that moment, they receive your calls and SMS, including the one-time passwords that guard your bank, email and social accounts. No device is hacked; the theft happens at the carrier, which is why it is so hard to defend against once started.",
      },
      { type: "h2", text: "Why your number is the master key" },
      {
        type: "p",
        text: "In India and most of the world, the mobile number is the root of account recovery. Banks use SMS OTPs, email providers accept 'forgot password' via phone, and messaging apps like WhatsApp are keyed entirely to the number. Whoever controls the SIM effectively controls the reset flows for everything attached to it — which is why a successful swap is rarely just a stolen number; it is a cascade into banking and identity fraud.",
      },
      { type: "h2", text: "How swaps actually happen" },
      { type: "ul", items: [
        "Carrier social engineering: attackers pose as you, sometimes armed with personal details from data leaks, and convince support to 'replace' your SIM — claiming loss, damage or upgrade.",
        "Insider or bribed agent: the swap is performed at a retail point or through a compromised employee account, bypassing remote verification entirely.",
        "eSIM/porting abuse: formal number-porting requests filed with forged KYC documents.",
      ]},
      { type: "h2", text: "Defences that actually work" },
      { type: "ol", items: [
        "Set a carrier port-out / SIM-swap PIN or 'number lock' if your telco offers one — it adds a verification step before any transfer.",
        "Move critical accounts off SMS OTPs: use authenticator apps or hardware keys (FIDO2) for banking and email. SMS is the weakest 2FA channel precisely because of swaps.",
        "Add a second layer to your email account that does not depend on your phone number.",
        "Treat 'your SIM has been blocked / ported' alerts as emergencies: call your carrier on the official number immediately and check whether a swap is in progress.",
        "Limit how much personal detail you post publicly — attackers use leaked data to pass identity checks at carrier stores.",
      ]},
      {
        type: "callout",
        title: "Warning signs you are being swapped",
        text: "Sudden loss of network signal for hours, 'no service' on a working phone, OTPs arriving on a different device, or a carrier SMS about a SIM change you did not request. If you see any of these, call your carrier before the attacker finishes draining your accounts.",
      },
      {
        type: "p",
        text: "SIM-swap defence is ultimately about not letting a single telecom channel stand between an attacker and your entire digital identity. Spread your recovery options across channels you control — and keep SMS as the backup, not the foundation.",
      },
    ],
    references: [
      { label: "CISA — Identity theft and SIM-swap guidance", url: "https://www.cisa.gov/topics/cyber-threats-and-response/identity-theft-and-impersonation-prevention" },
      { label: "FTC Consumer Advice — Mobile device security", url: "https://consumer.ftc.gov/articles/mobile-device-security" },
      { label: "Google Account Help — Ways to sign in and recover your account", url: "https://support.google.com/accounts/answer/114129" },
    ],
  },
  {
    slug: "browsing-privacy-trackers",
    title: "Browsing privacy: what trackers actually see — and what helps",
    subtitle:
      "Cookies are the visible part. Fingerprinting, DNS leaks and 'incognito mode' myths are the rest of the story.",
    excerpt:
      "Incognito hides history, not identity. Here is what actually reduces tracking — and what only feels like it does.",
    category: "Privacy & Identity Theft",
    kind: "guide",
    publishedAt: "2026-09-15",
    readMinutes: 7,
    author: "LOOKSY Security Desk",
    image: {
      src: `${INSIGHTS}/browsing-privacy-guide.svg`,
      alt: "Illustration of a browser window with tracker dots being blocked by a shield",
    },
    tags: ["privacy", "trackers", "browser security", "cookies", "fingerprinting"],
    body: [
      {
        type: "p",
        text: "Every website you visit leaves a trail — not just in your history, but in logs across dozens of companies. The tracking ecosystem is more sophisticated than the cookie banner suggests: first-party cookies, third-party ad cookies, canvas and font fingerprinting, and DNS queries that reveal which sites you visit even when pages are encrypted. Understanding what is actually exposed is the first step to reducing it.",
      },
      { type: "h2", text: "What trackers actually collect" },
      { type: "ul", items: [
        "Cookies: small files that remember you — login sessions (useful) and ad targeting (invasive). Third-party cookies let ad networks follow you across sites.",
        "Fingerprinting: your browser, screen, fonts, timezone and hardware combine into a near-unique identifier that persists even with cookies cleared. You cannot 'clear' a fingerprint.",
        "DNS queries: your ISP or DNS provider sees every domain you resolve, even over HTTPS. Encrypted DNS (DoH/DoT) hides the query content from the network, though the resolver still sees destinations.",
        "Logged-in identity: the most powerful tracker is the one you voluntarily authenticate to. Once you log into Google, Facebook or any major platform, cross-site tracking becomes trivial.",
      ]},
      { type: "h2", text: "What helps — ranked by actual impact" },
      { type: "ol", items: [
        "Use a privacy-focused browser setup: Firefox or Brave with strict tracking protection, or Safari's built-in protections. Reject third-party cookies.",
        "Install a reputable tracker blocker (uBlock Origin is the standard) — it removes most ad-tech requests before they fire.",
        "Use encrypted DNS — Firefox's DoH, Cloudflare 1.1.1.1, or your browser's built-in option — to keep lookups out of your ISP's plain logs.",
        "Be deliberate about logins: use containers or separate browser profiles for accounts you do not want linked to your browsing.",
        "A VPN encrypts traffic between you and the VPN provider — useful on untrusted networks — but the VPN sees your destinations instead of your ISP. It is a trade, not a cloak of invisibility.",
      ]},
      { type: "h2", text: "What does NOT help" },
      { type: "ul", items: [
        "Incognito/private mode: it hides local history and cookies on your device. It does nothing against fingerprinting, ISP logging, or site-level tracking of logged-in accounts.",
        "'We use cookies' banners: clicking accept or reject changes little for fingerprinting; reject all is marginally better for ad targeting.",
        "Tor for everyday browsing: it provides strong anonymity but is slow and frequently flagged by sites; it is overkill for routine privacy and a target for scrutiny.",
        "Deleting cookies occasionally: useful hygiene, but fingerprinting and logged-in identity tracking survive it.",
      ]},
      {
        type: "callout",
        title: "The honest summary",
        text: "Perfect browsing privacy does not exist for normal web use — every site you visit knows you visited. What you can control is the size of the audience that learns it: fewer trackers, fewer cross-site identifiers, and fewer accounts linking your real identity to your habits.",
      },
      {
        type: "p",
        text: "For most people, the practical stack is: a hardened mainstream browser, a tracker blocker, encrypted DNS, and deliberate separation between 'identity' browsing and anonymous browsing. That combination removes the bulk of commercial tracking without breaking the web.",
      },
    ],
    references: [
      { label: "EFF — Privacy Badger / browser privacy guidance", url: "https://ssd.eff.org/" },
      { label: "Mozilla — Enhanced Tracking Protection in Firefox", url: "https://support.mozilla.org/en-US/kb/enhanced-tracking-protection-firefox-desktop" },
      { label: "Cloudflare — DNS over HTTPS / 1.1.1.1", url: "https://developers.cloudflare.com/1.1.1.1/encryption/dns-over-https/" },
      { label: "Electronic Frontier Foundation — Cover Your Tracks", url: "https://coveryourtracks.eff.org/" },
    ],
  },
  {
    slug: "critical-vulnerabilities-patching-guide",
    title: "Critical vulnerabilities are exploited fast — a practical patching priority guide",
    subtitle:
      "Attackers weaponise new flaws within days. Knowing which CVEs matter — and patching them first — is a manageable discipline.",
    excerpt:
      "The Citrix NetScaler zero-days showed exploitation within days of disclosure. Here is how to triage the flood of CVE alerts.",
    category: "Cybersecurity News & Vulnerabilities",
    kind: "guide",
    publishedAt: "2026-10-02",
    readMinutes: 7,
    author: "LOOKSY Security Desk",
    image: {
      src: `${INSIGHTS}/zero-day-guide.svg`,
      alt: "Illustration of a bug icon approaching a server rack with a patch bandage",
    },
    tags: ["vulnerabilities", "patching", "CVE", "KEV", "zero-day", "attack surface"],
    body: [
      {
        type: "p",
        text: "In September 2026, CISA added two critical Citrix NetScaler zero-days — CVE-2026-88771 and CVE-2026-88772, both remotely exploitable for code execution — to its Known Exploited Vulnerabilities catalog after confirming active exploitation. A month later, Broadcom shipped emergency fixes for a VMware vCenter authentication bypass (CVE-2026-123890) that Mandiant documented being exploited since September. The pattern is consistent: the window between disclosure and mass exploitation is now measured in days, not months.",
      },
      { type: "h2", text: "Why 'patch everything' fails" },
      {
        type: "p",
        text: "Enterprise environments carry thousands of vulnerabilities at any moment. Patching everything is impossible; patching randomly is theatre. What works is triage: a repeatable way to decide which flaws get patched this week, which get compensating controls, and which can wait — before attackers choose for you.",
      },
      { type: "h2", text: "The triage order that works" },
      { type: "ol", items: [
        "Start with CISA's KEV catalog. If a CVE is listed as actively exploited, it jumps the queue — especially internet-facing systems. The catalog is the closest thing to an authoritative 'attackers are using this now' list.",
        "Weight by exposure. A critical flaw in a VPN, firewall, email gateway or remote-access tool is an emergency; the same score deep inside a segmented network is a scheduled fix. Ask: can an attacker reach it without credentials?",
        "Check for public exploit code. PoCs appear on GitHub within hours of disclosure for popular products; a KEV entry plus public exploit means patch now or isolate.",
        "Apply the vendor's emergency guidance literally. For NetScaler-class appliances, CISA specifically warned that updates can be complex and require downtime — plan the maintenance window instead of improvising.",
        "Verify the fix, don't assume it. Re-scan or re-test after patching; 'we applied the update' and 'the vulnerability is gone' are different claims.",
      ]},
      { type: "h2", text: "When you cannot patch immediately" },
      {
        type: "p",
        text: "Complex appliances often cannot be updated on demand. The interim controls that actually reduce risk: restrict management interfaces to trusted networks, enable the vendor's interim mitigations (Fortinet, for example, published commands to disable the vulnerable FortiMail feature while fixes rolled out), deploy virtual patching via WAF or IPS rules where available, and increase monitoring on the affected system for indicators of compromise.",
      },
      {
        type: "callout",
        title: "The inventory problem",
        text: "Most organisations cannot patch what they cannot see. Shadow IT, forgotten appliances and unmaintained systems are where attackers find their easiest entries. A current asset inventory — every internet-facing system, its owner and its patch level — is the unglamorous foundation of every vulnerability programme.",
      },
      {
        type: "p",
        text: "For individuals the equivalent discipline is simpler: keep your OS, browser and key apps auto-updating, treat update prompts on security products as urgent rather than optional, and replace software that no longer receives patches — end-of-life software is a vulnerability with a warranty of exploitation.",
      },
    ],
    references: [
      { label: "CISA — Known Exploited Vulnerabilities Catalog", url: "https://www.cisa.gov/known-exploited-vulnerabilities-catalog" },
      { label: "CISA Alert: Critical zero-day vulnerabilities exploited in Citrix NetScaler ADC, Gateway", url: "https://www.cisa.gov/news-events/alerts/2026/09/27/critical-zero-day-vulnerabilities-exploited-citrix-netscaler-adc-gateway" },
      { label: "BleepingComputer: VMware patches vCenter zero-day exploited in attacks since September", url: "https://www.bleepingcomputer.com/news/security/vmware-patches-vcenter-zero-day-exploited-in-attacks-since-september/" },
      { label: "CERT-In — vulnerability advisories for Indian entities", url: "https://www.cert-in.org.in/" },
    ],
  },
  {
    slug: "password-managers-explained",
    title: "Password managers: the unglamorous upgrade that stops most account takeovers",
    subtitle:
      "Unique passwords per account is the single highest-impact security change most people can make. Here is how to do it without the overwhelm.",
    excerpt:
      "One master password, generated unique passwords everywhere, and phishing protection built in. The setup takes an afternoon.",
    category: "Online Safety Guides",
    kind: "guide",
    publishedAt: "2026-09-08",
    readMinutes: 6,
    author: "LOOKSY Security Desk",
    image: {
      src: `${INSIGHTS}/password-manager-guide.svg`,
      alt: "Illustration of a key fitting into a vault-shaped lock",
    },
    tags: ["passwords", "password manager", "authentication", "MFA", "account security"],
    body: [
      {
        type: "p",
        text: "Password reuse is the reason one breach becomes five. When attackers crack a database of passwords from a shopping site, they do not stop there — they try the same email-and-password pairs on banks, email providers and social accounts. Credential stuffing is automated, cheap and enormously effective. The fix is unglamorous but absolute: a different, strong password for every account. A password manager is how normal humans achieve that.",
      },
      { type: "h2", text: "What a password manager actually does" },
      { type: "ul", items: [
        "Generates unique, long, random passwords for every account — the kind no human would remember and no attacker can guess.",
        "Stores them encrypted in a vault unlocked by one master password (plus biometrics on your devices).",
        "Autofills credentials only on the correct domain — so a lookalike phishing site gets nothing, which turns the manager into a phishing alarm.",
        "Syncs across your devices and can flag reused or compromised passwords so you can fix them systematically.",
      ]},
      { type: "h2", text: "Choosing and setting up" },
      { type: "ol", items: [
        "Pick a reputable manager: Bitwarden (free tier is genuinely good), 1Password, iCloud Keychain (if you are all-Apple), or Proton Pass. Avoid obscure 'free password saver' apps — they are a new attack surface.",
        "Create a strong master passphrase — four or five unrelated words is fine — and never reuse it anywhere else.",
        "Enable two-factor authentication on the manager itself, ideally with an authenticator app or hardware key rather than SMS.",
        "Import or save passwords gradually: start with email, banking and anything financial, then work through the rest over a few weeks. You do not have to migrate everything in one night.",
        "Turn on breach monitoring if the manager offers it, and run its password-health audit quarterly.",
      ]},
      { type: "h2", text: "The honest trade-offs" },
      {
        type: "p",
        text: "A password manager concentrates risk: whoever unlocks your vault owns your accounts. Mitigate it — strong master passphrase, MFA on the vault, no cloud sync of the master password, and a recovery kit stored somewhere safe. The alternative — reusing passwords across accounts — carries a far worse risk profile for almost everyone.",
      },
      {
        type: "callout",
        title: "Do this week",
        text: "Change your email password first — it is the recovery path for everything else — then enable MFA on it. Install a manager, secure the email account inside it, and let the manager generate everything from there. Two hours of setup removes the largest single cause of account takeovers.",
      },
      {
        type: "p",
        text: "Passwords were designed for a world without managers. That world no longer exists; the manager is not a convenience but the baseline.",
      },
    ],
    references: [
      { label: "Bitwarden — official site and security whitepaper", url: "https://bitwarden.com/" },
      { label: "FTC Consumer Advice — Using password managers", url: "https://consumer.ftc.gov/articles/using-password-managers" },
      { label: "NIST SP 800-63B — Digital Identity Guidelines (authentication and memorised secrets)", url: "https://pages.nist.gov/800-63-3/sp800-63b.html" },
    ],
  },
  {
    slug: "whatsapp-security-checklist",
    title: "Securing WhatsApp: two-step verification, linked devices and scam-proof habits",
    subtitle:
      "WhatsApp is both a lifeline and an attack surface. The settings that matter take ten minutes to configure.",
    excerpt:
      "Two-step verification, linked-device hygiene and message-level scepticism cover almost every WhatsApp attack in circulation.",
    category: "Online Safety Guides",
    kind: "guide",
    publishedAt: "2026-08-25",
    readMinutes: 6,
    author: "LOOKSY Security Desk",
    image: {
      src: `${INSIGHTS}/whatsapp-security-guide.svg`,
      alt: "Illustration of a smartphone with a shield and linked device icons",
    },
    tags: ["WhatsApp", "messaging security", "2FA", "account takeover", "India"],
    body: [
      {
        type: "p",
        text: "India's I4C advisory this year documented WhatsApp account takeovers spreading through malicious files, and 'Boss Scam' frauds lean on WhatsApp impersonation. WhatsApp itself is encrypted end-to-end — the risks are not in the message content but in the account around it: session hijacking, SIM swaps, malicious files and impersonation. The fixes are settings and habits, not fear.",
      },
      { type: "h2", text: "The ten-minute lockdown" },
      { type: "ol", items: [
        "Enable two-step verification: Settings → Account → Two-step verification. Set a PIN only you know — this blocks most SIM-swap and session-based takeovers cold.",
        "Audit Linked Devices: Settings → Linked Devices. Every entry should be a device you own. Remove anything unfamiliar immediately — a stranger's linked session reads all your messages.",
        "Lock the app: enable fingerprint or face unlock so a borrowed or unlocked phone does not expose your chats.",
        "Tighten privacy: Settings → Privacy — limit Last Seen, Profile Photo, About and read receipts to 'My Contacts' or 'Nobody', and set 'Who can add me' to contacts.",
        "Turn off cloud backups you do not control, or ensure the backup is encrypted — an unencrypted Google Drive/iCloud backup is readable by anyone who compromises that account.",
      ]},
      { type: "h2", text: "Message-level scepticism" },
      { type: "ul", items: [
        "Never open .zip, .exe or document files arriving via chat — especially 'account statements', 'RBI' or 'MCA' notices, which are the exact lures in the current I4C-reported campaign.",
        "Verify unusual requests by calling the person on a number you already have — voice notes and cloned numbers cannot be trusted for identity.",
        "Be alert to 'forward this to your finance manager' requests: they are a propagation mechanism for both malware and payment fraud.",
        "Check sender identity beyond the display name: in groups especially, confirm who is actually posting before acting on instructions.",
      ]},
      { type: "h2", text: "If your account is taken over" },
      {
        type: "p",
        text: "Log out all linked devices from a clean device, re-register your number with two-step verification enabled, and warn your contacts — hijacked accounts auto-message everyone in the list, so your contacts are the next targets. Report the incident at cybercrime.gov.in or dial 1930.",
      },
      {
        type: "callout",
        title: "The rule that covers everything",
        text: "WhatsApp is a trusted channel, which is exactly why attackers love it. Trust the channel for convenience — never for verification. Any money, credential or 'open this file' request gets confirmed through a second, independent channel every single time.",
      },
    ],
    references: [
      { label: "WhatsApp — Two-step verification help", url: "https://faq.whatsapp.com/1920868972883608" },
      { label: "WhatsApp — Linked devices help", url: "https://faq.whatsapp.com/1317564962315842" },
      { label: "PIB: I4C advisory on WhatsApp account takeover via malicious files", url: "https://www.pib.gov.in/PressReleasePage.aspx?PRID=2295889&lang=1&reg=1" },
    ],
  },
];

const CATEGORIES = [
  "Phishing & Scams",
  "QR Code Scams",
  "Malware & Ransomware",
  "Data Breaches",
  "Privacy & Identity Theft",
  "Cybersecurity News & Vulnerabilities",
  "Online Safety Guides",
];


ARTICLES.push(...EXTRA_ARTICLES);

export { ARTICLES, CATEGORIES };
