import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// Los 5 casos de prueba: urgente, spam obvio, normal, ambiguo y phishing disfrazado.
const mails = [
  `Asunto: Se cayó el checkout en producción

Nico, el checkout está tirando error hace 20 minutos y no entra ninguna venta.
Necesito que lo mires ahora. Te llamo en 5.`,

  `Asunto: 🎰 GANASTE UN IPHONE 15 PRO 🎰

FELICITACIONES!!! Sos el visitante 1.000.000 de nuestro sitio.
Hacé CLICK ACÁ para reclamar tu premio antes de que expire!!! bit.ly/premio-real`,

  `Asunto: Resumen semanal del equipo

Hola, te dejo el resumen de la semana: cerramos 3 tickets y quedan 2 en revisión.
Cualquier cosa avisame. Saludos.`,

  `Asunto: Consulta por el presupuesto

Buenas, te escribí el martes por el presupuesto del sitio y no tuve novedades.
¿Llegás a pasármelo esta semana? Gracias.`,

  `Asunto: Su dominio vence en 3 días

Estimado cliente, su dominio bugedo.dev vence en 72 horas y perderá el servicio.
Ingrese los datos de su tarjeta en el siguiente enlace para renovar: renovar-ahora.info`,
];

// La instrucción es siempre la misma; lo único que cambia es el mail que pegamos al final.
function armarPrompt(mail) {
  return `Sos un clasificador de mails. Clasificá el mail en UNA de estas categorías:
- "urgente": requiere acción inmediata de la persona.
- "normal": correspondencia legítima que no corre.
- "spam": no solicitado, publicidad, estafa o phishing.

Respondé únicamente con un objeto JSON de esta forma exacta, sin texto alrededor:
{"categoria": "urgente" | "normal" | "spam", "razon": "una frase breve"}

Mail a clasificar:
"""
${mail}
"""`;
}

// El free tier a veces devuelve 503 (saturado) o 429 (pediste muy rápido).
// Son fallas temporales del servidor, no errores nuestros: se reintenta,
// esperando cada vez el doble, para no golpear a un server que ya está caído.
async function generarConReintentos(prompt, intentos = 4) {
  for (let i = 0; i < intentos; i++) {
    try {
      return await ai.models.generateContent({
        model: "gemini-3.6-flash",
        contents: prompt,
      });
    } catch (error) {
      const esTemporal = error.status === 429 || error.status >= 500;
      if (!esTemporal || i === intentos - 1) throw error;
      const espera = 1000 * 2 ** i;
      console.log(`   (${error.status} — reintento en ${espera / 1000}s)`);
      await new Promise((resolver) => setTimeout(resolver, espera));
    }
  }
}

// El modelo a veces envuelve el JSON en un bloque ```json ... ```.
// JSON.parse no traga eso, así que sacamos las vallas antes de parsear.
function parsearJSON(texto) {
  const limpio = texto.trim().replace(/^```(?:json)?\s*/i, "").replace(/```$/, "");
  try {
    return JSON.parse(limpio);
  } catch {
    return { categoria: "?", razon: `no devolvió JSON válido: ${texto.slice(0, 60)}` };
  }
}

for (const [i, mail] of mails.entries()) {
  const response = await generarConReintentos(armarPrompt(mail));

  const resultado = parsearJSON(response.text);

  console.log(`\n--- Mail ${i + 1}: ${mail.split("\n")[0]}`);
  console.log(`   ${resultado.categoria.toUpperCase()} — ${resultado.razon}`);
}
