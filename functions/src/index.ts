import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { defineSecret } from 'firebase-functions/params';
import { initializeApp } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';

initializeApp();

const openaiApiKey = defineSecret('OPENAI_API_KEY');

// Ceilings are intentionally generous placeholders for a personal-use app;
// tune once real usage patterns are known.
const MONTHLY_IMAGE_ANALYSIS_LIMIT = 200;

interface AIImageAnalysisResult {
  name: string;
  tags?: string[];
  quantity?: number;
}

function currentYearMonth(): string {
  const now = new Date();
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
}

async function checkAndIncrementQuota(uid: string, limit: number): Promise<void> {
  const db = getFirestore();
  const usageRef = db.doc(`users/${uid}/aiUsage/${currentYearMonth()}`);

  await db.runTransaction(async (tx) => {
    const snap = await tx.get(usageRef);
    const count = snap.exists ? (snap.data()?.imageAnalysisCount ?? 0) : 0;

    if (count >= limit) {
      throw new HttpsError(
        'resource-exhausted',
        'Monthly AI usage limit reached. Please try again next month.'
      );
    }

    tx.set(
      usageRef,
      {
        imageAnalysisCount: FieldValue.increment(1),
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );
  });
}

function buildPrompt(extraInfo: string): string {
  return `Analiza esta imagen y proporciona:\n1. Un nombre corto y descriptivo (máximo 50 caracteres)\n2. Entre 3 y 5 etiquetas (tags) relevantes en español para facilitar búsquedas futuras\n3. La cantidad de objetos visibles en la imagen\n\nInformación adicional del usuario sobre el objeto (grabada por voz, puede contener errores gramaticales):\n${extraInfo}\n\nResponde ÚNICAMENTE en formato JSON: {"name": "...", "tags": ["tag1", "tag2", "tag3"], "quantity": 1}\n\nIMPORTANTE:\n- La respuesta debe ser en español (español argentino)\n- El usuario es argentino, así que usa vocabulario argentino cuando sea apropiado\n- La información adicional proviene de grabación de audio, por lo que puede contener errores gramaticales o de transcripción. CORRÍGELOS automáticamente\n- Las palabras que el usuario menciona en la información adicional son las PRIMERAS que le vienen a la mente sobre el objeto. Prioriza incluirlas en el nombre o etiquetas cuando sean relevantes\n- Si las palabras del usuario describen el objeto directamente, úsalas en el nombre\n- Si las palabras del usuario son características adicionales, úsalas como etiquetas\n- Sin embargo, si la información adicional solo sirve como contexto para ayudar a reconocer el objeto (ej: "está en la cocina", "lo compré ayer"), NO incluyas esas palabras en tags/nombre\n- Las etiquetas deben ser palabras clave simples y útiles para búsquedas\n- Las etiquetas NO deben repetir palabras que ya están en el nombre\n- Las etiquetas deben ampliar las posibilidades de búsqueda con términos relacionados, categorías, colores, materiales, usos, etc.\n- Para la cantidad (quantity): cuenta cuántos objetos del mismo tipo hay en la imagen\n- Si el usuario menciona una cantidad en la información adicional (ej: "tres palillos", "3 baterías", "cinco cables"), usa ese número\n- Si no puedes determinar la cantidad con certeza, usa 1 como valor predeterminado\n- La cantidad debe ser un número entero positivo`;
}

export const analyzeItemImage = onCall(
  { secrets: [openaiApiKey] },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'Sign in required.');
    }

    const { imageBase64, extraInfo } = request.data as {
      imageBase64?: string;
      extraInfo?: string;
    };

    if (!imageBase64 || typeof imageBase64 !== 'string') {
      throw new HttpsError('invalid-argument', 'imageBase64 is required.');
    }

    await checkAndIncrementQuota(request.auth.uid, MONTHLY_IMAGE_ANALYSIS_LIMIT);

    const requestPayload = {
      model: 'gpt-4o',
      messages: [
        {
          role: 'user',
          content: [
            { type: 'text', text: buildPrompt(extraInfo ?? '') },
            {
              type: 'image_url',
              image_url: { url: `data:image/jpeg;base64,${imageBase64}` },
            },
          ],
        },
      ],
      max_tokens: 350,
    };

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${openaiApiKey.value()}`,
      },
      body: JSON.stringify(requestPayload),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new HttpsError(
        'internal',
        `OpenAI API request failed with status ${response.status}: ${errorText.substring(0, 300)}`
      );
    }

    const data = (await response.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const content = data.choices?.[0]?.message?.content;

    if (!content) {
      throw new HttpsError('internal', 'No response from OpenAI');
    }

    let jsonString = content.trim();
    if (jsonString.startsWith('```')) {
      jsonString = jsonString.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '').trim();
    }

    const result = JSON.parse(jsonString) as AIImageAnalysisResult;

    return {
      name: result.name || 'Unnamed Item',
      tags: result.tags || [],
      quantity: result.quantity && result.quantity > 0 ? result.quantity : 1,
    };
  }
);
