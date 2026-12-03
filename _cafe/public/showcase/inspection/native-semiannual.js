// Selected browser components from the qualified Semi-Annual Inspection application.
export const title = "ANSUL R-102 · Semi-Annual Manufacturer Review";
export const sections = [
  {
    "id": "configuration",
    "title": "Identity & field configuration",
    "items": [
      {
        "id": "approved-layout",
        "label": "Current appliances, hood, plenum, ducts, and hazards agree with the approved design or differences are documented."
      },
      {
        "id": "changes-since-service",
        "label": "Changes since the prior service—including moved or replaced equipment—were checked and recorded."
      }
    ]
  },
  {
    "id": "distribution",
    "title": "Distribution & protected hazards",
    "items": [
      {
        "id": "nozzle-position",
        "label": "Each nozzle location, height above its measurement reference, orientation, and aim were measured or otherwise field verified."
      },
      {
        "id": "appliance-lineup",
        "label": "Every protected appliance and opening is represented in the dimensional lineup."
      }
    ]
  }
];
export const sourceRecord = {"id":"ansul-r102-checklist","manufacturer":"ANSUL","document":"Fire Suppression System Checklist, F-2011200","revision":"01","published":"2025-01-22 portal update","url":"https://docs.johnsoncontrols.com/specialhazards/v/u/ANSUL/en-US/ANSUL-Fire-Suppression-System-Checklist/1","access":"official-public","checksum":"","retrieved":"2026-09-29"};
  const STATUS = ["Pass", "Deficient", "N/A", "Not Tested"];
  const normalizeStatus = value => ({ Verified: "Pass", Issue: "Deficient", "Not Applicable": "N/A" })[value] || value || "";

const slug = value => String(value).toLowerCase().replace(/[^a-z]+/g,'-').replace(/(^-|-$)/g,'');
export function escapeHtml(value) { return String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]); }
const esc = escapeHtml, html = escapeHtml;
  function statusButtons(answer) {
    const current = normalizeStatus(answer.status);
    return `<div class="oim-status-buttons" role="group" aria-label="Observed result">${STATUS.map(status => `<button type="button" data-oim-status="${esc(status)}" class="oim-status ${current === status ? "selected" : ""} status-${slug(status)}" aria-pressed="${current === status}">${status}</button>`).join("")}</div>`;
  }


export function itemMarkup(item, answer, linked = false) {
  const hasFinding = () => linked;
  const unrecordedValue = value => !value;
  function renderItem(item, answer, group, record) {
    const status = normalizeStatus(answer.status);
    const value = answer.value;
    const reviewed = answer.reviewedAt ? (answer.reviewedBy || "Not recorded") + " · " + new Date(answer.reviewedAt).toLocaleString() : "";
    const photoCount = (answer.photos || answer.evidence || answer.attachments || []).length;
    const savedDetails = [
      item.recordLabel && !unrecordedValue(value) ? "<small><strong>" + esc(item.recordLabel) + "</strong> " + esc(value) + "</small>" : "",
      String(answer.note || "").trim() ? "<small>" + esc(answer.note) + "</small>" : "",
      photoCount ? "<small>" + photoCount + (photoCount === 1 ? " saved photo" : " saved photos") + "</small>" : ""
    ].join("");
    const findingAction = status && status !== "Pass" ?
      '<button class="secondary small oim-finding-action" type="button" data-oim-create-finding>' + (hasFinding(answer) ? "Open finding" : "Add finding") + "</button>" : "";
    return `<article class="oim-item-v2 ${status ? `has-status status-${slug(status)}` : "unanswered"}" data-oim-item="${esc(item.id)}">
      <div class="oim-item-copy"><p>${esc(item.label)}</p>${reviewed ? `<small>${esc(reviewed)}</small>` : ""}${savedDetails}${findingAction}</div>
      ${statusButtons(answer)}
    </article>`;
  }


  return renderItem(item, answer, [], {});
}
export function findingFields(finding) { return `<label class="span-two">Observed condition<textarea data-finding-field="observedCondition" rows="2" placeholder="What did you find?">${html(finding.observedCondition)}</textarea></label>
        <label class="span-two">Correction / recommendation<textarea data-finding-field="correctiveAction" rows="2" placeholder="What was corrected or needs repair?">${html(finding.correctiveAction)}</textarea></label>`; }