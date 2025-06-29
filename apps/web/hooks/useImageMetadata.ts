import { useState } from 'react';

const useImageMetadata = () => {
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    const fetchImageMetadata = async (file: File, userMetadata = ""): Promise<{ title: string; tags: string[]; color: string } | null> => {
        try {
            const API_KEY = process.env.NEXT_PUBLIC_OPENAI_API_KEY;

            const toBase64 = (file: File): Promise<string> =>
                new Promise((resolve, reject) => {
                    const reader = new FileReader();
                    reader.readAsDataURL(file);
                    reader.onload = () => resolve(reader.result as string);
                    reader.onerror = (error) => reject(error);
                });

            const base64Image = await toBase64(file);

            const res = await fetch("https://api.openai.com/v1/chat/completions", {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${API_KEY}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    model: "gpt-4o-mini",
                    messages: [
                        {
                            role: "user",
                            content: [
                                {
                                    type: "text",
                                    text: `
Devuelve **SOLO un JSON** de esta imagen. El JSON debe tener tres propiedades:

- \`"title"\`: una frase corta (máx. 100 caracteres) que describa la imagen.
- \`"tags"\`: un array de **hasta 10 etiquetas** relacionadas.  
  **No deben incluir palabras del título (ni en singular, ni en plural, ni variaciones derivadas).**  
  Las etiquetas deben aportar información **complementaria**, no redundante.
- \`"color"\`: el color más visible del **objeto** (no del fondo), usando una de estas opciones:  
  **Rojo, Azul, Amarillo, Verde, Naranja, Violeta, Rosa, Negro, Blanco, Gris, Marrón.**

---

### ✅ Ejemplo correcto:

\`\`\`json
{"title": "Lata de aceitunas verdes con ancla", "tags": ["conserva", "snack", "alimento", "sal", "metal"], "color": "Verde"}
\`\`\`

### ❌ Ejemplo incorrecto (no lo hagas así):

\`\`\`json
{"title": "Lata de aceitunas verdes con ancla", "tags": ["aceituna", "aceitunas", "verde", "lata", "comida"], "color": "Verde"}
\`\`\`

🔴 **Error**: Las etiquetas repiten palabras del título como *aceituna(s)* o *verde*, y no agregan información nueva.

---

// Metadata provided by the user:
${userMetadata}

// Ejemplo de metadatos proporcionados por el usuario:
// "Este objeto es un regalo de cumpleaños para mi padre."

---

No agregues ningún texto adicional. Devuelve **solo el JSON plano**, sin explicaciones, sin saltos de línea ni espacios adicionales.
`,
                                },
                                {
                                    type: "image_url",
                                    image_url: { url: base64Image },
                                },
                            ],
                        },
                    ],
                    max_tokens: 350,
                }),
            });


            const data = await res.json();

            if (res.ok) {
                console.log("API Response:", data); // Log the response for debugging
                const content = data.choices[0]?.message?.content;
                console.log({ content });
                // Validate the content before parsing
                if (content && typeof content === "string") {
                    const parsedContent = JSON.parse(content);
                    return { title: parsedContent.title, tags: parsedContent.tags, color: parsedContent.color };
                } else {
                    throw new Error("Invalid content format in API response.");
                }
            } else {
                console.error("❌ Error:", data);
                setErrorMessage("No se pudo obtener los metadatos de la imagen.");
                return null;
            }
        } catch (error) {
            console.error("❌ Error:", error);
            setErrorMessage("Ocurrió un error inesperado.");
            return null;
        }
    };

    return { fetchImageMetadata, errorMessage };
};

export default useImageMetadata;