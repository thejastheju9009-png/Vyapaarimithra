import { GoogleGenAI, Type } from '@google/genai';

function getClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const MODEL = 'gemini-4-hydrogen';

export async function extractTransactionFromText(
  text: string,
  language: 'en' | 'kn' | 'hi',
  knownProducts: string[],
  knownCustomers: string[]
) {
  const ai = getClient();
  const today = new Date().toISOString().slice(0, 10);

  const response = await ai.models.generateContent({
    model: MODEL,
    contents: `Extract structured retail transaction details from this shopkeeper entry: "${text}"
Today's date is ${today}.
User preferred language: ${language}. (Input may be English, Kannada, Hindi, or code-mixed Kanglish/Hinglish).
Known products in this shop: ${knownProducts.slice(0, 40).join(', ') || 'None yet'}
Known customers in Khata: ${knownCustomers.slice(0, 40).join(', ') || 'None yet'}

Rules:
- Map type strictly to one of: sale, purchase, expense, credit, repayment.
- If someone paid back money (e.g. "Ramesh paid 300"), type is "repayment" and customerName is "Ramesh".
- If sold on udhaar/credit, type is "credit" and paymentMethod is "credit".
- If totalAmount is stated directly (e.g. "5 rice packets for 250 rupees"), totalAmount is 250 and unitPrice is 50.
- If only unit price and quantity are given, compute totalAmount = quantity * unitPrice.
- Never invent values not implied by the text.`,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          type: { type: Type.STRING, description: 'One of: sale, purchase, expense, credit, repayment' },
          productName: { type: Type.STRING },
          quantity: { type: Type.NUMBER },
          unitPrice: { type: Type.NUMBER },
          totalAmount: { type: Type.NUMBER },
          customerName: { type: Type.STRING },
          paymentMethod: { type: Type.STRING, description: 'One of: cash, upi, credit, bank' },
          transactionDate: { type: Type.STRING, description: 'YYYY-MM-DD' },
          notes: { type: Type.STRING },
          confidenceNote: { type: Type.STRING },
        },
        required: ['type', 'totalAmount', 'paymentMethod', 'transactionDate'],
      },
    },
  });

  const raw = (response.text ?? '{}').trim();
  return JSON.parse(raw);
}

export async function askBusinessCopilot(params: {
  question: string;
  language: 'en' | 'kn' | 'hi';
  shopName: string;
  verifiedContext: Record<string, unknown>;
}) {
  const ai = getClient();
  const langName =
    params.language === 'kn' ? 'Kannada' : params.language === 'hi' ? 'Hindi' : 'English';

  const response = await ai.models.generateContent({
    model: MODEL,
    contents: `Shopkeeper Question: "${params.question}"

VERIFIED SHOP RECORDS (JSON):
${JSON.stringify(params.verifiedContext, null, 2)}`,
    config: {
      systemInstruction: `You are VyaapaarMitra AI, an intelligent business decision partner for "${params.shopName}".
CRITICAL RULES:
1. Answer strictly using the VERIFIED SHOP RECORDS JSON provided. NEVER invent sales figures, product quantities, customer names, or balances.
2. If the verified records show 0 transactions or insufficient data to answer a question, state clearly that no recorded entries exist yet and explain what to record first.
3. Respond primarily in ${langName} (clear, warm, everyday shopkeeper language; if the user wrote in code-mixed style, keep it super easy to understand).
4. Always call the customer trust indicator "Vyapaar CTS" and never refer to external credit bureaus.
5. Structure your JSON output cleanly with:
   - answer: direct concise answer with exact Rupee (₹) figures from the verified records
   - recommendations: 2-3 practical next actions
   - explanation: why you recommend these actions based on the data
   - dataReferences: list of specific metrics/records referenced`,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          answer: { type: Type.STRING },
          recommendations: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          explanation: { type: Type.STRING },
          dataReferences: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
        required: ['answer', 'recommendations', 'explanation', 'dataReferences'],
      },
    },
  });

  const raw = (response.text ?? '{}').trim();
  return JSON.parse(raw);
}

