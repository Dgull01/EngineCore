(function attachHoodSketchCore(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.HoodSketchCore = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createHoodSketchCore() {
  "use strict";

  // One front elevation. Horizontal positions use the hood length; vertical
  // spacing remains schematic so unrecorded heights never become measurements.
  const finite = (value, fallback = 0) => value !== "" && value != null && Number.isFinite(Number(value)) ? Number(value) : fallback;
  const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
  const entered = value => value !== "" && value != null && String(value).trim() !== "";
  const number = value => String(Math.round(finite(value) * 100) / 100);
  const escape = value => String(value ?? "").replace(/[&<>"']/g, token => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[token]);
  const schematicSource = source => ["workflow-default", "visual-placeholder", "catalog-template", "catalog", "template", "default"].includes(source);
  const recordedSource = source => ["technician-entered", "field-verified", "verified"].includes(source);
  const lockedSource = source => ["field-verified", "verified"].includes(source);
  const dimensionLabel = (value, source) => !measurement(value) || schematicSource(source) ? "schematic" : `${source === "sketch-estimate" ? "≈" : ""}${number(measurement(value))}`;
  const segmentLabel = (value, source) => schematicSource(source) ? "schematic" : `${source === "sketch-estimate" ? "≈" : ""}${value}`;
  const measurement = value => {
    if (typeof value === "number") return finite(value);
    const text = String(value ?? "").trim();
    const feet = text.match(/(-?\d+(?:\.\d+)?)\s*(?:ft|feet|')/i);
    const inches = text.match(/(-?\d+(?:\.\d+)?)\s*(?:in|["″])/i);
    if (feet) return Number(feet[1]) * 12 + finite(inches?.[1]);
    return finite(text.match(/-?\d+(?:\.\d+)?/)?.[0]);
  };

  function baseGeometry(scene = {}) {
    const left = 82, right = 1118;
    const scale = (right - left) / Math.max(1, measurement(scene.hood?.length) || 120);
    // Schematic features use one 120-inch reference rather than fixed canvas
    // pixels. A common points-per-inch projection then changes hood length
    // without shrinking the short hood's shell, details or vertical spacing.
    const schematicScale = scale / ((right - left) / 120);
    const mountingHeight = measurement(scene.hood?.mountingHeight)>0 ? measurement(scene.hood.mountingHeight) : 72;
    const verticalRatio=.75,verticalScale=scale*verticalRatio;
    const hoodBottom = 300 * schematicScale, floorY = hoodBottom + mountingHeight * verticalScale;
    return { left, right, hoodTop: 205 * schematicScale, hoodBottom, detectionY: 225 * schematicScale, hoodLabelY: 277 * schematicScale, hoodDepthY: 294 * schematicScale, dimensionY: 61 * schematicScale, dimensionLabelY: 50 * schematicScale, dimensionTickTop: 53 * schematicScale, dimensionTickBottom: 69 * schematicScale, applianceTop: floorY - 36 * verticalScale, floorY, scale, schematicScale, verticalRatio, verticalScale, mountingHeight, floorSource: recordedSource(scene.hood?.dimensionSource?.mountingHeight) ? "technician-entered" : "schematic", canvasHeight: Math.max(660 * schematicScale, floorY + 110 * schematicScale) };
  }

  function geometry(scene = {}) {
    const bounds=baseGeometry(scene);
    for(const device of scene.nozzleDrops||[]){const nozzle=standaloneNozzleGeometry(scene,device,bounds);if(nozzle.drawable)bounds.canvasHeight=Math.max(bounds.canvasHeight,nozzle.sourceY+35*bounds.schematicScale,nozzle.tipY+50*bounds.schematicScale,nozzle.endY+50*bounds.schematicScale);}
    if(scene.nozzleDeviceVersion!==1)for(const item of scene.equipment||[])if(!item.nozzleDisabled)nozzleRecords(item).forEach((record,index)=>{if(entered(record.type)||entered(record.height)||entered(record.position)||Object.values(record.sketch||{}).some(entered)){const nozzle=nozzleGeometry(scene,item,index,bounds);bounds.canvasHeight=Math.max(bounds.canvasHeight,nozzle.tipY+50*bounds.schematicScale,nozzle.endY+50*bounds.schematicScale);}});
    return bounds;
  }

  function applianceGeometry(scene = {}, item = {}, options = {}) {
    const bounds=baseGeometry(scene),scale=bounds.scale,verticalScale=bounds.verticalScale;
    const illustrations=options.illustrations||globalThis.FieldEquipmentIllustrations;
    const id=item.catalogId||String(item.type||"custom-appliance").toLowerCase().replace(/\s+/g,"-");
    const overhead=item.overheadEquipment||(/range-six-burner-salamander/.test(id)?"Salamander":/range-six-burner-shelf/.test(id)?"Shelf":"");
    const standaloneOverhead=!overhead&&(id==="salamander"||item.type==="Salamander");
    const catalog=options.catalog||globalThis.FieldEquipmentCatalog;
    const fallbackHeights={"upright-oven":66,"combi-oven":62,"upright-broiler":60,"open-rotisserie":60,rotisserie:66,steamer:60,salamander:20,"stockpot-range":24};
    const catalogHeight=measurement(catalog?.byId?.[id]?.defaultHeight)||fallbackHeights[id]||36;
    const countertopBodyHeight=measurement(catalog?.byId?.[id]?.schematicCountertopBodyHeight)||({griddle:16,"char-grill":16,"radiant-charbroiler":16,"lava-rock-charbroiler":16,"electric-charbroiler":16}[id]||0);
    const countertop=countertopBodyHeight>0;
    const supportId=["shelving-base","cabinet-base","refrigerated-base"].includes(item.supportBase)?item.supportBase:"";
    const actualHeight=!schematicSource(item.dimensionSource?.height)&&measurement(item.height)>0;
    let heightInches=actualHeight?measurement(item.height):countertop?countertopBodyHeight:catalogHeight;
    // Legacy supports already used a 60/40 visual split. Preserve that
    // schematic composition for other categories, without resizing an entered
    // appliance height or turning a selected support into another field record.
    let supportHeightInches=!countertop&&supportId?(actualHeight?measurement(catalog?.byId?.[supportId]?.defaultHeight)||30:heightInches*.6):0;
    if(!countertop&&supportId&&!actualHeight)heightInches*=.4;
    const x=bounds.left+finite(item.x)*scale,width=Math.max(1,measurement(item.width)||24)*scale,height=heightInches*verticalScale;
    const bottom=standaloneOverhead?bounds.floorY-44*verticalScale:bounds.floorY-supportHeightInches*verticalScale;
    const artBox={x,y:bottom-height,width,height};
    const parts=[];
    const baseOptions={systemChoice:options.systemChoice||options.system?.systemChoice||"",burnerCount:item.burnerCount,overheadRenderedSeparately:Boolean(overhead),fitFrontBounds:true,...(countertop?{countertop:true}:{})};
    const profileFor=(catalogId,renderOptions)=>illustrations?.frontProfile?.(catalogId,renderOptions)||{bounds:{x:0,y:0,width:100,height:64},opening:null};
    let cookingSurfaceY=null,cookingSurfaceSource="schematic";
    if(countertop){
      // Align the cooking frame with the closest ordinary range, including its
      // entered height. The art's splash projects above that frame. With no
      // neighboring range, the unchanged 36-inch range silhouette is the datum.
      const neighbors=(scene.equipment||[]).filter(other=>other!==item&&!other.supportBase&&["range","range-oven","range-six-burner-shelf","range-six-burner-salamander"].includes(other.catalogId||String(other.type||"").toLowerCase().replace(/\s+/g,"-")));
      const reference=neighbors.reduce((nearest,other)=>!nearest||Math.abs(finite(other.x)-finite(item.x))<Math.abs(finite(nearest.x)-finite(item.x))?other:nearest,null);
      const referenceHeight=reference&&!schematicSource(reference.dimensionSource?.height)&&measurement(reference.height)>0?measurement(reference.height):36;
      const rangeProfile=profileFor("range",{...baseOptions,countertop:false,overheadRenderedSeparately:true}),rangeFrame=rangeProfile.bounds;
      const rangeCookingOffset=rangeProfile.cookingSurface?(rangeProfile.cookingSurface.y-rangeFrame.y)/rangeFrame.height:7/62;
      const enteredCookingHeight=measurement(item.cookingSurfaceHeight);
      cookingSurfaceY=enteredCookingHeight>0?bounds.floorY-enteredCookingHeight*verticalScale:bounds.floorY-referenceHeight*(1-rangeCookingOffset)*verticalScale;
      if(enteredCookingHeight>0&&!schematicSource(item.dimensionSource?.cookingSurfaceHeight))cookingSurfaceSource="technician-entered";
      const bodyProfile=profileFor(id,baseOptions),bodyFrame=bodyProfile.bounds;
      const bodyCookingOffset=bodyProfile.cookingSurface?(bodyProfile.cookingSurface.y-bodyFrame.y)/bodyFrame.height:5/29;
      artBox.y=cookingSurfaceY-bodyCookingOffset*height;
      supportHeightInches=Math.max(0,(bounds.floorY-artBox.y-height)/verticalScale);
    }
    const addPart=(catalogId,box,renderOptions,part)=>{
      const profile=profileFor(catalogId,renderOptions);
      const entry={catalogId,box,options:renderOptions,nativeBounds:profile.bounds,part};parts.push(entry);
      if(profile.opening){const raw=profile.opening,frame=profile.bounds;entry.opening={x:box.x+(raw.x-frame.x)*box.width/frame.width,y:box.y+(raw.y-frame.y)*box.height/frame.height,width:raw.width*box.width/frame.width,height:raw.height*box.height/frame.height,part,basis:"schematic-art"};entry.opening.centerX=entry.opening.x+entry.opening.width/2;entry.opening.centerY=entry.opening.y+entry.opening.height/2;}
      return entry;
    };
    if(supportId&&supportHeightInches>0)addPart(supportId,{x,y:artBox.y+height,width,height:supportHeightInches*verticalScale},{systemChoice:baseOptions.systemChoice,fitFrontBounds:true},"support");
    const base=addPart(id,artBox,baseOptions,"base");
    if(cookingSurfaceY==null){const profile=profileFor(id,baseOptions);if(profile.cookingSurface)cookingSurfaceY=artBox.y+(profile.cookingSurface.y-profile.bounds.y)*height/profile.bounds.height;}
    let opening=base.opening||null;
    if(overhead==="Salamander"){
      const upperWidth=(measurement(item.overheadWidth)||measurement(item.width)||24)*scale,upperHeight=(measurement(item.overheadHeight)||20)*verticalScale;
      const box={x:x+(width-upperWidth)/2,y:artBox.y-8*verticalScale-upperHeight,width:upperWidth,height:upperHeight};
      const upper=addPart("salamander",box,{systemChoice:baseOptions.systemChoice,fitFrontBounds:true},"overhead");opening=upper.opening||opening;
    }else if(overhead==="Shelf"){
      const upperWidth=(measurement(item.overheadWidth)||measurement(item.width)||24)*scale;
      // Lower the existing shelf intact to the range artwork's upper frame (native y=9).
      const shelfHeight=12*verticalScale,rangeTop=artBox.y+(9-base.nativeBounds.y)*artBox.height/base.nativeBounds.height;
      parts.push({kind:"shelf",part:"overhead",box:{x:x+(width-upperWidth)/2,y:rangeTop-shelfHeight,width:upperWidth,height:shelfHeight}});
    }
    const top=Math.min(...parts.map(part=>part.box.y));
    return {x,y:top,width,height:bounds.floorY-top,artBox,parts,opening,labelY:bounds.floorY+21*bounds.schematicScale,dimensionsY:bounds.floorY+37*bounds.schematicScale,floorY:bounds.floorY,heightInches,heightSource:recordedSource(item.dimensionSource?.height)?"technician-entered":"schematic",countertop,cookingSurfaceY,cookingSurfaceSource,supportHeightInches:supportId?supportHeightInches:0,supportHeightSource:"schematic"};
  }

  // Front-elevation coordinates increase downward. A shelf's board is its
  // top horizontal edge; its two supports descend toward the range below.
  // Both SVG and PDF adapters consume these same segments.
  function shelfSegments(box = {}) {
    const x = finite(box.x), y = finite(box.y), width = Math.max(0, finite(box.width)), height = Math.max(0, finite(box.height));
    const inset = Math.min(3, width / 2);
    return [
      { kind: "board", start: { x, y }, end: { x: x + width, y } },
      ...[x + inset, x + width - inset].map(supportX => ({ kind: "support", start: { x: supportX, y }, end: { x: supportX, y: y + height } }))
    ];
  }

  function ductGeometry(scene = {}, duct = {}) {
    const bounds = geometry(scene), center = bounds.left + finite(duct.x) * bounds.scale;
    const actualWidth = Math.max(1, duct.shape === "Round" ? measurement(duct.diameter) || measurement(duct.width) : measurement(duct.width));
    const s=bounds.schematicScale,width=actualWidth*bounds.scale,height=93*s,top=bounds.hoodTop-height;
    return { center, left: center - width / 2, right: center + width / 2, width, actualWidth, height, top, bottom: bounds.hoodTop, rim:clamp(width*.1,4*s,12*s),detailOffset:10*s,labelY:Math.max(92*s,top-19*s),sizeLabelY:Math.max(106*s,top-5*s),schematicScale:s };
  }

  function nozzleAttachment(scene = {}, device = {}, suppliedBounds = null) {
    const bounds = suppliedBounds || baseGeometry(scene), target = String(device.target || ""), ductId = target.startsWith("duct:") ? target.slice(5) : "";
    const duct = ductId ? (scene.ducts || []).find(item => String(item.id) === ductId) : null;
    const requiresDuct = Boolean(ductId || ["duct-up", "duct45"].includes(device.drawingPreset));
    if (requiresDuct && !duct) return { mountKind: "unresolved-duct", drawable: false, sourceY: bounds.hoodTop, dropDirection: -1, targetDuctId: ductId, defaultDropPixels: 54*bounds.schematicScale, defaultOffset: finite(device.visualHoodOffset) };
    if (duct) return { mountKind: "duct", drawable: true, sourceY: bounds.hoodTop, dropDirection: -1, targetDuctId: duct.id, defaultDropPixels: 54*bounds.schematicScale, defaultOffset: finite(duct.x) };
    if (target === "plenum" || target.startsWith("plenum:")) return { mountKind: "plenum", drawable: true, sourceY: bounds.hoodTop + 48*bounds.schematicScale, dropDirection: 1, defaultDropPixels: 0, defaultOffset: finite(device.visualHoodOffset) };
    return { mountKind: "hood", drawable: true, sourceY: bounds.hoodBottom, dropDirection: 1, defaultDropPixels: 54*bounds.schematicScale, defaultOffset: finite(device.visualHoodOffset) };
  }

  function nozzleRecords(item = {}) {
    return [
      { type: item.nozzleType || "", height: item.nozzleHeight || "", aim: item.nozzleAim || "", position: item.nozzlePosition ?? "", sketch: item.nozzleSketch || {}, index: 0 },
      ...(Array.isArray(item.additionalNozzles) ? item.additionalNozzles : []).map((record, index) => ({ ...record, sketch: record?.sketch || {}, index: index + 1 }))
    ];
  }

  function nozzleGeometry(scene = {}, item = {}, index = 0, suppliedBounds = null) {
    const bounds = suppliedBounds || baseGeometry(scene), records = nozzleRecords(item), record = records[index] || { sketch: {} };
    const sketch = record.sketch || {}, width = Math.max(1, measurement(item.width) || 24), itemX = finite(item.x);
    const relative = entered(record.position) ? finite(record.position) : width * (index + 1) / (records.length + 1);
    const offset = entered(sketch.hoodOffset) ? finite(sketch.hoodOffset) : itemX + relative;
    const sourceX = bounds.left + offset * bounds.scale, sourceY = bounds.hoodBottom;
    const enteredDrop = measurement(sketch.dropLength);
    const dropPixels = enteredDrop > 0 ? enteredDrop * bounds.verticalScale : 54*bounds.verticalRatio*bounds.schematicScale;
    const tipX = sourceX, tipY = sourceY + dropPixels;
    let defaultAngle = 0;
    if (record.aim === "Left") defaultAngle = -45;
    else if (record.aim === "Right") defaultAngle = 45;
    else if (["Center", "Center of Appliance"].includes(record.aim)) defaultAngle = Math.atan2(bounds.left + (itemX + width / 2) * bounds.scale - tipX, (bounds.applianceTop - tipY)/bounds.verticalRatio) * 180 / Math.PI;
    const angle = clamp(entered(sketch.aimAngle) ? finite(sketch.aimAngle) : defaultAngle, -180, 180);
    const radians = angle * Math.PI / 180;
    const extensionEntered = entered(sketch.extensionLength), extensionPixels = extensionEntered ? Math.max(0,measurement(sketch.extensionLength) * bounds.scale) : 13*bounds.schematicScale;
    const endX = tipX + Math.sin(radians) * extensionPixels, endY = tipY + Math.cos(radians) * extensionPixels*bounds.verticalRatio;
    const ray = extensionEntered ? extensionPixels : 48*bounds.schematicScale;
    return { sourceX, sourceY, tipX, tipY, endX, endY, aimX: tipX + Math.sin(radians) * ray, aimY: tipY + Math.cos(radians) * ray*bounds.verticalRatio, angle, visualAngle:Math.atan2(Math.sin(radians),Math.cos(radians)*bounds.verticalRatio)*180/Math.PI,verticalRatio:bounds.verticalRatio,verticalScale:bounds.verticalScale,schematicScale:bounds.schematicScale,dropPixels,extensionPixels };
  }

  function standaloneNozzleGeometry(scene = {}, device = {}, suppliedBounds = null) {
    const bounds = suppliedBounds || baseGeometry(scene), attachment = nozzleAttachment(scene, device,bounds);
    const offset = entered(device.hoodOffset) && Number.isFinite(Number(device.hoodOffset)) ? Number(device.hoodOffset) : attachment.defaultOffset;
    const sourceX = bounds.left + offset * bounds.scale, sourceY = attachment.sourceY;
    const verticalRatio=attachment.mountKind==="hood"?bounds.verticalRatio:1,verticalScale=bounds.scale*verticalRatio;
    const dropPixels = entered(device.dropLength) ? Math.max(0,measurement(device.dropLength) * verticalScale) : attachment.defaultDropPixels*verticalRatio;
    const extensionPixels = entered(device.extensionLength) ? Math.max(0,measurement(device.extensionLength) * bounds.scale) : 18*bounds.schematicScale;
    const aim = String(device.aim || "").toLowerCase();
    const defaultAngle = attachment.mountKind === "duct" ? 180 : aim === "left" ? attachment.mountKind === "plenum" ? -90 : -45 : aim === "right" ? attachment.mountKind === "plenum" ? 90 : 45 : 0;
    const angle = clamp(finite(device.aimAngle, defaultAngle), -180, 180), radians = angle * Math.PI / 180;
    const tipX = sourceX, tipY = sourceY + attachment.dropDirection * dropPixels;
    const endX = tipX + Math.sin(radians) * extensionPixels, endY = tipY + Math.cos(radians) * extensionPixels*verticalRatio;
    return { ...attachment, offset, sourceX, sourceY, tipX, tipY, endX, endY, aimX: endX, aimY: endY, angle,visualAngle:Math.atan2(Math.sin(radians),Math.cos(radians)*verticalRatio)*180/Math.PI,verticalRatio,verticalScale,schematicScale:bounds.schematicScale,dropPixels,extensionPixels };
  }

  function nozzleAimHandleGeometry(nozzle = {}) {
    return {x:finite(nozzle.endX),y:finite(nozzle.endY)+(finite(nozzle.endY)-finite(nozzle.tipY)>1e-6?14:-14)};
  }

  const nozzlePresets = Object.freeze([
    { id: "straight-down", label: "Straight down", aimAngle: 0 },
    { id: "left", label: "Aim left", aimAngle: -45 },
    { id: "right", label: "Aim right", aimAngle: 45 },
    { id: "plenum-left", label: "Plenum left", aimAngle: -90 },
    { id: "plenum-right", label: "Plenum right", aimAngle: 90 },
    { id: "duct-up", label: "Duct up", aimAngle: 180 },
    { id: "duct45", label: "Duct at 45°", aimAngle: -135 },
    { id: "hardpiped-salamander", label: "Hard-piped salamander", aimAngle: -90, hardPiped: true }
  ].map(preset => Object.freeze(preset)));

  function applyNozzlePreset(device = {}, presetId) {
    const preset = nozzlePresets.find(item => item.id === presetId);
    return preset ? { ...device, drawingPreset: preset.id, presetOrigin: "technician-selected", aimAngle: preset.aimAngle, aimAngleSource: "schematic-preset", ...(preset.hardPiped ? { hardPiped: true } : {}) } : { ...device };
  }

  function firestatOffset(scene = {}, device = {}) {
    if (entered(device.hoodOffset) && Number.isFinite(Number(device.hoodOffset))) return Number(device.hoodOffset);
    const target = linkOffset(scene, { target: device.target });
    if (target !== null) return target;
    return entered(device.visualHoodOffset) && Number.isFinite(Number(device.visualHoodOffset)) ? Number(device.visualHoodOffset) : null;
  }

  function firestatGeometry(scene = {}, device = {}) {
    const offset = firestatOffset(scene, device);
    if (offset === null) return null;
    const bounds = geometry(scene), sourceX = bounds.left + offset * bounds.scale, sourceY = bounds.detectionY;
    return { sourceX, sourceY, x: sourceX, y: sourceY, offset };
  }

  function linkOffset(scene = {}, link = {}) {
    if (entered(link.sketchOffset) && Number.isFinite(Number(link.sketchOffset))) return Number(link.sketchOffset);
    if (link.position === "Measured from Left Hood Edge" && entered(link.offset) && Number.isFinite(Number(link.offset))) return Number(link.offset);
    const target = String(link.target || "");
    if (target.startsWith("duct:")) {
      const key = target.slice(5), duct = (scene.ducts || []).find(item => String(item.id) === key) || (/^\d+$/.test(key) ? scene.ducts?.[Number(key)] : null);
      return duct ? finite(duct.x) : null;
    }
    const equipment = (scene.equipment || []).find(item => target === `equipment:${item.id}` || target === `space:${item.id}` || target === `overhead:${item.id}`);
    if (!equipment) return null;
    const x = finite(equipment.x), width = measurement(equipment.width), inset = Math.min(5, width / 2);
    return link.position === "Offset Left" ? x + inset : link.position === "Offset Right" ? x + width - inset : x + width / 2;
  }

  function snapPosition(scene = {}, value, options = {}) {
    const bounds = geometry(scene), width = Math.max(0, finite(options.width)), increment = Math.max(.01, finite(options.increment, 1));
    const tolerance = Math.max(0, finite(options.tolerancePixels, 8));
    const anchors = [0, measurement(scene.hood?.length) || 120];
    for (const item of scene.equipment || []) {
      if (options.kind === "equipment" && String(item.id) === String(options.id)) continue;
      anchors.push(finite(item.x), finite(item.x) + Math.max(0, measurement(item.width)));
      if (["nozzle", "nozzleDrop", "link", "firestat"].includes(options.kind)) anchors.push(finite(item.x) + Math.max(0, measurement(item.width)) / 2);
    }
    for (const duct of scene.ducts || []) {
      if (options.kind === "duct" && String(duct.id) === String(options.id)) continue;
      anchors.push(finite(duct.x));
    }
    for (const device of scene.nozzleDrops || []) if (!(options.kind === "nozzleDrop" && String(device.id) === String(options.id))) anchors.push(finite(device.hoodOffset));
    for (const link of scene.links || []) if (!(options.kind === "link" && String(link.id) === String(options.id))) { const offset = linkOffset(scene, link); if (offset !== null) anchors.push(offset); }
    for (const device of scene.firestats || []) if (!(options.kind === "firestat" && String(device.id) === String(options.id))) { const offset = firestatOffset(scene, device); if (offset !== null) anchors.push(offset); }
    for (const segment of scene.hoodSegments || []) anchors.push(finite(segment.start), finite(segment.start) + measurement(segment.length));
    const candidates = options.kind === "equipment" && width ? anchors.flatMap(anchor => [anchor, anchor - width]) : anchors;
    const requested = finite(value);
    let best = null, distance = Infinity;
    for (const candidate of candidates) {
      const delta = Math.abs(candidate - requested);
      if (delta < distance && delta * bounds.scale <= tolerance) { best = candidate; distance = delta; }
    }
    return best === null ? Math.round(requested / increment) * increment : best;
  }

  function alignmentTargets(scene = {}, selected = {}) {
    const length = Math.max(1, measurement(scene.hood?.length) || 120);
    const targets = [
      { id: "hood:left", label: "Hood — left edge", x: 0 },
      { id: "hood:center", label: "Hood — center", x: length / 2 },
      { id: "hood:right", label: "Hood — right edge", x: length }
    ];
    (scene.equipment || []).forEach(item => {
      if (selected.kind === "equipment" && String(item.id) === String(selected.id)) return;
      const left = finite(item.x), width = Math.max(0, measurement(item.width));
      const label = item.label || item.type || "Appliance";
      for (const [anchor, x] of [["left", left], ["center", left + width / 2], ["right", left + width]]) targets.push({ id: `equipment:${item.id}:${anchor}`, label: `${label} — ${anchor === "center" ? "center" : `${anchor} edge`}`, x });
    });
    (scene.ducts || []).forEach((duct, index) => {
      if (selected.kind === "duct" && String(duct.id) === String(selected.id)) return;
      targets.push({ id: `duct:${duct.id}:center`, label: `${duct.label || `Duct ${index + 1}`} — center`, x: finite(duct.x) });
    });
    (scene.nozzleDrops || []).forEach((device, index) => {
      if (selected.kind === "nozzleDrop" && String(device.id) === String(selected.id)) return;
      targets.push({ id: `nozzleDrop:${device.id}:center`, label: `Nozzle ${index + 1}${device.type ? ` (${device.type})` : ""} — drop`, x: finite(device.hoodOffset) });
    });
    (scene.links || []).forEach((link, index) => {
      if (selected.kind === "link" && String(link.id) === String(selected.id)) return;
      const offset = linkOffset(scene, link);
      if (offset !== null) targets.push({ id: `link:${link.id}:center`, label: `Fusible link ${index + 1}`, x: offset });
    });
    (scene.firestats || []).forEach((device, index) => {
      if (selected.kind === "firestat" && String(device.id) === String(selected.id)) return;
      const offset = firestatOffset(scene, device);
      if (offset !== null) targets.push({ id: `firestat:${device.id}:center`, label: `Firestat ${index + 1}`, x: offset });
    });
    (scene.hoodSegments || []).forEach(segment => {
      const start = finite(segment.start), length = measurement(segment.length);
      for (const [anchor, x] of [["left", start], ["center", start + length / 2], ["right", start + length]]) targets.push({ id: `segment:${segment.id}:${anchor}`, label: `${segment.label || "Hood"} — ${anchor}`, x });
    });
    return targets;
  }

  function joinPreview(scene = {}, request = {}) {
    const kind = request.kind, list = kind === "duct" ? scene.ducts || [] : kind === "nozzleDrop" ? scene.nozzleDrops || [] : kind === "link" ? scene.links || [] : kind === "firestat" ? scene.firestats || [] : scene.equipment || [];
    const item = list.find(candidate => String(candidate.id) === String(request.id));
    const target = alignmentTargets(scene, request).find(candidate => candidate.id === request.targetId);
    const invalid = reason => ({ valid: false, targetX: target?.x ?? null, nextX: null, delta: 0, label: target?.label || "", verified: false, requiresReplacement: false, reason });
    if (!["equipment", "duct", "nozzle", "nozzleDrop", "link", "firestat"].includes(kind) || !item || !target) return invalid("Choose an item and a different alignment target.");
    let source = item.positionSource || "", current = finite(item.x), next = target.x;
    if (kind === "equipment") {
      const anchor = request.anchor || "left";
      if (!["left", "center", "right"].includes(anchor)) return invalid("Choose the left edge, center or right edge.");
      const width = Math.max(0, measurement(item.width));
      next -= anchor === "center" ? width / 2 : anchor === "right" ? width : 0;
    } else if (kind === "nozzleDrop" || kind === "firestat") {
      source = item.hoodOffsetSource || (entered(item.hoodOffset) ? "technician-entered" : "");
      current = kind === "firestat" ? firestatOffset(scene, item) ?? 0 : finite(item.hoodOffset);
    } else if (kind === "link") {
      source = item.sketchOffsetSource || (entered(item.sketchOffset) || (item.position === "Measured from Left Hood Edge" && entered(item.offset)) ? "technician-entered" : "");
      current = linkOffset(scene, item) ?? 0;
    } else if (kind === "nozzle") {
      const index = request.nozzleIndex == null ? 0 : Number(request.nozzleIndex);
      const records = nozzleRecords(item);
      if (!Number.isInteger(index) || index < 0 || index >= records.length) return invalid("Choose an existing nozzle.");
      const record = records[index], sketch = record.sketch || {};
      source = sketch.hoodOffsetSource || (entered(sketch.hoodOffset) || entered(record.position) ? "technician-entered" : "");
      const bounds = geometry(scene), nozzle = nozzleGeometry(scene, item, index);
      current = (nozzle.sourceX - bounds.left) / bounds.scale;
    }
    const verified = ["field-verified", "verified"].includes(source);
    return { valid: !verified, targetX: target.x, nextX: next, delta: next - current, label: target.label, verified, requiresReplacement: !verified && source === "technician-entered", ...(verified ? { reason: "This position is field verified. Edit its measured field instead." } : {}) };
  }

  function calibrateScale(scene = {}, baseline = scene, newLength) {
    const priorLength = measurement(baseline.hood?.length) > 0 ? measurement(baseline.hood.length) : 120;
    const nextLength = measurement(newLength), ratio = nextLength > 0 ? nextLength / priorLength : 1;
    const cloneSources = value => value && typeof value === "object" ? { ...value } : value;
    const estimate = (value, source, size = false) => source === "sketch-estimate" && entered(value) ? size ? Math.max(1, Math.round(measurement(value) * ratio)) : Math.round(measurement(value) * ratio) : value;
    const hood = { ...(scene.hood || {}), dimensionSource: cloneSources(scene.hood?.dimensionSource) };
    for (const field of ["depth", "mountingHeight"]) if (hood.dimensionSource?.[field] === "sketch-estimate") hood[field] = estimate(baseline.hood?.[field] ?? hood[field], hood.dimensionSource[field], true);
    const previousEquipment = new Map((baseline.equipment || []).map(item => [String(item.id), item]));
    const previousDucts = new Map((baseline.ducts || []).map(item => [String(item.id), item]));
    const scaleNozzle = (sketch, previous) => {
      if (!sketch || typeof sketch !== "object") return sketch;
      const copy = { ...sketch };
      if (copy.hoodOffsetSource === "sketch-estimate") copy.hoodOffset = estimate(previous?.hoodOffset ?? copy.hoodOffset, copy.hoodOffsetSource);
      for (const field of ["dropLength", "extensionLength"]) if (copy[`${field}Source`] === "sketch-estimate") copy[field] = String(estimate(previous?.[field] ?? copy[field], copy[`${field}Source`], true));
      return copy;
    };
    const scaleObject = (item, previous, duct = false) => {
      const copy = { ...item, dimensionSource: cloneSources(item.dimensionSource) }, original = previous || item;
      if (copy.positionSource === "sketch-estimate") copy.x = estimate(original.x, copy.positionSource);
      for (const field of duct ? ["width", "depth", "diameter"] : ["width", "depth", "height"]) if (copy.dimensionSource?.[field] === "sketch-estimate") copy[field] = estimate(original[field] ?? copy[field], copy.dimensionSource[field], true);
      if (item.nozzleSketch) copy.nozzleSketch = scaleNozzle(item.nozzleSketch, original.nozzleSketch);
      if (Array.isArray(item.additionalNozzles)) copy.additionalNozzles = item.additionalNozzles.map((nozzle, index) => {
        const next = { ...nozzle };
        if (nozzle?.sketch) next.sketch = scaleNozzle(nozzle.sketch, original.additionalNozzles?.[index]?.sketch);
        return next;
      });
      return copy;
    };
    return {
      ...scene,
      hood,
      equipment: (scene.equipment || []).map(item => scaleObject(item, previousEquipment.get(String(item.id)))),
      ducts: (scene.ducts || []).map(item => scaleObject(item, previousDucts.get(String(item.id)), true)),
      nozzleDrops: (scene.nozzleDrops || []).map(device => {
        const previous = (baseline.nozzleDrops || []).find(item => item.id === device.id) || device;
        return scaleNozzle(device, previous);
      }),
      links: (scene.links || []).map(link => {
        const copy = { ...link }, previous = (baseline.links || []).find(item => item.id === link.id) || link;
        if (copy.sketchOffsetSource === "sketch-estimate") copy.sketchOffset = estimate(previous.sketchOffset ?? copy.sketchOffset, copy.sketchOffsetSource);
        return copy;
      }),
      firestats: (scene.firestats || []).map(device => {
        const previous = (baseline.firestats || []).find(item => item.id === device.id) || device;
        return scaleNozzle(device, previous);
      }),
      ...(scene.measurementProvenance ? { measurementProvenance: { ...scene.measurementProvenance } } : {})
    };
  }

  const text = (label, x, y, width, options = {}) => {
    const size = options.size || 13, max = Math.max(1, Math.floor(width / (size * .56)));
    const raw = String(label ?? ""), visible = raw.length > max ? `${raw.slice(0, Math.max(0, max - 1))}…` : raw;
    return `<text pointer-events="none" x="${number(x)}" y="${number(y)}" text-anchor="middle" fill="${options.color || "#37434a"}" font-size="${size}"${options.bold ? ' font-weight="600"' : ""}><title>${escape(raw)}</title>${escape(visible)}</text>`;
  };

  function handle(x, y, attributes = "", label = "Resize") {
    return `<g ${attributes} role="img" aria-label="${escape(label)}"><rect x="${number(x - 23)}" y="${number(y - 23)}" width="46" height="46" fill="transparent" pointer-events="all"/><rect x="${number(x - 7)}" y="${number(y - 7)}" width="14" height="14" rx="3" fill="#fff" stroke="#5f6b71" stroke-width="1.5" pointer-events="none"/></g>`;
  }

  function renderDevices(scene = {}, options = {}) {
    const bounds = geometry(scene), interactive = options.interactive !== false, selected = options.selected;
    const s=bounds.schematicScale;
    const marks = ['<g class="hood-sketch-devices" font-family="Arial, sans-serif">', `<line data-detection-rail="true" x1="${bounds.left}" y1="${bounds.detectionY}" x2="${bounds.right}" y2="${bounds.detectionY}" stroke="#aeb5b8" stroke-width="${.8*s}" pointer-events="none"/>`];
    (scene.nozzleDrops || []).forEach((device, index) => {
      if (device.active === false) return;
      const nozzle = standaloneNozzleGeometry(scene, device), radians = (nozzle.visualAngle??nozzle.angle) * Math.PI / 180;
      if (!nozzle.drawable) return;
      const isSelected = ["nozzle", "nozzleDrop"].includes(selected?.kind) && selected.id === device.id;
      const color = isSelected ? "#9a653b" : "#85534c", attrs = interactive ? `data-builder-kind="nozzle" data-object-id="${escape(device.id)}"` : "";
      const arrowSize = Math.min(8*s, Math.max(3*s, nozzle.extensionPixels * .6));
      const arrow = `${number(nozzle.endX - Math.sin(radians - .55) * arrowSize)},${number(nozzle.endY - Math.cos(radians - .55) * arrowSize)} ${number(nozzle.endX)},${number(nozzle.endY)} ${number(nozzle.endX - Math.sin(radians + .55) * arrowSize)},${number(nozzle.endY - Math.cos(radians + .55) * arrowSize)}`;
      const facts = [`Nozzle N${index + 1}`, device.type || "Type not recorded", entered(device.dropLength) ? `Drop ${segmentLabel(device.dropLength, device.dropLengthSource)} in` : "", entered(device.extensionLength) ? `Tip ${segmentLabel(device.extensionLength, device.extensionLengthSource)} in` : "", entered(device.aimAngle) ? `${device.aimAngle}° drawn aim` : "", device.notes || ""].filter(Boolean).join(" · ");
      marks.push(`<g ${attrs} data-nozzle-mount="${nozzle.mountKind}" class="hood-sketch-standalone-nozzle${isSelected ? " selected" : ""}"${interactive ? ' style="cursor:pointer"' : ""}><title>${escape(facts)}</title>`);
      if (interactive) marks.push(`<path d="M${number(nozzle.sourceX)} ${nozzle.sourceY} V${number(nozzle.tipY)} L${number(nozzle.endX)} ${number(nozzle.endY)}" fill="none" stroke="transparent" stroke-width="32" pointer-events="stroke"/>`);
      marks.push(`<path data-standalone-feature="two-part-drop" d="M${number(nozzle.sourceX)} ${nozzle.sourceY} V${number(nozzle.tipY)} L${number(nozzle.endX)} ${number(nozzle.endY)}" fill="none" stroke="${color}" stroke-width="${(isSelected ? 2.8 : 1.8)*s}"/><circle cx="${number(nozzle.sourceX)}" cy="${nozzle.sourceY}" r="${5*s}" fill="#fff" stroke="${color}" stroke-width="${1.6*s}"/><polyline points="${arrow}" fill="none" stroke="${color}" stroke-width="${1.8*s}"/>`);
      if (entered(device.aimAngle) && Number.isFinite(Number(device.aimAngle))) marks.push(`<line data-standalone-feature="aim-ray" x1="${number(nozzle.endX)}" y1="${number(nozzle.endY)}" x2="${number(nozzle.endX + Math.sin(radians) * 80*s)}" y2="${number(nozzle.endY + Math.cos(radians) * 80*s)}" stroke="#a99e98" stroke-width="${.8*s}" stroke-opacity=".42" stroke-dasharray="${4*s} ${5*s}" pointer-events="none"/>`);
      const label = `N${index + 1}${isSelected && device.type ? ` · ${device.type}` : ""}`;
      const aimHandle=nozzleAimHandleGeometry(nozzle),labelY=interactive?Math.max(nozzle.endY+15*s,aimHandle.y+16):nozzle.endY+15*s;
      marks.push(`<g data-device-label="N${index + 1}">${text(label, nozzle.endX, labelY, (isSelected ? 110 : 36)*s, { size: 11*s, color })}</g>`);
      if (interactive) {
        const hit = (action, x, y, title, square = false) => `<g data-sketch-action="${action}" data-object-id="${escape(device.id)}" aria-label="${escape(title)}"><circle cx="${number(x)}" cy="${number(y)}" r="22" fill="transparent" pointer-events="all"/>${square ? `<rect x="${number(x - 5)}" y="${number(y - 5)}" width="10" height="10" rx="2" fill="#fff" stroke="${color}" stroke-width="1.4" pointer-events="none"/>` : `<circle cx="${number(x)}" cy="${number(y)}" r="5" fill="#fff" stroke="${color}" stroke-width="1.4" pointer-events="none"/>`}</g>`;
        marks.push(hit("standalone-drop", nozzle.sourceX, nozzle.sourceY, nozzle.mountKind === "duct" ? "Slide duct nozzle connection" : "Slide nozzle drop along hood"));
        marks.push(hit("standalone-drop-length", nozzle.tipX, nozzle.tipY, "Adjust straight drop length", true));
        marks.push(hit("standalone-aim", aimHandle.x, aimHandle.y, "Aim nozzle and adjust angled length"));
      }
      marks.push("</g>");
    });
    (scene.links || []).forEach((link, index) => {
      if (!options.allLinks && !(entered(link.sketchOffset) && Number.isFinite(Number(link.sketchOffset)))) return;
      const offset = linkOffset(scene, link);
      if (offset === null) return;
      const x = bounds.left + offset * bounds.scale, y = bounds.detectionY;
      const temperature = link.temperature === "Other — Must Specify" ? link.otherTemperature : link.temperature;
      const type = link.type === "Other — Must Specify" ? link.otherType : link.type;
      const label = `${String(temperature || "").replace(/[°\s]/g, "")}${String(type || "").replace(/\s+/g, "")}` || `Link ${index + 1}`;
      const date = String((link.dateSource === "technician-entered" ? link.date : link.date || link.linkDate || link.replacementDate || link.dateCode) || "");
      const isSelected = selected?.kind === "link" && selected.id === link.id, color = isSelected ? "#9a653b" : "#766341";
      marks.push(`<g ${interactive ? `data-builder-kind="link" data-object-id="${escape(link.id)}" style="cursor:${lockedSource(link.sketchOffsetSource) ? "pointer" : "ew-resize"}"` : ""} class="hood-sketch-link${isSelected ? " selected" : ""}"><title>${escape(`Fusible link ${index + 1} · ${label}${date ? ` · Date ${date}` : ""}`)}</title>`);
      if (interactive) marks.push(`<rect x="${number(x - 22)}" y="${y - 18}" width="44" height="48" fill="transparent" pointer-events="all"/>`);
      marks.push(`<path d="M${number(x)} ${y - 8*s} V${y + 12*s}" stroke="${color}" stroke-width="${1.4*s}"/><rect data-link-feature="duct-style-symbol" x="${number(x - 10*s)}" y="${y - 5*s}" width="${20*s}" height="${10*s}" rx="${s}" fill="#fff" stroke="${color}" stroke-width="${(isSelected ? 2.5 : 1.5)*s}"/>${text(label, x, y + 19*s, 110*s, { size: 11*s, color })}${date ? `<g data-link-date="${escape(link.id)}">${text(date, x, y + 33*s, 110*s, { size: 10*s, color })}</g>` : ""}</g>`);
    });
    (scene.firestats || []).forEach((device, index) => {
      const point = firestatGeometry(scene, device);
      if (!point) return;
      const { x, y } = point, isSelected = selected?.kind === "firestat" && selected.id === device.id, color = isSelected ? "#9a653b" : "#70634d";
      marks.push(`<g ${interactive ? `data-builder-kind="firestat" data-object-id="${escape(device.id)}" style="cursor:ew-resize"` : ""} class="hood-sketch-firestat${isSelected ? " selected" : ""}"><title>${escape([`Firestat ${index + 1}`, device.type, device.rating].filter(Boolean).join(" · "))}</title>`);
      if (interactive) marks.push(`<rect x="${number(x - 22)}" y="${y - 22}" width="44" height="44" fill="transparent" pointer-events="all"/>`);
      const caption = `F${index + 1}${device.rating && (isSelected || String(device.rating).length <= 8) ? ` · ${device.rating}` : ""}`;
      marks.push(`<path data-firestat-feature="source-point" d="M${number(x)} ${y + 12*s} V${y - 16*s}" stroke="${color}" stroke-width="${1.5*s}"/><circle cx="${number(x)}" cy="${y}" r="${6*s}" fill="#fff" stroke="${color}" stroke-width="${(isSelected ? 2.5 : 1.5)*s}"/>${text(caption, x, y + 19*s, (isSelected ? 110 : 75)*s, { size: 11*s, color })}</g>`);
    });
    marks.push("</g>");
    return marks.join("");
  }

  function render(scene = {}, options = {}) {
    const bounds = geometry(scene), { left, right, hoodTop, hoodBottom, applianceTop, scale } = bounds;
    const s=bounds.schematicScale;
    const hood = scene.hood || {}, selected = options.selected;
    const length = measurement(hood.length), depth = measurement(hood.depth);
    const marks = [];
    marks.push(`<g class="hood-sketch" font-family="Arial, sans-serif"><rect x="30" y="${24*s}" width="1140" height="${number(bounds.canvasHeight-48*s)}" rx="6" fill="#fff" stroke="#c6cccf"/><path d="M${left} ${bounds.dimensionY} H${right} M${left} ${bounds.dimensionTickTop} V${bounds.dimensionTickBottom} M${right} ${bounds.dimensionTickTop} V${bounds.dimensionTickBottom}" fill="none" stroke="#7d888e" stroke-width="${s}"/>`);
    const hoodLengthLabel = scene.hoodSegments?.length ? `CONNECTED HOOD ROW · ${scene.hoodSegments.length} ${scene.hoodSegments.length===1?"HOOD":"HOODS"} · ${scene.runRow?.schematic ? "SCHEMATIC SPANS" : "EACH HOOD'S ENTERED LENGTH GOVERNS"}` : !length || schematicSource(hood.dimensionSource?.length) ? "SCHEMATIC · ENTER HOOD LENGTH TO SET SCALE" : hood.dimensionSource?.length === "sketch-estimate" ? `≈${number(length)} in · SKETCH ESTIMATE` : `${number(length)} in · HOOD LENGTH`;
    marks.push(text(hoodLengthLabel, 600, bounds.dimensionLabelY, 900, { size: 14*s, bold: true }));
    if (Array.isArray(scene.hoodSegments) && scene.hoodSegments.length) {
      for (const segment of scene.hoodSegments) {
        const start = left + finite(segment.start) * scale, width = Math.max(1, measurement(segment.length) * scale), center = start + width / 2;
        const source = typeof segment.dimensionSource === "string" ? segment.dimensionSource : segment.dimensionSource?.length;
        const labelLength = dimensionLabel(entered(segment.sourceLength) ? segment.sourceLength : segment.length, source);
        const selectedHood = selected?.kind === "hood" && String(selected.id) === String(segment.id);
        marks.push(`<g data-run-hood-id="${escape(segment.id)}" data-builder-kind="hood" data-object-id="${escape(segment.id)}" style="cursor:pointer"><rect x="${number(start)}" y="${hoodTop}" width="${number(width)}" height="${hoodBottom - hoodTop}" fill="#fbfbfa" stroke="${selectedHood ? "#9a653b" : "#3e494e"}" stroke-width="${(selectedHood ? 2 : 1.2)*s}"/><path data-hood-feature="upper-facet" d="M${number(start)} ${hoodTop} L${number(start + Math.min(16*s, width / 5))} ${hoodTop + 15*s} H${number(start + width - Math.min(16*s, width / 5))} L${number(start + width)} ${hoodTop}" fill="none" stroke="#8a9296" stroke-width="${.8*s}"/>${text(segment.label || "Hood", center, bounds.hoodLabelY, width - 12*s, { size: 16*s, bold: true })}${text(labelLength === "schematic" ? "Length schematic" : `${labelLength} in`, center, bounds.hoodDepthY, width - 12*s, { size: 12*s })}<rect data-hood-hit="${escape(segment.id)}" x="${number(start)}" y="${hoodTop}" width="${number(width)}" height="${Math.max(44, hoodBottom - hoodTop)}" fill="transparent" pointer-events="all"/></g>`);
      }
    } else {
      marks.push(`<rect data-sketch-hood="true" x="${left}" y="${hoodTop}" width="${right - left}" height="${hoodBottom - hoodTop}" rx="${2*s}" fill="#fbfbfa" stroke="#3e494e" stroke-width="${1.2*s}"/><path data-hood-feature="upper-facet" d="M${left} ${hoodTop} L${left+16*s} ${hoodTop+15*s} H${right-16*s} L${right} ${hoodTop}" fill="none" stroke="#8a9296" stroke-width="${.8*s}"/>`);
      marks.push(text(hood.label || "Hood", 600, bounds.hoodLabelY, 900, { size: 18*s, bold: true }));
      const depthLabel = dimensionLabel(depth, hood.dimensionSource?.depth);
      marks.push(text(depthLabel === "schematic" ? "Depth schematic" : `${depthLabel} in deep`, 600, bounds.hoodDepthY, 900, { size: 12*s }));
      if (!lockedSource(hood.dimensionSource?.length)) marks.push(handle(right, hoodBottom, 'data-sketch-handle="hood-size"', "Resize hood length"));
    }

    (scene.ducts || []).forEach((duct, index) => {
      const { center, actualWidth, width, height, top, rim, detailOffset, labelY, sizeLabelY } = ductGeometry(scene, duct);
      const isSelected = selected?.kind === "duct" && selected.id === duct.id;
      marks.push(`<g data-builder-kind="duct" data-object-id="${escape(duct.id)}" class="hood-sketch-object${isSelected ? " selected" : ""}" style="cursor:${lockedSource(duct.positionSource) ? "pointer" : "ew-resize"}">`);
      const ductLeft = center - width / 2, ductColor = isSelected ? "#9a653b" : "#4e5a61";
      if (duct.shape === "Round") marks.push(`<path data-duct-feature="riser" d="M${number(ductLeft)} ${top} V${hoodTop} Q${number(center)} ${hoodTop + rim} ${number(ductLeft + width)} ${hoodTop} V${top}" fill="#fff" stroke="${ductColor}" stroke-width="${(isSelected ? 2.5 : 1.3)*s}"/><ellipse data-duct-feature="opening" cx="${number(center)}" cy="${top}" rx="${number(width / 2)}" ry="${number(rim)}" fill="#fff" stroke="${ductColor}" stroke-width="${1.3*s}"/>`);
      else marks.push(`<rect data-duct-feature="riser" x="${number(ductLeft)}" y="${top}" width="${number(width)}" height="${height}" fill="#fff" stroke="${ductColor}" stroke-width="${(isSelected ? 2.5 : 1.3)*s}"/><path data-duct-feature="opening" d="M${number(ductLeft)} ${top} L${number(ductLeft + detailOffset)} ${top - detailOffset} H${number(ductLeft + width + detailOffset)} L${number(ductLeft + width)} ${top} M${number(ductLeft + width + detailOffset)} ${top - detailOffset} V${hoodTop - detailOffset} L${number(ductLeft + width)} ${hoodTop}" fill="none" stroke="${ductColor}" stroke-width="${1.1*s}"/>`);
      marks.push(text(duct.label || `Duct ${index + 1}`, center, labelY, Math.max(68*s, width), { size: 12*s, bold: true }));
      const ductWidthLabel = dimensionLabel(actualWidth, duct.dimensionSource?.[duct.shape === "Round" ? "diameter" : "width"]);
      const ductDepthLabel = dimensionLabel(duct.depth, duct.dimensionSource?.depth);
      const ductSizeLabel = duct.shape === "Round" ? ductWidthLabel === "schematic" ? "Size schematic" : `Ø ${ductWidthLabel} in` : ductWidthLabel === "schematic" && ductDepthLabel === "schematic" ? "Size schematic" : `${ductWidthLabel} × ${ductDepthLabel} in`;
      marks.push(text(ductSizeLabel, center, sizeLabelY, Math.max(68*s, width), { size: 11*s }));
      if (scene.nozzleDeviceVersion !== 1 && duct.nozzleType) marks.push(text(duct.nozzleType, center, top + height / 2 + 4*s, width - 6*s, { size: 11*s }));
      if (isSelected && !lockedSource(duct.dimensionSource?.[duct.shape === "Round" ? "diameter" : "width"])) marks.push(handle(center + width / 2, top + height / 2, 'data-sketch-handle="size"', "Resize duct"));
      marks.push(`</g>`);
    });

    (scene.equipment || []).forEach(item => {
      const layout=applianceGeometry(scene,item,{...options,systemChoice:options.system?.systemChoice||""});
      const {x,width}=layout,height=layout.height;
      const isSelected = selected?.kind === "equipment" && selected.id === item.id, color = isSelected ? "#9a653b" : "#899397";
      const illustrations = options.illustrations || globalThis.FieldEquipmentIllustrations;
      const art = item.kind !== "gap" && illustrations?.render ? layout.parts.map(part=>part.kind==="shelf"?`<g data-overhead-equipment="shelf">${shelfSegments(part.box).map(segment=>`<path data-shelf-part="${segment.kind}" d="M${number(segment.start.x)} ${number(segment.start.y)} L${number(segment.end.x)} ${number(segment.end.y)}" fill="none" stroke="#66747a" stroke-width="${1.4*s}"/>`).join("")}</g>`:`<g data-appliance-part="${part.part}"${part.part==="support"?` data-support-base="${escape(part.catalogId)}"`:""}>${illustrations.render(part.catalogId,part.box,{...part.options,miniature:false})}</g>`).join("") : "";
      marks.push(`<g data-builder-kind="equipment" data-object-id="${escape(item.id)}" class="hood-sketch-object${isSelected ? " selected" : ""}" style="cursor:${lockedSource(item.positionSource) ? "pointer" : "ew-resize"}"><rect x="${number(x)}" y="${number(layout.y)}" width="${number(width)}" height="${number(height)}" rx="2" fill="${item.kind === "gap" ? "#fafafa" : "transparent"}" stroke="${isSelected||item.kind==="gap"?color:"none"}" stroke-width="${isSelected ? 2.5 : 1.2}"${item.kind === "gap" ? ' stroke-dasharray="5 4"' : ""}/>`);
      if (art) marks.push(`<g data-appliance-wireframe="${escape(item.id)}">${art}</g>`);
      marks.push(text(item.label || item.type || "Appliance", x + width / 2, layout.labelY, width - 10*s, { size: (art ? 12 : 14)*s, bold: true }));
      if (!art && item.label && item.type && item.label !== item.type) marks.push(text(item.type, x + width / 2, layout.dimensionsY+16*s, width - 10*s, { size: 12*s }));
      const applianceDepthLabel = dimensionLabel(item.depth, item.dimensionSource?.depth), applianceWidthLabel = dimensionLabel(item.width, item.dimensionSource?.width);
      marks.push(text(`${applianceDepthLabel} D × ${applianceWidthLabel} W${applianceDepthLabel === "schematic" && applianceWidthLabel === "schematic" ? "" : " in"}`, x + width / 2, layout.dimensionsY, width - 10*s, { size: (art ? 10 : 12)*s }));
      if (scene.nozzleDeviceVersion !== 1 && item.nozzleType && !item.nozzleDisabled) marks.push(text(`Nozzle ${item.nozzleType}`, x + width / 2, layout.dimensionsY+16*s, width - 10*s, { size: 11*s }));
      if (isSelected && !lockedSource(item.dimensionSource?.width)) marks.push(handle(x + width, bounds.floorY, 'data-sketch-handle="size"', "Resize appliance width"));
      marks.push(`</g>`);
      if (scene.nozzleDeviceVersion === 1 || item.kind === "gap" || item.nozzleDisabled) return;
      nozzleRecords(item).forEach((record, index) => {
        if (!entered(record.type) && !entered(record.height) && !entered(record.position) && !Object.values(record.sketch).some(entered)) return;
        const nozzle = nozzleGeometry(scene, item, index), radians = (nozzle.visualAngle??nozzle.angle) * Math.PI / 180;
        const arrowX = nozzle.endX, arrowY = nozzle.endY;
        const arrow = `${number(arrowX - Math.sin(radians - .55) * 8*s)},${number(arrowY - Math.cos(radians - .55) * 8*s)} ${number(arrowX)},${number(arrowY)} ${number(arrowX - Math.sin(radians + .55) * 8*s)},${number(arrowY - Math.cos(radians + .55) * 8*s)}`;
        const attrs = `data-sketch-nozzle="${index}" data-object-id="${escape(item.id)}"`;
        marks.push(`<g class="hood-sketch-nozzle"><line x1="${number(nozzle.sourceX)}" y1="${nozzle.sourceY}" x2="${number(nozzle.tipX)}" y2="${number(nozzle.tipY)}" stroke="#85534c" stroke-width="${1.8*s}" pointer-events="none"/><line x1="${number(nozzle.tipX)}" y1="${number(nozzle.tipY)}" x2="${number(nozzle.aimX)}" y2="${number(nozzle.aimY)}" stroke="#a9918a" stroke-width="${s}" stroke-dasharray="${4*s} ${4*s}" pointer-events="none"/><path d="M${number(nozzle.tipX)} ${number(nozzle.tipY)} L${number(arrowX)} ${number(arrowY)}" stroke="#85534c" stroke-width="${2*s}"/><polyline points="${arrow}" fill="none" stroke="#85534c" stroke-width="${2*s}"/>`);
        marks.push(`<g ${attrs} data-sketch-action="drop" aria-label="Slide nozzle ${index + 1} along hood" style="cursor:ew-resize"><rect x="${number(nozzle.sourceX - 22)}" y="${nozzle.sourceY - 15}" width="44" height="${number(nozzle.dropPixels + 30)}" fill="transparent" pointer-events="all"/><circle cx="${number(nozzle.sourceX)}" cy="${nozzle.sourceY}" r="5" fill="#fff" stroke="#85534c" stroke-width="1.6" pointer-events="none"/></g>`);
        marks.push(`<g ${attrs} data-sketch-action="aim" aria-label="Aim nozzle ${index + 1}" style="cursor:crosshair"><circle cx="${number(nozzle.aimX)}" cy="${number(nozzle.aimY)}" r="22" fill="transparent" pointer-events="all"/><circle cx="${number(nozzle.aimX)}" cy="${number(nozzle.aimY)}" r="5" fill="#fff" stroke="#85534c" stroke-width="1.4" pointer-events="none"/></g>`);
        marks.push(text([record.type, entered(record.sketch.dropLength) ? `Drop ${segmentLabel(record.sketch.dropLength, record.sketch.dropLengthSource)} in` : "", entered(record.sketch.extensionLength) ? `Tip ${segmentLabel(record.sketch.extensionLength, record.sketch.extensionLengthSource)} in` : ""].filter(Boolean).join(" · "), nozzle.sourceX, Math.min(442*s, nozzle.tipY + 26*s), Math.max(70*s, width / nozzleRecords(item).length - 8*s), { size: 11*s, color: "#85534c" }));
        marks.push(`</g>`);
      });
    });
    marks.push(renderDevices(scene, { ...options, allLinks: true }));
    const selectedRecord = selected?.kind === "duct" ? (scene.ducts || []).find(duct => duct.id === selected.id) : (scene.equipment || []).find(item => item.id === selected?.id);
    if (selectedRecord) {
      const sizeField = selected.kind === "duct" && selectedRecord.shape === "Round" ? "diameter" : "width";
      const notices = [lockedSource(selectedRecord.dimensionSource?.[sizeField]) ? "Size field verified · edit below" : "", lockedSource(selectedRecord.positionSource) ? "Position field verified · edit below" : ""].filter(Boolean);
      if (notices.length) marks.push(`<g data-sketch-entered-note="${escape(selectedRecord.id)}">${text(notices.join("     •     "), 600, bounds.canvasHeight-52*s, 1036, { size: 12*s })}</g>`);
    }
    marks.push(`<text x="45" y="${number(bounds.canvasHeight-20*s)}" font-size="${11*s}" fill="#69757c">FRONT ELEVATION · VERTICAL PROPORTIONS SCHEMATIC · ENTERED DIMENSIONS GOVERN</text></g>`);
    return marks.join("");
  }

  return { geometry, applianceGeometry, shelfSegments, ductGeometry, nozzleAttachment, nozzleRecords, nozzleGeometry, standaloneNozzleGeometry, nozzleAimHandleGeometry, nozzlePresets, applyNozzlePreset, firestatOffset, firestatGeometry, linkOffset, snapPosition, alignmentTargets, joinPreview, calibrateScale, renderDevices, render };
});
