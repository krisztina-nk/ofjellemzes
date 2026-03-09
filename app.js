const STORAGE_KEY = "osztalyfonoki-jellemzes-form";

const form = document.getElementById("characterizationForm");
const previewContent = document.getElementById("previewContent");
const downloadButton = document.getElementById("downloadButton");
const copyButton = document.getElementById("copyButton");
const resetButton = document.getElementById("resetButton");
const generateButton = document.getElementById("generateButton");
const statusBar = document.getElementById("statusBar");
const emptyStateTemplate = document.getElementById("emptyStateTemplate");

const fields = [...form.elements].filter((element) => element.name);
let generatedText = "";
let generatedModel = "";

function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function nl2br(value) {
  return escapeHtml(value).replaceAll("\n", "<br />");
}

function formatDate(value) {
  if (!value) {
    return "";
  }

  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("hu-HU", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(date);
}

function formDataToObject() {
  const data = Object.fromEntries(new FormData(form).entries());

  Object.keys(data).forEach((key) => {
    if (typeof data[key] === "string") {
      data[key] = data[key].trim();
    }
  });

  return data;
}

function hasMeaningfulData(data) {
  return Object.entries(data).some(([key, value]) => key !== "documentType" && value);
}

function countMeaningfulFields(data) {
  return Object.entries(data).filter(
    ([key, value]) => key !== "documentType" && value
  ).length;
}

function createMetaItem(label, value) {
  if (!value) {
    return "";
  }

  return `
    <div class="meta-item">
      <span>${escapeHtml(label)}</span>
      <strong>${escapeHtml(value)}</strong>
    </div>
  `;
}

function createSection(title, body) {
  if (!body.length) {
    return "";
  }

  return `
    <section class="section-block">
      <h2>${escapeHtml(title)}</h2>
      ${body.join("")}
    </section>
  `;
}

function createParagraph(text) {
  if (!text) {
    return "";
  }

  return `<p>${nl2br(text)}</p>`;
}

function createMergedParagraph(parts) {
  if (!parts.length) {
    return "";
  }

  return `<p>${parts.map((part) => nl2br(part)).join(" ")}</p>`;
}

function createLabelledParagraph(label, text) {
  if (!text) {
    return "";
  }

  return `<p><strong>${escapeHtml(label)}:</strong> ${nl2br(text)}</p>`;
}

function composeIntroduction(data) {
  const segments = [];
  const docType = data.documentType || "Osztályfőnöki jellemzés";
  const studentName = data.studentName || "a tanuló";
  const classGroup = data.classGroup ? `${data.classGroup} osztályos` : "";
  const recipient = data.recipient ? ` a(z) ${data.recipient} részére` : "";

  segments.push(
    `${docType} készült ${studentName}${classGroup ? `, ${classGroup}` : ""} tanulóról${recipient}.`
  );

  if (data.documentGoal) {
    segments.push(`A dokumentum célja: ${data.documentGoal}.`);
  }

  if (data.legalBasis) {
    segments.push(`Az adattovábbítás röviden jelzett jogalapja: ${data.legalBasis}.`);
  }

  return createMergedParagraph(segments);
}

function composeObservationSummary(data) {
  const parts = [];

  if (data.reason) {
    parts.push(`A jellemzés elkészítésének oka: ${data.reason}.`);
  }

  if (data.problemCause) {
    parts.push(`A probléma hátterében az alábbi okok vagy körülmények feltételezhetők: ${data.problemCause}.`);
  }

  if (data.problemManifestation) {
    parts.push(`A probléma az iskolai működésben az alábbi módon nyilvánul meg: ${data.problemManifestation}.`);
  }

  if (data.timeline) {
    parts.push(`Az események időrendben a következőképpen foglalhatók össze: ${data.timeline}.`);
  }

  if (data.absences) {
    parts.push(`A hiányzások és késések alakulása: ${data.absences}.`);
  }

  if (data.absenceReasons) {
    parts.push(`A hiányzások hátterében feltételezhető vagy jelzett okok: ${data.absenceReasons}.`);
  }

  return createMergedParagraph(parts);
}

function composeAcademicSummary(data) {
  const parts = [];

  if (data.academicOverview) {
    parts.push(`Tanulmányi teljesítmény: ${data.academicOverview}.`);
  }

  if (data.taskAwareness) {
    parts.push(`Feladattudata a következőképpen jellemezhető: ${data.taskAwareness}.`);
  }

  if (data.learningSkills) {
    parts.push(`A tanulási készségek jellemzése: ${data.learningSkills}.`);
  }

  if (data.attention) {
    parts.push(`A figyelem és a végrehajtó funkciók terén megfigyelhető: ${data.attention}.`);
  }

  if (data.motivation) {
    parts.push(`A motivációval kapcsolatban az alábbi tapasztalatok rögzíthetők: ${data.motivation}.`);
  }

  if (data.pedagogicalSupport) {
    parts.push(`Az eddig biztosított pedagógiai támogatás és annak hatása: ${data.pedagogicalSupport}.`);
  }

  return createMergedParagraph(parts);
}

function composeBehaviorSummary(data) {
  const parts = [];

  if (data.behaviorInClass) {
    parts.push(`Órai magatartása: ${data.behaviorInClass}.`);
  }

  if (data.behaviorInBreaks) {
    parts.push(`Szünetekben tanúsított magatartása: ${data.behaviorInBreaks}.`);
  }

  if (data.diligence) {
    parts.push(`Szorgalma: ${data.diligence}.`);
  }

  if (data.behavior) {
    parts.push(`Általános magatartási jellemzői: ${data.behavior}.`);
  }

  if (data.peerRelations) {
    parts.push(`Kortárskapcsolatok: ${data.peerRelations}.`);
  }

  if (data.adultRelations) {
    parts.push(`A pedagógusokhoz, felnőttekhez fűződő kapcsolatok: ${data.adultRelations}.`);
  }

  if (data.strengths) {
    parts.push(`Erősségek és védőfaktorok: ${data.strengths}.`);
  }

  return createMergedParagraph(parts);
}

function composeFamilySummary(data) {
  const parts = [];

  if (data.household) {
    parts.push(`A háztartás összetételével kapcsolatban az alábbi információk állnak rendelkezésre: ${data.household}.`);
  }

  if (data.parentContact) {
    parts.push(`A szülőkkel való kapcsolattartás az alábbi módon jellemezhető: ${data.parentContact}.`);
  }

  if (data.familyCooperation) {
    parts.push(`Az iskolával való családi együttműködés jellemzői: ${data.familyCooperation}.`);
  }

  if (data.crisis) {
    parts.push(`Krízisre vagy fokozott terhelésre utaló körülmények: ${data.crisis}.`);
  }

  if (data.familyStrengths) {
    parts.push(`A család erőforrásai és megtartó tényezői: ${data.familyStrengths}.`);
  }

  return createMergedParagraph(parts);
}

function composeHealthSummary(data) {
  const parts = [];

  if (data.health) {
    parts.push(`Az iskolai működést befolyásoló egészségügyi tényezők: ${data.health}.`);
  }

  if (data.mentalState) {
    parts.push(`Pszichés terheltségre utaló megfigyelések: ${data.mentalState}.`);
  }

  if (data.previousCare) {
    parts.push(`Korábbi ellátások, fejlesztések, terápiás vagy szakmai támogatások: ${data.previousCare}.`);
  }

  return createMergedParagraph(parts);
}

function composeInterventionSummary(data) {
  const parts = [];

  if (data.teacherSteps) {
    parts.push(`Az osztályfőnök által megtett lépések: ${data.teacherSteps}.`);
  }

  if (data.parentSteps) {
    parts.push(`A szülő által megtett lépések: ${data.parentSteps}.`);
  }

  if (data.interventions) {
    parts.push(`Az intézmény részéről tett korábbi lépések: ${data.interventions}.`);
  }

  if (data.professionalContacts) {
    parts.push(`Korábbi szakmai kapcsolatok és egyeztetések: ${data.professionalContacts}.`);
  }

  if (data.requestedHelp) {
    parts.push(`A jelen dokumentumban kért segítség: ${data.requestedHelp}.`);
  }

  if (data.shortTermGoals) {
    parts.push(`Rövid távú célok: ${data.shortTermGoals}.`);
  }

  if (data.midTermGoals) {
    parts.push(`Középtávú célok: ${data.midTermGoals}.`);
  }

  if (data.responsibles) {
    parts.push(`Felelősök, határidők és a követés módja: ${data.responsibles}.`);
  }

  return createMergedParagraph(parts);
}

function composeRiskSummary(data) {
  const parts = [];

  if (data.riskLevel) {
    parts.push(`A veszélyeztetettség megítélése: ${data.riskLevel}.`);
  }

  if (data.urgency) {
    parts.push(`A helyzet sürgősségi besorolása: ${data.urgency}.`);
  }

  if (data.riskNotes) {
    parts.push(`A kockázati tényezők és azok indoklása: ${data.riskNotes}.`);
  }

  if (data.parentNotification) {
    parts.push(`A szülői tájékoztatás ténye vagy annak indoka: ${data.parentNotification}.`);
  }

  if (data.urgentActions) {
    parts.push(`Azonnali értesítés vagy hatósági intézkedés: ${data.urgentActions}.`);
  }

  return createMergedParagraph(parts);
}

function buildMetaGrid(data, formattedDate) {
  return `
    <div class="meta-grid">
      ${createMetaItem("Tanuló", data.studentName)}
      ${createMetaItem("Osztály", data.classGroup)}
      ${createMetaItem("Dátum", formattedDate)}
      ${createMetaItem("Címzett", data.recipient)}
      ${createMetaItem("Intézmény", data.institutionName)}
      ${createMetaItem("Iktatószám", data.caseNumber)}
    </div>
  `;
}

function buildMetaTable(data, formattedDate) {
  const items = [
    ["Tanuló", data.studentName],
    ["Osztály", data.classGroup],
    ["Dátum", formattedDate],
    ["Címzett", data.recipient],
    ["Intézmény", data.institutionName],
    ["Iktatószám", data.caseNumber],
  ].filter(([, value]) => value);

  if (!items.length) {
    return "";
  }

  const rows = [];
  for (let index = 0; index < items.length; index += 2) {
    const [leftLabel, leftValue] = items[index];
    const right = items[index + 1];
    rows.push(`
      <tr>
        <td>
          <div class="meta-label">${escapeHtml(leftLabel)}</div>
          <div class="meta-value">${escapeHtml(leftValue)}</div>
        </td>
        <td>
          ${
            right
              ? `<div class="meta-label">${escapeHtml(right[0])}</div><div class="meta-value">${escapeHtml(right[1])}</div>`
              : ""
          }
        </td>
      </tr>
    `);
  }

  return `<table class="meta-table"><tbody>${rows.join("")}</tbody></table>`;
}

function buildDocumentBody(data, options = {}) {
  const { forExport = false } = options;
  const title = escapeHtml(data.documentType || "Osztályfőnöki jellemzés");
  const formattedDate = formatDate(data.documentDate);
  const metaHtml = forExport
    ? buildMetaTable(data, formattedDate)
    : buildMetaGrid(data, formattedDate);

  const basicInfoBody = [
    createLabelledParagraph("Születési hely, idő", data.birthData),
    createLabelledParagraph("Oktatási azonosító", data.educationId),
    createLabelledParagraph("Lakóhely / tartózkodási hely", data.studentAddress),
    createLabelledParagraph("Gondviselők", data.guardians),
    createLabelledParagraph("Kapcsolattartási sajátosságok", data.contactNotes),
  ].filter(Boolean);

  const adminBody = [
    createLabelledParagraph("Intézmény címe és elérhetősége", data.institutionContact),
    createLabelledParagraph("OM azonosító", data.institutionOm),
    createLabelledParagraph("Mellékletek", data.attachments),
  ].filter(Boolean);

  return `
    <h1>${title}</h1>
    ${metaHtml}
    ${composeIntroduction(data)}
    ${createSection("Alapadatok", basicInfoBody)}
    ${createSection("Dokumentum és adminisztratív adatok", adminBody)}
    ${createSection("Jelzés oka és tényalapú megfigyelések", [composeObservationSummary(data)].filter(Boolean))}
    ${createSection("Tanulmányi teljesítmény és tanulási működés", [composeAcademicSummary(data)].filter(Boolean))}
    ${createSection("Magatartás, kapcsolatok és beilleszkedés", [composeBehaviorSummary(data)].filter(Boolean))}
    ${createSection("Családi háttér és szociális környezet", [composeFamilySummary(data)].filter(Boolean))}
    ${createSection("Egészségügyi és pszichés tényezők", [composeHealthSummary(data)].filter(Boolean))}
    ${createSection("Korábbi intézkedések és javasolt segítség", [composeInterventionSummary(data)].filter(Boolean))}
    ${createSection("Veszélyeztetettség, sürgősség és lezárás", [composeRiskSummary(data)].filter(Boolean))}
    <section class="signature-block">
      ${createLabelledParagraph("Készítette", data.preparedBy)}
      ${createLabelledParagraph("Jóváhagyta / kiadmányozta", data.approvedBy)}
      ${
        formattedDate
          ? `<p><strong>Keltezés:</strong> ${escapeHtml(formattedDate)}</p>`
          : ""
      }
      <div class="closing-note">
        A dokumentum kizárólag a megjelölt pedagógiai, gyermekvédelmi vagy
        szakszolgálati cél megvalósításához szükséges körben használható fel.
      </div>
    </section>
  `;
}

function buildPreviewHtml(data) {
  if (!hasMeaningfulData(data)) {
    return emptyStateTemplate.innerHTML;
  }

  return buildDocumentBody(data);
}

function buildGeneratedDocumentBody(data, text, options = {}) {
  const { forExport = false } = options;
  const formattedDate = formatDate(data.documentDate);
  const metaHtml = forExport
    ? buildMetaTable(data, formattedDate)
    : buildMetaGrid(data, formattedDate);
  const paragraphs = text
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
    .map((paragraph) => `<p>${nl2br(paragraph)}</p>`)
    .join("");

  return `
    <h1>${escapeHtml(data.documentType || "Osztályfőnöki jellemzés")}</h1>
    ${metaHtml}
    <section class="section-block">
      ${paragraphs}
    </section>
  `;
}

function clearGeneratedText() {
  generatedText = "";
  generatedModel = "";
}

function updatePreview() {
  const data = formDataToObject();
  previewContent.innerHTML = generatedText
    ? buildGeneratedDocumentBody(data, generatedText)
    : buildPreviewHtml(data);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));

  const filledCount = countMeaningfulFields(data);
  if (!filledCount) {
    statusBar.textContent = "A jellemzés automatikusan frissül a kitöltés során.";
    return;
  }

  if (generatedText) {
    statusBar.textContent = generatedModel
      ? `GPT-vel generált jellemzés látható (${generatedModel}).`
      : "GPT-vel generált jellemzés látható.";
    return;
  }

  statusBar.textContent = `${filledCount} mező tartalmaz adatot. Az előnézet frissítve.`;
}

