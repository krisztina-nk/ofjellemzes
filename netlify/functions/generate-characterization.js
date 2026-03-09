"use strict";

const OPENAI_URL = "https://api.openai.com/v1/responses";
const DEFAULT_MODEL = process.env.OPENAI_MODEL || "gpt-4.1-mini";

const FIELD_LABELS = [
  ["documentType", "Dokumentum típusa"],
  ["documentGoal", "A dokumentum célja"],
  ["institutionName", "Intézmény neve"],
  ["institutionOm", "OM azonosító"],
  ["institutionContact", "Intézmény címe és elérhetősége"],
  ["recipient", "Címzett szerv"],
  ["caseNumber", "Iktatószám / ügyiratszám"],
  ["documentDate", "Dátum"],
  ["legalBasis", "Jogalap röviden"],
  ["attachments", "Mellékletek"],
  ["studentName", "Tanuló neve"],
  ["birthData", "Születési hely, idő"],
  ["educationId", "Oktatási azonosító"],
  ["classGroup", "Osztály / évfolyam"],
  ["studentAddress", "Lakóhely / tartózkodási hely"],
  ["guardians", "Gondviselők adatai és elérhetőségei"],
  ["contactNotes", "Kapcsolattartási sajátosságok"],
  ["reason", "Miért készül a jellemzés / jelzés"],
  ["problemCause", "A probléma oka / feltételezett oka"],
  ["problemManifestation", "A probléma megnyilvánulása"],
  ["timeline", "Tények időrendben"],
  ["absences", "Hiányzások, késések"],
  ["absenceReasons", "Hiányzások lehetséges okai"],
  ["academicOverview", "Aktuális tanulmányi kép"],
  ["taskAwareness", "Feladattudat"],
  ["learningSkills", "Tanulási készségek"],
  ["attention", "Figyelem és végrehajtó funkciók"],
  ["motivation", "Motiváció, megerősíthetőség"],
  ["pedagogicalSupport", "Eddigi pedagógiai támogatás"],
  ["behaviorInClass", "Magatartás órán"],
  ["behaviorInBreaks", "Magatartás szünetekben"],
  ["diligence", "Szorgalom"],
  ["behavior", "Általános magatartási összkép"],
  ["peerRelations", "Kortárskapcsolatok"],
  ["adultRelations", "Felnőtt kapcsolatok az iskolában"],
  ["strengths", "Erősségek és védőfaktorok"],
  ["household", "Háztartás összetétele"],
  ["parentContact", "Kapcsolattartás a szülőkkel"],
  ["familyCooperation", "A család együttműködése az iskolával"],
  ["crisis", "Krízishelyzetre vagy terhelésre utaló információk"],
  ["familyStrengths", "Családi erőforrások"],
  ["health", "Egészségügyi tényezők"],
  ["mentalState", "Pszichés terheltség jelei"],
  ["previousCare", "Korábbi ellátások, fejlesztések"],
  ["teacherSteps", "Az osztályfőnök megtett lépései"],
  ["parentSteps", "A szülő által megtett lépések"],
  ["interventions", "Eddigi iskolai intézkedések"],
  ["professionalContacts", "Korábbi szakmai kapcsolatok"],
  ["requestedHelp", "Kért segítség"],
  ["shortTermGoals", "Javasolt rövid távú célok"],
  ["midTermGoals", "Javasolt középtávú célok"],
  ["responsibles", "Felelősök és követés"],
  ["riskLevel", "Veszélyeztetettség megítélése"],
  ["urgency", "Sürgősségi szint"],
  ["riskNotes", "Kockázati tényezők és indoklás"],
  ["parentNotification", "Szülő tájékoztatása"],
  ["urgentActions", "Azonnali értesítés / hatósági lépés"],
  ["preparedBy", "Készítette"],
  ["approvedBy", "Jóváhagyta / kiadmányozta"],
];

