import axios from 'axios';

// Ensure key is read at call time, not at module load time
const getKey = () => process.env.OPENROUTER_API_KEY;

export const generatePreVisitSummary = async (symptoms: string) => {
  const key = getKey();
  if (!key) {
    console.warn('No OpenRouter API key. Using fallback.');
    return {
      urgencyLevel: 'Medium',
      preVisitSummary: `Chief Complaint: Patient reported symptoms.\n\nUrgency Level: Medium\n\nSuggested Questions:\n1. When did the symptoms start?\n2. Have you experienced this before?\n3. Are you currently on any medication?\n\nNote: AI summary unavailable. Raw symptoms: ${symptoms}`,
      rawSymptoms: symptoms,
    };
  }

  const prompt = `Analyse these symptoms and return a structured response with exactly these sections:
- Urgency Level: (Low / Medium / High)
- Chief Complaint: (one sentence)
- Suggested Questions for Doctor:
  1. (question)
  2. (question)
  3. (question)

Symptoms: ${symptoms}`;

  try {
    const response = await axios.post(
      'https://openrouter.ai/api/v1/chat/completions',
      {
        model: 'google/gemini-2.5-flash',
        messages: [{ role: 'user', content: prompt }],
      },
      {
        headers: {
          Authorization: `Bearer ${key}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': 'http://localhost:3000',
          'X-Title': 'Healthcare Platform',
        },
        timeout: 30000,
      }
    );

    const resultText = response.data.choices[0].message.content as string;

    let urgencyLevel = 'Medium';
    const upper = resultText.toUpperCase();
    if (upper.includes('URGENCY LEVEL: HIGH') || upper.includes('URGENCY: HIGH')) urgencyLevel = 'High';
    else if (upper.includes('URGENCY LEVEL: LOW') || upper.includes('URGENCY: LOW')) urgencyLevel = 'Low';

    return { urgencyLevel, preVisitSummary: resultText, rawSymptoms: symptoms };
  } catch (error: any) {
    console.error('LLM Pre-visit Error:', error?.response?.data || error.message);
    return {
      urgencyLevel: 'Medium',
      preVisitSummary: `AI summary could not be generated. Raw symptoms recorded: ${symptoms}`,
      rawSymptoms: symptoms,
    };
  }
};

export const generatePostVisitSummary = async (notes: string, prescription: string) => {
  const key = getKey();
  if (!key) {
    console.warn('No OpenRouter API key. Using fallback.');
    return `Visit Summary\n\nDoctor's Notes: ${notes}\n\nPrescription / Medication:\n${prescription}\n\nNote: AI summary unavailable. Please contact your doctor for clarification.`;
  }

  const prompt = `Convert these clinical notes into a clear, patient-friendly summary. Use simple language.

Clinical Notes: ${notes}
Prescription: ${prescription}

Please include:
- What was found / diagnosed
- Medication schedule (if any)
- Follow-up steps
- Any warnings or precautions`;

  try {
    const response = await axios.post(
      'https://openrouter.ai/api/v1/chat/completions',
      {
        model: 'google/gemini-2.5-flash',
        messages: [{ role: 'user', content: prompt }],
      },
      {
        headers: {
          Authorization: `Bearer ${key}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': 'http://localhost:3000',
          'X-Title': 'Healthcare Platform',
        },
        timeout: 30000,
      }
    );

    return response.data.choices[0].message.content as string;
  } catch (error: any) {
    console.error('LLM Post-visit Error:', error?.response?.data || error.message);
    return `Visit Summary (AI unavailable)\n\nDoctor's Notes: ${notes}\n\nPrescription: ${prescription}`;
  }
};