function loadSavedState() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return;
  }

  try {
    const data = JSON.parse(raw);
    fields.forEach((field) => {
      if (Object.hasOwn(data, field.name)) {
        field.value = data[field.name];
      }
    });
  } catch {
    localStorage.removeItem(STORAGE_KEY);
  }
}

function buildWordDocument(data) {
  const title = data.documentType || "Osztályfőnöki jellemzés";
  const fileSafeName = (data.studentName || "jellemzes")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase();

  const html = `
    <!DOCTYPE html>
    <html lang="hu">
      <head>
        <meta charset="UTF-8" />
        <title>${escapeHtml(title)}</title>
        <style>
          body { font-family: Calibri, Arial, sans-serif; color: #222; margin: 32px; }
          h1, h2 { font-family: "Times New Roman", serif; }
          h1 { font-size: 22pt; margin-bottom: 12px; }
          h2 { font-size: 14pt; margin-top: 22px; }
          p, li { font-size: 11pt; line-height: 1.55; }
          .meta-table { width: 100%; border-collapse: collapse; margin: 16px 0 18px; }
          .meta-table td { border: 1px solid #cfcfcf; padding: 8px; vertical-align: top; }
          .meta-label { font-size: 8.5pt; color: #666; text-transform: uppercase; }
          .meta-value { font-size: 11pt; font-weight: 700; }
          .signature-block { margin-top: 20px; padding-top: 14px; border-top: 1px solid #ddd; }
          .closing-note { margin-top: 18px; padding: 10px 12px; border: 1px solid #ddd; background: #f7f7f7; }
        </style>
      </head>
      <body>
        ${
          generatedText
            ? buildGeneratedDocumentBody(data, generatedText, { forExport: true })
            : buildDocumentBody(data, { forExport: true })
        }
      </body>
    </html>
  `;

  return {
    blob: new Blob(["\ufeff", html], {
      type: "application/msword;charset=utf-8",
    }),
    filename: `${fileSafeName || "jellemzes"}.doc`,
  };
}

