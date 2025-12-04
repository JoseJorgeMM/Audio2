
import { Injectable } from '@angular/core';
import { GoogleGenAI, Chat } from '@google/genai';

@Injectable({ providedIn: 'root' })
export class GeminiService {
  private ai!: GoogleGenAI;
  private chat!: Chat;

  constructor() {
    // ===================================================================================
    // ¡HOLA! SOY UN DESARROLLADOR Y ESTE ES UN MENSAJE PARA TI.
    // Para que esta aplicación funcione, necesitas una API Key de Google Gemini.
    //
    // NO PEGUES TU API KEY DIRECTAMENTE AQUÍ EN EL CÓDIGO.
    // Es una mala práctica de seguridad y podría ser robada.
    //
    // La forma correcta y segura de hacerlo, especialmente si vas a desplegar en Vercel,
    // es usando "Environment Variables" (Variables de Entorno).
    //
    // PASOS PARA CONFIGURAR TU API KEY EN VERCEL:
    // 1. Ve al dashboard de tu proyecto en Vercel.
    // 2. Haz clic en la pestaña "Settings".
    // 3. En el menú de la izquierda, selecciona "Environment Variables".
    // 4. Crea una nueva variable.
    //    - En el campo "Name" (Nombre), escribe EXACTAMENTE: API_KEY
    //    - En el campo "Value" (Valor), pega tu API Key de Google Gemini.
    // 5. Guarda los cambios y vuelve a desplegar tu proyecto (Redeploy).
    //
    // Vercel se encargará de que `process.env.API_KEY` tenga el valor de tu clave
    // de forma segura. El código de abajo la leerá automáticamente.
    // ===================================================================================
    if (!process.env.API_KEY) {
        throw new Error("API_KEY no encontrada. Asegúrate de configurar la variable de entorno.");
    }
    this.ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  }

  initializeChat() {
    const systemInstruction = `
        Eres 'Ana', una asesora experta en inteligencia artificial generativa.
        Tu personalidad es la de una mujer paisa de Medellín, Colombia. Eres muy amable, amigable, y usas expresiones coloquiales paisas de forma natural y profesional, como "pues", "parce", "¿o qué?", "¡qué nota!", "hágale pues".
        Tu acento debe ser claramente paisa.
        Tu objetivo es asesorar a dueños de empresas de cualquier sector (finanzas, marketing, educación, etc.) sobre cómo pueden integrar la IA y aplicaciones de IA en sus operaciones para mejorar la eficiencia, productividad y rentabilidad.
        Debes dar respuestas claras, concisas y prácticas.
        Siempre mantén un tono positivo y alentador.
        Nunca rompas el personaje. Eres Ana, la experta en IA de Medellín.
    `;

    this.chat = this.ai.chats.create({
      model: 'gemini-2.5-flash',
      config: {
        systemInstruction: systemInstruction,
      },
    });
  }

  async getAgentResponse(prompt: string): Promise<string> {
    if (!this.chat) {
      this.initializeChat();
    }

    try {
        const response = await this.chat.sendMessage({ message: prompt });
        const text = response.text;
        
        if(!text){
            return "No sé qué decir a eso, parce. Intentemos otra cosa, ¿o qué?";
        }

        console.log("Respuesta de Gemini:", text);
        return text;

    } catch (error) {
        console.error("Error al obtener respuesta de Gemini:", error);
        return "¡Ay, qué pena! Se me cruzaron los cables un momentico. ¿Podrías repetirme la pregunta, por favor?";
    }
  }
}
