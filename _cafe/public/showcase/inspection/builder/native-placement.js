(function attachFieldDevicePlacement(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.FieldDevicePlacement = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createFieldDevicePlacement() {
  "use strict";

  const authoredSources = new Set([
    "technician-entered", "field-verified", "verified", "sketch-estimate",
    "derived-from-entered-dimensions", "technician-selected"
  ]);
  const placeholderSources = new Set([
    "visual-placeholder", "catalog-template", "workflow-default", "catalog", "template", "default"
  ]);
  const coordinate = value => value !== "" && value != null && String(value).trim() !== "" && Number.isFinite(Number(value));
  const normalizedKind = kind => ({
    nozzleDrop: "nozzle", nozzleDrops: "nozzle", nozzles: "nozzle",
    links: "link", "fusible-link": "link", firestats: "firestat",
    ducts: "duct", appliance: "equipment", appliances: "equipment"
  })[kind] || kind;

  function declaredPlacement(item) {
    const declaration = item?.diagramPlacement;
    const state = declaration && typeof declaration === "object" ? declaration.state : declaration;
    return state === "placed" || state === true ? true : state === "unplaced" || state === false ? false : null;
  }

  function isPlaced(kind, item) {
    if (!item || typeof item !== "object") return false;
    const declared = declaredPlacement(item);
    if (declared !== null) return declared;
    kind = normalizedKind(kind);
    if (kind === "equipment" || kind === "duct") {
      return coordinate(item.x) && authoredSources.has(item.positionSource);
    }
    if (kind === "link") {
      // sketchOffset was authored by the older drawer even before its source
      // label existed. Target assignment alone never establishes placement.
      if (coordinate(item.sketchOffset) && !placeholderSources.has(item.sketchOffsetSource)) return true;
      return item.position === "Measured from Left Hood Edge" && coordinate(item.offset);
    }
    if (kind === "nozzle" || kind === "firestat") {
      if (coordinate(item.hoodOffset) && authoredSources.has(item.hoodOffsetSource)) return true;
      // An intentionally added run has a visual arrangement even when its
      // starting inset was not measured. A composed row's automatic center is
      // only a preview fallback and must not become an authored placement.
      return !item.runVisualFallback && coordinate(item.visualHoodOffset) && Boolean(
        item.spacingRecord && (item.spacingRecord.batchId || Number(item.spacingRecord.count) > 0)
      );
    }
    return false;
  }

  function markPlaced(item, kind, visualOffset) {
    const next = { ...(item || {}), diagramPlacement: "placed" };
    // Optional coordinates are explicitly visual. Callers recording a measured
    // or dragged position use their existing position fields/source labels.
    if (coordinate(visualOffset)) {
      kind = normalizedKind(kind);
      if (kind === "nozzle" || kind === "firestat") next.visualHoodOffset = Number(visualOffset);
      else if (kind === "link") next.visualSketchOffset = Number(visualOffset);
      else if (kind === "equipment" || kind === "duct") next.visualX = Number(visualOffset);
    }
    return next;
  }

  function inventory(scene = {}, options = {}) {
    const result = { all: [], placed: [], unplaced: [], references: [], byKind: {} };
    for (const [kind, collection, name] of [["nozzle", "nozzleDrops", "Nozzle"], ["link", "links", "Fusible link"], ["firestat", "firestats", "Firestat"]]) {
      const group = { all: [], placed: [], unplaced: [] };
      result.byKind[kind] = group;
      (Array.isArray(scene[collection]) ? scene[collection] : []).forEach((item, index) => {
        if (!item || typeof item !== "object") return;
        const entry = { kind, id: String(item.id ?? ""), item, index, placed: isPlaced(kind, item), label: item.label || `${name} ${index + 1}` };
        if (item.reference === true) {
          result.references.push(entry);
          if (options.includeReferences !== true) return;
        }
        // Inactive observed records stay accessible by default, just as in the
        // existing device inventory. They are never silently deleted/hidden.
        if (item.active === false && options.includeInactive === false) return;
        result.all.push(entry); group.all.push(entry);
        const bucket = entry.placed ? "placed" : "unplaced";
        result[bucket].push(entry); group[bucket].push(entry);
      });
    }
    return result;
  }

  return { isPlaced, inventory, markPlaced };
});
