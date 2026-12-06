export interface GuideStep {
  h: string;
  items: string[];
}

export interface Guide {
  id: string;
  title: string;
  summary: string;
  steps: GuideStep[];
}

export interface Channel {
  name: string;
  detail: string;
  href: string | null;
}

export const GUIDES: Guide[] = [
  {
    id: 'upi-fraud',
    title: 'UPI or payment fraud',
    summary: 'Someone tricked you into paying or approving a transaction.',
    steps: [
      {
        h: 'What happened?',
        items: [
          'You sent money, scanned a QR code, or approved a request you did not recognise — or someone claims they paid you and needs a refund.'
        ]
      },
      {
        h: 'Immediate actions',
        items: [
          "Contact your bank's fraud helpline immediately — speed matters for UPI disputes.",
          'Call 1930 (India\'s cyber fraud helpline) or file at cybercrime.gov.in.',
          'Do NOT share OTPs, UPI PINs or approve collect requests you did not initiate.'
        ]
      },
      {
        h: 'Accounts or services to secure',
        items: [
          'Change your UPI PIN and net-banking password.',
          'Check recent transactions in your bank and UPI apps for unauthorised debits.'
        ]
      },
      {
        h: 'Evidence to preserve',
        items: [
          "Screenshots of the transaction, the scammer's number/UPI ID, chat records, and any QR code used.",
          'Note dates, amounts and transaction reference numbers.'
        ]
      },
      {
        h: 'Where to report',
        items: [
          'National Cyber Crime Reporting Portal: cybercrime.gov.in',
          'Dial 1930 for immediate assistance',
          "Your bank's fraud department and the payment app's support"
        ]
      },
      {
        h: 'What to do next',
        items: [
          'File a dispute with your bank within the dispute window.',
          'Warn family — these scams target many people at once.',
          'If money was sent to a mule account, recovery is possible only if reported fast — do not delay.'
        ]
      }
    ]
  },
  {
    id: 'phishing',
    title: 'Phishing link or fake message',
    summary: 'You received a suspicious link, message or email.',
    steps: [
      {
        h: 'What happened?',
        items: [
          'A message pushed you to click a link or share details — lookalike domain, urgency, or too-good offer.'
        ]
      },
      {
        h: 'Immediate actions',
        items: [
          'Do not click further links or download attachments.',
          'If you entered credentials, change that password immediately everywhere it was reused.',
          'Run the URL through the Threat Scanner before interacting.'
        ]
      },
      {
        h: 'Accounts or services to secure',
        items: [
          'Change passwords for any account you may have entered.',
          'Enable two-factor authentication if not already on.'
        ]
      },
      {
        h: 'Evidence to preserve',
        items: ['Screenshot the full message including sender and URL.', 'Save the suspicious link itself.']
      },
      {
        h: 'Where to report',
        items: [
          "Report phishing emails to the impersonated organisation's abuse address.",
          'File at cybercrime.gov.in if you lost money or data.'
        ]
      },
      {
        h: 'What to do next',
        items: [
          "Watch for follow-up attempts — scammers often call pretending to 'help'.",
          'Verify the sender through official channels, never through the message itself.'
        ]
      }
    ]
  },
  {
    id: 'account-compromise',
    title: 'Compromised account',
    summary: 'Your email, social or bank account was accessed by someone else.',
    steps: [
      {
        h: 'What happened?',
        items: [
          'Someone else logged in or is trying to — unusual activity, password reset emails, or locked-out access.'
        ]
      },
      {
        h: 'Immediate actions',
        items: [
          'Change the password from a trusted device immediately.',
          'Sign out all sessions/devices from account settings.',
          'Enable or reset two-factor authentication.'
        ]
      },
      {
        h: 'Accounts or services to secure',
        items: [
          'Secure your email first — it resets everything else.',
          'Check connected apps and recovery options for tampering.'
        ]
      },
      {
        h: 'Evidence to preserve',
        items: [
          'Screenshots of unfamiliar activity and login alerts.',
          'Note approximate time of compromise.'
        ]
      },
      {
        h: 'Where to report',
        items: [
          "Report to the service provider's support or abuse channel.",
          'File at cybercrime.gov.in if financial loss or impersonation occurred.'
        ]
      },
      {
        h: 'What to do next',
        items: [
          'Check sent items and contacts for messages you did not write.',
          'Assume anything the attacker could see (contacts, files) may be compromised.'
        ]
      }
    ]
  },
  {
    id: 'identity-theft',
    title: 'Identity theft or misuse',
    summary: 'Someone is using your personal details fraudulently.',
    steps: [
      {
        h: 'What happened?',
        items: [
          'Your Aadhaar, PAN, phone number or identity documents are being misused for loans, SIMs or accounts.'
        ]
      },
      {
        h: 'Immediate actions',
        items: [
          'Freeze or flag your credit report / CIBIL if financial accounts are involved.',
          'File a complaint with your telecom provider if a SIM was issued in your name.'
        ]
      },
      {
        h: 'Accounts or services to secure',
        items: [
          'Review all bank accounts, loans and credit cards in your name.',
          'Secure your email and phone number — they anchor identity verification.'
        ]
      },
      {
        h: 'Evidence to preserve',
        items: [
          'Copies of fraudulent applications, statements or communications.',
          'Police complaint reference numbers.'
        ]
      },
      {
        h: 'Where to report',
        items: [
          'cybercrime.gov.in and your local police',
          "Your bank's fraud cell for financial misuse",
          'UIDAI for Aadhaar misuse'
        ]
      },
      {
        h: 'What to do next',
        items: [
          'Monitor accounts and credit reports for months after.',
          'Never share OTPs — legitimate agencies never ask.'
        ]
      }
    ]
  },
  {
    id: 'malware',
    title: 'Malicious app, link or malware',
    summary: 'You installed a suspicious app, clicked a bad link, or device acts strangely.',
    steps: [
      {
        h: 'What happened?',
        items: [
          'Device is slow, pop-ups appear, battery drains, or you installed an app/link you now doubt.'
        ]
      },
      {
        h: 'Immediate actions',
        items: [
          'Disconnect from the internet if you suspect active compromise.',
          'Run a full antivirus scan.',
          'Change important passwords from a different, clean device.'
        ]
      },
      {
        h: 'Accounts or services to secure',
        items: [
          'Revoke suspicious app permissions and uninstall unknown apps.',
          'Check email forwarding rules and saved sessions for tampering.'
        ]
      },
      {
        h: 'Evidence to preserve',
        items: [
          'Screenshot suspicious apps, permissions and pop-ups.',
          'Note what you clicked or installed and when.'
        ]
      },
      {
        h: 'Where to report',
        items: [
          'cybercrime.gov.in',
          "Your device/OS vendor's security reporting channel"
        ]
      },
      {
        h: 'What to do next',
        items: [
          'Keep devices updated and avoid sideloading APKs.',
          'If banking credentials may be exposed, alert your bank immediately.'
        ]
      }
    ]
  },
  {
    id: 'whatsapp',
    title: 'WhatsApp or messaging compromise',
    summary: 'Someone else is using your WhatsApp or messaging account.',
    steps: [
      {
        h: 'What happened?',
        items: [
          'Contacts report strange messages from you, you are logged out, or a verification code was requested.'
        ]
      },
      {
        h: 'Immediate actions',
        items: [
          'Enable two-step verification in WhatsApp settings immediately.',
          'Check Linked Devices and log out anything unfamiliar.'
        ]
      },
      {
        h: 'Accounts or services to secure',
        items: [
          'Re-register your number if the account was taken over.',
          "Warn contacts not to engage with scam messages sent 'from you'."
        ]
      },
      {
        h: 'Evidence to preserve',
        items: ['Screenshots of suspicious messages sent to your contacts.']
      },
      {
        h: 'Where to report',
        items: [
          'WhatsApp in-app reporting for the abusing account.',
          'cybercrime.gov.in for financial scams sent via your account.'
        ]
      },
      {
        h: 'What to do next',
        items: [
          'Never share the 6-digit verification code — WhatsApp never asks for it.',
          "Be alert for follow-up 'friend in need' scams."
        ]
      }
    ]
  },
  {
    id: 'suspicious-payment',
    title: 'Suspicious or disputed payment',
    summary: 'A payment you don\'t recognise, or a merchant demands unusual payment.',
    steps: [
      {
        h: 'What happened?',
        items: [
          "Unrecognised transaction, a merchant demands UPI/gift-card payment, or a 'refund' requires you to pay first."
        ]
      },
      {
        h: 'Immediate actions',
        items: [
          "Do not make any further payment — including 'verification' fees.",
          'Contact your bank immediately to block the card or dispute the transaction.'
        ]
      },
      {
        h: 'Accounts or services to secure',
        items: [
          'Review recent transactions for other unauthorised charges.',
          'Update banking passwords and UPI PIN.'
        ]
      },
      {
        h: 'Evidence to preserve',
        items: [
          'Transaction IDs, screenshots of the merchant/chat, and any payment links.'
        ]
      },
      {
        h: 'Where to report',
        items: ['Your bank\'s fraud cell', 'cybercrime.gov.in', '1930 helpline']
      },
      {
        h: 'What to do next',
        items: [
          'Never pay to receive a refund — that is always a scam.',
          'Verify merchants through official channels before paying.'
        ]
      }
    ]
  }
];

export const CHANNELS: Channel[] = [
  {
    name: 'National Cyber Crime Portal',
    detail: 'File a complaint online — identity theft, financial fraud, social media crimes.',
    href: 'https://cybercrime.gov.in'
  },
  {
    name: '1930 Helpline',
    detail: "Immediate assistance for financial cyber fraud — call or SMS 'HELP' to 7738299899.",
    href: null
  },
  {
    name: 'CERT-In',
    detail: "India's national cyber security agency — vulnerability reporting and advisories.",
    href: 'https://www.cert-in.org.in'
  },
  {
    name: "Your Bank's Fraud Cell",
    detail: 'For card fraud, UPI disputes and unauthorised transactions — contact your bank directly.',
    href: null
  }
];