function triggerDownload() {
  const data = formDataToObject();

  if (!hasMeaningfulData(data)) {
    statusBar.textContent = "A letöltéshez előbb tölts ki legalább néhány mezőt.";
    return;
  }

  const { blob, filename } = buildWordDocument(data);
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);

  statusBar.textContent = `A Word-dokumentum letöltése elindult: ${filename}`;
}

async function copyPreview() {
  const text = previewContent.innerText.trim();
  if (!text) {
    statusBar.textContent = "Nincs másolható szöveg.";
    return;
  }

  try {
    await navigator.clipboard.writeText(text);
    statusBar.textContent = "A generált jellemzés a vágólapra került.";
  } catch {
    statusBar.textContent = "A másolás nem sikerült ebben a böngészőben.";
  }
}

async function generateWithGpt() {
  const data = formDataToObject();

  if (!hasMeaningfulData(data)) {
    statusBar.textContent = "A GPT-generáláshoz előbb tölts ki néhány mezőt.";
    return;
  }

  generateButton.disabled = true;
  generateButton.textContent = "Generálás...";
  statusBar.textContent = "A GPT-alapú jellemzés készül.";

  try {
    const response = await fetch("/.netlify/functions/generate-characterization", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ formData: data }),
    });

    const payload = await response.json();

    if (!response.ok) {
      throw new Error(payload.error || "A generálás nem sikerült.");
    }

    generatedText = payload.text || "";
    generatedModel = payload.model || "";

    if (!generatedText) {
      throw new Error("A válasz nem tartalmazott generált szöveget.");
    }

    previewContent.innerHTML = buildGeneratedDocumentBody(data, generatedText);
    statusBar.textContent = generatedModel
      ? `A GPT-jellemzés elkészült (${generatedModel}).`
      : "A GPT-jellemzés elkészült.";
  } catch (error) {
    clearGeneratedText();
    updatePreview();
    statusBar.textContent = error.message || "A GPT-generálás nem sikerült.";
  } finally {
    generateButton.disabled = false;
    generateButton.textContent = "GPT-vel generálás";
  }
}

function resetForm() {
  form.reset();
  localStorage.removeItem(STORAGE_KEY);
  clearGeneratedText();
  updatePreview();
}

fields.forEach((field) => {
  field.addEventListener("input", () => {
    if (generatedText) {
      clearGeneratedText();
      statusBar.textContent = "Az adatok módosultak, a GPT-jellemzést újra kell generálni.";
    }
    updatePreview();
  });
  field.addEventListener("change", () => {
    if (generatedText) {
      clearGeneratedText();
      statusBar.textContent = "Az adatok módosultak, a GPT-jellemzést újra kell generálni.";
    }
    updatePreview();
  });
});

downloadButton.addEventListener("click", triggerDownload);
copyButton.addEventListener("click", copyPreview);
resetButton.addEventListener("click", resetForm);
generateButton.addEventListener("click", generateWithGpt);

loadSavedState();
updatePreview();
