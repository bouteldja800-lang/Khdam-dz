import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export const scanIDCard = async (base64Image: string) => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [
        {
          parts: [
            { text: "Extract the First Name, Last Name, and Date of Birth from this Algerian National Identity Card (NIN). Return as JSON." },
            {
              inlineData: {
                mimeType: "image/jpeg",
                data: base64Image.split(',')[1] || base64Image
              }
            }
          ]
        }
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            firstName: { type: Type.STRING },
            lastName: { type: Type.STRING },
            dob: { type: Type.STRING },
            nin: { type: Type.STRING }
          },
          required: ["firstName", "lastName", "dob"]
        }
      }
    });

    return JSON.parse(response.text || "{}");
  } catch (error) {
    console.error("ID Scan Error:", error);
    return null;
  }
};

export const estimateQuote = async (problemDescription: string, profession: string) => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `As an Algerian market expert, provide a realistic price range (in DZD) for the following ${profession} problem: "${problemDescription}". Return a JSON with min, max, and a brief explanation.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            min: { type: Type.NUMBER },
            max: { type: Type.NUMBER },
            explanation: { type: Type.STRING }
          },
          required: ["min", "max", "explanation"]
        }
      }
    });

    return JSON.parse(response.text || "{}");
  } catch (error) {
    console.error("Quote Estimation Error:", error);
    return null;
  }
};