const SYSTEM_PROMPT = `
Hivatalos hangvételű, magyar nyelvű osztályfőnöki jellemzést írsz pedagógiai, gyermekvédelmi és szakszolgálati felhasználásra.

Feladatod:
- a kapott adatlapból készíts egy összefüggő, elküldhető dokumentumszöveget;
- a szöveg legyen hivatalos, tiszta nyelvezetű, tárgyilagos és jól szerkesztett;
- a tanuló adatai, magatartása, szorgalma, tanulmányi eredménye, feladattudata, motivációja, a konkrét probléma oka és megnyilvánulása, a szülőkkel való kapcsolattartás, az osztályfőnök által megtett lépések és a szülő által megtett lépések jelenjenek meg, ha az adatlapon szerepelnek.

Kötelező szabályok:
- kizárólag a megadott információból dolgozz;
- ne találj ki hiányzó adatot;
- ne használj felsorolást, számozást, gondolatjeles listát vagy markdown formázást;
- a szöveg folyamatos próza legyen, több bekezdéssel;
- ne legyen sem túl érzelmes, sem túl személyes;
- ne írj meta megjegyzést, ne írj arról, hogy mesterséges intelligencia készítette;
- ne használj diagnosztikus kijelentést, ha azt a bemenet nem tartalmazza egyértelműen;
- ha valami nincs megadva, egyszerűen hagyd ki, ne utalj a hiányára.
`.trim();

function buildPrompt(formData) {
  const lines = FIELD_LABELS.map(([key, label]) => {
    const value = typeof formData[key] === "string" ? formData[key].trim() : "";
    return value ? `${label}: ${value}` : null;
  }).filter(Boolean);

  if (!lines.length) {
    return "";
  }

  return `
Az alábbi adatlap alapján készíts hivatalos hangvételű osztályfőnöki jellemzést magyar nyelven.

Az adatlap:
${lines.join("\n")}
  `.trim();
}

function extractText(responseJson) {
  if (typeof responseJson.output_text === "string" && responseJson.output_text.trim()) {
    return responseJson.output_text.trim();
  }

  const chunks = [];
  for (const item of responseJson.output || []) {
    for (const content of item.content || []) {
      if (content.type === "output_text" && typeof content.text === "string") {
        chunks.push(content.text);
      }
    }
  }

  return chunks.join("\n\n").trim();
}

exports.handler = async function handler(event) {
  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
      },
      body: JSON.stringify({ error: "Csak POST kérés támogatott." }),
    };
  }

  if (!process.env.OPENAI_API_KEY) {
    return {
      statusCode: 500,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
      },
      body: JSON.stringify({
        error: "Hiányzik az OPENAI_API_KEY környezeti változó.",
      }),
    };
  }

  try {
    const parsed = JSON.parse(event.body || "{}");
    const formData = parsed.formData || {};
    const prompt = buildPrompt(formData);

    if (!prompt) {
      return {
        statusCode: 400,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
        },
        body: JSON.stringify({ error: "Nincs elegendő adat a generáláshoz." }),
      };
    }

    const response = await fetch(OPENAI_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: DEFAULT_MODEL,
        instructions: SYSTEM_PROMPT,
        input: prompt,
      }),
    });

    const responseJson = await response.json();

    if (!response.ok) {
      const errorMessage =
        responseJson?.error?.message || "Az OpenAI kérés nem sikerült.";
      return {
        statusCode: response.status,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
        },
        body: JSON.stringify({ error: errorMessage }),
      };
    }

    const text = extractText(responseJson);
    if (!text) {
      return {
        statusCode: 502,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
        },
        body: JSON.stringify({
          error: "Az OpenAI válasza nem tartalmazott felhasználható szöveget.",
        }),
      };
    }

    return {
      statusCode: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
      },
      body: JSON.stringify({
        text,
        model: responseJson.model || DEFAULT_MODEL,
      }),
    };
  } catch (error) {
    return {
      statusCode: 500,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
      },
      body: JSON.stringify({
        error: error.message || "Váratlan szerverhiba történt.",
      }),
    };
  }
};
