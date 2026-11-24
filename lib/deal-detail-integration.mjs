// Both additions run only after the existing owner/member gate decrypts the app.
// The saved browser build uses the same scripts and order.
function appendScripts(template, scripts) {
  let program = template;
  for (const [id, script] of scripts) {
    if (typeof program !== "string" || typeof script !== "string" || /<\/script/i.test(script)) {
      throw new Error("Invalid deal detail integration template");
    }
    if (program.includes('id="' + id + '"')) continue;
    const close = program.toLowerCase().lastIndexOf("</body>");
    if (close < 0) throw new Error("Invalid deal detail integration template");
    program = program.slice(0, close) + '\n<script id="' + id + '">\n' + script + '\n</script>\n' + program.slice(close);
  }
  return program;
}

export function enhanceEmbeddedQueueProgram(template, queueScript) {
  return appendScripts(template, [["vxQueueEmbeddedIntegration", queueScript]]);
}

export function enhanceStoreDirectoryProgram(template, directoryScript) {
  return appendScripts(template, [["vxStoreDirectoryIntegration", directoryScript]]);
}

export function enhanceReliability(template, recallScript, polishScript) {
  return appendScripts(template, [
    ["vxDealRecallIntegration", recallScript],
    ["vxWorkspacePolishIntegration", polishScript],
  ]).replaceAll("R5.10.4", "R5.10.5");
}

export function enhanceDealDetails(template, vinScript, vscScript, dealerScript, recoveryScript, workspaceScript) {
  return appendScripts(template, [
    ["vxVinIdentityIntegration", vinScript],
    ["vxVscQuickIntegration", vscScript],
    ["vxDealerIdentityIntegration", dealerScript],
    ["vxCoverageRecoveryIntegration", recoveryScript],
    ["vxManagerWorkspaceIntegration", workspaceScript],
  ]).replaceAll("R5.10.1", "R5.10.4")
    .replaceAll("R5.10.2", "R5.10.4")
    .replaceAll("R5.10.3", "R5.10.4");
}