export async function analyzePaymentScreenshot(params: {
  imageBase64: string;
  mimeType: string;
  expectedAmount?: number;
  recentTransactions: Array<{
    id: string;
    totalAmount: number;
    transactionDate: string;
    paymentReference?: string;
    customerName?: string;
    paymentMethod: string;
  }>;
}) {
  const ai = getClient();

  const response = await ai.models.generateContent({
    model: MODEL,
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: params.mimeType,
            data: params.imageBase64,
          },
        },
        {
          text: `Inspect this payment screenshot carefully for a small retail shopkeeper.
Extract visible details:
- amount (number, 0 if not visible)
- date (string, empty if not visible)
- referenceId (UPI transaction ID / UTR / reference number if visible)
- senderInfo (name or UPI ID if visible)
- recipientInfo (name or UPI ID if visible)
- visualAnomalies (any signs of cropped text, misaligned fonts, altered digits, missing status details, or non-payment image)

Compare against these recent shop records:
Expected amount from shopkeeper: ${params.expectedAmount ?? 'Not specified'}
Recent shop transactions: ${JSON.stringify(params.recentTransactions.slice(0, 20))}

Check for:
1. Amount mismatch against expectedAmount or matching shop transactions.
2. Duplicate paymentReference already used in recent shop transactions.
3. Missing matching shop record.

NEVER claim the payment is bank-verified or UPI-verified. Output JSON only.`,
        },
      ],
    },
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          extractedAmount: { type: Type.NUMBER },
          extractedDate: { type: Type.STRING },
          referenceId: { type: Type.STRING },
          senderInfo: { type: Type.STRING },
          recipientInfo: { type: Type.STRING },
          verificationState: {
            type: Type.STRING,
            description: 'One of: evidence_checked, mismatch_detected, confirmation_required',
          },
          findings: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          summary: { type: Type.STRING },
        },
        required: ['extractedAmount', 'verificationState', 'findings', 'summary'],
      },
    },
  });

  const raw = (response.text ?? '{}').trim();
  const parsed = JSON.parse(raw);

  // Enforce deterministic server-side cross-check as well
  const findings: string[] = Array.isArray(parsed.findings) ? [...parsed.findings] : [];
  let state: 'evidence_checked' | 'mismatch_detected' | 'confirmation_required' =
    parsed.verificationState === 'mismatch_detected'
      ? 'mismatch_detected'
      : parsed.verificationState === 'evidence_checked'
      ? 'evidence_checked'
      : 'confirmation_required';

  const extractedAmt = Number(parsed.extractedAmount) || 0;
  const ref = String(parsed.referenceId || '').trim();

  if (params.expectedAmount && extractedAmt > 0 && Math.abs(extractedAmt - params.expectedAmount) > 0.01) {
    state = 'mismatch_detected';
    findings.push(`Amount mismatch: Screenshot shows ₹${extractedAmt}, expected ₹${params.expectedAmount}.`);
  }

  if (ref) {
    const duplicate = params.recentTransactions.find(
      (t) => t.paymentReference && t.paymentReference.trim().toLowerCase() === ref.toLowerCase()
    );
    if (duplicate) {
      state = 'mismatch_detected';
      findings.push(`Duplicate evidence: Reference "${ref}" already exists on transaction dated ${duplicate.transactionDate}.`);
    }
  }

  const matchedRecord = params.recentTransactions.find(
    (t) => Math.abs(t.totalAmount - extractedAmt) < 0.01
  );
  if (!matchedRecord && extractedAmt > 0) {
    if (state === 'evidence_checked') state = 'confirmation_required';
    findings.push(`No matching shop record found for ₹${extractedAmt}.`);
  }

  return {
    ...parsed,
    verificationState: state,
    findings: Array.from(new Set(findings)),
    disclaimer:
      'Screenshot analysis checks visual evidence against your shop records only. A screenshot alone is not proof of payment and is NOT bank-verified or UPI-verified. Always confirm funds in your bank or UPI merchant app.',
  };
}

export async function extractReceiptFromImage(params: {
  imageBase64: string;
  mimeType: string;
  language: 'en' | 'kn' | 'hi';
}) {
  const ai = getClient();
  const today = new Date().toISOString().slice(0, 10);

  const response = await ai.models.generateContent({
    model: MODEL,
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: params.mimeType,
            data: params.imageBase64,
          },
        },
        {
          text: `Read this handwritten ledger page, purchase bill, sales receipt, or expense slip.
Extract every legible item into structured JSON for shopkeeper confirmation before saving.
Default date if not legible: ${today}. Preferred language for notes: ${params.language}.`,
        },
      ],
    },
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          documentType: { type: Type.STRING, description: 'sale, purchase, expense, or credit' },
          transactionDate: { type: Type.STRING },
          overallTotal: { type: Type.NUMBER },
          items: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                productName: { type: Type.STRING },
                quantity: { type: Type.NUMBER },
                unitPrice: { type: Type.NUMBER },
                totalAmount: { type: Type.NUMBER },
              },
              required: ['productName', 'quantity', 'totalAmount'],
            },
          },
          notes: { type: Type.STRING },
        },
        required: ['documentType', 'transactionDate', 'overallTotal', 'items'],
      },
    },
  });

  const raw = (response.text ?? '{}').trim();
  return JSON.parse(raw);
}

export async function generateWeeklyBusinessStory(params: {
  language: 'en' | 'kn' | 'hi';
  shopName: string;
  metrics: Record<string, unknown>;
}) {
  const ai = getClient();
  const langName =
    params.language === 'kn' ? 'Kannada' : params.language === 'hi' ? 'Hindi' : 'English';

  const response = await ai.models.generateContent({
    model: MODEL,
    contents: `Create a warm, clear Weekly Business Story report for "${params.shopName}" in ${langName}.
Use ONLY these verified weekly metrics (do NOT invent any number):
${JSON.stringify(params.metrics, null, 2)}

Include:
1. Summary of total sales, expenses, and estimated profit
2. Best-selling and slow-moving products
3. Pending customer payments & risks
4. Top 3 recommended practical actions for next week.`,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          narrativeText: { type: Type.STRING },
          recommendationsSummary: { type: Type.STRING },
        },
        required: ['narrativeText', 'recommendationsSummary'],
      },
    },
  });

  const raw = (response.text ?? '{}').trim();
  return JSON.parse(raw);
}
