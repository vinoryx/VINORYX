// Enrich the preserved encrypted template at request time. No deployment secret
// or full program is exposed as an unprotected static asset.
export function enhanceOwnerProgram(template, managerScript) {
  if (template.includes('id="vxQueueAlertIntegration"')) return template;
  const close = template.toLowerCase().lastIndexOf("</body>");
  if (close < 0 || typeof managerScript !== "string" || /<\/script/i.test(managerScript)) {
    throw new Error("Invalid manager integration template");
  }
  return (template.slice(0, close) + '\n<script id="vxQueueAlertIntegration">\n' + managerScript + '\n</script>\n' + template.slice(close))
    .replaceAll("R5.10.1", "R5.10.2");
}
